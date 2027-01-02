'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const icons={heart:'<path d="M20.8 8.7c0 4.9-5.2 8.2-8.8 11.1C8.4 16.9 3.2 13.6 3.2 8.7a4.7 4.7 0 0 1 8.8-2.4 4.7 4.7 0 0 1 8.8 2.4Z"/>',research:'<path d="M3 3v18h18M7 15l4-5 4 3 5-7"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>',check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',chevron:'<path d="m9 6 6 6-6 6"/>'};
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||icons.heart)+'</svg>';
// Presentation configuration only: identity-to-gallery mapping, artwork and collection labels.
// Legacy fallback views; when the shared catalog loads, POKEWATCH_CATALOG_VIEWS
// (from ../data/catalog.json) replaces this list, so catalog changes are data-only.
const legacyViews=[
 ['2','glaceon-vmax','Glaceon VMAX','CS4aC · 168/132','Eeveelutions','English printing (same artwork)','#dbe7e8',['glaceon-vmax.jpg'],'BUY NOW'],
 ['1','charizard-v','Charizard V','CS5aC · 132/127','Favorite artwork','Japanese printing (same artwork)','#eaded0',['charizard-v.jpg'],'FAIR'],
 ['13','pikachu','Pikachu','151C · 171/151','Special releases','Simplified Chinese printing','#efe4c4',['pikachu.jpg'],'WAIT'],
 ['5','glaceon-v','Glaceon V','CS4aC · 141/132','Eeveelutions','Reference printing; same artwork','#d7e6e2',['glaceon-v.jpg'],'FAIR'],
 ['6','vaporeon-v','Vaporeon V','CS4aC · 139/132','Eeveelutions','Reference printing; same artwork','#e0e8e1',['vaporeon-v.jpg'],'BUYABLE'],
 ['7','flareon-v','Flareon V','CS4aC · 137/132','Eeveelutions','Reference printing; same artwork','#ecdfd1',['flareon-v.jpg'],'BUY NOW'],
 ['10','sylveon-ex','Sylveon ex','CSV9.5C · 233/208','Eeveelutions','Reference printing; same artwork','#e9dfe4',['sylveon-ex.jpg'],'BUY NOW'],
 ['9-single','eevee-ex-245','Eevee ex','CSV9.5C · 245/208','Eeveelutions','Reference printing; same artwork','#eaddcc',['eevee-ex-245.jpg'],'BUY NOW'],
 ['12','umbreon-vmax','Umbreon VMAX','CS4aC · 173/132','Eeveelutions','English printing (same artwork)','#e1e4e2',['umbreon-vmax.jpg'],'BUY NOW'],
 ['9-set','eevee-set','Eevee ex SAR set','245/208 + 246/208','Eeveelutions','Historical reference images; exact printings unverified','#eaddcc',['eevee-set-1.jpg','eevee-set-2.jpg'],'BUYABLE'],
 ['8','cshc-vmax','CSHC VMAX set','003 + 006 + 009','Special releases','Historical reference images; exact printings unverified','#dbe7e8',['cshc-vmax-1.jpg','cshc-vmax-2.jpg','cshc-vmax-3.jpg'],'BUYABLE'],
 ['11','vstar-set','Charizard & Mewtwo VSTAR','143/S-P + 144/S-P','Special releases','Historical reference images; exact printings unverified','#e9dfd2',['vstar-set-1.jpg','vstar-set-2.jpg'],'BUY NOW']
];
const preferenceKey='pokewatch-v3-local-preferences';
let preferences={};
try{const saved=JSON.parse(localStorage.getItem(preferenceKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))preferences=saved}catch{}
function buildCards(){const activeViews=(typeof POKEWATCH_CATALOG_VIEWS!=='undefined'&&POKEWATCH_CATALOG_VIEWS)||legacyViews;return activeViews.map(([key,id,name,code,group,art,bg,assets,call,targetText,idealCents,maximumCents,alsoIn])=>{
  const data=POKEWATCH_RELEASE.series[key]; if(!data)throw new Error('Missing release series '+key);
  const pref=preferences[id]||{};
  const priority=pref.tracking==='Priority',long=pref.tracking==='Long-term';
  const pending=data.asked.length===0;
  const language=[...new Set(data.components.map(c=>c.language))].map(l=>({'zh-CN':'Simplified Chinese','ja':'Japanese','en':'English'}[l]||l)).join(' / ');
  return {key,id,name,code,group,groups:[group,...(Array.isArray(alsoIn)?alsoIn.filter(g=>g!==group):[])],art,bg,assets,data,language,call:call||null,targetText:targetText||null,idealCents:idealCents??null,maximumCents:maximumCents??null,tracking:priority?'Priority':long?'Long-term':'Legacy',
    status:pending?(call||'Awaiting research'):long?'Long-term watch':priority?'Keep watching':(call||'Watching'),statusClass:priority?'':'long',
    comment:pending?('PENDING — insufficient reliable evidence: no validated qualifying listing yet.'+(targetText?' Approved thresholds: '+targetText+' (incl. shipping, before tax), shown read-only and never raised without approval.':' No target has been set.')):targetText?'Target: '+targetText+'. Tell Muse to correct any target. Historical prices inform patient decisions; no current qualifying listing is verified.':'No target set. Tell Muse to correct any target.'};
})}
let cards=buildCards();
const card=id=>cards.find(c=>c.id===id);
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
let page='watchlist',watchFilter='all',collection='all',sort='priority',activeCard=null,detailTab='overview',researchCard='glaceon-vmax',researchPeriod='year',detailPeriod='year';
// Navigation simplified Dec 28, 2026 at user request: Watchlist + Research only.
// Home/Overview and Collections removed; old #home/#collections hashes land on Watchlist.
const navs=[['watchlist','Watchlist','heart'],['research','Research','research']];
const image=c=>{const images=c.assets.map((asset,i)=>'<img src="assets/'+asset+'" alt="'+esc(c.name+' card artwork — '+c.art+(c.assets.length>1?' ('+(i+1)+')':''))+'" loading="lazy">').join('');return c.assets.length===0?'<span class="art-placeholder" aria-label="Artwork unavailable"><span>'+esc(c.code)+'</span><small>Artwork unavailable</small></span>':c.assets.length===1?images:'<span class="card-art-stack stack-'+c.assets.length+'">'+images+'</span>'};
function renderNav(){const nav=navs.map(([id,n,i])=>'<a href="#'+id+'" class="'+(page===id?'active':'')+'" '+(page===id?'aria-current="page"':'')+'>'+icon(i)+'<span>'+n+'</span></a>').join('');$('#nav').innerHTML=nav;const tm=$('#top-menu');if(tm)tm.innerHTML=nav;$('#crumb').textContent=navs.find(n=>n[0]===page)?.[1]||'Watchlist'}
function tile(c){return '<button class="card-tile" data-card="'+c.id+'" aria-label="View '+esc(c.name)+' details"><span class="tile-desktop"><span class="art-area" style="--card-bg:'+c.bg+'">'+image(c)+'</span><span class="tile-content"><span class="card-name">'+esc(c.name)+'</span><span class="card-meta">'+esc(c.code)+'</span>'+tileMarket(c)+'<span class="tile-foot"><span class="status '+c.statusClass+'">'+c.status+'</span>'+icon('chevron')+'</span></span></span>'+mobileRow(c)+'</button>'}
// Mobile list rows (Jan 1, 2027 user request, modelled on the original
// tracker mobile screenshot): thumbnail left, name, code + collections,
// big price top-right, since-first-check change, the in-card call pill
// (WAIT amber / FAIR+BUYABLE blue-grey / BUY NOW green / PENDING grey —
// the pills inside each card are what he specifically likes), then the
// median + good-buy target line. Shown <=720px only; desktop tiles above
// are unchanged. Tap opens the same detail dialog.
const price2=c=>c==null?'\u2014':'$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
function callPill(c){return c.call?'<span class="call-pill call-'+c.call.toLowerCase().replace(/\s+/g,'-')+'">'+esc(c.call)+'</span>':''}
function mobileRow(c){
  const asked=c.data.asked,first=asked[0],last=asked.at(-1),ch=c.data.changeSinceFirst,median=latestMedian(c);
  let change;
  if(!last)change='<span class="row-change flat">No validated ask yet</span>';
  else if(asked.length<2||!ch||ch.cents==null)change='<span class="row-change flat">since '+shortDate(first.observed_on)+' \u2014 first check</span>';
  else if(ch.cents===0)change='<span class="row-change flat">since '+shortDate(first.observed_on)+' \u2014 0.0%</span>';
  else change='<span class="row-change '+(ch.cents>0?'up':'down')+'">since '+shortDate(first.observed_on)+' '+(ch.cents>0?'\u25b2':'\u25bc')+' '+price2(Math.abs(ch.cents))+' ('+Math.abs(ch.percent).toFixed(1)+'%)</span>';
  const medianText=median?'Median '+price2(median.reported_median_cents)+' ('+monthYear(median.period)+')':'Sold median: insufficient data yet';
  const targetText=c.targetText?' \u00b7 Good buy: '+esc(c.targetText):'';
  const thumb=c.assets.length?'<img src="assets/'+c.assets[0]+'" alt="" loading="lazy">':'<span class="row-thumb-empty">'+esc(c.code)+'</span>';
  return '<span class="row-mobile"><span class="row-thumb">'+thumb+'</span><span class="row-main">'+
    '<span class="row-top"><span class="row-name">'+esc(c.name)+'</span><span class="row-price">'+price2(last?.reported_ask_cents)+'</span></span>'+
    '<span class="row-meta">'+esc(c.code+' \u00b7 '+c.groups.join(' \u00b7 '))+'</span>'+
    '<span class="row-mid">'+change+callPill(c)+'<span class="row-chevron" aria-hidden="true">\u25be</span></span>'+
    '<span class="row-median">'+medianText+targetText+'</span>'+
  '</span></span>';
}
function heading(title,desc,tag=''){return '<div class="page-title"><div><h1>'+title+'</h1><p>'+desc+'</p></div>'+(tag?'<span class="tag">'+tag+'</span>':'')+'</div>'}
function empty(t,d){return '<section class="panel empty"><span class="empty-icon">'+icon('check')+'</span><h2>'+t+'</h2><p class="muted small">'+d+'</p></section>'}
// Collections dropdown (Dec 28, 2026 user request): collections are the catalog
// `group` values, derived from the active cards — adding a card to a collection
// is setting its group in the builder CATALOG, no UI change needed.
// Multi-collection membership (Jan 1, 2027: Eeveelutions filter includes ALL
// Eeveelution cards): catalog alsoIn adds secondary collections; a card counts
// in every collection it belongs to and the filter matches any of them.
function collections(){const counts=new Map();for(const c of cards)for(const g of c.groups)counts.set(g,(counts.get(g)||0)+1);return [...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))}
// Call filter chips (Dec 29, 2026 user request): derived from the catalog
// tracker.call values present in the data, so future call labels appear
// automatically. Replaces the old Priority/Long-term/Opportunities chips;
// tracking priority remains a per-card preference + sort option only.
const CALL_ORDER=['BUY NOW','BUYABLE','FAIR','WAIT','PENDING'];
function callFilters(){const counts=new Map();for(const c of cards)if(c.call)counts.set(c.call,(counts.get(c.call)||0)+1);return [...counts.entries()].sort((a,b)=>{const ia=CALL_ORDER.indexOf(a[0]),ib=CALL_ORDER.indexOf(b[0]);return (ia<0?99:ia)-(ib<0?99:ib)||a[0].localeCompare(b[0])})}
function watchlist(){if(collection!=='all'&&!cards.some(c=>c.groups.includes(collection)))collection='all';const callMatch=(c,f)=>f==='all'||(f==='FAIR/BUYABLE'?(c.call==='FAIR'||c.call==='BUYABLE'):c.call===f);if(watchFilter!=='all'&&!cards.some(c=>callMatch(c,watchFilter)))watchFilter='all';let list=cards.filter(c=>collection==='all'||c.groups.includes(collection));list=list.filter(c=>callMatch(c,watchFilter));if(sort==='priority')list.sort((a,b)=>({Priority:0,'Long-term':1,Legacy:2}[a.tracking]-{Priority:0,'Long-term':1,Legacy:2}[b.tracking]));if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name));const priceOf=c=>c.data.asked.at(-1)?.reported_ask_cents??null;if(sort==='price-desc'||sort==='price-asc')list.sort((a,b)=>{const pa=priceOf(a),pb=priceOf(b);if(pa===null&&pb===null)return a.name.localeCompare(b.name);if(pa===null)return 1;if(pb===null)return -1;return sort==='price-desc'?pb-pa:pa-pb});const tag=(collection==='all'&&watchFilter==='all')?cards.length+' tracked entries':list.length+' of '+cards.length+(collection!=='all'?' \u00b7 '+esc(collection):'')+(watchFilter!=='all'?' \u00b7 '+esc(watchFilter==='FAIR/BUYABLE'?'FAIR / BUYABLE':watchFilter):'');const inCollection=cards.filter(c=>collection==='all'||c.groups.includes(collection));const pillCounts=new Map();for(const c of inCollection)if(c.call)pillCounts.set(c.call,(pillCounts.get(c.call)||0)+1);const scopedCallFilters=CALL_ORDER.filter(call=>pillCounts.get(call)).map(call=>[call,pillCounts.get(call)]);const mobilePills=[['all','All'],['BUY NOW','BUY NOW'],['FAIR/BUYABLE','FAIR / BUYABLE'],['WAIT','WAIT'],['PENDING','PENDING']].filter(([id])=>id==='all'||(id==='FAIR/BUYABLE'?((pillCounts.get('FAIR')||0)+(pillCounts.get('BUYABLE')||0))>0:(pillCounts.get(id)||0)>0));return heading('Watchlist','Your goals are separate from the market.',tag)+
'<div class="toolbar"><div class="toolbar-selects"><select id="collection" aria-label="Filter by collection"><option value="all" '+(collection==='all'?'selected':'')+'>All collections ('+cards.length+')</option>'+collections().map(([g,n])=>'<option value="'+esc(g)+'" '+(collection===g?'selected':'')+'>'+esc(g)+' ('+n+')</option>').join('')+'</select><select id="sort" aria-label="Sort watchlist"><option value="priority" '+(sort==='priority'?'selected':'')+'>Priority first</option><option value="name" '+(sort==='name'?'selected':'')+'>Name A–Z</option><option value="price-desc" '+(sort==='price-desc'?'selected':'')+'>Highest price</option><option value="price-asc" '+(sort==='price-asc'?'selected':'')+'>Lowest price</option></select></div>'+'<div class="call-filter-row"><div class="call-pills" aria-label="Filter by call">'+mobilePills.map(([id,n])=>'<button class="call-filter-pill '+(watchFilter===id?'active':'')+'" data-filter="'+esc(id)+'" aria-pressed="'+(watchFilter===id)+'">'+esc(n)+'</button>').join('')+'</div><div class="filters" aria-label="Filter by call">'+[['all','All cards ('+inCollection.length+')'],...scopedCallFilters.map(([call,n])=>[call,call+' ('+n+')'])].map(([id,n])=>'<button class="filter '+(watchFilter===id?'active':'')+'" data-filter="'+esc(id)+'" aria-pressed="'+(watchFilter===id)+'">'+esc(n)+'</button>').join('')+'</div></div></div>'+
(list.length?'<div class="watch-grid">'+list.map(c=>tile(c)).join('')+'</div>':empty('Nothing here yet.','No cards match this collection and call filter. Try All collections or All cards.'))+'<div class="notice">Targets are shown from the shared catalog (ideal / maximum, incl. shipping); tell Muse to correct any target. Bundle prices are for the complete set.</div>'}
function archivePanel(){
 const pairs=POKEWATCH_RELEASE.anniversaryPairs,groups=POKEWATCH_RELEASE.sellerGroupings;
 const lang=l=>l==='zh-CN'?'Simplified Chinese':'English';
 return '<section class="panel section-gap archive-panel"><div class="history-title"><div><h2>Anniversary comparisons</h2><p class="small muted">Historical archive · '+fullDate(POKEWATCH_BASELINE.asOf)+'</p></div><span class="tag">'+pairs.length+' pairs</span></div><div class="table-wrap"><table class="archive-table"><thead><tr><th>Card / printing</th><th>English ask</th><th>Chinese ask</th></tr></thead><tbody>'+pairs.map(p=>'<tr><td><strong>'+esc(p.name)+'</strong><small class="muted archive-meta">'+esc(p.mapping)+'</small></td>'+['en','zh-CN'].map(l=>{let v=p.languages.find(a=>a.language===l);return '<td class="mono">'+moneyCents(v?.ask_cents)+'<small class="muted archive-meta">Market '+moneyCents(v?.market_cents)+'</small></td>'}).join('')+'</tr>').join('')+'</tbody></table></div><p class="small muted archive-note">Source-reported values only. Market price basis and current availability have not been independently checked.</p></section>'+
 '<section class="panel section-gap archive-panel"><div class="history-title"><div><h2>Seller consolidation archive</h2><p class="small muted">Historical alternatives · '+fullDate(POKEWATCH_BASELINE.asOf)+'</p></div><span class="tag">'+groups.length+' groups</span></div><div class="seller-archive">'+groups.map(g=>'<details class="history-values"><summary>'+esc(lang(g.language))+' · '+g.sellerCount+' seller'+(g.sellerCount===1?'':'s')+' · '+moneyCents(g.totalCents)+'</summary><div class="table-wrap"><table><thead><tr><th>Seller / item</th><th>Reported cost</th></tr></thead><tbody>'+g.sellers.map(s=>'<tr class="seller-heading"><td><strong>'+esc(s.name)+'</strong></td><td>'+moneyCents(s.subtotalCents)+'</td></tr>'+s.items.map(i=>'<tr><td class="archive-item">'+esc(i.name)+'</td><td class="mono">'+moneyCents(i.cents)+'</td></tr>').join('')).join('')+'</tbody></table></div></details>').join('')+'</div><p class="small muted archive-note">Preserved solely as a comparison record. No assumption of seller quality, stock, combined shipping or purchase eligibility.</p></section>'
}
function research(){
 let c=card(researchCard)||cards[0];researchCard=c.id;const counts=POKEWATCH_RELEASE.counts;
 return heading('Research studio','Review the evidence behind the recommendations.',sourceBadge())+
 '<div class="research-layout"><div><section class="panel"><div class="history-select"><label for="research-select">Select card or set</label><select id="research-select">'+cards.map(x=>'<option value="'+x.id+'" '+(x.id===researchCard?'selected':'')+'>'+esc(x.name+' · '+x.code)+'</option>').join('')+'</select></div>'+priceHistory(c,researchPeriod,'research')+'</section><section class="panel section-gap"><h2>Watchlist price overview</h2><div class="table-wrap"><table><thead><tr><th>Card or set</th><th>Last ask</th><th>'+monthName(POKEWATCH_RELEASE.asOf.slice(0,7))+' median</th><th>Target</th></tr></thead><tbody>'+cards.map(x=>'<tr><td><button class="mini-name" data-card="'+x.id+'">'+image(x)+'<span>'+esc(x.name)+'</span></button></td><td class="mono">'+moneyCents(lastAsk(x)?.reported_ask_cents)+'</td><td class="mono">'+moneyCents(snapshotMedian(x))+'</td><td>'+esc(x.targetText||'Not set')+'</td></tr>').join('')+'</tbody></table></div><p class="small muted">Asks and sold medians are different records. Shipping treatment is mixed or unverified; no live listing checks.</p></section>'+archivePanel()+'</div>'+
 '<div><section class="panel"><h2>Research quality</h2><div class="quality"><div><span>Tracked series</span><span>'+counts.series+'</span></div><div><span>Recorded asks</span><span>'+counts.ask_observations+'</span></div><div><span>Reported monthly medians</span><span>'+counts.monthly_medians+'</span></div><div><span>Missing months</span><span>'+counts.monthly_gaps+'</span></div><div><span>Original sales records</span><span>Awaiting export</span></div><div><span>Verified 30 / 90-day medians</span><span>Unavailable</span></div><div><span>Muse source</span><span>'+esc(sourceState.label)+'</span></div></div><p class="small muted">Reported historical values are preserved, not independently verified sold-price comps.</p></section>'+
 '<section class="panel section-gap"><h2>Data sources</h2><div class="source-list"><div><strong>Muse tracker</strong><p>'+esc(sourceState.message)+'</p><a class="text-button" href="'+esc(POKEWATCH_RELEASE.sourceUrl)+'" target="_blank" rel="noopener">Original tracker</a></div><div><strong>eBay / PriceCharting</strong><p>Source-reported historical asks and aggregates.</p></div><div><strong>PikaQian</strong><p>Research reference; independent checks are not included.</p><a class="text-button" href="https://pikaqian.com/" target="_blank" rel="noopener">Visit source</a></div></div><details class="history-values"><summary>Release provenance</summary><p class="small muted">Baseline '+esc(POKEWATCH_BASELINE.releaseId)+'<br>Source blob <code class="hash">'+esc(POKEWATCH_BASELINE.sourceBlob)+'</code></p></details></section></div></div>'
}
function render(){document.body.dataset.page=page;renderNav();$('#main').innerHTML='<div class="source-banner" role="status"><span>'+esc(sourceState.message)+'</span><a href="../#summary">Original tracker</a></div>'+(page==='research'?research():watchlist());if($('#collection'))$('#collection').onchange=e=>{collection=e.target.value;render()};if($('#sort'))$('#sort').onchange=e=>{sort=e.target.value;render()};if($('#research-select'))$('#research-select').onchange=e=>{researchCard=e.target.value;render()}}
function navigate(p){if(!navs.some(n=>n[0]===p)){p='watchlist';try{history.replaceState(null,'','#watchlist')}catch{}}page=p;render();window.scrollTo({top:0,behavior:'instant'})}
// Listings tab (Dec 30, 2026): recorded listings from market.json
// (listings.csv via the builder), lowest first. Every row is date-labelled
// evidence from its checked date — never presented as live-verified today.
// Legacy/baseline paths carry no listings field, so they land on the honest
// empty state below; pending Sylveon Collection cards show thresholds and
// the December sold median instead of invented listings.
function listingStatusLabel(l){
  const d=fullDate(l.checkedOn);
  if(l.status==='runner-up')return 'Runner-up · recorded '+d+' — verify live before buying';
  if(l.status==='headline-only')return 'Headline only · recorded '+d+' — shipping not verified, not a delivered total';
  return 'Last recorded '+d+' — verify live before buying';
}
function listingsTab(c){
  const listings=[...(c.data.listings||[])].sort((a,b)=>a.totalCents-b.totalCents);
  if(!listings.length){
    const pending=c.data.asked.length===0,median=latestMedian(c);
    const rows=[];
    if(c.idealCents!=null&&c.maximumCents!=null){
      rows.push(['Ideal (incl. shipping, before tax)','≤ '+moneyCents(c.idealCents)]);
      rows.push(['Maximum (incl. shipping, before tax)',moneyCents(c.maximumCents)]);
    }else if(c.targetText)rows.push(['Target',c.targetText]);
    rows.push([median?medianLabel(c):'Sold median',median?moneyCents(median.reported_median_cents):'Insufficient data yet']);
    return '<h2>'+(pending?'Pending validation':'No recorded listings')+'</h2><p>'+
      (pending?'No validated qualifying listing yet — stock, condition, shipping, seller and photo still need a live check, so no listing is shown here. Approved thresholds are read-only and are never raised without approval.'
              :'No recorded listings are available from this data source. Historical asks are under History; live availability, condition, seller and exact delivered price must be checked before buying.')+
      (pending?'<p class="listing-intro">Negotiation opportunities pending: Best Offer listings (including visually appealing LP/MP binder copies, priced separately from NM medians) appear here once validated live. A rejected offer is not a reason to increase the budget.</p>':'')+
      '</p><div class="listing-pending">'+rows.map(([a,b])=>'<div class="tile-market-row"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>').join('')+'</div>';
  }
  return '<h2>Recorded listings</h2><p class="listing-intro">Lowest recorded first, raw/ungraded only. Each listing is labelled with the date it was recorded — it is not live-verified today, so verify availability, condition, seller and delivered price at the source before buying.</p><div class="listing-list">'+
  listings.map(l=>{
    const priceKind=l.status==='headline-only'?'headline price — shipping not verified':l.shippingCents==null?'recorded total — shipping split not recorded':'delivered total (incl. shipping, before tax)';
    const breakdown=(l.itemCents!=null||l.shippingCents!=null)?'<div class="listing-breakdown">'+
      [l.itemCents!=null?'Item '+moneyCents(l.itemCents):null,
       l.shippingCents!=null?'Shipping '+(l.shippingCents===0?'free':moneyCents(l.shippingCents)):null].filter(Boolean).join(' · ')+'</div>':'';
    return '<article class="listing-row"><div class="listing-main">'+
      '<div class="listing-price"><strong>'+moneyCents(l.totalCents)+'</strong><span>'+esc(priceKind)+'</span></div>'+
      '<div class="listing-meta"><span class="listing-seller">'+esc(l.seller)+'</span><span>Condition: '+esc(l.condition||'not recorded')+'</span><span class="listing-status">'+esc(listingStatusLabel(l))+'</span></div>'+
      breakdown+(l.note?'<p class="listing-note">'+esc(l.note)+'</p>':'')+'</div>'+
      (l.url?'<a class="primary-button listing-link" href="'+esc(l.url)+'" target="_blank" rel="noopener">View on eBay</a>'
            :'<span class="listing-nolink">No direct link recorded</span>')+'</article>';
  }).join('')+'</div>'+negotiationSection(listings);
}
function negotiationSection(listings){
  const opps=listings.filter(l=>l.bestOffer&&l.proposedOfferCents!=null);
  if(!opps.length)return '';
  return '<h2 class="negotiation-head">Negotiation opportunities</h2>'+
  '<p class="listing-intro">Best Offer listings with a patient opening offer, typically 10–20% below the ask and adjusted against sold evidence for the same language, printing and condition. Offer totals include recorded shipping, before tax. A rejected offer is not a reason to increase the budget — maximums are never raised without approval.</p>'+
  '<div class="listing-list">'+opps.map(l=>{
    const flag=l.offerWithinIdeal?'<span class="offer-flag within-ideal">Offer total within ideal</span>'
      :l.offerWithinMaximum?'<span class="offer-flag within-max">Offer total within maximum</span>'
      :'<span class="offer-flag above-max">Still above maximum — patient only</span>';
    const meta=[esc(l.seller),
      l.sellerReputation?'Seller: '+esc(l.sellerReputation):null,
      'Condition: '+esc(l.conditionTier&&l.conditionTier!=='not recorded'?l.conditionTier:(l.condition||'not recorded')),
      l.binderNote?esc(l.binderNote):null,
      l.damageFlags?'Damage: '+esc(l.damageFlags):null,
      esc(listingStatusLabel(l))].filter(Boolean).join(' · ');
    return '<article class="listing-row negotiation-row"><div class="listing-main">'+
      '<div class="listing-price"><strong>Offer '+moneyCents(l.proposedOfferCents)+'</strong><span>'+l.offerDiscountPct+'% below ask '+moneyCents(l.totalCents)+'</span></div>'+
      '<div class="listing-breakdown">Shipping '+(l.shippingCents===0?'free':moneyCents(l.shippingCents))+' · Estimated total before tax '+moneyCents(l.offerTotalCents)+'</div>'+
      '<div class="listing-meta"><span>'+meta+'</span></div>'+flag+'</div>'+
      (l.url?'<a class="primary-button listing-link" href="'+esc(l.url)+'" target="_blank" rel="noopener">View on eBay</a>'
            :'<span class="listing-nolink">No direct link recorded</span>')+'</article>';
  }).join('')+'</div>';
}
function detailBody(){
 const c=activeCard,target=c.targetText||'Not set',printing=c.language;
 let body=detailTab==='overview'?'<h2>'+esc(c.status)+'</h2><p>'+esc(c.comment)+'</p><div class="overview-evidence"><div class="tile-market-row"><span>'+medianLabel(c)+'</span><b>'+moneyCents(latestMedian(c)?.reported_median_cents)+'</b></div><div class="tile-market-row"><span>Since previous listing check</span><b>'+changeLabel(c.data.changeSincePrevious)+'</b></div><button class="text-button" data-tab="history">View full price history</button></div>':
 detailTab==='listings'?listingsTab(c):
 detailTab==='history'?priceHistory(c,detailPeriod,'detail')+'<div class="notice">Original transaction-level sales await export from Muse. Verified 30/90-day medians are unavailable.</div>':
 '<div class="table-wrap"><table><tbody>'+[['Target printing',c.code],['Language',printing],['Condition wanted','Raw Near Mint'],['Artwork displayed',c.art],['Target',target],['Snapshot date',sourceDate()],['Reference basis','Historical asks and reported monthly medians'],['Identity status','Source-mapped; confirm printing before buying'],['Components',c.data.components.map(p=>p.name+' '+p.card_number+' × '+p.quantity).join('; ')],['Owned quantity','Unknown — inventory not imported']].map(([a,b])=>'<tr><td>'+esc(a)+'</td><td>'+esc(b)+'</td></tr>').join('')+'</tbody></table></div>';
 $('#dialog-content').innerHTML='<div class="dialog-head"><h2>Card details</h2><button class="icon-button" data-close aria-label="Close card details">×</button></div><div class="detail-body"><div class="detail-top"><div><div class="art-area" style="--card-bg:'+c.bg+'">'+image(c)+'</div><div class="art-caption">'+esc(c.art)+'</div></div><div><div class="eyebrow">'+esc(c.groups.join(' \u00b7 '))+'</div><h1>'+esc(c.name)+'</h1><p class="card-meta">'+esc(c.code+' · '+printing)+'</p><div class="price-grid"><div class="target"><span>Target</span><strong>'+esc(target)+'</strong></div><div><span>Last recorded ask</span><strong>'+moneyCents(lastAsk(c)?.reported_ask_cents)+'</strong></div></div><span class="status '+c.statusClass+'">'+esc(c.status)+'</span></div></div><div class="detail-tabs" aria-label="Card detail sections">'+[['overview','Overview'],['listings','Listings'],['history','History'],['details','Details']].map(([id,n])=>'<button data-tab="'+id+'" class="'+(detailTab===id?'active':'')+'" aria-pressed="'+(detailTab===id)+'">'+n+'</button>').join('')+'</div><div class="detail-content">'+body+'</div></div>'
}
function openCard(id){activeCard=card(id);if(!activeCard)return;if($('#search-dialog').open)$('#search-dialog').close();detailTab='overview';detailPeriod='year';detailBody();if(!$('#detail-dialog').open)$('#detail-dialog').showModal()}
function search(){const q=$('#search-input').value.toLowerCase().trim();const list=cards.filter(c=>(c.name+' '+c.code+' '+c.groups.join(' ')).toLowerCase().includes(q));$('#search-results').innerHTML=list.length?list.map(c=>'<button class="search-result" data-card="'+c.id+'">'+image(c)+'<div><strong>'+c.name+'</strong><small>'+c.code+' · '+c.groups.join(' · ')+'</small></div></button>').join(''):'<p class="small muted">No matching tracked entries.</p>'}
function openSearch(){$('#search-dialog').showModal();$('#search-input').value='';search();$('#search-input').focus()}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;let d=b.dataset;if(d.page){if(location.hash==='#'+d.page)navigate(d.page);else location.hash=d.page}if(d.card)openCard(d.card);if(d.filter){watchFilter=d.filter;render()}if(d.research){researchCard=d.research;render()}if(d.tab){detailTab=d.tab;detailBody()}if(d.period){if(d.historyScope==='detail'){detailPeriod=d.period;detailBody()}else{researchPeriod=d.period;render()}}if('close' in d)b.closest('dialog')?.close()});
window.addEventListener('hashchange',()=>navigate(location.hash.slice(1)));
$('#search-icon').innerHTML=icon('search');$('#about-button').innerHTML=icon('info');$('#search-toggle').onclick=openSearch;$('#search-input').oninput=search;document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!$('#search-dialog').open)openSearch()}});$('#about-button').onclick=()=>{activeCard=null;$('#dialog-content').innerHTML='<div class="dialog-head"><h2>About Pokewatch</h2><button class="icon-button" data-close aria-label="Close">×</button></div><div class="detail-body"><h2>Pokewatch V3</h2><p class="muted" style="margin-top:12px">A personal collection companion with historical price checks and monthly sold medians reported by the Muse tracker. Reference artwork may depict another language printing.</p><p class="muted" style="margin-top:12px">The original tracker remains the source of truth. Pokewatch reads it on page load and uses the preserved historical baseline if the reader cannot safely interpret it. Preferences stay in your browser. No new automation or live listing checks.</p><a class="primary-button" style="margin-top:18px" href="../#summary">Open original tracker</a></div>';$('#detail-dialog').showModal()};
$$('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})});navigate(location.hash.slice(1)||'watchlist');

loadMuseSource(POKEWATCH_BASELINE).then(result=>{
  POKEWATCH_RELEASE=result.release;sourceState=result.state;
  const id=activeCard?.id;cards=buildCards();render();
  if($('#detail-dialog').open&&id){activeCard=card(id);detailBody()}
  if($('#search-dialog').open)search();
});

/* v18 Jan 1, 2027: hamburger menu in top nav (bottom tab bar removed),
   top nav scrolls with page, floating back-to-top button. */
(function(){
  const btn=$('#menu-button'),menu=$('#top-menu');
  function setMenu(open){if(!btn||!menu)return;menu.hidden=!open;btn.setAttribute('aria-expanded',String(open));btn.setAttribute('aria-label',open?'Close menu':'Open menu')}
  if(btn&&menu){
    btn.addEventListener('click',e=>{e.stopPropagation();setMenu(menu.hidden)});
    menu.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
    document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&e.target!==btn)setMenu(false)});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setMenu(false);btn.focus()}});
  }
  const top=document.createElement('button');
  top.type='button';top.id='back-to-top';top.className='back-to-top';
  top.setAttribute('aria-label','Back to top');
  top.innerHTML='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  top.addEventListener('click',()=>{
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({top:0,behavior:reduce?'auto':'smooth'});
  });
  document.body.appendChild(top);
  let ticking=false;
  function onScroll(){top.classList.toggle('visible',window.scrollY>600);ticking=false}
  window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(onScroll)}},{passive:true});
  onScroll();
})();
