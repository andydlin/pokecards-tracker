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
  requireMuse(data&&typeof data==='object'&&!Array.isArray(data)&&Object.keys(data).length===keys.length&&keys.every(k=>Object.hasOwn(data,k)),'tracked series changed');
  const out=JSON.parse(JSON.stringify(baseline));out.asOf=asOf;out.status='muse_source_reported';
  const medianYears=new Set();
  for(const k of keys){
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
async function loadMuseSource(baseline){
  try{
    const response=await fetch('../index.html',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw new Error('Source unavailable');
    const release=parseMuseSnapshot(await response.text(),baseline);
    return {release,state:{label:'Muse source',message:'Muse’s published check: '+release.asOf+' · Reported price history, not verified live listings.'}};
  }catch(error){
    console.warn('Pokewatch: using preserved baseline',error?.message);
    return {release:baseline,state:{label:'Archived baseline',message:'Showing preserved '+baseline.asOf+' history. Muse’s latest page is unavailable or its format needs review; see the original tracker.'}};
  }
}
