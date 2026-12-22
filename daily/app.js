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
function pktTimeSec(d=new Date()){
  return new Intl.DateTimeFormat("en-GB",{timeZone:PKT,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true}).format(d).toUpperCase() + " PKT";
}
function pktDate(d=new Date()){
  return new Intl.DateTimeFormat("en-GB",{timeZone:PKT,day:"numeric",month:"short",year:"numeric"}).format(d);
}
function staleLabel(ts){ return "purana data ("+ago(ts)+") · "; }
function ago(ts){
  const m = Math.round((Date.now()-ts)/60000);
  if (m < 1) return "abhi";
  if (m < 60) return m + " min pehle";
  const h = Math.round(m/60);
  if (h < 48) return h + " ghante pehle";
  return Math.round(h/24) + " din pehle";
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
      const u=$("[data-updated]",el); if(u)u.textContent=(stale?staleLabel(ts):"")+"updated "+pktTimeSec(new Date(ts));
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
  const parts = new Intl.DateTimeFormat("en-GB",{timeZone:PKT,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(now).split(":");
  $("#clock").innerHTML = parts[0]+":"+parts[1]+'<span class="hero-sec">:'+parts[2]+"</span>";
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
    const dots = new THREE.Points(geo, new THREE.PointsMaterial({color:0xC9C9C9,size:.07,transparent:true,opacity:.75}));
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

/* ---------- 3. Watchlist (Binance live primary, ccxt doosra, CoinGecko aakhri) ---------- */
let watchlist = store.get("db-watchlist", ["bitcoin","ethereum","solana"]);
const SYMBOL = {bitcoin:"BTC",ethereum:"ETH",solana:"SOL",cardano:"ADA",ripple:"XRP",dogecoin:"DOGE",binancecoin:"BNB",tron:"TRX",chainlink:"LINK",polkadot:"DOT",litecoin:"LTC","avalanche-2":"AVAX","matic-network":"MATIC",near:"NEAR",uniswap:"UNI",aptos:"APT",arbitrum:"ARB",optimism:"OP","injective-protocol":"INJ",sui:"SUI",pepe:"PEPE","shiba-inu":"SHIB"};

const NAME = {bitcoin:"Bitcoin",ethereum:"Ethereum",solana:"Solana",cardano:"Cardano",ripple:"XRP",dogecoin:"Dogecoin",binancecoin:"BNB",tron:"TRON",chainlink:"Chainlink",polkadot:"Polkadot",litecoin:"Litecoin","avalanche-2":"Avalanche","matic-network":"Polygon",near:"NEAR",uniswap:"Uniswap",aptos:"Aptos",arbitrum:"Arbitrum",optimism:"Optimism","injective-protocol":"Injective",sui:"Sui",pepe:"Pepe","shiba-inu":"Shiba Inu"};
async function fetchBinanceCoins(ids){
  // Binance public ticker: sab se live price, ek batched call
  const symbols = ids.map(id=>SYMBOL[id]+"USDT");
  const tickers = await fetchJSON("https://data-api.binance.vision/api/v3/ticker/24hr?symbols="+
    encodeURIComponent(JSON.stringify(symbols)));
  const bySymbol = {}; (Array.isArray(tickers)?tickers:[tickers]).forEach(t=>bySymbol[t.symbol]=t);
  const coins = [];
  for (const id of ids){
    const t = bySymbol[SYMBOL[id]+"USDT"]; if(!t) continue;
    let spark = [];
    try{
      const k = await fetchJSON("https://data-api.binance.vision/api/v3/klines?symbol="+SYMBOL[id]+"USDT&interval=4h&limit=42");
      spark = k.map(x=>Number(x[4]));
    }catch(e){}
    coins.push({id, name:NAME[id]||id, symbol:SYMBOL[id], price:Number(t.lastPrice),
      change:Number(t.priceChangePercent), spark, source:"Binance"});
  }
  if (!coins.length) throw new Error("Binance khaali jawab");
  return coins;
}
async function fetchCoinGeckoCoins(ids){
  // Sirf un coins ke liye jo Binance par nahi / Binance fail ho
  const url = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=" +
    encodeURIComponent(ids.join(",")) + "&sparkline=true&price_change_percentage=24h";
  const data = await fetchJSON(url);
  if (!Array.isArray(data) || !data.length) throw new Error("CoinGecko khaali jawab");
  return data.map(c=>({id:c.id, name:c.name, symbol:(c.symbol||"").toUpperCase(),
    price:c.current_price, change:c.price_change_percentage_24h,
    spark:(c.sparkline_in_7d&&c.sparkline_in_7d.price)||[], source:"CoinGecko"}));
}
async function fetchCoins(){
  const binanceIds = watchlist.filter(id=>SYMBOL[id]);
  const otherIds = watchlist.filter(id=>!SYMBOL[id]);
  let coins = [], failedBinance = [];
  if (binanceIds.length){
    try{ coins.push(...await fetchBinanceCoins(binanceIds)); }
    catch(e){
      // Doosri koshish: ccxt browser layer se Binance ticker (heavy, sirf fallback par load)
      try{
        await loadScript(CDN.ccxt);
        const ex = new ccxt.binance({enableRateLimit:true});
        const tickers = await ex.fetchTickers(binanceIds.map(id=>SYMBOL[id]+"/USDT"));
        for (const id of binanceIds){
          const t = tickers[SYMBOL[id]+"/USDT"]; if(!t) continue;
          coins.push({id, name:NAME[id]||id, symbol:SYMBOL[id], price:t.last, change:t.percentage, spark:[], source:"Binance via ccxt"});
        }
        if (!coins.length) throw new Error("ccxt khaali");
      }catch(e2){ failedBinance = binanceIds; }
    }
  }
  const geckoIds = [...otherIds, ...failedBinance];
  if (geckoIds.length){
    try{ coins.push(...await fetchCoinGeckoCoins(geckoIds)); }catch(e){ if(!coins.length) throw e; }
  }
  if (!coins.length) throw new Error("koi price source nahi chala");
  coins.sort((a,b)=>watchlist.indexOf(a.id)-watchlist.indexOf(b.id));
  const sources = [...new Set(coins.map(c=>c.source))].join(" + ");
  return { source:sources, ts:Date.now(), coins };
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
    $(".coin-sym",div).textContent = c.symbol + " · 24h · " + (c.source||result.source);
    $(".coin-remove",div).onclick = (e)=>{ e.stopPropagation();
      watchlist = watchlist.filter(x=>x!==c.id); store.set("db-watchlist",watchlist); loadCoins(); };
    div.onclick = ()=>openCoinDetail(c);
    grid.appendChild(div);
    drawSpark($(".spark",div), c.spark, up);
  }
  card("coinsCard").show(result.ts, stale);
  const u = $("[data-updated]", $("#coinsCard"));
  if (u) u.textContent = result.source + " · " + (stale?staleLabel(result.ts):"") + "updated " + pktTimeSec(new Date(result.ts));
  const btcCoin = result.coins.find(c=>c.id==="bitcoin");
  const bl = $("#btcChartLabel"); if (bl) bl.textContent = "BTC · 7 DIN · " + ((btcCoin&&btcCoin.source)||result.source).toUpperCase();
  drawBtcChart(btcCoin);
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
      layout:{background:{color:"transparent"},textColor:"#8A8A8A",fontFamily:"JetBrains Mono"},
      grid:{vertLines:{visible:false},horzLines:{color:"#262626"}},
      rightPriceScale:{borderVisible:false},timeScale:{visible:false},
      handleScroll:false,handleScale:false});
    const s = chart.addAreaSeries({lineColor:"#EDEDED",topColor:"rgba(255,255,255,.28)",bottomColor:"rgba(255,255,255,0)",lineWidth:2,priceLineVisible:false});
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
      .nodeLabel(n=>n.id).nodeColor(()=>"#EDEDED").nodeOpacity(.9)
      .linkColor(()=>"rgba(255,255,255,.4)").linkWidth(l=>l.value*2)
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
    klineInstance.setStyles({grid:{horizontal:{color:"#262626"},vertical:{color:"#262626"}},
      candle:{bar:{upColor:"#2ECC8F",downColor:"#FF5C6C",upBorderColor:"#2ECC8F",downBorderColor:"#FF5C6C"}},
      xAxis:{axisLine:{color:"#262626"},tickText:{color:"#8A8A8A"}},
      yAxis:{axisLine:{color:"#262626"},tickText:{color:"#8A8A8A"}}});
    klineInstance.applyNewData(candles);
    // Plotly: aakhri 24 ghante ke hourly returns %
    await loadScript(CDN.plotly);
    const last24 = candles.slice(-25);
    const rets = last24.slice(1).map((x,i)=>(x.close/last24[i].close-1)*100);
    Plotly.newPlot("plotlyChart",[{type:"bar",y:rets,
      marker:{color:rets.map(r=>r>=0?"#2ECC8F":"#FF5C6C")}}],
      {paper_bgcolor:"transparent",plot_bgcolor:"transparent",margin:{t:8,b:28,l:42,r:8},
       font:{color:"#8A8A8A",family:"JetBrains Mono",size:10},
       xaxis:{title:"ghante pehle se ab tak",gridcolor:"#262626"},yaxis:{title:"%",gridcolor:"#262626"}},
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
  }catch(e){
    const cache = store.get("db-coins-cache", null);
    if (cache){ live.coins=cache; await renderCoins(cache,true); }
    else c.error("Price data unavailable — Binance aur CoinGecko dono jawab nahi de rahe. Thodi dair baad refresh karo.");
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
    const row = d.data[0];
    const v = Number(row.value), label = row.value_classification;
    const ts = Number(row.timestamp)*1000;
    const next = ts + Number(row.time_until_update||0)*1000;
    live.fg = {v,label,ts,next}; store.set("db-fg-cache", live.fg);
    showFG(live.fg,false);
  }catch(e){
    const cache = store.get("db-fg-cache", null);
    if (cache){ live.fg=cache; showFG(cache,true); }
    else c.error("Fear & Greed unavailable — alternative.me jawab nahi de raha.");
  }
  renderTop3(); renderMood();
}
async function showFG(fg,stale){
  const {v,label,ts,next} = fg;
  $("#fgNum").textContent = v;
  $("#fgLabel").textContent = label;
  $("#fgFill").style.width = v+"%";
  $("#fgDot").style.left = v+"%";
  const remain = next ? Math.max(0, Math.round((next-Date.now())/60000)) : null;
  const remainTxt = remain==null ? "" : remain>=60 ? Math.floor(remain/60)+" ghante "+(remain%60)+" min" : remain+" min";
  $("#fgNote").textContent = "Ye index roz ek dafa update hota hai, is liye din ke andar price pump se peeche reh sakta hai."+
    (remainTxt ? " Agla update takreeban "+remainTxt+" mein." : "");
  card("fgCard").show(ts,stale);
  const u=$("[data-updated]",$("#fgCard"));
  if(u)u.textContent="alternative.me · value "+pktDate(new Date(ts))+" "+pktTime(new Date(ts))+(stale?" · "+staleLabel(ts):"");
  try{
    await loadScript(CDN.echarts); // ECharts gauge
    const chart = echarts.init($("#fgGauge"));
    chart.setOption({series:[{type:"gauge",min:0,max:100,startAngle:200,endAngle:-20,
      progress:{show:true,width:14,itemStyle:{color:"#EDEDED"}},
      axisLine:{lineStyle:{width:14,color:[[1,"#262626"]]}},
      axisTick:{show:false},splitLine:{show:false},axisLabel:{show:false},pointer:{show:false},
      detail:{show:false},data:[{value:v}]}]});
  }catch(e){ $("#fgGauge").hidden=true; }
}

