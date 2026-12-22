/* Daily Briefing v3 — simple code, live data, koi fake number nahi.
   Prices: Binance REST (pehli load) + Binance WebSocket (live tick).
   Agar stream na chale to MEXC REST har 15 second, label saaf likha hoga. */
"use strict";
const $ = id => document.getElementById(id);
const PKT = "Asia/Karachi";
const nowPKT = () => new Date(new Date().toLocaleString("en-US", { timeZone: PKT }));
const fmtTime = d => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: PKT });
const fmtClock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: PKT });
const money = n => "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = n => (n >= 0 ? "+" : "") + Number(n).toFixed(2) + "%";
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function ageText(ts) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (m < 1) return "abhi";
  if (m < 60) return m + " min pehle";
  const h = Math.round(m / 60);
  if (h < 24) return h + " ghante pehle";
  return Math.round(h / 24) + " din pehle";
}
function cacheSave(key, data) { try { localStorage.setItem("db3_" + key, JSON.stringify({ ts: Date.now(), data })); } catch (e) {} }
function cacheLoad(key) { try { return JSON.parse(localStorage.getItem("db3_" + key)); } catch (e) { return null; } }
async function fetchJSON(url, timeout = 9000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

/* ---------- HERO ---------- */
function renderHero() {
  const d = nowPKT();
  $("heroDate").textContent = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + " · PKT";
  const h = d.getHours();
  $("greeting").textContent = h < 5 ? "Raat gehri hai, Mustafa" : h < 12 ? "Subah bakhair, Mustafa" :
    h < 17 ? "Assalam-o-Alaikum, Mustafa" : h < 21 ? "Shaam bakhair, Mustafa" : "Raat bakhair, Mustafa";
  $("clock").textContent = fmtClock();
  $("footerTime").textContent = fmtClock() + " PKT";
}
renderHero();
setInterval(renderHero, 15000);

/* ---------- MARKET ---------- */
const COIN_NAMES = { BTC: "Bitcoin", ETH: "Ethereum", SOL: "Solana", XRP: "XRP", BNB: "BNB", DOGE: "Dogecoin", ADA: "Cardano", LINK: "Chainlink", AVAX: "Avalanche", DOT: "Polkadot", LTC: "Litecoin", NEAR: "NEAR", SUI: "Sui", PEPE: "Pepe", ARB: "Arbitrum", INJ: "Injective" };
let watchlist = ["ETH", "SOL"];
try { const w = JSON.parse(localStorage.getItem("db3_watch")); if (Array.isArray(w) && w.length) watchlist = w; } catch (e) {}
const prices = {};   // SYM -> {price, change, high, low}
let marketSource = "Binance";
let ws = null, wsAlive = false, pollTimer = null;

function sparkSVG(points, up) {
  if (!points || points.length < 2) return "";
  const min = Math.min(...points), max = Math.max(...points), range = (max - min) || 1;
  const W = 340, H = 72, pad = 4;
  const pts = points.map((p, i) => (i / (points.length - 1) * W).toFixed(1) + "," + (H - pad - (p - min) / range * (H - pad * 2)).toFixed(1));
  const color = up ? "#3ddc84" : "#ff5c5c";
  return `<polygon points="0,${H} ${pts.join(" ")} ${W},${H}" fill="${color}" opacity="0.10"></polygon>` +
         `<polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"></polyline>`;
}
function smallSpark(points, up) {
  if (!points || points.length < 2) return "";
  const min = Math.min(...points), max = Math.max(...points), range = (max - min) || 1;
  const W = 74, H = 28, pad = 2;
  const pts = points.map((p, i) => (i / (points.length - 1) * W).toFixed(1) + "," + (H - pad - (p - min) / range * (H - pad * 2)).toFixed(1));
  return `<svg class="coin-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline points="${pts.join(" ")}" fill="none" stroke="${up ? "#3ddc84" : "#ff5c5c"}" stroke-width="1.8" stroke-linejoin="round"></polyline></svg>`;
}
const sparks = {}; // SYM -> [closes]

function flash(el, dir) {
  if (!el || !dir) return;
  el.classList.remove("tick-up", "tick-down");
  void el.offsetWidth;
  el.classList.add(dir > 0 ? "tick-up" : "tick-down");
  setTimeout(() => el.classList.remove("tick-up", "tick-down"), 450);
}

function renderMarket(changedSym, dir) {
  const btc = prices.BTC;
  if (btc) {
    $("btcPrice").textContent = money(btc.price);
    const c = $("btcChange");
    c.textContent = pct(btc.change) + " 24h";
    c.className = "btc-change mono " + (btc.change >= 0 ? "up" : "down");
    $("btcSpark").innerHTML = sparkSVG(sparks.BTC, btc.change >= 0);
    if (btc.high) $("btcRange").textContent = money(btc.low) + " — " + money(btc.high);
    if (changedSym === "BTC") flash($("btcPrice"), dir);
  }
  $("coinRows").innerHTML = watchlist.map(sym => {
    const p = prices[sym];
    return `<div class="coin-row">
      <div class="coin-badge">${esc(sym.slice(0, 4))}</div>
      <div class="coin-main"><div class="n">${esc(COIN_NAMES[sym] || sym)}</div><div class="s">${esc(sym)} / USDT</div></div>
      ${smallSpark(sparks[sym], p && p.change >= 0)}
      <div class="coin-right">
        <div class="coin-price mono" id="price-${esc(sym)}">${p ? money(p.price) : "—"}</div>
        <div class="coin-change mono ${p && p.change >= 0 ? "up" : "down"}">${p ? pct(p.change) : ""}</div>
      </div>
      <button class="coin-remove" data-remove="${esc(sym)}" aria-label="${esc(sym)} hatao">×</button>
    </div>`;
  }).join("");
  document.querySelectorAll("[data-remove]").forEach(b => b.onclick = () => {
    watchlist = watchlist.filter(s => s !== b.dataset.remove);
    localStorage.setItem("db3_watch", JSON.stringify(watchlist));
    renderMarket(); connectStream();
  });
  if (changedSym && changedSym !== "BTC") flash($("price-" + changedSym), dir);
  $("marketUpdated").textContent = fmtClock() + " PKT";
  $("marketSource").textContent = "Source: " + marketSource + (wsAlive ? " live stream — price har second tick hoti hai" : " — har 15 second refresh");
  updateTop3();
}

async function loadInitialPrices() {
  const syms = ["BTC", ...watchlist];
  try {
    const q = encodeURIComponent(JSON.stringify(syms.map(s => s + "USDT")));
    const rows = await fetchJSON("https://data-api.binance.vision/api/v3/ticker/24hr?symbols=" + q);
    rows.forEach(r => {
      const sym = r.symbol.replace("USDT", "");
      prices[sym] = { price: +r.lastPrice, change: +r.priceChangePercent, high: +r.highPrice, low: +r.lowPrice };
    });
    marketSource = "Binance";
  } catch (e) {
    // Binance REST fail — MEXC fallback, label saaf
    let ok = false;
    for (const sym of syms) {
      try {
        const r = await fetchJSON("https://api.mexc.com/api/v3/ticker/24hr?symbol=" + sym + "USDT");
        prices[sym] = { price: +r.lastPrice, change: +r.priceChangePercent * 100, high: +r.highPrice, low: +r.lowPrice };
        ok = true;
      } catch (e2) {}
    }
    if (ok) marketSource = "MEXC";
    else {
      const c = cacheLoad("prices");
      if (c) { Object.assign(prices, c.data); marketSource = "purana cache (" + ageText(c.ts) + ")"; }
    }
  }
  if (prices.BTC) cacheSave("prices", prices);
  renderMarket();
  // sparklines: 24h hourly closes
  for (const sym of syms) {
    try {
      const k = await fetchJSON("https://data-api.binance.vision/api/v3/klines?symbol=" + sym + "USDT&interval=1h&limit=24");
      sparks[sym] = k.map(x => +x[4]);
    } catch (e) {
      try {
        const k = await fetchJSON("https://api.mexc.com/api/v3/klines?symbol=" + sym + "USDT&interval=60m&limit=24");
        sparks[sym] = k.map(x => +x[4]);
      } catch (e2) {}
    }
  }
  renderMarket();
}

function setLive(state, label) {
  $("liveDot").className = "live-dot" + (state === "on" ? " on" : state === "warn" ? " warn" : "");
  $("liveLabel").textContent = label;
}

function connectStream() {
  if (ws) { try { ws.close(); } catch (e) {} ws = null; }
  const streams = ["BTC", ...watchlist].map(s => s.toLowerCase() + "usdt@miniTicker").join("/");
  try { ws = new WebSocket("wss://stream.binance.com:9443/ws/" + streams); }
  catch (e) { startPolling(); return; }
  let gotTick = false;
  const failTimer = setTimeout(() => { if (!gotTick) { try { ws.close(); } catch (e) {} startPolling(); } }, 7000);
  ws.onmessage = ev => {
    gotTick = true; wsAlive = true; clearTimeout(failTimer);
    setLive("on", "LIVE");
    try {
      const d = JSON.parse(ev.data);
      const sym = d.s.replace("USDT", "");
      const price = +d.c, open = +d.o;
      const old = prices[sym] && prices[sym].price;
      prices[sym] = { price, change: open ? (price - open) / open * 100 : 0, high: +d.h, low: +d.l };
      renderMarket(sym, old ? Math.sign(price - old) : 0);
    } catch (e) {}
  };
  ws.onclose = () => { wsAlive = false; if (!gotTick) startPolling(); else setTimeout(connectStream, 4000); };
  ws.onerror = () => { try { ws.close(); } catch (e) {} };
}

function startPolling() {
  if (pollTimer) return;
  setLive("warn", "15s REFRESH");
  const tick = async () => { await loadInitialPrices(); };
  pollTimer = setInterval(tick, 15000);
  // stream dobara try karo har 2 minute
  setInterval(() => { if (!wsAlive) connectStream(); }, 120000);
}

$("watchForm").onsubmit = async e => {
  e.preventDefault();
  const sym = $("watchInput").value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!sym || sym === "BTC" || watchlist.includes(sym)) { $("watchInput").value = ""; return; }
  $("watchInput").value = "Check ho raha hai…";
  try {
    const r = await fetchJSON("https://data-api.binance.vision/api/v3/ticker/24hr?symbol=" + sym + "USDT");
    prices[sym] = { price: +r.lastPrice, change: +r.priceChangePercent, high: +r.highPrice, low: +r.lowPrice };
    watchlist.push(sym);
    localStorage.setItem("db3_watch", JSON.stringify(watchlist));
    $("watchInput").value = "";
    renderMarket(); connectStream(); loadInitialPrices();
  } catch (err) {
    $("watchInput").value = "";
    $("watchInput").placeholder = sym + " Binance par nahi mila — dusra coin likho";
  }
};

