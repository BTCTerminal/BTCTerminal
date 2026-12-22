# Daily Briefing — Mustafa

Subah 1 minute mein poora din: greeting, aaj ki 3 important baatein, BTC/ETH/watchlist,
Fear & Greed, news, economic events, weather, to-do aur study focus timer.

Live: https://btcterminal.github.io/BTCTerminal/daily/

## Files
- `index.html` — page ka dhacha (8 sections, isi order mein)
- `style.css` — design: dark `#0B0E14`, cards `#141925`, accent `#7C9CFF`, Inter + JetBrains Mono
- `app.js` — saara live data aur interaction, simple comments ke saath

Koi build step nahi. Koi API key nahi. Har card mein loading, error aur "last updated" hai.
Fake data kabhi live bana kar nahi dikhaya jata; data na mile to purana cached data
"purana data" label ke saath, warna saaf error.

## 12 repos — har ek ka asal kaam
X post (Nekt_0) wale 12 repos, har ek professional role mein, heavy libraries lazy-load hoti hain:

| Repo | Is page mein kaam |
|---|---|
| binance-public-data | Binance public market data: coin detail candles + fallback klines |
| ccxt | Exchange ticker layer — CoinGecko fail ho to ccxt (browser) se Binance tickers; heavy hai is liye sirf fallback par load hota hai |
| OpenBB | Macro/economic data ka concept. Sach ye hai: OpenBB ka koi free browser-usable endpoint nahi hai (ye Python/server platform hai), is liye economic events tested free source (ForexFactory calendar, CORS-safe route) se ate hain. OpenBB ko fake tareeqe se "use" nahi dikhaya gaya |
| lightweight-charts | Main BTC 7-day mini chart |
| klinecharts | Coin tap karne par expanded candlestick detail chart |
| echarts | Fear & Greed gauge |
| d3 | Weather card mein din ka arc (sunrise se sunset tak) |
| plotly | Coin detail mein 24h hourly returns chart |
| uPlot | Watchlist ki tez chhoti sparklines |
| 3d-force-graph | Watchlist connection graph — 7d price correlation se, real data |
| three.js | Greeting card ke peeche halki moving-dots teh (sirf sajawat, performance-safe, reduced-motion par band) |
| motion | Cards ki entrance animation |

## Data sources (sab free, bina key)
- Prices/watchlist: CoinGecko keyless, ek batched call. Limit sakht hai (429 aa sakta hai),
  is liye cache + Binance/ccxt fallback, source label hamesha asal source ka.
- Fear & Greed: alternative.me (CORS open).
- News: CoinDesk + Cointelegraph RSS, rss2json route se (RSS direct browser mein block hoti hai).
- Economic events: ForexFactory calendar JSON, allorigins route se (direct file par CORS nahi hai).
- Weather: Open-Meteo (CORS open, free limit 600/min, 5,000/hr, 10,000/day) + geocoding city search.

## Apna data
Watchlist, sheher, to-do list aur cached data sirf isi browser ke localStorage mein rehte hain.
