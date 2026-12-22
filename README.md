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