/* ---------- FEAR & GREED ---------- */
let fgData = null;
async function loadFG() {
  try {
    const j = await fetchJSON("https://api.alternative.me/fng/?limit=1");
    const d = j.data[0];
    fgData = { value: +d.value, label: d.value_classification, ts: +d.timestamp * 1000, nextIn: +d.time_until_update };
    cacheSave("fg", fgData);
  } catch (e) {
    const c = cacheLoad("fg");
    if (c) fgData = c.data;
  }
  if (!fgData) { $("fgLabel").textContent = "Data nahi mila"; $("fgNote").textContent = "alternative.me se jawab nahi aya. Baad mein refresh karo."; return; }
  $("fgNumber").textContent = fgData.value;
  $("fgLabel").textContent = fgData.label;
  $("fgMarker").style.left = fgData.value + "%";
  const dateStr = new Date(fgData.ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: PKT }) +
    " " + fmtTime(new Date(fgData.ts)) + " PKT";
  const hrs = fgData.nextIn ? Math.floor(fgData.nextIn / 3600) + "h " + Math.round(fgData.nextIn % 3600 / 60) + "m" : "";
  $("fgNote").textContent = "Ye number " + dateStr + " ka hai. Index roz ek dafa update hota hai" +
    (hrs ? ", agla update " + hrs + " mein" : "") + " — is liye aaj ke pump se peeche reh sakta hai.";
  $("fgUpdated").textContent = "alternative.me";
  updateTop3();
}

