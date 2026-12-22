// Daily Briefing — beginner-friendly JavaScript
// Har card: loading -> live data ya saaf error. Fake data kabhi live nahi dikhta.
"use strict";

const PKT = "Asia/Karachi";
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const store = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
function pktTime(d=new Date()){
  return new Intl.DateTimeFormat("en-GB",{timeZone:PKT,hour:"2-digit",minute:"2-digit",hour12:true}).format(d).toUpperCase() + " PKT";
}
function ago(ts){
  const m = Math.round((Date.now()-ts)/60000);
  if (m < 1) return "abhi";
  if (m < 60) return m + " min pehle";
  const h = Math.round(m/60); return h + " ghante pehle";
}
async function fetchJSON(url, timeout=12000){
  const c = new AbortController(); const t = setTimeout(()=>c.abort(), timeout);
  try{
    const r = await fetch(url, {signal:c.signal});
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
// Card helper: loading / error / last-updated ek jagah se
function card(id){
  const el = document.getElementById(id);
  return {
    el,
    loading(msg){ const s=$("[data-state]",el); if(s){s.hidden=false;s.className="state";s.textContent=msg||"Load ho raha hai…";} const b=$("[data-body]",el); if(b)b.hidden=true; },
    error(msg){ const s=$("[data-state]",el); if(s){s.hidden=false;s.className="state error";s.textContent=msg;} },
    show(ts, stale){
      const s=$("[data-state]",el); if(s)s.hidden=true;
      const b=$("[data-body]",el); if(b)b.hidden=false;
      const u=$("[data-updated]",el); if(u)u.textContent=(stale?"purana data · ":"")+"updated "+pktTime(new Date(ts));
    }
  };
}
// Heavy libraries sirf zaroorat par load hoti hain (phone fast rahe)
const loadedScripts = {};
function loadScript(src){
  if (loadedScripts[src]) return loadedScripts[src];
  loadedScripts[src] = new Promise((resolve,reject)=>{
    const s=document.createElement("script"); s.src=src; s.onload=resolve; s.onerror=reject;
    document.head.appendChild(s);
  });
  return loadedScripts[src];
}
const CDN = {
  motion:"https://cdn.jsdelivr.net/npm/motion@11.11.17/dist/motion.js",
  three:"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js",
  lw:"https://cdn.jsdelivr.net/npm/lightweight-charts@4.2.0/dist/lightweight-charts.standalone.production.js",
  uplot:"https://cdn.jsdelivr.net/npm/uplot@1.6.31/dist/uPlot.iife.min.js",
  echarts:"https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.min.js",
  d3:"https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js",
  plotly:"https://cdn.jsdelivr.net/npm/plotly.js-basic-dist-min@2.35.2/plotly-basic.min.js",
  kline:"https://cdn.jsdelivr.net/npm/klinecharts@9.8.10/dist/umd/klinecharts.min.js",
  force:"https://cdn.jsdelivr.net/npm/3d-force-graph@1.73.4/dist/3d-force-graph.min.js",
  ccxt:"https://cdn.jsdelivr.net/npm/ccxt@4.4.90/dist/ccxt.browser.min.js"
};
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 1. Greeting, date, live time ---------- */
function tickClock(){
  const now = new Date();
  $("#clock").textContent = new Intl.DateTimeFormat("en-GB",{timeZone:PKT,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true}).format(now).toUpperCase() + " PKT";
  $("#datePill").textContent = new Intl.DateTimeFormat("en-GB",{timeZone:PKT,weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(now);
  const h = Number(new Intl.DateTimeFormat("en-GB",{timeZone:PKT,hour:"2-digit",hourCycle:"h23"}).format(now));
  $("#greeting").textContent = (h<12?"Subah bakhair":h<17?"Assalam-o-Alaikum":h<21?"Shaam bakhair":"Shab bakhair") + ", Mustafa";
}
tickClock(); setInterval(tickClock, 1000);

// Three.js: greeting card ke peeche halki si moving dots wali teh (sirf sajawat, data nahi)
async function heroAccent(){
  if (reducedMotion) return;
  try{
    await loadScript(CDN.three);
    const canvas = $("#heroCanvas"), hero = canvas.parentElement;
    const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:false});
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 2, .1, 100); camera.position.z = 14;
    const N = 260, pos = new Float32Array(N*3);
    for (let i=0;i<N;i++){ pos[i*3]=(Math.random()-.5)*30; pos[i*3+1]=(Math.random()-.5)*12; pos[i*3+2]=(Math.random()-.5)*6; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos,3));
    const dots = new THREE.Points(geo, new THREE.PointsMaterial({color:0x7C9CFF,size:.07,transparent:true,opacity:.75}));
    scene.add(dots);
    function resize(){ const w=hero.clientWidth,h=hero.clientHeight; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); }
    resize(); addEventListener("resize", resize);
    let visible = true;
    new IntersectionObserver(e=>visible=e[0].isIntersecting).observe(hero);
    (function loop(t){ requestAnimationFrame(loop); if(!visible||document.hidden)return;
      dots.rotation.y = t*0.00004; dots.rotation.x = Math.sin(t*0.0001)*0.08; renderer.render(scene,camera); })(0);
  }catch(e){ /* sajawat fail ho to page phir bhi chalta hai */ }
}

