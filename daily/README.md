# Daily Briefing — Mustafa

Subah 1 minute mein poora din: greeting, aaj ki 3 important baatein, BTC/ETH/watchlist,
Fear & Greed, news, economic events, weather, to-do aur study focus timer.

Live: https://btcterminal.github.io/BTCTerminal/daily/

## Files
- `index.html` — page ka dhacha (8 sections, isi order mein)
- `style.css` — design: aesthetic grey/black — deep black background, layered grey cards,
  silver/white typography, green/red sirf price changes ke liye, Inter + JetBrains Mono
- `app.js` — saara live data aur interaction, simple comments ke saath

Koi build step nahi. Koi API key nahi. Har card mein loading, error aur "last updated"
(seconds ke saath) hai. Fake data kabhi live bana kar nahi dikhaya jata; data na mile to
purana cached data umar ke label ke saath, warna saaf error.

## 12 repos — har ek ka asal kaam
X post (Nekt_0) wale 12 repos, har ek professional role mein, heavy libraries lazy-load hoti hain:

| Repo | Is page mein kaam |
|---|---|
| binance-public-data | Binance public market data: live tickers, sparklines, coin detail candles |
| ccxt | Exchange ticker layer — Binance direct fail ho to ccxt (browser) se Binance tickers; heavy hai is liye sirf fallback par load hota hai |
| OpenBB | Macro/economic data ka concept. Sach ye hai: OpenBB ka koi free browser-usable endpoint nahi hai (ye Python/server platform hai), is liye economic events tested free source (ForexFactory calendar) se ate hain. OpenBB ko fake tareeqe se "use" nahi dikhaya gaya |
| lightweight-charts | Main BTC 7-day mini chart |
| klinecharts | Coin tap karne par expanded candlestick detail chart |
| echarts | Fear & Greed gauge |
| d3 | Weather card mein din ka arc (sunrise se sunset tak) |
| plotly | Coin detail mein 24h hourly returns chart |
| uPlot | Watchlist ki tez chhoti sparklines |
| 3d-force-graph | Watchlist connection graph — 7d price correlation se, real data |
| three.js | Greeting card ke peeche halki moving-dots teh (sirf sajawat, performance-safe, reduced-motion par band) |
| motion | Cards ki entrance animation |

## Data sources (sab free, bina key, source label hamesha asal source ka)
- Prices/watchlist: Binance public ticker/klines primary (sab se live). Binance direct fail
  ho to ccxt layer, phir CoinGecko. Jo coin Binance par nahi, wo CoinGecko se. Har coin par
  apna source likha hota hai, updated time seconds ke saath.
- Fear & Greed: alternative.me (CORS open). Index roz ek dafa update hota hai aur din ke
  pump se peeche reh sakta hai — card par value ki date, agle update ka waqt aur ye note
  saaf likha hota hai.
- News: CoinDesk + Cointelegraph RSS, rss2json route se; stale ya fail ho to direct RSS
  allorigins raw route se. Newest pehle, har headline par source, date/time PKT aur umar.
  48 ghante se purani headlines fresh hon to hata di jati hain.
- Economic events: ForexFactory calendar JSON. Direct file par CORS nahi hai, is liye
  routes ki chain hai (r.jina.ai, allorigins, codetabs) — jo chal jaye. Aaj ke
  high/medium events pehle, low-impact alag fold mein. Aaj kuch na ho to card saaf kehta
  hai aur agla event dikhata hai.
- Weather: Open-Meteo primary (CORS open, free limit 600/min, 5,000/hr, 10,000/day),
  fail ho to wttr.in automatic fallback — source label asal source ka. City search
  Open-Meteo geocoding se, fallback wttr.in nearest area.

## Apna data
Watchlist, sheher, to-do list aur cached data sirf isi browser ke localStorage mein rehte hain.