/* ---------- NEWS ---------- */
let topHeadline = null;
function parseFeedDate(s) {
  // rss2json pubDate UTC hota hai bina timezone ke
  const d = new Date(s.replace(" ", "T") + "Z");
  return isNaN(d) ? new Date(s) : d;
}
async function loadNews() {
  const feeds = [
    { name: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/" },
    { name: "Cointelegraph", url: "https://cointelegraph.com/rss" }
  ];
  let items = [];
  for (const f of feeds) {
    try {
      const j = await fetchJSON("https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(f.url));
      if (j.status === "ok") items.push(...j.items.map(i => ({ title: i.title, link: i.link, date: parseFeedDate(i.pubDate), src: f.name })));
    } catch (e) {}
  }
  if (!items.length) {
    // fallback: direct RSS allorigins se, XML parse
    for (const f of feeds) {
      try {
        const r = await fetch("https://api.allorigins.win/raw?url=" + encodeURIComponent(f.url));
        if (!r.ok) continue;
        const xml = new DOMParser().parseFromString(await r.text(), "text/xml");
        xml.querySelectorAll("item").forEach(it => {
          items.push({
            title: it.querySelector("title")?.textContent || "",
            link: it.querySelector("link")?.textContent || "#",
            date: new Date(it.querySelector("pubDate")?.textContent || Date.now()),
            src: f.name
          });
        });
      } catch (e) {}
    }
  }
  items = items.filter(i => i.title && !isNaN(i.date)).sort((a, b) => b.date - a.date);
  const fresh = items.filter(i => Date.now() - i.date < 48 * 3600e3);
  if (fresh.length >= 3) items = fresh;
  items = items.slice(0, 5);
  if (!items.length) {
    const c = cacheLoad("news");
    if (c) { renderNews(c.data.map(i => ({ ...i, date: new Date(i.date) })), "purana cache · " + ageText(c.ts)); topHeadline = c.data[0]; updateTop3(); return; }
    $("newsList").innerHTML = '<p class="state error">News abhi nahi mili — feed jawab nahi de rahi. Thodi dair baad refresh karo, fake headline nahi dikhaunga.</p>';
    return;
  }
  cacheSave("news", items);
  topHeadline = items[0];
  renderNews(items, fmtClock() + " PKT");
  updateTop3();
}
function renderNews(items, updatedLabel) {
  $("newsList").innerHTML = items.map(i =>
    `<a class="news-item" href="${esc(i.link)}" target="_blank" rel="noopener">
       <div class="news-title">${esc(i.title)}</div>
       <div class="news-meta"><span class="src">${esc(i.src)}</span><span>${fmtTime(i.date)} PKT</span><span>${ageText(i.date.getTime())}</span></div>
     </a>`).join("");
  $("newsUpdated").textContent = updatedLabel;
}

/* ---------- EVENTS ---------- */
let bigEvent = null;
async function loadEvents() {
  const target = "https://nfs.faireconomy.media/ff_calendar_thisweek.json";
  const routes = [
    "https://api.allorigins.win/get?url=" + encodeURIComponent(target),
    "https://api.codetabs.com/v1/proxy?quest=" + encodeURIComponent(target),
    "https://api.allorigins.win/raw?url=" + encodeURIComponent(target)
  ];
  let data = null;
  for (const url of routes) {
    try {
      const j = await fetchJSON(url, 12000);
      data = Array.isArray(j) ? j : JSON.parse(j.contents);
      if (Array.isArray(data) && data.length) break;
      data = null;
    } catch (e) { data = null; }
  }
  if (!data) {
    const c = cacheLoad("events");
    if (c) { renderEvents(c.data, "purana cache · " + ageText(c.ts)); return; }
    $("eventsList").innerHTML = '<p class="state error">Calendar abhi nahi mila — source jawab nahi de raha. Fake event nahi dikhaunga.</p>';
    return;
  }
  cacheSave("events", data);
  renderEvents(data, fmtClock() + " PKT");
}
function renderEvents(data, updatedLabel) {
  const todayStr = nowPKT().toDateString();
  const parsed = data.map(e => ({ ...e, when: new Date(e.date) })).filter(e => !isNaN(e.when)).sort((a, b) => a.when - b.when);
  const inPKT = d => new Date(d.toLocaleString("en-US", { timeZone: PKT }));
  const today = parsed.filter(e => inPKT(e.when).toDateString() === todayStr);
  const rank = { High: 0, Medium: 1, Low: 2 };
  const shown = [...today].sort((a, b) => rank[a.impact] - rank[b.impact] || a.when - b.when)
    .filter(e => e.impact !== "Low").slice(0, 6);
  const lowCount = today.filter(e => e.impact === "Low").length;
  bigEvent = today.find(e => e.impact === "High" && e.when > new Date()) || today.find(e => e.impact === "High") || null;
  if (!today.length) {
    const next = parsed.find(e => e.when > new Date() && e.impact === "High");
    $("eventsList").innerHTML = '<p class="state">Aaj koi bara event nahi hai.' +
      (next ? " Agla bara: <strong>" + esc(next.country) + " " + esc(next.title) + "</strong>, " +
        next.when.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: PKT }) +
        " " + fmtTime(next.when) + " PKT." : "") + "</p>";
  } else {
    $("eventsList").innerHTML = (shown.length ? shown : today.slice(0, 5)).map(e =>
      `<div class="event-row">
         <div class="event-time">${fmtTime(e.when)}</div>
         <div class="event-main">
           <div class="event-title">${esc(e.country)} — ${esc(e.title)}</div>
           <div class="event-sub">${[e.forecast && "Forecast " + esc(e.forecast), e.previous && "Previous " + esc(e.previous)].filter(Boolean).join(" · ") || "PKT time"}</div>
         </div>
         <span class="impact ${e.impact.toLowerCase()}">${esc(e.impact).toUpperCase()}</span>
       </div>`).join("") +
      (lowCount ? `<p class="events-more">+ ${lowCount} chhote (low impact) events aaj aur hain.</p>` : "");
  }
  $("eventsUpdated").textContent = updatedLabel;
  updateTop3();
}