/* ---------- Shared live state (Top-3 aur mood isi se bante hain) ---------- */
const live = { coins:null, fg:null, news:null, events:null, weather:null };

/* ---------- 3. Watchlist (CoinGecko -> ccxt/Binance fallback) ---------- */
let watchlist = store.get("db-watchlist", ["bitcoin","ethereum","solana"]);
const SYMBOL = {bitcoin:"BTC",ethereum:"ETH",solana:"SOL",cardano:"ADA",ripple:"XRP",dogecoin:"DOGE",binancecoin:"BNB",tron:"TRX",chainlink:"LINK",polkadot:"DOT",litecoin:"LTC","avalanche-2":"AVAX","matic-network":"MATIC",near:"NEAR",uniswap:"UNI",aptos:"APT",arbitrum:"ARB",optimism:"OP","injective-protocol":"INJ",sui:"SUI",pepe:"PEPE","shiba-inu":"SHIB"};

async function fetchCoins(){
  // Pehli koshish: CoinGecko, ek hi batched call (limit bachane ke liye)
  const url = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=" +
    encodeURIComponent(watchlist.join(",")) + "&sparkline=true&price_change_percentage=24h";
  const data = await fetchJSON(url);
  if (!Array.isArray(data) || !data.length) throw new Error("CoinGecko khaali jawab");
  return { source:"CoinGecko", ts:Date.now(), coins:data.map(c=>({
    id:c.id, name:c.name, symbol:(c.symbol||"").toUpperCase(),
    price:c.current_price, change:c.price_change_percentage_24h,
    spark:(c.sparkline_in_7d&&c.sparkline_in_7d.price)||[]
  }))};
}
async function fetchCoinsFallback(){
  // CoinGecko fail ho to ccxt (browser) se Binance public ticker.
  // ccxt heavy hai, is liye sirf fallback par load hota hai.
  const ids = watchlist.filter(id=>SYMBOL[id]);
  if (!ids.length) throw new Error("fallback symbol nahi");
  await loadScript(CDN.ccxt);
  const ex = new ccxt.binance({enableRateLimit:true});
  const tickers = await ex.fetchTickers(ids.map(id=>SYMBOL[id]+"/USDT"));
  const coins = [];
  for (const id of ids){
    const t = tickers[SYMBOL[id]+"/USDT"]; if(!t) continue;
    // Sparkline: Binance public klines (binance-public-data wala source)
    let spark = [];
    try{
      const k = await fetchJSON("https://data-api.binance.vision/api/v3/klines?symbol="+SYMBOL[id]+"USDT&interval=4h&limit=42");
      spark = k.map(x=>Number(x[4]));
    }catch(e){}
    coins.push({id, name:id, symbol:SYMBOL[id], price:t.last, change:t.percentage, spark});
  }
  if (!coins.length) throw new Error("ccxt khaali jawab");
  return { source:"Binance via ccxt", ts:Date.now(), coins };
}
function fmtPrice(p){
  if (p==null || !isFinite(p)) return "—";
  return "$" + p.toLocaleString("en-US",{minimumFractionDigits:p<1?4:2,maximumFractionDigits:p<1?4:2});
}
async function renderCoins(result, stale){
  const grid = $("#coinGrid"); grid.innerHTML = "";
  for (const c of result.coins){
    const up = (c.change||0) >= 0;
    const div = document.createElement("div"); div.className="coin"; div.title="Detail dekhne ke liye tap karo";
    div.innerHTML =
      '<button class="coin-remove" aria-label="Hatao">×</button>' +
      '<div class="coin-top"><div><div class="coin-name"></div><div class="coin-sym"></div></div>' +
      '<span class="chg '+(up?"up":"down")+'">'+(up?"+":"")+(c.change==null?"—":c.change.toFixed(2)+"%")+'</span></div>' +
      '<div class="coin-price">'+fmtPrice(c.price)+'</div><div class="spark"></div>';
    $(".coin-name",div).textContent = c.name;
    $(".coin-sym",div).textContent = c.symbol + " · 24h";
    $(".coin-remove",div).onclick = (e)=>{ e.stopPropagation();
      watchlist = watchlist.filter(x=>x!==c.id); store.set("db-watchlist",watchlist); loadCoins(); };
    div.onclick = ()=>openCoinDetail(c);
    grid.appendChild(div);
    drawSpark($(".spark",div), c.spark, up);
  }
  card("coinsCard").show(result.ts, stale);
  const u = $("[data-updated]", $("#coinsCard"));
  if (u) u.textContent = result.source + " · " + (stale?"purana data · ":"") + "updated " + pktTime(new Date(result.ts));
  drawBtcChart(result.coins.find(c=>c.id==="bitcoin"));
  drawMarketGraph(result.coins);
}
async function drawSpark(el, data, up){
  if (!data || data.length<2){ el.innerHTML='<span class="hint">chart data nahi</span>'; return; }
  try{
    await loadScript(CDN.uplot); // uPlot: halki, tez sparkline
    const w = el.clientWidth || 260;
    const xs = data.map((_,i)=>i);
    new uPlot({width:w,height:56,legend:{show:false},cursor:{show:false},
      axes:[{show:false},{show:false}],scales:{x:{time:false}},
      series:[{},{stroke:up?"#2ECC8F":"#FF5C6C",width:2,fill:up?"rgba(46,204,143,.12)":"rgba(255,92,108,.12)"}]},
      [xs,data], el);
  }catch(e){ el.innerHTML='<span class="hint">chart load nahi hua</span>'; }
}
async function drawBtcChart(btc){
  const el = $("#btcChart"); if(!el) return;
  if (!btc || !btc.spark || btc.spark.length<2){ el.innerHTML='<span class="hint">BTC chart data nahi</span>'; return; }
  try{
    await loadScript(CDN.lw); // lightweight-charts: main BTC mini chart
    el.innerHTML="";
    const chart = LightweightCharts.createChart(el,{height:150,autoSize:true,
      layout:{background:{color:"transparent"},textColor:"#93A0B8",fontFamily:"JetBrains Mono"},
      grid:{vertLines:{visible:false},horzLines:{color:"#232B3D"}},
      rightPriceScale:{borderVisible:false},timeScale:{visible:false},
      handleScroll:false,handleScale:false});
    const s = chart.addAreaSeries({lineColor:"#7C9CFF",topColor:"rgba(124,156,255,.35)",bottomColor:"rgba(124,156,255,0)",lineWidth:2,priceLineVisible:false});
    const start = Math.floor(Date.now()/1000) - btc.spark.length*3600;
    s.setData(btc.spark.map((v,i)=>({time:start+i*3600,value:v})));
    chart.timeScale().fitContent();
  }catch(e){ el.innerHTML='<span class="hint">BTC chart load nahi hua</span>'; }
}
// 3d-force-graph: watchlist coins ka connection, 7d correlation se (real data)
function correlation(a,b){
  const n=Math.min(a.length,b.length); if(n<10) return 0;
  const ra=[],rb=[];
  for(let i=1;i<n;i++){ ra.push(a[i]/a[i-1]-1); rb.push(b[i]/b[i-1]-1); }
  const ma=ra.reduce((s,x)=>s+x,0)/ra.length, mb=rb.reduce((s,x)=>s+x,0)/rb.length;
  let num=0,da=0,db=0;
  for(let i=0;i<ra.length;i++){ num+=(ra[i]-ma)*(rb[i]-mb); da+=(ra[i]-ma)**2; db+=(rb[i]-mb)**2; }
  return (da&&db)? num/Math.sqrt(da*db) : 0;
}
async function drawMarketGraph(coins){
  const el = $("#marketGraph"); if(!el) return;
  const withSpark = coins.filter(c=>c.spark && c.spark.length>10);
  if (withSpark.length<2){ el.innerHTML='<p class="hint" style="padding:14px">Connection graph ke liye kam az kam 2 coins ka chart data chahiye — abhi unavailable.</p>'; return; }
  try{
    await loadScript(CDN.force);
    const nodes = withSpark.map(c=>({id:c.symbol, val:Math.max(2,Math.abs(c.change||0))}));
    const links = [];
    for(let i=0;i<withSpark.length;i++) for(let j=i+1;j<withSpark.length;j++){
      const r = correlation(withSpark[i].spark, withSpark[j].spark);
      if (Math.abs(r)>0.3) links.push({source:withSpark[i].symbol,target:withSpark[j].symbol,value:Math.abs(r)});
    }
    el.innerHTML="";
    ForceGraph3D()(el).width(el.clientWidth).height(220)
      .backgroundColor("rgba(0,0,0,0)").graphData({nodes,links})
      .nodeLabel(n=>n.id).nodeColor(()=>"#7C9CFF").nodeOpacity(.9)
      .linkColor(()=>"rgba(124,156,255,.45)").linkWidth(l=>l.value*2)
      .showNavInfo(false);
  }catch(e){ el.innerHTML='<p class="hint" style="padding:14px">Connection graph load nahi hua — unavailable.</p>'; }
}
// Coin detail: klinecharts (candles) + Plotly (24h hourly returns), Binance public klines
let klineInstance = null;
async function openCoinDetail(c){
  const box = $("#coinDetail"); box.hidden=false;
  $("#detailTitle").textContent = c.symbol + " detail · Binance 1h candles";
  box.scrollIntoView({behavior:reducedMotion?"auto":"smooth",block:"nearest"});
  const sym = SYMBOL[c.id] || c.symbol;
  try{
    const k = await fetchJSON("https://data-api.binance.vision/api/v3/klines?symbol="+sym+"USDT&interval=1h&limit=72");
    const candles = k.map(x=>({timestamp:x[0],open:+x[1],high:+x[2],low:+x[3],close:+x[4],volume:+x[5]}));
    await loadScript(CDN.kline);
    if (klineInstance) klinecharts.dispose(klineInstance);
    klineInstance = klinecharts.init("klineChart");
    klineInstance.setStyles({grid:{horizontal:{color:"#232B3D"},vertical:{color:"#232B3D"}},
      candle:{bar:{upColor:"#2ECC8F",downColor:"#FF5C6C",upBorderColor:"#2ECC8F",downBorderColor:"#FF5C6C"}},
      xAxis:{axisLine:{color:"#232B3D"},tickText:{color:"#93A0B8"}},
      yAxis:{axisLine:{color:"#232B3D"},tickText:{color:"#93A0B8"}}});
    klineInstance.applyNewData(candles);
    // Plotly: aakhri 24 ghante ke hourly returns %
    await loadScript(CDN.plotly);
    const last24 = candles.slice(-25);
    const rets = last24.slice(1).map((x,i)=>(x.close/last24[i].close-1)*100);
    Plotly.newPlot("plotlyChart",[{type:"bar",y:rets,
      marker:{color:rets.map(r=>r>=0?"#2ECC8F":"#FF5C6C")}}],
      {paper_bgcolor:"transparent",plot_bgcolor:"transparent",margin:{t:8,b:28,l:42,r:8},
       font:{color:"#93A0B8",family:"JetBrains Mono",size:10},
       xaxis:{title:"ghante pehle se ab tak",gridcolor:"#232B3D"},yaxis:{title:"%",gridcolor:"#232B3D"}},
      {displayModeBar:false,responsive:true});
  }catch(e){
    $("#klineChart").innerHTML='<p class="hint">Detail chart unavailable — Binance data nahi mila.</p>';
    $("#plotlyChart").innerHTML="";
  }
}
$("#detailClose").onclick = ()=>{ $("#coinDetail").hidden=true; };
async function loadCoins(){
  const c = card("coinsCard"); c.loading();
  try{
    const r = await fetchCoins();
    live.coins = r; store.set("db-coins-cache", r);
    await renderCoins(r,false);
  }catch(e1){
    try{
      const r = await fetchCoinsFallback();
      live.coins = r; store.set("db-coins-cache", r);
      await renderCoins(r,false);
    }catch(e2){
      const cache = store.get("db-coins-cache", null);
      if (cache){ live.coins=cache; await renderCoins(cache,true); }
      else c.error("Price data unavailable — CoinGecko aur Binance dono jawab nahi de rahe. Thodi dair baad refresh karo.");
    }
  }
  renderTop3(); renderMood();
}
$("#addCoinForm").onsubmit = (e)=>{
  e.preventDefault();
  const id = $("#addCoinInput").value.trim().toLowerCase().replace(/\s+/g,"-");
  if (!id) return;
  if (!watchlist.includes(id)) watchlist.push(id);
  store.set("db-watchlist",watchlist); $("#addCoinInput").value=""; loadCoins();
};

