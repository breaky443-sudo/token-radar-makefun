# Token Radar — pre-token protocols ranked by implied value

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/breaky443-sudo/token-radar-makefun/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/breaky443-sudo/token-radar-makefun/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar that reads a sealed DefiLlama snapshot and ranks every
protocol that records no token yet by what its launch would be worth — then shows
a reader how to farm each one.

## The model

Implied value is a comparable-based claim, built only from the snapshot's figures:

```
implied = TVL × peer multiple × (1 + growth × 0.5) × (0.6 + age/1095 × 0.4) × (1 + 0.02 × chains)
```

- **Peer multiple**: the median market-cap-to-TVL of the live-token protocols in
  the same category (at least 3 peers, otherwise the median across all live
  tokens), clamped to 0.05×–1.00×.
- **Growth**: the seven-day TVL change, clamped to −60%…+120%.
- **Maturity**: rises with the days a protocol has run with no token, up to 3 years.
- **Chain reach**: 2% per extra chain, up to 10.

No protocol name is special-cased. The board covers the whole watchlist (40
protocols at $50M+ TVL that record no token and are not a wrapped, staked or
bridged product) plus 158 early finds below the floor — 198 rows in all, each
with a six-step farm plan. Live-token protocols are set aside and shown with the
market's own values, never ranked.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input kit/input/snapshot.json
# open out/dashboard/index.html from any static server
```

Node 22.18 or later, standard library only, no network. `main.ts` reads
`/input/snapshot.json`, writes `/output/board.json`, the dashboard's data as
`/output/data.js`, copies `dashboard/` and `screenshots/` to `/output`, and
writes `/output/dossier.json` with the vendored make.fun library.

## Layout

- `main.ts` — the entrypoint
- `lib/model.ts` — the model, the board and the farm plans
- `vendor/makefun-board.ts` — make.fun's dossier library, byte for byte
- `dashboard/` — the static page (index.html, app.css, app.js)
- `screenshots/` — the board, a protocol detail view and a filtered view

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