/* ---------- 5. News (RSS via rss2json) ---------- */
function parseFeedDate(str){
  if (!str) return NaN;
  // rss2json pubDate UTC hota hai lekin timezone nahi likhta — UTC samajh kar parse karo
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(str) ? str.replace(" ","T")+"Z" : str;
  return new Date(iso).getTime();
}
async function fetchFeedRss2json(f){
  const d = await fetchJSON("https://api.rss2json.com/v1/api.json?rss_url="+encodeURIComponent(f.url), 15000);
  if (d.status!=="ok") throw new Error("rss2json status");
  return d.items.map(i=>({title:i.title,link:i.link,source:f.name,ts:parseFeedDate(i.pubDate)}));
}
async function fetchFeedRaw(f){
  // Fallback: direct RSS allorigins raw route se, browser mein parse
  const r = await fetch("https://api.allorigins.win/raw?url="+encodeURIComponent(f.url));
  if (!r.ok) throw new Error("HTTP "+r.status);
  const xml = new DOMParser().parseFromString(await r.text(), "text/xml");
  return [...xml.querySelectorAll("item")].map(i=>({
    title:(i.querySelector("title")||{}).textContent||"",
    link:(i.querySelector("link")||{}).textContent||"",
    source:f.name,
    ts:parseFeedDate((i.querySelector("pubDate")||{}).textContent||"")
  }));
}
async function loadNews(){
  const c = card("newsCard"); c.loading();
  const feeds = [
    {name:"CoinDesk", url:"https://www.coindesk.com/arc/outboundfeeds/rss/"},
    {name:"Cointelegraph", url:"https://cointelegraph.com/rss"}
  ];
  let items = [];
  for (const f of feeds){
    let got = [];
    try{ got = await fetchFeedRss2json(f); }catch(e){}
    const newest = got.reduce((m,i)=>Math.max(m,i.ts||0),0);
    if (!got.length || Date.now()-newest > 48*3600*1000){
      try{ const raw = await fetchFeedRaw(f); if (raw.length) got = raw; }catch(e){}
    }
    items.push(...got);
  }
  items = items.filter(i=>i.title && isFinite(i.ts)).sort((a,b)=>b.ts-a.ts);
  const fresh = items.filter(i=>Date.now()-i.ts <= 48*3600*1000);
  if (fresh.length) items = fresh;
  items = items.slice(0,5);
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
    m.textContent = i.source+" · "+pktDate(new Date(i.ts))+" "+pktTime(new Date(i.ts))+" · "+ago(i.ts);
    li.append(a,m); ul.appendChild(li);
  }
  card("newsCard").show(ts,stale);
  const u=$("[data-updated]",$("#newsCard"));
  if(u)u.textContent="CoinDesk + Cointelegraph RSS · "+(stale?staleLabel(ts):"")+"updated "+pktTimeSec(new Date(ts));
}