/* ---------- WEATHER ---------- */
async function loadWeather() {
  const city = localStorage.getItem("db3_city") || "Lahore";
  $("weatherCity").textContent = city;
  try {
    const j = await fetchJSON("https://wttr.in/" + encodeURIComponent(city) + "?format=j1");
    const c = j.current_condition[0], day = j.weather[0];
    const area = j.nearest_area && j.nearest_area[0];
    $("weatherTemp").textContent = c.temp_C + "°";
    $("weatherCity").textContent = area ? area.areaName[0].value + ", " + area.country[0].value : city;
    $("weatherDesc").textContent = c.weatherDesc[0].value;
    $("weatherMeta").innerHTML =
      "Feels like " + c.FeelsLikeC + "°C · Humidity " + c.humidity + "%<br>" +
      "Aaj " + day.mintempC + "° — " + day.maxtempC + "°C · Hawa " + c.windspeedKmph + " km/h";
    $("weatherUpdated").textContent = "wttr.in · " + fmtClock() + " PKT";
    cacheSave("weather", { city, temp: c.temp_C, desc: c.weatherDesc[0].value });
    return;
  } catch (e) {}
  // Open-Meteo fallback (geocoding + forecast)
  try {
    const g = await fetchJSON("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(city) + "&count=1");
    const place = g.results[0];
    const w = await fetchJSON("https://api.open-meteo.com/v1/forecast?latitude=" + place.latitude + "&longitude=" + place.longitude +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FKarachi");
    $("weatherTemp").textContent = Math.round(w.current.temperature_2m) + "°";
    $("weatherCity").textContent = place.name + ", " + place.country;
    $("weatherDesc").textContent = "Open-Meteo se";
    $("weatherMeta").innerHTML =
      "Feels like " + Math.round(w.current.apparent_temperature) + "°C · Humidity " + w.current.relative_humidity_2m + "%<br>" +
      "Aaj " + Math.round(w.daily.temperature_2m_min[0]) + "° — " + Math.round(w.daily.temperature_2m_max[0]) + "°C · Hawa " + Math.round(w.current.wind_speed_10m) + " km/h";
    $("weatherUpdated").textContent = "Open-Meteo · " + fmtClock() + " PKT";
    return;
  } catch (e) {}
  const c = cacheLoad("weather");
  if (c) {
    $("weatherTemp").textContent = c.data.temp + "°";
    $("weatherDesc").textContent = c.data.desc + " (purana data, " + ageText(c.ts) + ")";
  } else {
    $("weatherDesc").textContent = "Weather abhi nahi mila — dono sources jawab nahi de rahe.";
  }
}
$("cityForm").onsubmit = e => {
  e.preventDefault();
  const city = $("cityInput").value.trim();
  if (!city) return;
  localStorage.setItem("db3_city", city);
  $("cityInput").value = "";
  loadWeather();
};

/* ---------- TOP 3 + MOOD ---------- */
function updateTop3() {
  const items = [];
  const btc = prices.BTC;
  if (btc) items.push({
    txt: "BTC " + money(btc.price) + " par hai, 24 ghante mein " + pct(btc.change),
    sub: btc.change >= 3 ? "Tez pump wala din hai — FOMO se bacho, plan par raho." :
         btc.change <= -3 ? "Bari girawat hai — panic sell se pehle apna plan dekho." :
         "Market aaj relatively shaant hai."
  });
  if (fgData) items.push({
    txt: "Fear & Greed " + fgData.value + " — " + fgData.label,
    sub: "Roz update hota hai, aaj ke move se peeche ho sakta hai."
  });
  if (bigEvent) items.push({
    txt: fmtTime(bigEvent.when) + " PKT — " + bigEvent.country + " " + bigEvent.title,
    sub: "High impact event hai, is time par volatility aa sakti hai."
  });
  else if (topHeadline) items.push({
    txt: topHeadline.title,
    sub: topHeadline.src + " · " + ageText(new Date(topHeadline.date).getTime())
  });
  if (items.length < 3 && topHeadline && bigEvent) items.push({
    txt: topHeadline.title, sub: topHeadline.src + " · " + ageText(new Date(topHeadline.date).getTime())
  });
  if (!items.length) return;
  $("top3").innerHTML = items.slice(0, 3).map((i, n) =>
    `<li><span class="num">0${n + 1}</span><span class="txt">${esc(i.txt)}<small>${esc(i.sub)}</small></span></li>`).join("");
  $("top3Updated").textContent = fmtClock() + " PKT";
  if (btc && fgData) {
    $("mood").innerHTML = "BTC <strong>" + pct(btc.change) + "</strong> aaj, sentiment <strong>" +
      fgData.label + " (" + fgData.value + ")</strong>." +
      (bigEvent ? " Bara event <strong>" + fmtTime(bigEvent.when) + " PKT</strong> par hai." : " Aaj koi bara event nahi.");
  }
}

/* ---------- TO-DO ---------- */
let todos = [];
try { todos = JSON.parse(localStorage.getItem("db3_todos")) || []; } catch (e) {}
function renderTodos() {
  $("todoList").innerHTML = todos.length ? todos.map((t, i) =>
    `<div class="todo-row ${t.done ? "done" : ""}">
       <button class="todo-check" data-check="${i}" aria-label="Done karo">${t.done ? "✓" : ""}</button>
       <span class="todo-text">${esc(t.text)}</span>
       <button class="todo-del" data-del="${i}" aria-label="Hatao">×</button>
     </div>`).join("")
    : '<p class="todo-empty">Abhi koi kaam nahi likha. Pehla kaam neeche add karo.</p>';
  document.querySelectorAll("[data-check]").forEach(b => b.onclick = () => {
    todos[+b.dataset.check].done = !todos[+b.dataset.check].done; saveTodos();
  });
  document.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
    todos.splice(+b.dataset.del, 1); saveTodos();
  });
}
function saveTodos() { localStorage.setItem("db3_todos", JSON.stringify(todos)); renderTodos(); }
$("todoForm").onsubmit = e => {
  e.preventDefault();
  const text = $("todoInput").value.trim();
  if (!text) return;
  todos.push({ text, done: false });
  $("todoInput").value = "";
  saveTodos();
};
renderTodos();

