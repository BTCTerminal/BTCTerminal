# MZ Terminal — Daily Briefing Web

Mustafa's ultra-premium daily market briefing page. Browser web page (GitHub Pages), phone-first Bloomberg black/amber terminal style.

- Live panels: Binance public market data, CoinGecko dominance, alternative.me Fear & Greed.
- Charts: Apache ECharts (candlestick + volume + POC/VAH/VAL, heatmap, dominance donut, gauge).
- 3D header: Three.js. Animations: Motion.
- Daily briefing is PRIVATE (public-key flow): Mustafa sets his password on the page itself; his browser generates an RSA-OAEP keypair and stores the private key password-encrypted (PBKDF2 + AES-GCM) only on his device, with a downloadable backup. Only his PUBLIC key is shared with Muse. Each weekday 12:00 PKT the briefing is encrypted with a random AES-256-GCM key wrapped by that public key (`briefing.enc.json`, replaced daily, previous day removed). No password or private key ever exists in GitHub, email, chat, or any Muse file. Only Mustafa's password, in his browser, decrypts it.

Research only, not financial advice. Every panel shows source + PKT time; unavailable feeds are labelled, never invented.