/* ---------- 6. Economic events (ForexFactory via CORS-safe route) ---------- */
async function fetchEventsRaw(){
  const target = "https://nfs.faireconomy.media/ff_calendar_thisweek.json";
  const routes = [
    "https://r.jina.ai/"+target,
    "https://api.allorigins.win/get?url="+encodeURIComponent(target),
    "https://api.allorigins.win/raw?url="+encodeURIComponent(target),
    "https://api.codetabs.com/v1/proxy?quest="+encodeURIComponent(target)
  ];
  for (const url of routes){
    try{
      const r = await fetch(url);
      if (!r.ok) continue;
      const text = await r.text();
      let parsed = null;
      try{ parsed = JSON.parse(text); }catch(e){}
      if (parsed && typeof parsed.contents === "string"){ try{ parsed = JSON.parse(parsed.contents); }catch(e){ parsed=null; } }
      if (!Array.isArray(parsed)){
        const m = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
        if (m){ try{ parsed = JSON.parse(m[0]); }catch(e){} }
      }
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }catch(e){}
  }
  throw new Error("calendar routes fail");
}
async function loadEvents(){
  const c = card("eventsCard"); c.loading();
  try{
    const all = await fetchEventsRaw();
    const todayPKT = new Intl.DateTimeFormat("en-CA",{timeZone:PKT}).format(new Date());
    const todays = all.filter(ev=>new Intl.DateTimeFormat("en-CA",{timeZone:PKT}).format(new Date(ev.date))===todayPKT)
      .sort((a,b)=>new Date(a.date)-new Date(b.date));
    const next = all.filter(ev=>new Date(ev.date).getTime()>Date.now())
      .sort((a,b)=>new Date(a.date)-new Date(b.date))[0] || null;
    live.events = todays; live.nextEvent = next;
    store.set("db-events-cache",{ts:Date.now(),items:todays,next});
    showEvents(todays,next,Date.now(),false);
  }catch(e){
    const cache = store.get("db-events-cache",null);
    if (cache){ live.events=cache.items; live.nextEvent=cache.next; showEvents(cache.items,cache.next,cache.ts,true); }
    else c.error("Economic events unavailable — free calendar source jawab nahi de raha. Events invent nahi karenge.");
  }
  renderTop3();
}
function eventRow(ev){
  const li=document.createElement("li");
  li.innerHTML='<span class="ev-time"></span><span class="ev-title"></span><span class="impact"></span>';
  $(".ev-time",li).textContent = pktTime(new Date(ev.date)).replace(" PKT","");
  $(".ev-title",li).textContent = ev.country+" — "+ev.title+
    (ev.forecast?" · forecast "+ev.forecast:"")+(ev.previous?" · previous "+ev.previous:"");
  const im=$(".impact",li); im.textContent=ev.impact; im.classList.add(ev.impact);
  return li;
}
function showEvents(items,next,ts,stale){
  const ul = $("#eventsList"); ul.innerHTML="";
  const lowUl = $("#eventsLowList"); lowUl.innerHTML="";
  const main = items.filter(ev=>ev.impact==="High"||ev.impact==="Medium");
  const low = items.filter(ev=>ev.impact!=="High"&&ev.impact!=="Medium");
  if (!items.length){
    const li=document.createElement("li");
    li.innerHTML='<div><div class="ev-none">Aaj koi bara event nahi hai.</div>'+
      (next?'<div class="ev-next"></div>':"")+'</div>';
    if (next) $(".ev-next",li).textContent = "Agla event: "+next.country+" "+next.title+" — "+
      pktDate(new Date(next.date))+" "+pktTime(new Date(next.date))+" ("+next.impact+" impact)";
    ul.appendChild(li);
  } else if (!main.length){
    const li=document.createElement("li");
    li.innerHTML='<div><div class="ev-none">Aaj koi bara (high/medium) event nahi — sirf '+low.length+' chhote events hain, neeche dekho.</div></div>';
    ul.appendChild(li);
  } else {
    main.forEach(ev=>ul.appendChild(eventRow(ev)));
  }
  if (low.length){
    $("#eventsMore").hidden=false;
    $("#eventsMoreSummary").textContent = "Baaki "+low.length+" low-impact events dekho";
    low.forEach(ev=>lowUl.appendChild(eventRow(ev)));
  } else $("#eventsMore").hidden=true;
  card("eventsCard").show(ts,stale);
  const u=$("[data-updated]",$("#eventsCard"));
  if(u)u.textContent="ForexFactory · "+(stale?staleLabel(ts):"")+"updated "+pktTimeSec(new Date(ts));
}