/* ---------- 4. Fear & Greed (alternative.me + ECharts gauge) ---------- */
async function loadFG(){
  const c = card("fgCard"); c.loading();
  try{
    const d = await fetchJSON("https://api.alternative.me/fng/?limit=1");
    const v = Number(d.data[0].value), label = d.data[0].value_classification;
    const ts = Number(d.data[0].timestamp)*1000;
    live.fg = {v,label,ts}; store.set("db-fg-cache", live.fg);
    showFG(v,label,ts,false);
  }catch(e){
    const cache = store.get("db-fg-cache", null);
    if (cache){ live.fg=cache; showFG(cache.v,cache.label,cache.ts,true); }
    else c.error("Fear & Greed unavailable — alternative.me jawab nahi de raha.");
  }
  renderTop3(); renderMood();
}
async function showFG(v,label,ts,stale){
  $("#fgNum").textContent = v;
  $("#fgLabel").textContent = label;
  $("#fgFill").style.width = v+"%";
  $("#fgDot").style.left = v+"%";
  card("fgCard").show(ts,stale);
  const u=$("[data-updated]",$("#fgCard")); if(u)u.textContent="alternative.me · "+(stale?"purana data · ":"")+"updated "+pktTime(new Date(ts));
  try{
    await loadScript(CDN.echarts); // ECharts gauge
    const chart = echarts.init($("#fgGauge"));
    chart.setOption({series:[{type:"gauge",min:0,max:100,startAngle:200,endAngle:-20,
      progress:{show:true,width:14,itemStyle:{color:"#7C9CFF"}},
      axisLine:{lineStyle:{width:14,color:[[1,"#232B3D"]]}},
      axisTick:{show:false},splitLine:{show:false},axisLabel:{show:false},pointer:{show:false},
      detail:{show:false},data:[{value:v}]}]});
  }catch(e){ $("#fgGauge").hidden=true; }
}

