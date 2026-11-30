const $=id=>document.getElementById(id);
const kinds=['scene','dialogue','character','event','object','location','music','motif','mystery','document','mission','fact','chapter'];
const relations=['foreshadowing','payoff','callback','contradiction','motif','evidence','causality','relationship'];
const options=(el,values)=>{el.replaceChildren(...values.map(([value,label])=>new Option(label,value)));};
options($('kind'),kinds.map(x=>[x,x]));options($('relation'),relations.map(x=>[x,x]));
let state,selected=null;
async function api(path,body){const r=await fetch(path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const x=await r.json();if(!r.ok)throw Error(x.error);return x;}
function report(e){$('message').textContent=e.message||String(e);}
function draw(){
 const c=$('graph'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
 const nodes=state.graph,edges=state.edges,base=300,first=nodes[0]?.position||0,last=nodes.at(-1)?.position||first;
 const x=p=>30+(p-first)/Math.max(1,last-first)*1140;
 ctx.strokeStyle='#45464a';ctx.beginPath();ctx.moveTo(30,base);ctx.lineTo(1170,base);ctx.stroke();
 const colors={approved:'#d8bc83',proposed:'#728cba',stale:'#d17c6e',rejected:'#55545b'};
 let shown=0;for(const e of edges){if($('filter').value!=='all'&&e.status!==$('filter').value)continue;if(e.source_position>last||e.target_position>last)continue;const a=x(e.source_position),b=x(e.target_position);ctx.beginPath();ctx.moveTo(a,base);const h=Math.min(370,Math.abs(a-b)*.48+9);ctx.bezierCurveTo(a,base-h,b,base-h,b,base);ctx.strokeStyle=colors[e.status]||'#888';ctx.globalAlpha=.55;ctx.stroke();shown++;}
 ctx.globalAlpha=1;ctx.fillStyle='#cbc3b5';for(const n of nodes)ctx.fillRect(x(n.position),base,1,12);
 $('graphnote').textContent=shown+' real stored references shown · '+nodes.length+' loaded nodes · view capped at 2,000 nodes and 5,000 edges · insertion order, not story chronology';
}
function renderNodes(){const q=$('search').value.toLowerCase();$('nodes').replaceChildren(...state.nodes.filter(n=>(n.title+' '+n.body).toLowerCase().includes(q)).map(n=>{const b=document.createElement('button');b.className='entry';b.type='button';b.textContent=n.title;const sub=document.createElement('small');sub.textContent=n.kind+' / r'+n.revision;b.append(sub);b.onclick=()=>openNode(n).catch(report);return b;}));}
async function openNode(n){selected=n;$('editorTitle').textContent=n?'Edit revision '+n.revision:'New draft';$('kind').disabled=!!n;$('kind').value=n?.kind||'scene';$('title').value=n?.title||'';$('body').value=n?.body||'';$('history').replaceChildren();if(n){const h=await api('/api/history?id='+encodeURIComponent(n.id));if(selected?.id!==n.id)return;for(const v of h){const p=document.createElement('pre');p.textContent='Revision '+v.revision+' — '+v.title+'\n'+v.body;$('history').append(p);}}}
function renderReviews(){const titles=new Map(state.graph.map(n=>[n.id,n.title]));$('reviews').replaceChildren(...state.edges.filter(e=>['proposed','stale'].includes(e.status)).map(e=>{const d=document.createElement('div');d.className='review';const h=document.createElement('strong');h.textContent=(titles.get(e.source)||e.source)+' → '+(titles.get(e.target)||e.target);const p=document.createElement('p');p.textContent=e.kind+' / '+e.status+' — '+e.rationale;d.append(h,p);for(const decision of ['approved','rejected']){const b=document.createElement('button');b.textContent=decision==='approved'?'Approve':'Reject';b.onclick=async()=>{try{await api('/api/review',{id:e.id,decision});await load();}catch(e){report(e);}};d.append(b);}return d;}));}
async function load(){state=await api('/api/state');$('count').textContent=state.stats.approved.toLocaleString();$('stats').textContent=state.stats.nodes+' narrative entries · '+state.stats.proposed+' proposals · local author workspace';renderNodes();for(const key of ['source','target']){const v=$(key).value;options($(key),state.nodes.map(n=>[n.id,n.title]));if(state.nodes.some(n=>n.id===v))$(key).value=v;}renderReviews();draw();}
$('reload').onclick=()=>load().catch(report);$('new').onclick=()=>openNode(null).catch(report);$('search').oninput=renderNodes;$('filter').onchange=draw;
$('editor').onsubmit=async e=>{e.preventDefault();try{const title=$('title').value,body=$('body').value;const n=selected?await api('/api/revise',{id:selected.id,expectedRevision:selected.revision,title,body}):await api('/api/node',{kind:$('kind').value,title,body});await load();await openNode(n);$('message').textContent='Saved. Related references require review after revision.';}catch(e){report(e);}};
$('reference').onsubmit=async e=>{e.preventDefault();try{await api('/api/reference',{source:$('source').value,target:$('target').value,kind:$('relation').value,rationale:$('rationale').value});$('rationale').value='';await load();$('message').textContent='Reference proposed.';}catch(e){report(e);}};
await load().catch(report);
