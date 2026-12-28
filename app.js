import {DAYS,minutes,formatTime,inspect} from './model.js';
const $=id=>document.getElementById(id);
const key='roster-room-v1';const colors=['#2344a5','#116a66','#935229','#742e8c','#245a83','#8a4259','#4d662f'];
const uuid=()=>crypto.randomUUID();
function localDate(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function monday(value){const d=value?new Date(value+'T12:00:00'):new Date();if(Number.isNaN(d.getTime()))return monday();d.setDate(d.getDate()-(d.getDay()+6)%7);return localDate(d)}
function defaultState(){return {week:monday(),settings:{open:'09:00',close:'17:00',minStaff:1,maxHours:40,minRest:10,days:[true,true,true,true,true,false,false]},workers:[],shifts:[]}}
function sample(){let s=defaultState();s.workers=['Alex','Jamie','Taylor'].map((name,i)=>({id:uuid(),name,color:colors[i]}));for(let i=0;i<5;i++){s.shifts.push({id:uuid(),worker:s.workers[i%3].id,day:i,start:'09:00',end:'13:00',role:'Opening'},{id:uuid(),worker:s.workers[(i+1)%3].id,day:i,start:'13:00',end:'17:00',role:'Closing'});}return s}
let state;
try{state=JSON.parse(localStorage.getItem(key)||'null');if(!state||!Array.isArray(state.workers)||!Array.isArray(state.shifts)||!state.settings||!Array.isArray(state.settings.days))state=defaultState();inspect(state)}catch{state=defaultState()}
let editing=null;
function persist(){try{localStorage.setItem(key,JSON.stringify(state));$('storage').textContent='Changes saved locally on this device.'}catch{$('storage').textContent='Storage unavailable. Export before closing.'}}
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function button(text,fn,cls='remove-btn'){const b=node('button',text,cls);b.type='button';b.addEventListener('click',fn);return b}
for(let i=0;i<DAYS.length;i++){const l=document.createElement('label'),c=document.createElement('input');l.className='rr-check';c.type='checkbox';c.id='day-open-'+i;c.setAttribute('aria-label',DAYS[i]+' open');const mark=node('span',undefined,'rr-checkbox-mark');mark.setAttribute('aria-hidden','true');l.append(c,mark,node('span',DAYS[i].slice(0,3)));$('dayChecks').append(l);const o=node('option',DAYS[i]);o.value=i;$('day').append(o)}
function populate(){ $('week').value=state.week;for(const id of ['open','close','minStaff','maxHours','minRest'])$(id).value=state.settings[id];for(let i=0;i<7;i++)$('day-open-'+i).checked=!!state.settings.days[i];}
function team(){const prior=$('worker').value;const ul=$('workers');ul.replaceChildren();$('worker').replaceChildren();
 if(!state.workers.length){ul.append(node('li','Add a team member to get started.'));$('submitShift').disabled=true;return}
 $('submitShift').disabled=false;
 for(let w of state.workers){const li=node('li'),a=node('span',w.name.slice(0,2).toUpperCase(),'avatar');a.style.background=w.color;const n=node('span',w.name,'worker-name');const hours=node('small','', 'person-hours');hours.dataset.worker=w.id;
 const b=button('Remove',()=>{if(state.shifts.some(s=>s.worker===w.id)&&!confirm('Remove '+w.name+' and their assigned shifts?'))return;state.workers=state.workers.filter(x=>x.id!==w.id);state.shifts=state.shifts.filter(x=>x.worker!==w.id);cancelEdit();persist();render()});b.setAttribute('aria-label','Remove '+w.name);li.append(a,n,hours,b);ul.append(li);const o=node('option',w.name);o.value=w.id;$('worker').append(o)}
 if(state.workers.some(w=>w.id===prior))$('worker').value=prior;
}
function readSettings(){return {open:$('open').value,close:$('close').value,minStaff:Number($('minStaff').value),maxHours:Number($('maxHours').value),minRest:Number($('minRest').value),days:DAYS.map((_,i)=>$('day-open-'+i).checked)}}
function render(){
 team(); let r;try{r=inspect(state)}catch(e){$('settingsError').textContent=e.message;return}
 const d=new Date(state.week+'T12:00:00'),end=new Date(d);end.setDate(end.getDate()+6);
 const format=x=>x.toLocaleDateString('en-GB',{day:'numeric',month:'short'});$('weekLabel').textContent=format(d)+' – '+format(end);
 $('rosterTitle').textContent='Week of '+format(d);$('peopleCount').textContent=state.workers.length;$('hours').textContent=r.totalHours.toFixed(1)+'h';$('gaps').textContent=r.uncoveredHours.toFixed(1)+'h';$('warningCount').textContent=r.warnings.length;
 $('gaps').style.color=r.uncoveredHours>0?'#a33623':'#245e52';$('warningCount').style.color=r.warnings.length?'#a33623':'#245e52';
 for(const e of document.querySelectorAll('.person-hours'))e.textContent=(r.totals[e.dataset.worker]??0).toFixed(1)+'h';
 const board=$('board');board.replaceChildren();
 for(let i=0;i<7;i++){const day=node('article',undefined,'day'),date=new Date(d);date.setDate(date.getDate()+i);day.dataset.closed=String(!state.settings.days[i]);const title=node('header',undefined,'day-head');title.append(node('strong',DAYS[i]),node('span',format(date),'calendar-date'));
 const gaps=r.daily[i].gaps;
 title.append(node('small',!state.settings.days[i]?'Closed':gaps.length?gaps.length+' gap'+(gaps.length===1?'':'s'):'Covered',!state.settings.days[i]?'day-status':gaps.length?'day-status day-gap':'day-status day-ok'));day.append(title);
 const body=node('div',undefined,'day-body');
 for(const s of r.daily[i].shifts){const w=state.workers.find(w=>w.id===s.worker),card=node('article',undefined,'shift-card');card.style.setProperty('--person',w.color);card.dataset.warning=String(r.warnings.some(w=>w.ids.includes(s.id)));
 card.append(node('b',w.name),node('small',s.start+' – '+s.end,'times'));if(s.role)card.append(node('small',s.role));const actions=node('div',undefined,'shift-actions');const edit=button('Edit',()=>{editing=s.id;$('worker').value=s.worker;$('day').value=s.day;$('start').value=s.start;$('end').value=s.end;$('role').value=s.role;$('submitShift').textContent='Update shift';$('cancelEdit').hidden=false;$('worker').focus()},'edit-btn');edit.setAttribute('aria-label','Edit '+w.name+' '+DAYS[i]+' '+s.start);const del=button('Delete',()=>{state.shifts=state.shifts.filter(x=>x.id!==s.id);if(editing===s.id)cancelEdit();persist();render()});del.setAttribute('aria-label','Delete '+w.name+' '+DAYS[i]+' '+s.start);actions.append(edit,del);card.append(actions);body.append(card)
 }
 if(!r.daily[i].shifts.length)body.append(node('p','No shifts','empty-day'));
 body.append(button('+ Add shift',()=>{cancelEdit();$('day').value=i;if(state.workers.length)$('worker').focus();else $('workerName').focus()},'add-day'));day.append(body);board.append(day);
 }
 const review=$('reviewMessages');review.replaceChildren();
 const groups=[['Understaffed periods',r.gaps.map(g=>DAYS[g.day]+' '+formatTime(g.from)+'–'+formatTime(g.to)+': '+g.active+'/'+g.required+' people')],['Schedule warnings',r.warnings.map(w=>w.text)]];
 for(const [name,items] of groups){if(!items.length)continue;const group=node('div',undefined,'review-group');group.append(node('strong',name));const ul=node('ul');for(const t of items)ul.append(node('li',t));group.append(ul);review.append(group)}
 if(!r.gaps.length&&!r.warnings.length){const e=node('div',undefined,'review-group clear');e.append(node('strong','No coverage gaps or schedule conflicts under your chosen limits.'));review.append(e)}
}
function cancelEdit(){editing=null;$('submitShift').textContent='Add shift +';$('cancelEdit').hidden=true;$('shiftError').textContent='';$('role').value=''}
$('settingsForm').addEventListener('input',()=>{const settings=readSettings();try{if(!$('settingsForm').checkValidity())throw new Error('Check numeric bounds and opening hours.');inspect({...state,settings});state.settings=settings;$('settingsError').textContent='';persist();render()}catch(e){$('settingsError').textContent=e.message}});
$('settingsForm').addEventListener('submit',e=>e.preventDefault());
$('week').addEventListener('change',()=>{state.week=monday($('week').value);$('week').value=state.week;persist();render()});
$('workerForm').addEventListener('submit',e=>{e.preventDefault();const name=$('workerName').value.trim();if(!name)return;if(state.workers.some(w=>w.name.toLowerCase()===name.toLowerCase())){$('workerName').setCustomValidity('A team member already uses this nickname.');$('workerName').reportValidity();return}state.workers.push({id:uuid(),name,color:colors[state.workers.length%colors.length]});$('workerName').value='';persist();render()});
$('workerName').addEventListener('input',()=>{$('workerName').setCustomValidity('')});
$('shiftForm').addEventListener('submit',e=>{e.preventDefault();let [start,end]=[$('start').value,$('end').value];if(minutes(start)>=minutes(end)||!Number.isFinite(minutes(start))||!Number.isFinite(minutes(end))){$('shiftError').textContent='End must be later than start. Use same-day shifts.';return}
let s={id:editing||uuid(),worker:$('worker').value,day:Number($('day').value),start,end,role:$('role').value.trim()};if(!state.workers.some(w=>w.id===s.worker))return;if(editing)state.shifts=state.shifts.map(x=>x.id===editing?s:x);else state.shifts.push(s);cancelEdit();persist();render()});
$('cancelEdit').addEventListener('click',cancelEdit);
$('example').addEventListener('click',()=>{if((state.shifts.length||state.workers.length)&&!confirm('Replace your current team and shifts with the sample week?'))return;state=sample();cancelEdit();populate();persist();render()});
$('clear').addEventListener('click',()=>{if(state.shifts.length&&!confirm('Remove all shifts for this week?'))return;state.shifts=[];cancelEdit();persist();render()});
$('print').addEventListener('click',()=>window.print());
function csvCell(v){let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
$('export').addEventListener('click',()=>{const rows=[['Week of','Day','Date','Team member','Start','End','Scheduled hours','Role']];for(const s of [...state.shifts].sort((a,b)=>a.day-b.day||minutes(a.start)-minutes(b.start))){const date=new Date(state.week+'T12:00:00');date.setDate(date.getDate()+s.day);rows.push([state.week,DAYS[s.day],localDate(date),state.workers.find(w=>w.id===s.worker)?.name,s.start,s.end,((minutes(s.end)-minutes(s.start))/60).toFixed(2),s.role])}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='roster-'+state.week+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)});
populate();render();