/* ---------- 5. News (RSS via rss2json) ---------- */
async function loadNews(){
  const c = card("newsCard"); c.loading();
  const feeds = [
    {name:"CoinDesk", url:"https://www.coindesk.com/arc/outboundfeeds/rss/"},
    {name:"Cointelegraph", url:"https://cointelegraph.com/rss"}
  ];
  let items = [];
  for (const f of feeds){
    try{
      const d = await fetchJSON("https://api.rss2json.com/v1/api.json?rss_url="+encodeURIComponent(f.url), 15000);
      if (d.status==="ok") items.push(...d.items.map(i=>({title:i.title,link:i.link,source:f.name,ts:new Date(i.pubDate).getTime()})));
    }catch(e){}
  }
  items = items.filter(i=>i.title && isFinite(i.ts)).sort((a,b)=>b.ts-a.ts).slice(0,5);
  if (items.length){
    live.news = items; store.set("db-news-cache",{ts:Date.now(),items});
    showNews(items,Date.now(),false);
  }else{
    const cache = store.get("db-news-cache",null);
    if (cache){ live.news=cache.items; showNews(cache.items,cache.ts,true); }
    else c.error("News unavailable — RSS feeds jawab nahi de rahin. Fake headlines nahi dikhayenge.");
  }
  renderTop3();
}
function showNews(items,ts,stale){
  const ul = $("#newsCard [data-body]"); ul.innerHTML="";
  for (const i of items){
    const li=document.createElement("li");
    const a=document.createElement("a"); a.href=i.link; a.target="_blank"; a.rel="noopener"; a.textContent=i.title;
    const m=document.createElement("div"); m.className="meta";
    m.textContent = i.source+" · "+pktTime(new Date(i.ts))+" · "+ago(i.ts);
    li.append(a,m); ul.appendChild(li);
  }
  card("newsCard").show(ts,stale);
}

