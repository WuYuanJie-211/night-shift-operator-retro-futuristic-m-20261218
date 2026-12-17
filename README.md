# Night Shift Operator: Retro-Futuristic Mission Patch

[![make.fun competition](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)
[![rank](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/WuYuanJie-211/night-shift-operator-retro-futuristic-m-20261218/rank.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)
[![reward](https://make.fun/badge/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e/WuYuanJie-211/night-shift-operator-retro-futuristic-m-20261218/reward.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-night-shift-operator-retro-f06b832e)

A retro-futuristic mission patch for the night-shift operator who keeps the station humming after dark — embroidered-patch styling, midnight palette, and a lone operator at the console under a starfield.

## Run

```sh
node main.ts
```

Reads `assets/entry.png`, validates it as a 1024×1024 PNG under 1 MiB — signature, IHDR dimensions, per-chunk CRC-32, IDAT presence, and a clean IEND with no trailing bytes — then writes it unchanged to `$ENTRY_OUT` (default `/output/entry.png`) with mode `0644` and asserts the read-back matches byte for byte.

## Layout

- `main.ts` — Node 22 builtins only; the validation and copy above.
- `assets/entry.png` — the 1024×1024 mission-patch artwork.
- `.makefun/owner.json` — make.fun payout wallet for this entry.
