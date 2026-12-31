// Read-only view helpers. Preserve cents, exact ISO dates and null gaps from the imported release.
const histFor=c=>c.data;
const dated=s=>new Date((s.length===7?s+'-01':s)+'T12:00:00Z');
const shortDate=s=>dated(s).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const fullDate=s=>dated(s).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const monthName=s=>dated(s).toLocaleDateString('en-US',{month:'short',timeZone:'UTC'});
const monthYear=s=>dated(s).toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
const sourceDate=()=>fullDate(POKEWATCH_RELEASE.asOf);
const latestMedian=c=>histFor(c).months.filter(p=>p.reported_median_cents!==null).at(-1)||null;
const snapshotMedian=c=>histFor(c).months.find(p=>p.period===POKEWATCH_RELEASE.asOf.slice(0,7))?.reported_median_cents??null;
const lastAsk=c=>histFor(c).asked.at(-1)||null;
const medianLabel=c=>latestMedian(c)?monthYear(latestMedian(c).period)+' sold median':'Sold median';
const moneyCents=(c,missing='—')=>c==null?missing:'$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2});
const changeLabel=d=>{if(!d||d.cents==null||d.percent==null)return'Unavailable';const sign=n=>n>0?'+':n<0?'−':'';return sign(d.cents)+moneyCents(Math.abs(d.cents))+' ('+sign(d.percent)+Math.abs(d.percent).toFixed(1)+'%)'};
function historySummary(c){
  const h=histFor(c),last=h.asked.at(-1),prev=h.asked.at(-2),first=h.asked[0],median=latestMedian(c);
  return '<div class="history-summary"><div><span>Last recorded ask</span><strong>'+moneyCents(last?.reported_ask_cents)+'</strong><small>'+(last?fullDate(last.observed_on):'No recorded ask')+' · shipping not reverified</small></div><div><span>'+medianLabel(c)+'</span><strong>'+moneyCents(median?.reported_median_cents)+'</strong><small>Reported, mixed / unknown basis</small></div><div><span>Since previous check</span><strong class="change-metric">'+changeLabel(h.changeSincePrevious)+'</strong><small>'+(prev&&last?shortDate(prev.observed_on)+' → '+shortDate(last.observed_on):'No previous check')+'</small></div><div><span>Since first check</span><strong class="change-metric">'+changeLabel(h.changeSinceFirst)+'</strong><small>'+(first&&last?shortDate(first.observed_on)+' → '+shortDate(last.observed_on):'No recorded check')+'</small></div></div>'
}
function tileMarket(c){
  return '<div class="tile-market"><div class="price-grid"><div class="target"><span>Target</span><strong>'+esc(c.targetText?c.targetText.split(' — ')[0]:'Not set')+'</strong></div><div><span>Last ask</span><strong>'+moneyCents(lastAsk(c)?.reported_ask_cents)+'</strong></div></div><div class="tile-market-row"><span>'+medianLabel(c)+'</span><b>'+moneyCents(latestMedian(c)?.reported_median_cents)+'</b></div><div class="tile-market-row"><span>Since previous check</span><b>'+changeLabel(c.data.changeSincePrevious)+'</b></div></div>'
}
function niceTicks(values){
  const min=Math.min(...values),max=Math.max(...values),span=Math.max(max-min,max*.08,100),raw=span/4,order=10**Math.floor(Math.log10(raw)),step=Math.max(1,([1,2,2.5,5,10].find(v=>v*order>=raw)||10)*order);
  let lo=Math.max(0,Math.floor((min-span*.08)/step)*step),hi=Math.ceil((max+span*.08)/step)*step;if(hi<=lo)hi=lo+step;
  const ticks=[];for(let v=lo;v<=hi+step*.001;v+=step)ticks.push(Math.round(v));return{lo,hi,ticks}
}
function selectedPoints(c,kind,period){
  const h=histFor(c),asOf=dated(POKEWATCH_RELEASE.asOf),year=period==='year'?asOf.getUTCFullYear():/^year-\d{4}$/.test(period)?Number(period.slice(5)):null,cut=period==='all'?-Infinity:year?Date.UTC(year,0,1):Date.UTC(asOf.getUTCFullYear(),asOf.getUTCMonth()-(period==='6m'?5:2),1),end=year?Math.min(asOf.getTime(),Date.UTC(year+1,0,1)-1):asOf.getTime();
  if(kind==='median'){
    // Union of sold-median months and market-estimate months (UltraBall
    // month-end, Sylveon 19-27) so Dec 2025 estimates show under All;
    // each series keeps its own nulls - gaps are never bridged and
    // estimates are never merged into sold medians.
    const est=new Map((h.estimateMonthly||[]).map(e=>[e.period,e.estimateCents]));
    const med=new Map(h.months.map(p=>[p.period,p.reported_median_cents]));
    const periods=[...new Set([...med.keys(),...est.keys()])].sort();
    return periods.map(per=>({date:per,label:monthName(per)+(per.slice(0,4)!==String(asOf.getUTCFullYear())?' \u2019'+per.slice(2,4):''),value:med.has(per)?med.get(per):null,estimate:est.has(per)?est.get(per):null,x:dated(per).getTime()})).filter(p=>p.x>=cut&&p.x<=end)
  }
  return h.asked.map(p=>({date:p.observed_on,label:shortDate(p.observed_on),value:p.reported_ask_cents,x:dated(p.observed_on).getTime()})).filter(p=>p.x>=cut&&p.x<=end)
}
function historyChart(c,kind,period){
  const isMonthly=kind==='median',all=selectedPoints(c,kind,period),valid=all.filter(p=>p.value!==null||p.estimate!=null);
  if(!valid.length)return '<p class="small muted">No recorded observations in this range.</p>';
  const values=valid.flatMap(p=>[p.value,p.estimate].filter(v=>v!=null)),minX=all[0].x,maxX=all.at(-1).x;
  const {lo,hi,ticks}=niceTicks(values),L=60,R=545,T=19,B=182,x=p=>minX===maxX?(L+R)/2:L+(p.x-minX)/(maxX-minX)*(R-L),y=v=>B-(v-lo)/(hi-lo)*(B-T);
  const color=isMonthly?'#65806a':'#7c91a4';let markup=ticks.map(v=>'<line x1="'+L+'" x2="'+R+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#e5e4da"/><text x="'+(L-7)+'" y="'+(y(v)+4)+'" text-anchor="end" font-size="12" fill="#6d776d">'+moneyCents(v)+'</text>').join('');
  if(isMonthly){
    // Market estimate (UltraBall month-end): dashed muted line under the
    // sold-median line; missing months break the line (gaps).
    let erun=[];const eflush=()=>{if(erun.length>1)markup+='<polyline fill="none" stroke="#b08d57" stroke-width="2" stroke-dasharray="2 3" stroke-linecap="round" stroke-linejoin="round" points="'+erun.map(p=>x(p)+','+y(p.estimate)).join(' ')+'"/>';erun=[]};
    all.forEach(p=>{if(p.estimate==null)eflush();else erun.push(p)});eflush();
    all.forEach(p=>{if(p.estimate!=null)markup+='<circle data-estimate-date="'+p.date+'" data-estimate-cents="'+p.estimate+'" cx="'+x(p)+'" cy="'+y(p.estimate)+'" r="3" fill="#fffdf8" stroke="#b08d57" stroke-width="1.6"><title>'+esc(monthYear(p.date)+' market estimate (UltraBall month-end): '+moneyCents(p.estimate))+'</title></circle>'});
  }
  let run=[];const flush=()=>{if(run.length>1)markup+='<polyline fill="none" stroke="'+color+'" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="'+run.map(p=>x(p)+','+y(p.value)).join(' ')+'"/>';run=[]};
  all.forEach(p=>{if(p.value===null)flush();else run.push(p)});flush();
  all.forEach((p,i)=>{
    if(p.value!==null)markup+='<circle data-observation-date="'+p.date+'" data-reported-cents="'+p.value+'" cx="'+x(p)+'" cy="'+y(p.value)+'" r="'+(isMonthly?'4':'3')+'" fill="'+color+'" stroke="#fffdf8" stroke-width="1.3"><title>'+esc((isMonthly?monthYear(p.date)+' sold median':p.label)+': '+moneyCents(p.value))+'</title></circle>';
    const step=isMonthly?1:Math.max(1,Math.ceil((all.length-1)/4));
    if(i%step===0||i===all.length-1){if(!isMonthly&&i!==all.length-1&&all.length-1-i<step*.65)return;markup+='<text x="'+x(p)+'" y="205" text-anchor="'+(i===0?'start':i===all.length-1?'end':'middle')+'" font-size="11" fill="#6d776d">'+esc(p.label)+'</text>'}
  });
  return '<div class="history-chart-scroll"><svg class="chart history-chart" viewBox="0 0 565 220" role="img" aria-label="'+esc(c.name+' '+(isMonthly?'reported monthly sold medians and UltraBall month-end market estimates as separate series; gaps are missing values':'historical asking-price checks'))+'">'+markup+'</svg></div>'
}
function historyValues(c,kind,period){
  const rows=selectedPoints(c,kind,period);
  if(kind==='median'){
    const hasEst=rows.some(p=>p.estimate!=null);
    return '<details class="history-values"><summary>View recorded values ('+rows.length+')</summary><div class="table-wrap"><table><thead><tr><th>Month</th><th>Sold median (actual)</th>'+(hasEst?'<th>Market estimate (UltraBall)</th>':'')+'</tr></thead><tbody>'+rows.map(p=>'<tr><td>'+esc(monthYear(p.date))+'</td><td class="mono">'+(p.value===null?'No data':moneyCents(p.value))+'</td>'+(hasEst?'<td class="mono">'+(p.estimate==null?'No data':moneyCents(p.estimate))+'</td>':'')+'</tr>').join('')+'</tbody></table></div></details>'
  }
  return '<details class="history-values"><summary>View recorded values ('+rows.length+')</summary><div class="table-wrap"><table><thead><tr><th>Check date</th><th>Reported ask</th></tr></thead><tbody>'+rows.map(p=>'<tr><td>'+esc(fullDate(p.date))+'</td><td class="mono">'+(p.value===null?'No data':moneyCents(p.value))+'</td></tr>').join('')+'</tbody></table></div></details>'
}
function priceHistory(c,period,scope){
  return '<div class="price-history"><div class="history-title"><div><h2>Price history</h2><p class="small muted">Muse snapshot · '+sourceDate()+'</p></div><div class="filters history-filters" aria-label="History time range">'+[['3m','3M'],['6m','6M'],...(POKEWATCH_RELEASE.asOf.startsWith('2026')?[]:[['year-2026','2026']]),['year',POKEWATCH_RELEASE.asOf.slice(0,4)],['all','All']].map(([id,n])=>'<button class="filter '+(period===id?'active':'')+'" data-period="'+id+'" data-history-scope="'+scope+'" aria-pressed="'+(period===id)+'">'+n+'</button>').join('')+'</div></div>'+historySummary(c)+'<div class="history-block"><div class="history-block-head"><h3>Monthly sold median (actual)</h3><span class="chart-key sold">Sold median</span>'+((histFor(c).estimateMonthly||[]).length?'<span class="chart-key estimate">Market estimate (UltraBall month-end)</span>':'')+'</div>'+historyChart(c,'median',period)+'<p class="small muted">Missing months are gaps. Dashed line = UltraBall month-end market estimate (condition-levelled, not verified sales), plotted separately and never combined with sold medians; sold medians stay blank where dated sales are insufficient.</p>'+historyValues(c,'median',period)+'</div><div class="history-block"><div class="history-block-head"><h3>Lowest verified asking price</h3><span class="chart-key ask">Historical verified asks</span></div>'+historyChart(c,'ask',period)+'<p class="small muted">Dated checks at varying intervals; shipping basis is not reverified. Not completed sales or live purchase opportunities.</p>'+historyValues(c,'ask',period)+'</div></div>'
}