/* ---------- 6. Economic events (ForexFactory via CORS-safe route) ---------- */
async function loadEvents(){
  const c = card("eventsCard"); c.loading();
  try{
    // Direct file browser mein CORS se block hoti hai, is liye allorigins route.
    const wrap = await fetchJSON("https://api.allorigins.win/get?url="+encodeURIComponent("https://nfs.faireconomy.media/ff_calendar_thisweek.json"), 20000);
    const all = JSON.parse(wrap.contents);
    const todayPKT = new Intl.DateTimeFormat("en-CA",{timeZone:PKT}).format(new Date());
    const todays = all.filter(ev=>new Intl.DateTimeFormat("en-CA",{timeZone:PKT}).format(new Date(ev.date))===todayPKT)
      .sort((a,b)=>new Date(a.date)-new Date(b.date));
    live.events = todays; store.set("db-events-cache",{ts:Date.now(),items:todays});
    showEvents(todays,Date.now(),false);
  }catch(e){
    const cache = store.get("db-events-cache",null);
    if (cache){ live.events=cache.items; showEvents(cache.items,cache.ts,true); }
    else c.error("Economic events unavailable — free calendar source jawab nahi de raha. Events invent nahi karenge.");
  }
  renderTop3();
}
function showEvents(items,ts,stale){
  const ul = $("#eventsCard [data-body]"); ul.innerHTML="";
  if (!items.length){
    ul.innerHTML='<li><span class="ev-title">Aaj koi scheduled economic event nahi hai.</span></li>';
  }
  for (const ev of items.slice(0,10)){
    const li=document.createElement("li");
    li.innerHTML='<span class="ev-time"></span><span class="ev-title"></span><span class="impact"></span>';
    $(".ev-time",li).textContent = pktTime(new Date(ev.date)).replace(" PKT","");
    $(".ev-title",li).textContent = ev.country+" — "+ev.title+
      (ev.forecast?" · forecast "+ev.forecast:"")+(ev.previous?" · previous "+ev.previous:"");
    const im=$(".impact",li); im.textContent=ev.impact; im.classList.add(ev.impact);
    ul.appendChild(li);
  }
  card("eventsCard").show(ts,stale);
  const u=$("[data-updated]",$("#eventsCard")); if(u)u.textContent="ForexFactory · "+(stale?"purana data · ":"")+"updated "+pktTime(new Date(ts));
}

