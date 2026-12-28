import {world} from './world.mjs';
import {contract,commit,fresh,replay} from './contract.mjs';
import {compose} from './compose.mjs';
import {render} from './render.mjs';

const key='hrm.fast.1';
const by=id=>document.getElementById(id);
const host=by('fast'), output=by('fast-output'), input=by('fast-input');
const back=by('fast-back'), forward=by('fast-forward'), reset=by('fast-reset');
const status=t=>{by('fast-status').textContent=t;};
let log,state,w,checks,pending,requestId=0,ephemeral=false;
function persist(next){
  try{sessionStorage.setItem(key,JSON.stringify(next));ephemeral=false;}
  catch{ephemeral=true;try{sessionStorage.removeItem(key);}catch{}}
}
function publish(next,s,message) {
  const fragment=s.topic?render(w,s,checks):null;
  if(fragment)output.replaceChildren(fragment);else output.replaceChildren();
  state=s;log=next;
  persist(log);
  back.disabled=!log.cursor;
  forward.disabled=log.cursor===log.steps.length;
  reset.disabled=!log.steps.length;
  by('view').hidden=Boolean(state.topic)&&home();
  status(message+(ephemeral?' Tab storage unavailable. History stays in memory.':''));
}
function home(){return ['', '#', '#/', '#/start'].includes(location.hash);}
function route(){
  invalidate();
  host.hidden=!home();
  by('view').hidden=home()&&!!state?.topic;
}
function invalidate(){
  ++requestId;
  pending?.abort();
  pending=null;
  host.removeAttribute('aria-busy');
}
function go(next,message){
  invalidate();
  publish(next,replay(w,next),message);
}
async function act(action) {
  if(!w)return;
  invalidate();
  const ticket=requestId;
  const controller=pending=new AbortController();
  const base=log;
  const timer=setTimeout(()=>controller.abort(),30000);
  host.setAttribute('aria-busy','true');
  try{
    const spec=contract(w,state,action);
    const models=by('fast-use').checked?[by('fast-author').value,by('fast-reviewer').value]:null;
    if(models)status('Waiting for both local models…');
    const plan=await compose(spec,state,action,models,controller.signal);
    if(ticket!==requestId||controller.signal.aborted) return;
    const next=commit(log,base,action,spec,plan);
    publish(next.log,next.state,models?'Local reviewer accepted this layout.':'On-device graph search · Rule checks passed.');
    if(action.type==='ask' && input.value.trim()===action.text)input.value='';
    if(host.getBoundingClientRect().top<0)host.scrollIntoView({block:'start'});
  }catch(e){
    if(ticket===requestId)status((controller.signal.aborted?'Review timed out.':e instanceof TypeError?
      'Local models unavailable. Check your local service or turn off model review.':e.message)+' Previous view retained.');
  }finally{
    clearTimeout(timer);
    if(ticket===requestId){pending=null;host.removeAttribute('aria-busy');}
  }
}
host.querySelector('form').onsubmit=e=>{e.preventDefault();if(input.value.trim())act({type:'ask',text:input.value.trim()});};
host.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.focus)act({type:'focus',id:b.dataset.focus});
  if(b.dataset.ask)act({type:'ask',text:b.dataset.ask});
});
by('fast-settings').oninput=()=>{invalidate();status('Settings apply to the next question.');};
back.onclick=()=>go({...log,cursor:log.cursor-1},'Previous view');
forward.onclick=()=>go({...log,cursor:log.cursor+1},'Next view');
reset.onclick=()=>{input.value='';go(fresh(w),'History cleared.');input.focus();};
window.addEventListener('hashchange',route);

async function readAudits(){
  return Promise.all(['results','second-check'].map(async id=>{
    try{
      const r=await fetch('docs/audit/2026-12-23-evidence-audit/'+id+'.json',{signal:AbortSignal.timeout(5000)});
      const a=await r.json();
      return new Map(a.claims.map(c=>[c.record||c.claim,c]));
    }catch{return null;}
  }));
}
async function init(){
  route();
  try{
    [w,checks]=await Promise.all([window.hrmSnapshot().then(world),readAudits()]);
    let saved;
    try{saved=JSON.parse(sessionStorage.getItem(key));}catch{}
    if(saved?.hash && saved.hash!==w.hash){
      // Recompute from current data, never re-use a prior model verdict on a changed graph.
      try{
        const topic=saved.steps.slice(0,saved.cursor).findLast(t=>t.action?.type==='ask'&&t.action?.text)?.action.text;
        if(topic)input.value=topic;
      }catch{}
      go(fresh(w),'The map changed. Review your last question before running it on the new snapshot.');
    }else{
      try{go(saved||fresh(w),saved?.steps?.length?'Saved view restored.':'Questions stay in this tab.');}
      catch{go(fresh(w),'Invalid history discarded.');}
    }
    input.disabled=false;host.querySelector('button[type=submit]').disabled=false;
  }catch{status('Snapshot unavailable or inconsistent. The original map remains available.');}
}
init();
