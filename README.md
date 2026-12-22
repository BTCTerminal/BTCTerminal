# MZ Terminal — Daily Briefing Web

Mustafa's ultra-premium daily market briefing page. Browser web page (GitHub Pages), phone-first Bloomberg black/amber terminal style.

- Live panels: Binance public market data, CoinGecko dominance, alternative.me Fear & Greed.
- Charts: Apache ECharts (candlestick + volume + POC/VAH/VAL, heatmap, dominance donut, gauge).
- 3D header: Three.js. Animations: Motion.
- Daily briefing is PRIVATE: `briefing.enc.json` is AES-256-GCM encrypted (PBKDF2 password key), replaced every weekday 12:00 PKT; previous day is removed. Only Mustafa's password decrypts it, in his browser only. Live market panels use public data.

Research only, not financial advice. Every panel shows source + PKT time; unavailable feeds are labelled, never invented.