/* ---------- 7. Weather (Open-Meteo + D3 day arc) ---------- */
const WMO = {0:"Saaf aasman",1:"Zyada tar saaf",2:"Thode baadal",3:"Baadal",45:"Dhund",48:"Dhund",51:"Halki boonda baandi",53:"Boonda baandi",55:"Boonda baandi",61:"Halki baarish",63:"Baarish",65:"Tez baarish",71:"Halki barf",73:"Barf",75:"Tez barf",80:"Baarish ke jhonke",81:"Baarish ke jhonke",82:"Tez baarish ke jhonke",95:"Garaj chamak",96:"Garaj chamak, ole",99:"Garaj chamak, ole"};
async function loadWeather(place){
  const c = card("weatherCard"); c.loading();
  try{
    if (!place) place = store.get("db-place", null);
    if (!place){
      place = await new Promise(resolve=>{
        if (!navigator.geolocation) return resolve(null);
        navigator.geolocation.getCurrentPosition(
          p=>resolve({name:"Aapki location",lat:p.coords.latitude,lon:p.coords.longitude}),
          ()=>resolve(null),{timeout:6000});
      });
    }
    if (!place) place = {name:"Lahore, Pakistan",lat:31.558,lon:74.3507};
    store.set("db-place",place);
    const url = "https://api.open-meteo.com/v1/forecast?latitude="+place.lat+"&longitude="+place.lon+
      "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m"+
      "&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=Asia%2FKarachi&forecast_days=1";
    const d = await fetchJSON(url);
    live.weather = {place, d, ts:Date.now()};
    store.set("db-weather-cache", live.weather);
    showWeather(place,d,Date.now(),false);
  }catch(e){
    const cache = store.get("db-weather-cache",null);
    if (cache){ live.weather=cache; showWeather(cache.place,cache.d,cache.ts,true); }
    else c.error("Weather unavailable — Open-Meteo jawab nahi de raha.");
  }
}
async function showWeather(place,d,ts,stale){
  $("#wxCity").textContent = place.name;
  $("#wxTemp").textContent = Math.round(d.current.temperature_2m)+"°C";
  $("#wxCond").textContent = WMO[d.current.weather_code] || "Mausam code "+d.current.weather_code;
  $("#wxMeta").innerHTML =
    "feels like "+Math.round(d.current.apparent_temperature)+"°C · hawa "+Math.round(d.current.wind_speed_10m)+" km/h<br>"+
    "aaj min "+Math.round(d.daily.temperature_2m_min[0])+"°C · max "+Math.round(d.daily.temperature_2m_max[0])+"°C";
  card("weatherCard").show(ts,stale);
  const u=$("[data-updated]",$("#weatherCard")); if(u)u.textContent="Open-Meteo · "+(stale?"purana data · ":"")+"updated "+pktTime(new Date(ts));
  // D3: din ka arc — suraj nikalne se doobne tak kitna din guzra
  try{
    await loadScript(CDN.d3);
    const rise=new Date(d.daily.sunrise[0]).getTime(), set=new Date(d.daily.sunset[0]).getTime(), now=Date.now();
    const frac=Math.min(1,Math.max(0,(now-rise)/(set-rise)));
    const w=320,h=90,r=130,cx=w/2,cy=h+30;
    const svg=d3.select("#dayArc").html("").append("svg").attr("viewBox","0 0 "+w+" "+h);
    const arc=d3.arc().innerRadius(r-7).outerRadius(r).startAngle(-Math.PI/2).endAngle(Math.PI/2);
    svg.append("path").attr("d",arc()).attr("transform","translate("+cx+","+cy+")").attr("fill","#232B3D");
    const done=d3.arc().innerRadius(r-7).outerRadius(r).startAngle(-Math.PI/2).endAngle(-Math.PI/2+frac*Math.PI);
    svg.append("path").attr("d",done()).attr("transform","translate("+cx+","+cy+")").attr("fill","#7C9CFF");
    const ang=-Math.PI/2+frac*Math.PI;
    svg.append("circle").attr("cx",cx+Math.sin(ang)*(r-3.5)).attr("cy",cy-Math.cos(ang)*(r-3.5)).attr("r",6).attr("fill","#EDF1F8");
    svg.append("text").attr("x",8).attr("y",h-4).attr("fill","#93A0B8").attr("font-size","11")
      .attr("font-family","JetBrains Mono").text("sunrise "+pktTime(new Date(rise)).replace(" PKT",""));
    svg.append("text").attr("x",w-8).attr("y",h-4).attr("text-anchor","end").attr("fill","#93A0B8").attr("font-size","11")
      .attr("font-family","JetBrains Mono").text("sunset "+pktTime(new Date(set)).replace(" PKT",""));
  }catch(e){ $("#dayArc").innerHTML=""; }
}
$("#cityForm").onsubmit = async (e)=>{
  e.preventDefault();
  const name = $("#cityInput").value.trim(); if(!name) return;
  try{
    const d = await fetchJSON("https://geocoding-api.open-meteo.com/v1/search?count=1&name="+encodeURIComponent(name));
    if (!d.results || !d.results.length){ card("weatherCard").error("Sheher nahi mila — naam dobara check karo."); return; }
    const r=d.results[0];
    $("#cityInput").value="";
    loadWeather({name:r.name+", "+r.country,lat:r.latitude,lon:r.longitude});
  }catch(err){ card("weatherCard").error("Sheher search unavailable — thodi dair baad try karo."); }
};

