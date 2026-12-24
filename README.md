# MZ Terminal — Daily Briefing Web

Mustafa's ultra-premium daily market briefing page. Browser web page (GitHub Pages), phone-first Bloomberg black/amber terminal style.

- Live panels: Binance public market data, CoinGecko dominance, alternative.me Fear & Greed.
- Charts: Apache ECharts (candlestick + volume + POC/VAH/VAL, heatmap, dominance donut, gauge).
- 3D header: Three.js. Animations: Motion.
- Daily briefing is PRIVATE (public-key flow): Mustafa sets his password on the page itself; his browser generates an RSA-OAEP keypair and stores the private key password-encrypted (PBKDF2 + AES-GCM) only on his device, with a downloadable backup. Only his PUBLIC key is shared with Muse. Each weekday 12:00 PKT the briefing is encrypted with a random AES-256-GCM key wrapped by that public key (`briefing.enc.json`, replaced daily, previous day removed). No password or private key ever exists in GitHub, email, chat, or any Muse file. Only Mustafa's password, in his browser, decrypts it.

Research only, not financial advice. Every panel shows source + PKT time; unavailable feeds are labelled, never invented.

## Quant Trading Desk (23 Dec 2026 upgrade)
Dense phone-first panel grid computed client-side from real public data: Binance spot klines/depth/aggTrades/tickers + futures funding/OI/basis, CoinGecko dominance, alternative.me Fear & Greed, Deribit public BTC options IV (skew + surface, labelled unavailable if feed fails), DefiLlama chain TVL. Panels: Heikin Ashi (Lightweight Charts), Renko, Range Bars, VWAP, Bollinger, RSI/MACD, bid/ask ladder, spread, depth, liquidity heat, trade tape, whale prints, order flow, delta/cumulative delta, footprint approximation, volume profile (D3), funding/OI/basis, volatility, returns histogram, BTC/ETH/SOL correlation + Three.js 3D correlation network, Monte Carlo simulation (labelled, not prediction), POC-cross backtest equity/drawdown (labelled, fees ignored). Liquidations, wallet graph, token flow/inflows, holders and swap routes are labelled UNAVAILABLE — no free public source in this page, never faked. Libraries via CDN: ECharts, Three.js, Motion, Lightweight Charts, D3.

## Grey/Black Full Briefing merge (23 Dec 2026)
Root page redesigned in the Daily Briefing v3 aesthetic grey/black look (deep black #050505, silver/white typography, hairline dividers, huge mono numbers, Inter + JetBrains Mono, green/red only on price changes). Order: hero greeting/clock/LIVE pill + silver Three.js coin → private setup panel → FULL BRIEFING (verdict, snapshot, sections, levels, scenarios, watchlist, sources) → repo-model charts: ECharts candlestick+volume+POC/VAH/VAL with timeframe switch, market heatmap, dominance donut, Fear & Greed gauge; Motion entrance animations. Simulated/backtest/approximation panels removed. Public-key setup/unlock flow, briefing.enc.json schema and encrypt helper unchanged. Daily page (/daily/) stays as is.

## Doc-style full briefing + all 12 repos (23 Dec 2026, Mustafa final shape)
"Doc ki tarha but repos advance charts and designs ke sath." Full briefing text/content (market overview, latest developments, tweets, all 11 sections) renders directly in the page from `briefing.json` (replaced daily Mon-Fri 12:00 PKT, previous day removed, email only the fixed link). Briefing is openly readable at the link per Mustafa's demand; private setup panel is optional at the page bottom and never blocks the briefing. Grey/black aesthetic, phone defect fixes (inside-left POC/VAH/VAL labels, no scroll trap, heatmap top-10 + legend, donut legend table, raised contrast, tightened spacing).

| Repo | Real usecase in this page |
|---|---|
| binance-public-data | Data backbone: klines, 24h tickers, depth, aggTrades (Binance public API) |
| ccxt | Cross-exchange BTC check panel (Binance/MEXC/OKX live tickers, loads on button tap) |
| OpenBB | Macro/economic layer presentation; no free browser endpoint exists, so events run on tested calendar/official sources in the briefing edition — documented, never faked |
| lightweight-charts | Main BTC price candlestick chart (15m) |
| klinecharts | ETH/SOL candlestick tabs (15m) |
| echarts | Candlestick+volume+POC/VAH/VAL, heatmap, dominance donut, Fear & Greed gauge, depth chart |
| d3 | Volume profile POC/VAH/VAL visual + CoinGecko sector flow bars |
| plotly | BTC hourly returns distribution (real 7-day klines) |
| uPlot | Watchlist sparklines (BTC/ETH/SOL/BNB/XRP 24h) |
| 3d-force-graph | Coin correlation network from real computed 7-day hourly-return correlations |
| three.js | Hero silver ₿ coin accent |
| motion | Entrance/micro animations |

Heavy libraries lazy-load via IntersectionObserver (ccxt on tap) to protect phone performance. Every visual is real-data driven or labelled unavailable; source + PKT on every panel.

## 10000x upgrade (24 Dec 2026, before 12:00 briefing)
Briefing **bold** markdown now renders as real bold (was literal `**`); snapshot/levels/scenarios are phone cards (no horizontal-scroll tables); sticky section nav, reading progress, back-to-top, BTC/ETH/SOL hero stat cards; ECharts + Three.js lazy-loaded (no render-blocking scripts), chart instances reused on refresh, fetch timeouts; skeleton placeholders on every panel; reveal animation fail-safe (content visible even if Motion CDN fails); precise $x.xk axis labels, staggered POC/VAH/VAL labels, volume-profile labels in a fixed column (no clipping), heatmap label truncation, gauge label room; Lightweight Charts/KLineCharts times in PKT; sparkline last prices; correlation node labels (SpriteText, guarded); LIVE/STALE freshness pill. Real data or labelled unavailable everywhere; daily/ and briefing.enc.json untouched.