/* ---------- 7. Weather (Open-Meteo + D3 day arc) ---------- */
const WMO = {0:"Saaf aasman",1:"Zyada tar saaf",2:"Thode baadal",3:"Baadal",45:"Dhund",48:"Dhund",51:"Halki boonda baandi",53:"Boonda baandi",55:"Boonda baandi",61:"Halki baarish",63:"Baarish",65:"Tez baarish",71:"Halki barf",73:"Barf",75:"Tez barf",80:"Baarish ke jhonke",81:"Baarish ke jhonke",82:"Tez baarish ke jhonke",95:"Garaj chamak",96:"Garaj chamak, ole",99:"Garaj chamak, ole"};
async function fetchWeatherOpenMeteo(place){
  const url = "https://api.open-meteo.com/v1/forecast?latitude="+place.lat+"&longitude="+place.lon+
    "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m"+
    "&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=Asia%2FKarachi&forecast_days=1";
  const d = await fetchJSON(url);
  if (!d.current) throw new Error("Open-Meteo khaali");
  return { source:"Open-Meteo", temp:d.current.temperature_2m, feels:d.current.apparent_temperature,
    cond:WMO[d.current.weather_code]||("Mausam code "+d.current.weather_code),
    wind:d.current.wind_speed_10m, min:d.daily.temperature_2m_min[0], max:d.daily.temperature_2m_max[0],
    sunrise:new Date(d.daily.sunrise[0]).getTime(), sunset:new Date(d.daily.sunset[0]).getTime() };
}
function wttrTimeToday(str){
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec((str||"").trim()); if(!m) return null;
  let h = Number(m[1])%12; if (/PM/i.test(m[3])) h+=12;
  const today = new Intl.DateTimeFormat("en-CA",{timeZone:PKT}).format(new Date());
  return new Date(today+"T"+String(h).padStart(2,"0")+":"+m[2]+":00+05:00").getTime();
}
async function fetchWeatherWttr(place){
  const q = place.lat!=null ? place.lat+","+place.lon : encodeURIComponent(place.name);
  const d = await fetchJSON("https://wttr.in/"+q+"?format=j1", 15000);
  const cur = d.current_condition && d.current_condition[0];
  if (!cur) throw new Error("wttr khaali");
  const day = (d.weather && d.weather[0]) || {};
  const astro = (day.astronomy && day.astronomy[0]) || {};
  return { source:"wttr.in", temp:Number(cur.temp_C), feels:Number(cur.FeelsLikeC),
    cond:(cur.weatherDesc&&cur.weatherDesc[0]&&cur.weatherDesc[0].value)||"—",
    wind:Number(cur.windspeedKmph), min:Number(day.mintempC), max:Number(day.maxtempC),
    sunrise:wttrTimeToday(astro.sunrise), sunset:wttrTimeToday(astro.sunset) };
}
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
    let wx;
    try{ wx = await fetchWeatherOpenMeteo(place); }
    catch(e){ wx = await fetchWeatherWttr(place); }
    live.weather = {place, wx, ts:Date.now()};
    store.set("db-weather-cache", live.weather);
    showWeather(place,wx,Date.now(),false);
  }catch(e){
    const cache = store.get("db-weather-cache",null);
    if (cache && cache.wx){ live.weather=cache; showWeather(cache.place,cache.wx,cache.ts,true); }
    else c.error("Weather unavailable — Open-Meteo aur wttr.in dono jawab nahi de rahe. Fake mausam nahi dikhayenge.");
  }
}
async function showWeather(place,wx,ts,stale){
  $("#wxCity").textContent = place.name;
  $("#wxTemp").textContent = Math.round(wx.temp)+"°C";
  $("#wxCond").textContent = wx.cond;
  $("#wxMeta").innerHTML =
    "feels like "+Math.round(wx.feels)+"°C<br>hawa "+Math.round(wx.wind)+" km/h<br>"+
    "aaj min "+Math.round(wx.min)+"°C · max "+Math.round(wx.max)+"°C";
  card("weatherCard").show(ts,stale);
  const u=$("[data-updated]",$("#weatherCard"));
  if(u)u.textContent=wx.source+" · "+(stale?staleLabel(ts):"")+"updated "+pktTimeSec(new Date(ts));
  // D3: din ka arc — suraj nikalne se doobne tak kitna din guzra
  try{
    if (!wx.sunrise || !wx.sunset) throw new Error("sun times nahi");
    await loadScript(CDN.d3);
    const rise=wx.sunrise, set=wx.sunset, now=Date.now();
    const frac=Math.min(1,Math.max(0,(now-rise)/(set-rise)));
    const w=640,h=120,r=260,cx=w/2,cy=h+80;
    const svg=d3.select("#dayArc").html("").append("svg").attr("viewBox","0 0 "+w+" "+h);
    const arc=d3.arc().innerRadius(r-9).outerRadius(r).startAngle(-Math.PI/2).endAngle(Math.PI/2);
    svg.append("path").attr("d",arc()).attr("transform","translate("+cx+","+cy+")").attr("fill","#262626");
    const done=d3.arc().innerRadius(r-9).outerRadius(r).startAngle(-Math.PI/2).endAngle(-Math.PI/2+frac*Math.PI);
    svg.append("path").attr("d",done()).attr("transform","translate("+cx+","+cy+")").attr("fill","#EDEDED");
    const ang=-Math.PI/2+frac*Math.PI;
    svg.append("circle").attr("cx",cx+Math.sin(ang)*(r-4.5)).attr("cy",cy-Math.cos(ang)*(r-4.5)).attr("r",8).attr("fill","#FFFFFF");
    svg.append("text").attr("x",10).attr("y",h-6).attr("fill","#8A8A8A").attr("font-size","15")
      .attr("font-family","JetBrains Mono").text("sunrise "+pktTime(new Date(rise)).replace(" PKT",""));
    svg.append("text").attr("x",w-10).attr("y",h-6).attr("text-anchor","end").attr("fill","#8A8A8A").attr("font-size","15")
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
  }catch(err){
    try{
      const d = await fetchJSON("https://wttr.in/"+encodeURIComponent(name)+"?format=j1", 15000);
      const area = d.nearest_area && d.nearest_area[0];
      if (!area) throw new Error("area nahi");
      $("#cityInput").value="";
      loadWeather({name:area.areaName[0].value+", "+area.country[0].value,
        lat:Number(area.latitude), lon:Number(area.longitude)});
    }catch(e2){ card("weatherCard").error("Sheher search unavailable — naam check karke thodi dair baad try karo."); }
  }
};

/* ---------- 2. Top 3 + mood (sirf live data se) ---------- */
function renderTop3(){
  const items = [];
  const btc = live.coins && live.coins.coins.find(c=>c.id==="bitcoin");
  if (btc) items.push({t:"BTC "+fmtPrice(btc.price)+" par hai, 24h mein "+(btc.change>=0?"+":"")+btc.change.toFixed(2)+"%",
    s:live.coins.source+" · "+pktTimeSec(new Date(live.coins.ts))});
  if (live.fg) items.push({t:"Market mood: "+live.fg.label+" ("+live.fg.v+"/100)",
    s:"alternative.me · "+pktDate(new Date(live.fg.ts))+" "+pktTime(new Date(live.fg.ts))+" · roz update hota hai"});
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