/* ---------- 2. Top 3 + mood (sirf live data se) ---------- */
function renderTop3(){
  const items = [];
  const btc = live.coins && live.coins.coins.find(c=>c.id==="bitcoin");
  if (btc) items.push({t:"BTC "+fmtPrice(btc.price)+" par hai, 24h mein "+(btc.change>=0?"+":"")+btc.change.toFixed(2)+"%",
    s:live.coins.source+" · "+pktTime(new Date(live.coins.ts))});
  if (live.fg) items.push({t:"Market mood: "+live.fg.label+" ("+live.fg.v+"/100)",
    s:"alternative.me · "+pktTime(new Date(live.fg.ts))});
  const big = live.events && live.events.find(e=>e.impact==="High");
  if (big) items.push({t:"Aaj ka bara event: "+big.country+" "+big.title+" — "+pktTime(new Date(big.date)),
    s:"ForexFactory calendar"});
  else if (live.news && live.news[0]) items.push({t:live.news[0].title, s:live.news[0].source+" · "+ago(live.news[0].ts)});
  const ol = $("#top3Card [data-body]");
  if (!items.length){ card("top3Card").error("Abhi data load ho raha hai — koi baat invent nahi karenge."); return; }
  ol.innerHTML="";
  items.slice(0,3).forEach((it,i)=>{
    const li=document.createElement("li");
    li.innerHTML='<span class="n">0'+(i+1)+'</span><div><div class="t"></div><div class="s"></div></div>';
    $(".t",li).textContent=it.t; $(".s",li).textContent=it.s;
    ol.appendChild(li);
  });
  card("top3Card").show(Date.now(),false);
}
function renderMood(){
  const btc = live.coins && live.coins.coins.find(c=>c.id==="bitcoin");
  if (btc && live.fg){
    $("#mood").textContent = "BTC 24h mein "+(btc.change>=0?"+":"")+btc.change.toFixed(1)+"% hai aur market mood "+live.fg.label+" ("+live.fg.v+"/100) hai. Neeche 1 minute mein poora din hai.";
  } else if (btc){
    $("#mood").textContent = "BTC 24h mein "+(btc.change>=0?"+":"")+btc.change.toFixed(1)+"% hai. Neeche 1 minute mein poora din hai.";
  } else {
    $("#mood").textContent = "Live data load ho raha hai — jo milega wahi dikhega, kuch invent nahi hoga.";
  }
}

