import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const pngPath = path.join(scriptDir, "assets", "entry.png");
const outPath = process.env.ENTRY_OUT ?? "/output/entry.png";

const LIMIT = 1048576;
const WANT_W = 1024;
const WANT_H = 1024;
const MAGIC = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function assertOk(cond, msg) {
  if (!cond) throw new Error(msg);
}

// CRC-32 (PNG polynomial 0xEDB88320), table built once at startup.
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf, start, end) {
  let c = 0xffffffff;
  for (let i = start; i < end; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function inspectPng(buf) {
  assertOk(buf.length <= LIMIT, "PNG exceeds 1048576 bytes: " + buf.length);
  assertOk(buf.length >= 8, "PNG too short");
  assertOk(buf.subarray(0, 8).equals(MAGIC), "bad PNG signature");

  let pos = 8;
  let seenIhdr = false;
  let seenIdat = false;
  let seenIend = false;

  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const kind = buf.toString("latin1", pos + 4, pos + 8);
    const next = pos + 12 + len;
    assertOk(next <= buf.length, "chunk " + kind + " overruns file");
    const storedCrc = buf.readUInt32BE(pos + 8 + len);
    assertOk(crc32(buf, pos + 4, pos + 8 + len) === storedCrc, "CRC mismatch in chunk " + kind);
    if (kind === "IDAT") seenIdat = true;

    if (!seenIhdr) {
      assertOk(kind === "IHDR", "first chunk must be IHDR, got " + kind);
      assertOk(len === 13, "IHDR length must be 13");
      const w = buf.readUInt32BE(pos + 8);
      const h = buf.readUInt32BE(pos + 12);
      assertOk(w === WANT_W && h === WANT_H, "dimensions " + w + "x" + h + " != 1024x1024");
      // IHDR tail: bit depth, colour type, compression, filter, interlace.
      // Reject header combos no PNG decoder can display, even at 1024x1024.
      const bitDepth = buf[pos + 16];
      const colourType = buf[pos + 17];
      const legalDepths = { 0: [1, 2, 4, 8, 16], 2: [8, 16], 3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16] };
      assertOk(
        (legalDepths[colourType] ?? []).includes(bitDepth),
        "illegal IHDR bit depth " + bitDepth + " for colour type " + colourType,
      );
      assertOk(buf[pos + 18] === 0, "IHDR compression method must be 0");
      assertOk(buf[pos + 19] === 0, "IHDR filter method must be 0");
      assertOk(buf[pos + 20] === 0 || buf[pos + 20] === 1, "IHDR interlace must be 0 or 1");
      seenIhdr = true;
    } else {
      assertOk(kind !== "IHDR", "duplicate IHDR chunk");
    }
    if (kind === "IEND") assertOk(len === 0, "IEND length must be 0, got " + len);

    pos = next;
    if (kind === "IEND") {
      seenIend = true;
      break;
    }
  }

  assertOk(seenIhdr, "missing IHDR");
  assertOk(seenIdat, "missing IDAT");
  assertOk(seenIend, "missing IEND");
  assertOk(pos === buf.length, "trailing bytes after IEND: " + (buf.length - pos));
}

const bytes = fs.readFileSync(pngPath);
inspectPng(bytes);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
// Write via a same-directory temp file + rename so a crash mid-write can
// never leave a truncated entry.png behind; rename within one directory
// is atomic and the final file still lands byte-identical at 0644.
const tmpPath = outPath + ".tmp-" + process.pid;
try {
  const fd = fs.openSync(tmpPath, "w", 0o644);
  try {
    fs.writeFileSync(fd, bytes);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.chmodSync(tmpPath, 0o644);
  fs.renameSync(tmpPath, outPath);
} catch (err) {
  try {
    fs.unlinkSync(tmpPath);
  } catch {
    // temp file may not exist if the failure happened before creation
  }
  throw err;
}

const back = fs.readFileSync(outPath);
assertOk(back.equals(bytes), "read-back mismatch");
assertOk((fs.statSync(outPath).mode & 0o777) === 0o644, "output mode is not 0644");

console.log("night-shift entry.png -> " + outPath + " (" + bytes.length + " bytes)");
