import { createEngine } from './engine.js';
import { GraphEditor, defaultPlayerGraph, defaultSpikeGraph } from './graph.js';
import { loadProject, saveProject } from './storage.js';
const $=s=>document.querySelector(s), stage=$('#stage'), status=$('#status');
let project=loadProject()||{name:'My First Game',objects:[{id:1,type:'player',x:3,y:10},{id:2,type:'block',x:3,y:12},{id:3,type:'block',x:4,y:12},{id:4,type:'block',x:5,y:12},{id:5,type:'spike',x:9,y:11}],playerGraph:defaultPlayerGraph(),spikeGraph:defaultSpikeGraph()};
let tool='select',selected=null,running=false,engine=null;
$('#projectName').value=project.name;
const editor=new GraphEditor($('#graphCanvas'),project.playerGraph,graph=>{project.playerGraph=graph;});
function setStatus(s){status.textContent=s;}
function render(){
 stage.innerHTML='';
 for(const o of project.objects){const el=document.createElement('div');el.className='entity '+o.type+(selected===o.id?' selected':'');el.style.left=(o.x/24*100)+'%';el.style.top=(o.y/14*100)+'%';el.dataset.id=o.id;el.title=o.type+' ('+o.x+', '+o.y+')';el.addEventListener('pointerdown',e=>{if(running)return;if(tool==='select'){selected=o.id;render();}else if(tool==='select'){e.preventDefault();}});el.addEventListener('click',()=>{if(tool==='select'){selected=o.id;render();}else place(o.x,o.y);});stage.append(el);}
 renderInspector();renderTree();
}
function renderInspector(){const box=$('#inspectorContent'),o=project.objects.find(x=>x.id===selected);if(!o){box.innerHTML='<div class="empty-state">Select an object in the scene to inspect its properties.</div>';return;}box.innerHTML='<div class="field">Type<input disabled value="'+o.type+'"></div><label class="field">Grid X<input id="objX" type="number" min="0" max="23" value="'+o.x+'"></label><label class="field">Grid Y<input id="objY" type="number" min="0" max="13" value="'+o.y+'"></label><button id="deleteObject" class="secondary full">Delete object</button>';['objX','objY'].forEach((id,i)=>$('#'+id).addEventListener('change',e=>{o[i?'y':'x']=Math.max(0,Math.min(i?13:23,+e.target.value||0));render();}));$('#deleteObject').onclick=()=>{project.objects=project.objects.filter(x=>x.id!==o.id);selected=null;render();};}
function renderTree(){$('#sceneTree').innerHTML=project.objects.map(o=>'<div class="tree-item '+(selected===o.id?'active':'')+'" data-id="'+o.id+'"><span class="tree-icon">'+({player:'●',block:'▰',spike:'▲'}[o.type])+'</span>'+o.type+' <span style="margin-left:auto;color:#718098">('+o.x+','+o.y+')</span></div>').join('');$('#sceneTree').querySelectorAll('.tree-item').forEach(el=>el.onclick=()=>{selected=+el.dataset.id;render();});}
function place(x,y){if(tool==='select')return;const old=project.objects.find(o=>o.x===x&&o.y===y);if(old)project.objects=project.objects.filter(o=>o!==old);else project.objects.push({id:Date.now()+Math.random(),type:tool,x,y});render();}
stage.addEventListener('click',e=>{if(running)return;const r=stage.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*24),y=Math.floor((e.clientY-r.top)/r.height*14);$('#coords').textContent='x: '+x+'  y: '+y;if(tool!=='select')place(x,y);});
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('active',x===b));setStatus('Tool: '+tool);});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x===b));$('#sceneView').hidden=b.dataset.view!=='scene';$('#scriptView').hidden=b.dataset.view!=='script';if(b.dataset.view==='script')editor.render();});
$('#saveBtn').onclick=()=>{project.name=$('#projectName').value||'Untitled';saveProject(project);setStatus('Saved locally');};
$('#projectName').onchange=()=>{project.name=$('#projectName').value;saveProject(project);};
$('#clearBtn').onclick=()=>{if(confirm('Clear all scene objects?')){project.objects=[];selected=null;render();}};
$('#resetView').onclick=()=>stage.scrollIntoView({block:'center',inline:'center'});
$('#newProject').onclick=()=>{if(confirm('Create a new project? Unsaved changes will be lost.')){project={name:'Untitled Game',objects:[],playerGraph:defaultPlayerGraph(),spikeGraph:defaultSpikeGraph()};$('#projectName').value=project.name;selected=null;editor.setGraph(project.playerGraph);render();saveProject(project);}};
$('#resetGraph').onclick=()=>{project.playerGraph=defaultPlayerGraph();editor.setGraph(project.playerGraph);};
$('#centerGraph').onclick=()=>editor.center();
$('#nodeLibrary').innerHTML=['Input','Move','Jump','Gravity','Collision','Destroy Body'].map(n=>'<button class="library-node" data-node="'+n+'"><span>＋</span>'+n+'</button>').join('');
$('#nodeLibrary').querySelectorAll('button').forEach(b=>b.onclick=()=>editor.addNode(b.dataset.node));
$('#playBtn').onclick=()=>{if(running){engine.stop();running=false;$('#playBtn').textContent='▶ Play';$('#runtimeStatus').textContent='Editor idle';setStatus('Stopped');render();return;}running=true;$('#playBtn').textContent='■ Stop';$('#runtimeStatus').textContent='Game running · WASD / arrows · Space';setStatus('Running');engine=createEngine(stage,project,()=>{setStatus('Player hit a spike');});engine.start();};
window.addEventListener('keydown',e=>{if(running)engine?.key(e.key,true);});window.addEventListener('keyup',e=>{if(running)engine?.key(e.key,false);});
window.addEventListener('beforeunload',()=>saveProject(project));
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
let installPrompt;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#installBtn').hidden=false;});$('#installBtn').onclick=async()=>{if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('#installBtn').hidden=true;}};
render();