/* ---------- 8. To-do + focus timer ---------- */
let todos = store.get("db-todos", []);
function renderTodos(){
  const ul=$("#todoList"); ul.innerHTML="";
  $("#todoEmpty").hidden = todos.length>0;
  todos.forEach((t,i)=>{
    const li=document.createElement("li"); if(t.done)li.className="done";
    const cb=document.createElement("input"); cb.type="checkbox"; cb.checked=t.done;
    cb.onchange=()=>{ t.done=cb.checked; store.set("db-todos",todos); renderTodos(); };
    const sp=document.createElement("span"); sp.textContent=t.text;
    const del=document.createElement("button"); del.textContent="×"; del.setAttribute("aria-label","Delete");
    del.onclick=()=>{ todos.splice(i,1); store.set("db-todos",todos); renderTodos(); };
    li.append(cb,sp,del); ul.appendChild(li);
  });
}
$("#todoForm").onsubmit=(e)=>{
  e.preventDefault();
  const v=$("#todoInput").value.trim(); if(!v)return;
  todos.push({text:v,done:false}); store.set("db-todos",todos);
  $("#todoInput").value=""; renderTodos();
};
renderTodos();

const TOTAL=25*60; let left=TOTAL, timerId=null;
function drawTimer(){
  const m=String(Math.floor(left/60)).padStart(2,"0"), s=String(left%60).padStart(2,"0");
  $("#timerTime").textContent=m+":"+s;
  $("#ringFg").style.strokeDashoffset = 326.7*(1-left/TOTAL);
}
$("#timerStart").onclick=()=>{
  if (timerId) return;
  $("#timerMsg").textContent="Focus chal raha hai. Phone side par rakho.";
  timerId=setInterval(()=>{
    left--; drawTimer();
    if (left<=0){ clearInterval(timerId); timerId=null; left=0; drawTimer();
      $("#timerMsg").textContent="Ho gaya! 5 minute break lo, paani piyo.";
      if (navigator.vibrate) navigator.vibrate([200,100,200]); }
  },1000);
};
$("#timerPause").onclick=()=>{ clearInterval(timerId); timerId=null; $("#timerMsg").textContent="Ruka hua hai. Saans lo, phir Start dabao."; };
$("#timerReset").onclick=()=>{ clearInterval(timerId); timerId=null; left=TOTAL; drawTimer(); $("#timerMsg").textContent="Phone side par rakho, sirf parhai."; };
drawTimer();

/* ---------- Motion: card entrance animation ---------- */
async function animateCards(){
  const els=$$(".reveal");
  if (reducedMotion){ els.forEach(e=>e.classList.add("in")); return; }
  try{
    await loadScript(CDN.motion);
    els.forEach((el,i)=>{
      Motion.inView(el, ()=>{ Motion.animate(el,{opacity:[0,1],y:[14,0]},{duration:.55,delay:Math.min(i*0.05,.3),easing:"ease-out"});
        el.classList.add("in"); return ()=>{}; });
    });
    setTimeout(()=>els.forEach(e=>e.classList.add("in")),2500); // safety
  }catch(e){ els.forEach(e=>e.classList.add("in")); }
}

/* ---------- Start ---------- */
$("#footUpdated").textContent = "page khula " + pktTime();
heroAccent(); animateCards();
loadCoins(); loadFG(); loadNews(); loadEvents(); loadWeather();