/* ---------- FOCUS TIMER ---------- */
let focusTotal = 25 * 60, focusLeft = focusTotal, focusTimer = null;
const RING = 326.7;
function renderFocus() {
  const m = String(Math.floor(focusLeft / 60)).padStart(2, "0");
  const s = String(focusLeft % 60).padStart(2, "0");
  $("focusTime").textContent = m + ":" + s;
  $("ringFg").style.strokeDashoffset = RING * (1 - focusLeft / focusTotal);
  $("focusStart").textContent = focusTimer ? "Pause" : (focusLeft < focusTotal && focusLeft > 0 ? "Resume" : "Start");
}
$("focusStart").onclick = () => {
  if (focusTimer) { clearInterval(focusTimer); focusTimer = null; renderFocus(); return; }
  if (focusLeft <= 0) focusLeft = focusTotal;
  focusTimer = setInterval(() => {
    focusLeft--;
    if (focusLeft <= 0) {
      focusLeft = 0; clearInterval(focusTimer); focusTimer = null;
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    }
    renderFocus();
  }, 1000);
  renderFocus();
};
$("focusReset").onclick = () => { clearInterval(focusTimer); focusTimer = null; focusLeft = focusTotal; renderFocus(); };
document.querySelectorAll(".focus-presets button").forEach(b => b.onclick = () => {
  document.querySelectorAll(".focus-presets button").forEach(x => x.classList.remove("active"));
  b.classList.add("active");
  clearInterval(focusTimer); focusTimer = null;
  focusTotal = focusLeft = +b.dataset.min * 60;
  renderFocus();
});
renderFocus();

/* ---------- START ---------- */
loadInitialPrices().then(connectStream);
loadFG();
loadNews();
loadEvents();
loadWeather();
