# Daily Briefing v3

Mustafa ki subah ki 1-minute briefing. Aesthetic grey/black, phone-first, koi library zoo nahi.

## Kya hai
- Hero: greeting, bari PKT ghari, din ka mood ek line mein
- Aaj ki 3 baatein: live data se khud banti hain (BTC move, Fear & Greed, bara event / top headline)
- Market: BTC hero price + 24h sparkline, ETH/SOL/watchlist rows. Watchlist editable, localStorage mein save.
- Fear & Greed: value ki date + agla update time saaf likha (index roz update hota hai, pump se peeche reh sakta hai)
- News: 5 headlines, source + PKT time + umar
- Events: aaj ke economic events PKT mein, high impact pehle
- Weather: sheher set karo, save ho jata hai
- To-do + study focus timer (15/25/45 min), localStorage

## Data sources (sab free, koi API key nahi)
- Prices: Binance public REST pehli load par, phir Binance WebSocket miniTicker live tick.
  Stream fail ho to MEXC REST har 15 second — source label hamesha asal source ka.
- Fear & Greed: alternative.me
- News: CoinDesk + Cointelegraph RSS (rss2json route, fallback direct RSS allorigins se)
- Events: ForexFactory calendar JSON (proxy route chain, labelled cache fallback)
- Weather: wttr.in primary, Open-Meteo fallback

## Rules
- Fake data kabhi live bana kar nahi dikhaya jata.
- Har section mein loading, error aur last-updated hai.
- Purana cache dikhe to umar ke saath label hota hai.

## Files
- `index.html` — structure
- `style.css` — grey/black design
- `app.js` — saara logic, beginner-readable comments ke saath

Hosting: GitHub Pages, `daily/` path. Root MZ Terminal is se alag hai.
