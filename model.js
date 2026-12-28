export const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export function minutes(value){
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return NaN;
  const [h,m]=value.split(':').map(Number);return h*60+m;
}
export function formatTime(m){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
export function inspect({workers,shifts,settings}) {
  const {open,close,minStaff,maxHours,minRest,days}=settings;
  const a=minutes(open),b=minutes(close);
  if(!Number.isFinite(a)||!Number.isFinite(b)||a>=b||!Number.isInteger(minStaff)||minStaff<1||minStaff>100||!Number.isFinite(maxHours)||maxHours<=0||!Number.isFinite(minRest)||minRest<0)throw new RangeError('Opening must precede closing and staffing limits must be valid.');
  const warnings=[], gaps=[], totals={}, daily=DAYS.map(()=>({shifts:[],gaps:[]}));
  const byPerson={};for(const w of workers){totals[w.id]=0;byPerson[w.id]=[]}
  for(const s of shifts){
    const start=minutes(s.start),end=minutes(s.end);
    if(!Object.hasOwn(totals,s.worker)||!Number.isInteger(s.day)||s.day<0||s.day>6||!Number.isFinite(start)||!Number.isFinite(end)||end<=start){warnings.push({kind:'invalid',text:'Invalid shift ignored.',ids:[s.id]});continue}
    const intervals={...s,startM:start,endM:end,startAbs:s.day*1440+start,endAbs:s.day*1440+end};daily[s.day].shifts.push(intervals);byPerson[s.worker].push(intervals);totals[s.worker]+=(end-start)/60;
    if(!days[s.day]||start<a||end>b)warnings.push({kind:'outside',text:DAYS[s.day]+' shift is outside planned opening hours.',ids:[s.id]});
  }
  for(const w of workers){
    const list=byPerson[w.id].sort((x,y)=>x.startAbs-y.startAbs);
    if(totals[w.id]>maxHours)warnings.push({kind:'hours',text:w.name+' exceeds the weekly limit ('+totals[w.id].toFixed(1)+' h).',ids:list.map(s=>s.id)});
    for(let i=0;i<list.length;i++){for(let j=i+1;j<list.length;j++){
      const x=list[i], y=list[j]; if(y.startAbs>=x.endAbs)break;
      warnings.push({kind:'collision',text:w.name+' has overlapping shifts on '+DAYS[x.day]+'.',ids:[x.id,y.id]});
    }}
    // Compare each day's last ending shift and next day's first starting shift.
    let previous=null;
    for(let d=0;d<7;d++){const onDay=list.filter(s=>s.day===d);if(!onDay.length)continue;const first=onDay[0],last=onDay.reduce((best,s)=>s.endAbs>best.endAbs?s:best,onDay[0]);
      if(previous && (first.startAbs-previous.endAbs)/60<minRest)warnings.push({kind:'rest',text:w.name+' has less than '+minRest+' hours between '+DAYS[previous.day]+' and '+DAYS[d]+'.',ids:[previous.id,first.id]});
      previous=last;
    }
  }
  for(let d=0;d<7;d++){
    daily[d].shifts.sort((x,y)=>x.startM-y.startM||x.endM-y.endM);
    if(!days[d])continue;
    const ranges=[a,b,...daily[d].shifts.flatMap(s=>[Math.max(a,s.startM),Math.min(b,s.endM)]).filter(x=>x>a&&x<b)];
    const points=[...new Set(ranges)].sort((x,y)=>x-y);
    for(let i=0;i<points.length-1;i++){
      const from=points[i],to=points[i+1],active=new Set(daily[d].shifts.filter(s=>s.startM<=from&&s.endM>=to).map(s=>s.worker)).size;
      if(active<minStaff){const prev=daily[d].gaps.at(-1);if(prev&&prev.to===from&&prev.active===active)prev.to=to;else daily[d].gaps.push({day:d,from,to,active,required:minStaff})}
    }
    gaps.push(...daily[d].gaps);
  }
  return {daily,gaps,warnings,totals,totalHours:Object.values(totals).reduce((sum,n)=>sum+n,0),uncoveredHours:gaps.reduce((sum,g)=>sum+(g.to-g.from)/60,0)};
}
