import{routes,createState,request,processEvent}from './engine.mjs';
const $=id=>document.getElementById(id);let state=createState(),last=null;
for(const [i,r] of routes.entries()){const opt=document.createElement('option');opt.value=i;opt.textContent=r.method+' '+r.path;$('route').append(opt);}
const route=()=>routes[Number($('route').value)];
function policy(){$('policy').textContent=route().access+' · '+route().service+' service'+(route().cache?' · fixture cache enabled':'');}
function cell(tr,value,cls){const c=document.createElement('td');c.textContent=value;if(cls)c.className=cls;tr.append(c)}
function empty(body,cols,msg){const row=document.createElement('tr');const c=document.createElement('td');c.colSpan=cols;c.className='empty';c.textContent=msg;row.append(c);body.append(row)}
function render(){
 $('requests').textContent=state.history.length;$('success').textContent=state.history.filter(r=>r.status<400).length;$('failed').textContent=state.history.filter(r=>r.status>=400).length;$('hits').textContent=state.history.filter(r=>r.cache==='HIT').length;
 for(const service of ['User','Product']){let b=state.breaker[service];$(service.toLowerCase()+'-state').textContent=(state.health[service]?'Available':'Unavailable')+' · '+(b.until>state.tick?'OPEN':b.until?'HALF-OPEN READY':'CLOSED');}
 $('response-status').textContent=last?last.status+' · '+last.id:'No request yet';$('payload').textContent=last?JSON.stringify(last.payload,null,2):'—';$('flow').lastElementChild.textContent=last?.target||'Service';
 $('trace').replaceChildren(...(last?.trace||['Send a request to inspect its path.']).map(t=>Object.assign(document.createElement('li'),{textContent:t})));
 const filter=$('status-filter').value;const rows=state.history.filter(r=>filter==='all'||filter==='ok'&&r.status<400||filter==='error'&&r.status>=400);
 $('history').replaceChildren();if(!rows.length)empty($('history'),5,'No matching requests.');for(const r of rows){const tr=document.createElement('tr');cell(tr,r.id);cell(tr,r.method+' '+r.path);cell(tr,r.identity);cell(tr,r.status,'status'+(r.status>=400?' error':''));cell(tr,r.cache);$('history').append(tr);}
 $('event-rows').replaceChildren();if(!state.events.length)empty($('event-rows'),4,'No events queued.');for(const e of state.events){const tr=document.createElement('tr');for(const v of [e.id,e.type,e.attempt,e.status])cell(tr,v);$('event-rows').append(tr);}
 const pending=state.events.some(x=>['Queued','Retry queued'].includes(x.status));$('ack').disabled=!pending;$('nack').disabled=!pending;
}
$('route').onchange=policy;$('send').onclick=()=>{last=request(state,{...route(),identity:$('identity').value});render()};
$('user').onchange=()=>{state.health.User=$('user').checked;render()};$('product').onchange=()=>{state.health.Product=$('product').checked;render()};
$('clear-cache').onclick=()=>{state.cache.clear();$('response-status').textContent='Fixture cache cleared';render();$('response-status').textContent='Fixture cache cleared'};
$('reset').onclick=()=>{state=createState();last=null;$('user').checked=true;$('product').checked=true;render()};$('status-filter').onchange=render;$('ack').onclick=()=>{processEvent(state,true);render()};$('nack').onclick=()=>{processEvent(state,false);render()};
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{for(const item of document.querySelectorAll('[data-view]'))item.removeAttribute('aria-current');b.setAttribute('aria-current','page');for(const id of ['console','events','architecture'])$(id).hidden=id!==b.dataset.view;};
policy();render();
