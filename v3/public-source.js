// Read-only adapter. Never evaluate or insert markup from the legacy tracker.
const MUSE_MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MUSE_IDENTITIES={
 '13':['Pikachu','151C 171/151 AR'],'1':['Charizard V','cs5aC 132/127 SR Alt Art'],
 '2':['Glaceon VMAX','CS4aC 168/132 HR'],'3':['Pikachu','066/S-P VW ID.3 Promo'],
 '5':['Glaceon V','CS4aC 141/132 SR'],'6':['Vaporeon V','CS4aC 139/132 SR'],
 '7':['Flareon V','CS4aC 137/132 SR'],'8':['CSHC VMAX 3-Card Set',null],
 '9-single':['Eevee ex','CSV9.5C 245 SAR (single)'],'9-set':['Eevee ex','245 &amp; 246 SAR 2-Card Set'],
 '10':['Sylveon ex','CSV9.5C 233/208 SAR'],'11':['Charizard &amp; Mewtwo VSTAR','143/S-P &amp; 144/S-P Set'],
 '12':['Umbreon VMAX','CS4aC 173/132 HR (Moonbreon)']
};
let sourceState={label:'Checking source',message:'Checking Muse’s published tracker. Preserved baseline shown while loading.'};
const sourceBadge=()=>sourceState.label+' · '+sourceDate();
function requireMuse(ok,reason){if(!ok)throw new Error(reason)}
function isISODate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s}
function asCents(v){requireMuse(typeof v==='number'&&v>0&&v<=1000000&&Math.abs(v*100-Math.round(v*100))<1e-5,'invalid price');return Math.round(v*100)}
function changeMeasure(start,end){if(!start||!end)return{cents:null,percent:null};const cents=end.reported_ask_cents-start.reported_ask_cents;return{cents,percent:Math.round(cents/start.reported_ask_cents*1000)/10}}
function parseMuseSnapshot(html,baseline){
  requireMuse(typeof html==='string'&&html.length<6000000,'invalid source size');
  const dates=[...html.matchAll(/Checked: (?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) ([A-Z][a-z]{2}) (\d{1,2}), (\d{4})\s*·/g)];
  requireMuse(dates.length===1,'source date unavailable');
  const [,mon,day,ys]=dates[0],yr=Number(ys),month=MUSE_MONTHS.indexOf(mon)+1,asOf=ys+'-'+String(month).padStart(2,'0')+'-'+day.padStart(2,'0');
  requireMuse(isISODate(asOf)&&asOf>=baseline.asOf&&yr<=2027,'unsupported source date/year');
  const matches=[...html.matchAll(/(?:^|\n)const DATA = ([^\r\n]+);\s*(?:\r?\n|$)/g)];
  requireMuse(matches.length===1,'unexpected DATA format');
  const data=JSON.parse(matches[0][1]),keys=Object.keys(baseline.series);
  // Superset allowed: cards added after the Dec 28, 2026 baseline appear in the
  // legacy page too; legacy extraction reads the baseline series and ignores
  // extras (the shared catalog path is what surfaces new cards). Baseline
  // series absent from the legacy page were removed/archived (e.g. Pikachu
  // VW ID.3, Dec 29, 2026) and are dropped from the legacy release; require
  // at least half the baseline series to guard against a truncated page.
  requireMuse(data&&typeof data==='object'&&!Array.isArray(data),'tracked series changed');
  const present=keys.filter(k=>Object.hasOwn(data,k));
  requireMuse(present.length>=Math.ceil(keys.length/2),'tracked series changed');
  const out=JSON.parse(JSON.stringify(baseline));out.asOf=asOf;out.status='muse_source_reported';
  for(const k of keys)if(!present.includes(k))delete out.series[k];
  const medianYears=new Set();
  for(const k of present){
    const row=data[k],result=out.series[k],prior=baseline.series[k],identity=MUSE_IDENTITIES[k];
    requireMuse(row&&Array.isArray(row.labels)&&row.labels.length===12&&row.labels.every((m,i)=>m===MUSE_MONTHS[i])&&Array.isArray(row.medians)&&row.medians.length===12,'monthly format changed');
    const marker='<div id="card-'+k+'" data-callgroup=',pos=html.indexOf(marker);
    requireMuse(pos>=0&&html.indexOf(marker,pos+1)<0,'card row missing');
    const buttonEnd=html.indexOf('</button>',pos),heading=html.slice(pos,buttonEnd);
    requireMuse(heading.includes('class="watch-name">'+identity[0]+'</div>')&&(!identity[1]||heading.includes('class="watch-code">'+identity[1]+'</div>')),'card identity changed');
    const next=html.indexOf('<div id="card-',pos+marker.length);
    const section=html.slice(pos,next<0?html.indexOf('<div id="december"',pos):next);
    const labeled=[...section.matchAll(/(\d{4}) sold median by month[^<]*<\/p><div class="h-44"><canvas id="m-([^"]+)"/g)].filter(m=>m[2]===k);
    requireMuse(labeled.length===1,'monthly year not explicit');
    const medianYear=Number(labeled[0][1]);medianYears.add(medianYear);
    requireMuse(medianYear>=2026&&medianYear<=yr,'unsupported median year');
    const months=row.medians.map((v,i)=>{
      const period=medianYear+'-'+String(i+1).padStart(2,'0');
      requireMuse(v===null||period<=asOf.slice(0,7),'future median');
      return {period,reported_median_cents:v===null?null:asCents(v)};
    });
    // Don't infer a year from month labels. Keep the 2026 archive when source explicitly moves to 2027.
    result.months=medianYear===2026?months:[...prior.months,...months];
    requireMuse(Array.isArray(row.dailyLabels)&&Array.isArray(row.daily)&&row.dailyLabels.length===row.daily.length&&row.daily.length>=prior.asked.length&&row.daily.length<=740,'asking history missing');
    let year=2026,prev='',prevMD='';
    result.asked=row.dailyLabels.map((md,i)=>{
      requireMuse(typeof md==='string'&&/^\d{2}-\d{2}$/.test(md),'invalid ask label');
      if(i&&md<prevMD)year++;
      const date=year+'-'+md;requireMuse(isISODate(date)&&date>prev&&date<=asOf,'invalid ask chronology');
      prev=date;prevMD=md;
      const point={observed_on:date,reported_ask_cents:asCents(row.daily[i])};
      if(i<prior.asked.length)requireMuse(point.observed_on===prior.asked[i].observed_on&&point.reported_ask_cents===prior.asked[i].reported_ask_cents,'baseline ask observations changed');
      return point;
    });
    requireMuse(result.asked.at(-1).reported_ask_cents===asCents(row.current),'current ask inconsistent');
    result.changeSincePrevious=changeMeasure(result.asked.at(-2),result.asked.at(-1));
    result.changeSinceFirst=changeMeasure(result.asked[0],result.asked.at(-1));
  }
  requireMuse(medianYears.size===1,'mixed monthly year labels');
  const all=Object.values(out.series);
  out.counts.ask_observations=all.reduce((n,s)=>n+s.asked.length,0);
  out.counts.monthly_slots=all.reduce((n,s)=>n+s.months.length,0);
  out.counts.monthly_medians=all.reduce((n,s)=>n+s.months.filter(m=>m.reported_median_cents!==null).length,0);
  out.counts.monthly_gaps=out.counts.monthly_slots-out.counts.monthly_medians;
  return out;
}
// --- Shared versioned catalog adapter (Dec 28, 2026) ---
// Preferred source: ../data/catalog.json + ../data/market.json, generated by
// Muse's builder from the same CSVs as the original tracker. Adding or
// removing a card is a catalog data update (catalogVersion bump); it must not
// trigger baseline fallback. Fallback chain: shared catalog -> legacy
// index.html extraction -> immutable Dec 28, 2026 baseline.
let POKEWATCH_CATALOG_VIEWS=null;
function isCents(v){return Number.isSafeInteger(v)&&v>0&&v<=100000000}
function isCentsOrZero(v){return Number.isSafeInteger(v)&&v>=0&&v<=100000000}
// Recorded listings (Dec 30, 2026): additive market.json field. Absent in
// older market data / legacy / baseline paths -> empty list, never a crash.
// Each row is date-labelled evidence, not a live-verified offer.
function parseListings(row){
  if(row.listings===undefined)return[];
  requireMuse(Array.isArray(row.listings)&&row.listings.length<=20,'invalid listings');
  return row.listings.map(l=>{
    requireMuse(l&&typeof l.seller==='string'&&l.seller&&isCents(l.totalCents),'invalid listing');
    requireMuse(l.itemCents===null||isCentsOrZero(l.itemCents),'invalid listing item price');
    requireMuse(l.shippingCents===null||isCentsOrZero(l.shippingCents),'invalid listing shipping');
    requireMuse(l.condition===null||typeof l.condition==='string','invalid listing condition');
    requireMuse(l.url===null||(typeof l.url==='string'&&['https://www.ebay.com/','https://www.tcgplayer.com/','https://www.cardbento.com/','https://www.misprint.com/','https://thelabtcg.com/','https://pullnomics.com/','https://cardboardalpha.com/','https://arcatcg.com/','https://pokescope.app/','https://picclick.com/','https://pokefocus.com/'].some(h=>l.url.startsWith(h))),'invalid listing url');
    requireMuse(isISODate(l.checkedOn),'invalid listing checked date');
    requireMuse(['last-recorded','runner-up','headline-only'].includes(l.status),'invalid listing status');
    requireMuse(l.note===null||typeof l.note==='string','invalid listing note');
    // Negotiation fields (Dec 31, 2026), additive: absent in older data.
    const optCents=v=>v===undefined||v===null||isCentsOrZero(v);
    const optBool=v=>v===undefined||v===null||typeof v==='boolean';
    const optStr=v=>v===undefined||v===null||typeof v==='string';
    requireMuse(optBool(l.bestOffer),'invalid listing bestOffer');
    requireMuse(optCents(l.proposedOfferCents)&&optCents(l.offerTotalCents),'invalid listing offer');
    requireMuse(l.offerDiscountPct===undefined||l.offerDiscountPct===null||(Number.isSafeInteger(l.offerDiscountPct)&&l.offerDiscountPct>=0&&l.offerDiscountPct<=90),'invalid listing discount');
    requireMuse(optBool(l.offerWithinMaximum)&&optBool(l.offerWithinIdeal),'invalid listing offer flags');
    requireMuse(optStr(l.conditionTier)&&optStr(l.sellerReputation)&&optStr(l.binderNote)&&optStr(l.damageFlags),'invalid listing negotiation text');
    return {seller:l.seller,totalCents:l.totalCents,itemCents:l.itemCents,shippingCents:l.shippingCents,condition:l.condition,url:l.url,checkedOn:l.checkedOn,status:l.status,note:l.note,
      bestOffer:l.bestOffer===true,conditionTier:l.conditionTier??null,sellerReputation:l.sellerReputation??null,
      binderNote:l.binderNote??null,damageFlags:l.damageFlags??null,
      proposedOfferCents:l.proposedOfferCents??null,offerDiscountPct:l.offerDiscountPct??null,
      offerTotalCents:l.offerTotalCents??null,offerWithinMaximum:l.offerWithinMaximum??null,offerWithinIdeal:l.offerWithinIdeal??null};
  });
}
// Market estimates (Dec 30, 2026): additive market.json estimateMonthly
// field (UltraBall month-end for Sylveon 19-27). Absent in older market
// data / legacy / baseline paths -> empty list, never a crash. Estimates
// are condition-levelled aggregator values, never sold medians; absent
// months are gaps.
function parseEstimates(row,asOf){
  if(row.estimateMonthly===undefined)return[];
  requireMuse(Array.isArray(row.estimateMonthly)&&row.estimateMonthly.length<=240,'invalid estimates');
  let prev='';
  return row.estimateMonthly.map(e=>{
    requireMuse(e&&isPeriod(e.period)&&e.period<=asOf.slice(0,7)&&e.period>prev,'invalid estimate period');
    requireMuse(isCents(e.estimateCents),'invalid estimate value');
    requireMuse(typeof e.source==='string'&&e.source&&e.source.length<=40,'invalid estimate source');
    prev=e.period;
    return {period:e.period,estimateCents:e.estimateCents,source:e.source};
  });
}
function isPeriod(s){return typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s)}
function nextPeriod(p){let y=Number(p.slice(0,4)),m=Number(p.slice(5,7))+1;if(m>12){y++;m=1}return y+'-'+String(m).padStart(2,'0')}
function parseSharedCatalog(catalog,market,baseline){
  requireMuse(catalog&&typeof catalog==='object'&&!Array.isArray(catalog),'invalid catalog');
  requireMuse(market&&typeof market==='object'&&!Array.isArray(market),'invalid market data');
  requireMuse(catalog.schemaVersion===1&&market.schemaVersion===1,'unsupported shared schema');
  requireMuse(Number.isSafeInteger(catalog.catalogVersion)&&catalog.catalogVersion>=1&&market.catalogVersion===catalog.catalogVersion,'catalog version mismatch');
  requireMuse(isISODate(catalog.asOf)&&market.asOf===catalog.asOf&&catalog.asOf>=baseline.asOf,'unsupported shared source date');
  const asOf=catalog.asOf;
  requireMuse(Array.isArray(catalog.series)&&catalog.series.length>=1&&catalog.series.length<=200,'invalid catalog series');
  const byId=new Map(),slugs=new Set(),active=[];
  for(const entry of catalog.series){
    requireMuse(entry&&typeof entry.id==='string'&&entry.id&&!byId.has(entry.id),'duplicate or invalid series id');
    requireMuse(entry.status==='active'||entry.status==='archived','invalid series status');
    requireMuse(typeof entry.slug==='string'&&/^[a-z0-9][a-z0-9-]*$/.test(entry.slug)&&!slugs.has(entry.slug),'invalid or duplicate slug');
    requireMuse(typeof entry.name==='string'&&entry.name&&typeof entry.code==='string'&&entry.code&&typeof entry.group==='string'&&entry.group,'invalid series presentation');
    // Additive (Jan 1, 2027): secondary collection membership. Absent in
    // legacy/baseline/older catalogs = primary group only.
    requireMuse(entry.alsoIn===undefined||(Array.isArray(entry.alsoIn)&&entry.alsoIn.length<=8&&entry.alsoIn.every(g=>typeof g==='string'&&g&&g!==entry.group)&&new Set(entry.alsoIn).size===entry.alsoIn.length),'invalid series alsoIn');
    requireMuse(typeof entry.background==='string'&&/^#[0-9a-fA-F]{6}$/.test(entry.background),'invalid series background');
    requireMuse(entry.artwork&&typeof entry.artwork.note==='string'&&Array.isArray(entry.artwork.v3Assets)&&entry.artwork.v3Assets.every(a=>typeof a==='string'&&/^[A-Za-z0-9._-]+$/.test(a)&&!a.includes('..')),'invalid series artwork');
    requireMuse(entry.identity&&Array.isArray(entry.identity.components)&&entry.identity.components.length>=1&&entry.identity.components.every(c=>c&&typeof c.language==='string'&&typeof c.set_code==='string'&&typeof c.card_number==='string'),'invalid series identity');
    byId.set(entry.id,entry);slugs.add(entry.slug);
    if(entry.status==='active')active.push(entry);
  }
  requireMuse(active.length>=1,'no active series');
  active.sort((a,b)=>a.displayOrder-b.displayOrder);
  requireMuse(active.every((e,i)=>e.displayOrder===i),'display order is not a permutation');
  requireMuse(market.series&&typeof market.series==='object'&&!Array.isArray(market.series),'invalid market series');
  const marketIds=Object.keys(market.series);
  requireMuse(marketIds.length===active.length&&active.every(e=>Object.hasOwn(market.series,e.id)),'market series do not match active catalog');
  // Baseline series may only leave the active set by being archived in the
  // catalog — silently vanishing data is rejected.
  for(const k of Object.keys(baseline.series)){
    const entry=byId.get(k);
    requireMuse(entry,'baseline series missing from catalog: '+k);
  }
  const out=JSON.parse(JSON.stringify(baseline));
  out.releaseId='shared-catalog-v'+catalog.catalogVersion+'-'+asOf;
  out.asOf=asOf;out.status='shared_catalog_reported';out.series={};
  for(const entry of active){
    const row=market.series[entry.id],prior=baseline.series[entry.id];
    requireMuse(row&&Array.isArray(row.asked)&&(row.asked.length>=1||!prior)&&row.asked.length<=2000,'invalid ask history');
    let prev='';
    const asked=row.asked.map(p=>{
      requireMuse(p&&isISODate(p.observed_on)&&p.observed_on>prev&&p.observed_on<=asOf&&isCents(p.reported_ask_cents),'invalid ask observation');
      prev=p.observed_on;
      return {observed_on:p.observed_on,reported_ask_cents:p.reported_ask_cents};
    });
    requireMuse(row.currentAskCents===(asked.at(-1)?.reported_ask_cents??null)&&(asked.length>0||row.listingUrl==null),'current ask inconsistent');
    requireMuse(Array.isArray(row.months)&&row.months.length>=1&&row.months.length<=240,'invalid monthly history');
    let prevPeriod='';
    const months=row.months.map(m=>{
      requireMuse(m&&isPeriod(m.period)&&m.period<=asOf.slice(0,7)&&(m.reported_median_cents===null||isCents(m.reported_median_cents)),'invalid monthly median');
      requireMuse(!prevPeriod||m.period===nextPeriod(prevPeriod),'monthly periods not contiguous');
      prevPeriod=m.period;
      return {period:m.period,reported_median_cents:m.reported_median_cents};
    });
    if(prior){
      // Immutable Dec 28, 2026 baseline: observations are a strict prefix.
      requireMuse(asked.length>=prior.asked.length&&prior.asked.every((p,i)=>asked[i].observed_on===p.observed_on&&asked[i].reported_ask_cents===p.reported_ask_cents),'baseline ask observations changed');
      const byPeriod=new Map(months.map(m=>[m.period,m.reported_median_cents]));
      // Months before the baseline month are immutable. The baseline month
      // itself (Dec 2026) legitimately updates as new sales arrive after
      // Dec 28 — requiring it frozen broke the shared path on Dec 31, 2026
      // (Charizard V Dec median $71.99 -> $71.61) and hid every post-baseline
      // card behind the fallback. It must still exist; value may move.
      const baselineMonth=baseline.asOf.slice(0,7);
      requireMuse(prior.months.every(m=>byPeriod.has(m.period)&&(m.period>=baselineMonth||byPeriod.get(m.period)===m.reported_median_cents)),'baseline monthly medians changed');
    }
    out.series[entry.id]={
      offerId:prior?prior.offerId:'catalog-'+entry.id,
      name:prior?prior.name:entry.name,
      identityStatus:'source-mapped',
      components:entry.identity.components,
      qualifiedCount:0,
      asked,months,
      changeSincePrevious:changeMeasure(asked.at(-2),asked.at(-1)),
      changeSinceFirst:changeMeasure(asked[0],asked.at(-1)),
      verified30dMedianCents:null,verified90dMedianCents:null,
      listings:parseListings(row),
      estimateMonthly:parseEstimates(row,asOf)
    };
  }
  requireMuse(Array.isArray(market.anniversaryPairs),'invalid anniversary pairs');
  for(const pair of market.anniversaryPairs){
    requireMuse(pair&&typeof pair.name==='string'&&typeof pair.mapping==='string'&&Array.isArray(pair.languages)&&pair.languages.length===2,'invalid anniversary pair');
    for(const lang of pair.languages)requireMuse(lang&&(lang.language==='en'||lang.language==='zh-CN')&&isCents(lang.ask_cents)&&isCents(lang.market_cents),'invalid anniversary prices');
  }
  out.anniversaryPairs=market.anniversaryPairs;
  requireMuse(Array.isArray(market.sellerGroupings),'invalid seller groupings');
  for(const g of market.sellerGroupings){
    requireMuse(g&&typeof g.id==='string'&&Array.isArray(g.sellers)&&g.sellerCount===g.sellers.length&&isCents(g.totalCents),'invalid seller grouping');
    let total=0;
    for(const s of g.sellers){
      requireMuse(s&&typeof s.name==='string'&&Array.isArray(s.items)&&isCents(s.subtotalCents),'invalid grouping seller');
      requireMuse(s.items.every(i=>i&&typeof i.name==='string'&&isCents(i.cents))&&s.items.reduce((n,i)=>n+i.cents,0)===s.subtotalCents,'grouping subtotal mismatch');
      total+=s.subtotalCents;
    }
    requireMuse(total===g.totalCents,'grouping total mismatch');
  }
  out.sellerGroupings=market.sellerGroupings;
  const all=Object.values(out.series);
  out.counts={
    anniversary_pairs:out.anniversaryPairs.length,
    ask_observations:all.reduce((n,s)=>n+s.asked.length,0),
    monthly_slots:all.reduce((n,s)=>n+s.months.length,0),
    monthly_medians:all.reduce((n,s)=>n+s.months.filter(m=>m.reported_median_cents!==null).length,0),
    seller_grouping_line_items:out.sellerGroupings.reduce((n,g)=>n+g.sellers.reduce((m,s)=>m+s.items.length,0),0),
    seller_groupings:out.sellerGroupings.length,
    series:all.length,
    verified_transactions:0
  };
  out.counts.monthly_gaps=out.counts.monthly_slots-out.counts.monthly_medians;
  const views=active.map(e=>[e.id,e.slug,e.name,e.code,e.group,e.artwork.note,e.background,e.artwork.v3Assets,e.tracker?.call||null,e.tracker?.targetText||null,e.tracker?.idealCents??null,e.tracker?.maximumCents??null,e.alsoIn||[]]);
  return {release:out,views};
}
async function fetchJson(path){
  const response=await fetch(path,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw new Error('Shared data unavailable: '+path);
  return response.json();
}
async function loadMuseSource(baseline){
  const stateFor=release=>({label:'Muse source',message:'Muse\u2019s published check: '+release.asOf+' \u00b7 Reported price history, not verified live listings.'});
  try{
    const [catalog,market]=await Promise.all([fetchJson('../data/catalog.json'),fetchJson('../data/market.json')]);
    const {release,views}=parseSharedCatalog(catalog,market,baseline);
    POKEWATCH_CATALOG_VIEWS=views;
    return {release,state:stateFor(release)};
  }catch(error){
    console.warn('Pokewatch: shared catalog unavailable, trying legacy tracker',error?.message);
  }
  try{
    const response=await fetch('../index.html',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw new Error('Source unavailable');
    const release=parseMuseSnapshot(await response.text(),baseline);
    return {release,state:stateFor(release)};
  }catch(error){
    console.warn('Pokewatch: using preserved baseline',error?.message);
    return {release:baseline,state:{label:'Archived baseline',message:'Showing preserved '+baseline.asOf+' history. Muse\u2019s latest page is unavailable or its format needs review; see the original tracker.'}};
  }
}
