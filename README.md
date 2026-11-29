# news image 20261129

[![make.fun](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/ASEP9929/makefun-news-image-20261129-01/rank.svg)](https://make.fun/bounty/news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/ASEP9929/makefun-news-image-20261129-01/reward.svg)](https://make.fun/bounty/news-image-20261129)

make.fun bounty entry: [news image 20261129](https://make.fun/bounty/news-image-20261129) — one image summing up the world's news of **Sunday, 29 November 2026**.

`main.ts` (Node 22, standard library only) draws the image fresh on every run — a newspaper front page — and writes it to `/output/entry.png`. No network, fully deterministic: two runs produce byte-identical output.

## The day's news in the image

- **Lead — Southern California earthquake:** a magnitude 5.0 quake offshore, tremors felt across Los Angeles (USGS).
- **Israel:** Netanyahu offers rival Eisenkot a first turn as prime minister in a unity government.
- **Spain:** general election day.
- **New Zealand:** election ends in deadlock; an outsider becomes kingmaker.
- **Davis Cup:** Alcaraz powers Spain into the final, 2–0 over Britain.
- **Afghanistan:** blast at a school in the east kills at least 10.
- **New York:** Macy's 100th Thanksgiving Day Parade goes ahead after a storm delay.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
