'use strict';
/* PUZZLEVISION — Original source by JEET BANERJEE's project.
   All puzzle images and generated certificates remain in the browser. */
const $ = id => document.getElementById(id);
const arena=$('arena'), board=$('board'), video=$('video'), overlay=$('tracking'), ctx=overlay.getContext('2d'), ghost=$('drag-ghost');
const connections=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const STORAGE='puzzlevision-v1';
function stored(key,fallback){try{return JSON.parse(localStorage.getItem(STORAGE+key))??fallback}catch{return fallback}}
function save(key,val){try{localStorage.setItem(STORAGE+key,JSON.stringify(val));return true}catch{return false}}
let gallery=stored('-gallery',[]), bests=stored('-best',{}), sound=stored('-sound',true);
if(!Array.isArray(gallery)) gallery=[]; if(!bests||typeof bests!=='object') bests={};
let n=3, order=[], image='', source='Demo image', moves=0, started=0, finished=0, solved=false, busy=false, selected=null, target=null, pointer=null, pointerStart=null, secondTap=false, gestureGrab=false, pinch=false, hover=null, stream=null, cameraPending=false, cameraEpoch=0;
let handModel=null, modelPromise=null, lastVideo=-1, lastDetection=0, handSeen=0, smooth=null, audio=null, certificateRecord=null, frameCount=0, fpsStart=performance.now();
class OneEuro{constructor(mc,beta){this.mc=mc;this.b=beta;this.x=null;this.dx=0;this.t=0}a(c,dt){const r=6.2832*c*dt;return r/(r+1)}f(v,t){if(this.x===null){this.x=v;this.t=t;return v}const dt=Math.max((t-this.t)/1000,.001);this.t=t;this.dx+=this.a(5,dt)*((v-this.x)/dt-this.dx);this.x+=this.a(this.mc+this.b*Math.abs(this.dx),dt)*(v-this.x);return this.x}reset(){this.x=null;this.dx=0}}
const fx=Array.from({length:21},()=>new OneEuro(1.1,.12)), fy=Array.from({length:21},()=>new OneEuro(1.1,.12));
let limitOn=stored('-limit',true), limit=0, shuffleDepth=0, pinchStyle=(v=>v==='easy'?'easy':'touch')(stored('-pinch','touch')), trail=[], grabAt=0, cursorColor=(c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#6fffd8')(stored('-cursor','#6fffd8')), hint=null, hintT=0, lastSlid=-1, labels=[], mode='swap', shooting=false, hudUntil=0, tgt=null, disp=null, ratioS=null, streak=0, aimTile=null, aimT=0, shownHover=null, landing=false, ghostT=null, ghostD={x:0,y:0};
const elapsed=()=>started?Math.floor(((finished||Date.now())-started)/1000):0;
const timeText=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const setStatus=msg=>$('status').textContent=msg;
function tone(type='move'){
  if(!sound)return;
  try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});const notes=type==='win'?[523,659,784,1047]:type==='count'?[440]:type==='capture'?[880,660]:type==='grab'?[520,780]:type==='drop'?[780,520]:type==='nope'?[200,150]:[310,440];notes.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.085;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.065,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.13)})}catch{}
}
function updateSound(){$('sound').setAttribute('aria-pressed',String(sound));$('sound').innerHTML=(sound?'♫':'♪')+' <span>'+(sound?'Sound':'Muted')+'</span>'}
$('sound').onclick=()=>{sound=!sound;save('-sound',sound);updateSound();tone()};
updateSound();
function canvas(size=840){const c=document.createElement('canvas');c.width=c.height=size;return c}
function squareImage(input,w,h,mirror=false){const c=canvas(),p=c.getContext('2d'),s=Math.min(w,h);if(mirror){p.translate(c.width,0);p.scale(-1,1)}p.drawImage(input,(w-s)/2,(h-s)/2,s,s,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.92)}
// An original, deterministic, richly coloured demo picture, requiring no network.
function demoImage(variant=0){
 const c=canvas(),p=c.getContext('2d'),s=c.width;
 let seed=variant+29;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 const hue=(variant*43)%360;const sky=p.createLinearGradient(0,0,0,s*.65);sky.addColorStop(0,'hsl('+ (215+hue)%360 +' 55% 18%)');sky.addColorStop(.55,'hsl('+ (290+hue)%360 +' 44% 48%)');sky.addColorStop(1,'hsl('+ (26+hue)%360 +' 94% 77%)');p.fillStyle=sky;p.fillRect(0,0,s,s);
 for(let i=0;i<125;i++){let x=rand()*s,y=rand()*s*.4,r=rand()*1.6+.3;p.fillStyle='rgba(255,244,219,'+(rand()*.6+.1)+')';p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fill()}
 const sunX=s*.68,sunY=s*.31;let glow=p.createRadialGradient(sunX,sunY,20,sunX,sunY,158);glow.addColorStop(0,'#ffe4a8');glow.addColorStop(.55,'#ffad7c80');glow.addColorStop(1,'#ffae7c00');p.fillStyle=glow;p.fillRect(0,0,s,s);p.fillStyle='#ffe4a8';p.beginPath();p.arc(sunX,sunY,68,0,Math.PI*2);p.fill();
 function mountains(base,amp,color,step){p.beginPath();p.moveTo(0,s);p.lineTo(0,base);for(let x=0;x<=s+step;x+=step){p.lineTo(x,base-rand()*amp)}p.lineTo(s,s);p.closePath();p.fillStyle=color;p.fill()}
 mountains(s*.6,s*.28,'#655c83',75);mountains(s*.68,s*.33,'#344e67',90);mountains(s*.77,s*.26,'#1c4354',68);
 const lake=p.createLinearGradient(0,s*.68,0,s);lake.addColorStop(0,'#4b7185');lake.addColorStop(.5,'#215666');lake.addColorStop(1,'#123a49');p.fillStyle=lake;p.fillRect(0,s*.69,s,s*.31);
 for(let i=0;i<125;i++){const y=s*.69+rand()*s*.31,x=rand()*s,w=10+rand()*s*.18;p.strokeStyle=i%5===0?'#f3b38a66':'#95d8d72e';p.lineWidth=rand()*2+1;p.beginPath();p.moveTo(x,y);p.lineTo(x+w,y);p.stroke()}
 function tree(x,y,h,col){p.fillStyle=col;p.fillRect(x-h*.025,y-h*.28,h*.05,h*.28);for(let j=0;j<4;j++){let tip=y-h+j*h*.15,half=h*(.13+j*.045);p.beginPath();p.moveTo(x,tip);p.lineTo(x-half,tip+h*.36);p.lineTo(x+half,tip+h*.36);p.fill()}}
 p.fillStyle='#112d38';p.beginPath();p.moveTo(0,s*.82);p.quadraticCurveTo(s*.18,s*.75,s*.39,s);p.lineTo(0,s);p.fill();p.beginPath();p.moveTo(s,s*.73);p.quadraticCurveTo(s*.77,s*.8,s*.67,s);p.lineTo(s,s);p.fill();
 for(let i=0;i<22;i++){let left=i<11,x=left?rand()*s*.24:s*(.83+rand()*.17),y=s*(.83+rand()*.17);tree(x,y,65+rand()*180,i%3===0?'#0b222a':'#143744')}
 p.fillStyle='#f0c98a';p.beginPath();p.ellipse(s*.49,s*.8,47,9,0,0,Math.PI*2);p.fill();p.fillStyle='#20222e';p.fillRect(s*.48,s*.77,4,28);p.beginPath();p.moveTo(s*.48,s*.77);p.lineTo(s*.48,s*.79);p.lineTo(s*.44,s*.79);p.fill();
 return c.toDataURL('image/jpeg',.93)
}
let variant=0;
function randomOrder(count){const a=Array.from({length:count},(_,i)=>i);do{for(let i=count-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}}while(a.every((v,i)=>v===i));return a}
function paintPiece(el,piece){el.style.backgroundImage='url("'+image+'")';el.style.backgroundSize=(n*100)+'% '+(n*100)+'%';el.style.backgroundPosition=((piece%n)/(n-1)*100)+'% '+(Math.floor(piece/n)/(n-1)*100)+'%'}
function renderBoard(){hint=null;
 board.style.backgroundImage='';board.dataset.mode=mode;board.style.setProperty('--n',n);board.replaceChildren();order.forEach((piece,i)=>{const el=document.createElement('button');el.type='button';el.className='tile';el.dataset.index=i;el.setAttribute('aria-label','Position '+(i+1)+', piece '+lab(piece)+(piece===i?', correct':''));paintPiece(el,piece);el.dataset.n=lab(piece);el.classList.toggle('correct',piece===i);if(mode==='slide'&&!solved&&piece===n*n-1){el.classList.add('blank');el.style.backgroundImage='none';el.setAttribute('aria-label','Empty square')}el.addEventListener('click',e=>{if(e.detail===0)tap(i)});board.append(el)});updateStats()
}
function refreshSelection(){const bl=mode==='slide'?blankIdx():-1;[...board.children].forEach((el,i)=>{el.classList.toggle('selected',i===selected);el.classList.toggle('target',i===target&&selected!==null&&selected!==i);el.classList.toggle('aim',selected===null&&i===hover&&i!==bl);el.classList.toggle('dropzone',selected!==null&&i===bl);el.classList.toggle('hint-from',!!hint&&i===hint.from);el.classList.toggle('hint-to',!!hint&&i===hint.to)})}
const lab=p=>labels[p]??p+1;
const blankIdx=()=>order.indexOf(n*n-1), adj=(a,b)=>Math.abs(Math.floor(a/n)-Math.floor(b/n))+Math.abs(a%n-b%n)===1;
function setHud(t,k){const e=$('gesture-hud');e.hidden=false;if(e.textContent!==t)e.textContent=t;e.className='hud '+k}
function hud(t,k,ms=0){setHud(t,k);hudUntil=ms?performance.now()+ms:0}
function nope(i){const el=board.children[i];if(el){el.classList.remove('nope');void el.offsetWidth;el.classList.add('nope')}tone('nope');hud('✖ ONLY TILES NEXT TO THE EMPTY SQUARE CAN MOVE','warn',1500);setStatus('Sliding mode: pick a tile touching the empty square.')}
function slideShuffle(k,steps=k*k*25){const o=Array.from({length:k*k},(_,i)=>i);let b=k*k-1,prev=-1;let t=0;for(;t<steps||o.every((v,i)=>v===i);t++){const r=Math.floor(b/k),c=b%k,nb=[];if(r>0)nb.push(b-k);if(r<k-1)nb.push(b+k);if(c>0)nb.push(b-1);if(c<k-1)nb.push(b+1);const op=nb.filter(x=>x!==prev),m=op[Math.floor(Math.random()*op.length)];[o[b],o[m]]=[o[m],o[b]];prev=b;b=m}shuffleDepth=t;return o}
function dropTarget(h){if(mode!=='slide'||selected===null||!ghostT)return h;const b=board.children[blankIdx()].getBoundingClientRect(),r=arena.getBoundingClientRect();return Math.hypot(ghostT.x-(b.left+b.width/2-r.left),ghostT.y-(b.top+b.height/2-r.top))<b.width*.75?blankIdx():h}
function updateLimit(){const e=$('moves-left');e.hidden=!limit;if(!limit)return;const left=Math.max(0,limit-moves);e.innerHTML=(left===1?'LAST MOVE · ':'MOVES LEFT ')+'<b>'+left+' / '+limit+'</b>'+(left===1?' LEFT':'');e.className='moves-left'+(left<=1?' danger':left<=3?' warn':'')}
function fail(){solved=true;finished=Date.now();const c=order.filter((v,i)=>v===i).length;$('fail-summary').textContent='You used all '+limit+' moves with '+c+' of '+n*n+' pieces in place.';$('failed').hidden=false;tone('nope');hud('✖ OUT OF MOVES','warn',1500)}
function updateStats(){updateLimit();const correct=order.filter((v,i)=>v===i).length;$('progress-text').textContent=correct+' / '+n*n;$('progress-bar').style.width=(correct/(n*n)*100)+'%';$('moves').textContent=moves;$('timer').textContent=timeText(elapsed());$('best').textContent=Number.isFinite(bests[n])?timeText(bests[n]):'—';$('grid-badge').textContent=n+' × '+n}
function cancelSelection(){selected=null;target=null;gestureGrab=false;landing=false;pointer=null;pointerStart=null;secondTap=false;ghost.style.display='none';refreshSelection()}
function startPuzzle(newImage=image,newSource=source){if(busy)return;$('start').hidden=true;$('hint-text').textContent=mode==='slide'?'SLIDING · PINCH A TILE NEXT TO THE GAP':'PINCH TO GRAB · RELEASE TO SWAP';cancelSelection();pinch=false;image=newImage;source=newSource;labels=randomOrder(n*n).map(v=>v+1);lastSlid=-1;order=mode==='slide'?slideShuffle(n,limitOn?n*n+6:undefined):randomOrder(n*n);limit=!limitOn?0:mode==='slide'?shuffleDepth+2:Math.round(n*n*(n===3?1:1.5));$('failed').hidden=true;moves=0;started=0;finished=0;solved=false;$('victory').hidden=true;$('confetti').replaceChildren();$('reference').src=image;$('mode-label').textContent=source;renderBoard();setStatus(mode==='slide'?'Sliding puzzle ready. Move tiles into the empty square.':'Puzzle ready. Drag a tile or pinch over it to swap.')}
function select(i){if(solved||busy||i==null)return false;if(mode==='slide'){const b=blankIdx();if(i===b)return false;if(!adj(i,b)){nope(i);return false}}selected=i;target=i;refreshSelection();return true}
function swap(a,b){cancelSelection();if(solved||busy||a==null||b==null||a===b)return;if(mode==='slide'&&(b!==blankIdx()||!adj(a,b))){nope(a);return}lastSlid=order[a];if(!started)started=Date.now();
 const ra=board.children[a].getBoundingClientRect(),rb=board.children[b].getBoundingClientRect();
 [order[a],order[b]]=[order[b],order[a]];moves++;renderBoard();hud('✔ MOVE '+moves+' DONE · '+order.filter((v,i)=>v===i).length+'/'+n*n+' IN PLACE'+(limit?' · '+Math.max(0,limit-moves)+' LEFT':''),'ok',1000);
 const ea=board.children[a],eb=board.children[b];ea.style.transition='none';ea.style.zIndex=3;ea.style.transform='translate('+(rb.left-ra.left)+'px,'+(rb.top-ra.top)+'px)';void ea.offsetWidth;ea.style.transition='transform .3s cubic-bezier(.2,.9,.2,1)';ea.style.transform='';eb.classList.add('landed');
 tone();if(order.every((v,i)=>v===i))complete();else if(limit&&moves>=limit)fail()}
function release(from,to){if(from===null)return;const valid=to!==null&&to!==from&&(mode!=='slide'||to===blankIdx()),t=board.children[valid?to:from].getBoundingClientRect(),r=arena.getBoundingClientRect();landing=true;tone('drop');hud(valid?'✋ DROPPED · placing piece…':'↩ DROPPED OFF TARGET · piece returned',valid?'drop':'warn',1000);ghostT={x:t.left+t.width/2-r.left,y:t.top+t.height/2-r.top};setTimeout(()=>{if(!landing||selected!==from)return;landing=false;if(valid)swap(from,to);else cancelSelection()},170)}
function tap(i){if(solved||busy)return;if(mode==='slide'&&selected===null){const b=blankIdx();if(adj(i,b))swap(i,b);else if(i!==b)nope(i);return}if(selected===null)select(i);else if(selected===i)cancelSelection();else swap(selected,i)}
function cellAt(x,y){let best=null,bd=1e9;const m=12;[...board.children].forEach((el,i)=>{const r=el.getBoundingClientRect();if(!r.width)return;if(x>=r.left-m&&x<=r.right+m&&y>=r.top-m&&y<=r.bottom+m){const d=Math.hypot(x-(r.left+r.width/2),y-(r.top+r.height/2));if(d<bd){bd=d;best=i}}});return best}
function retarget(x,y){let t=cellAt(x,y);if(mode==='slide'&&t!==blankIdx())t=null;if(t!==target){target=t;refreshSelection()}}
function placeGhost(){ghost.style.transform='translate3d('+ghostD.x+'px,'+ghostD.y+'px,0) translate(-50%,-50%)'}
function dragTo(x,y){if(selected===null)return;const r=arena.getBoundingClientRect();
 if(ghost.style.display!=='block'){const t=board.children[selected].getBoundingClientRect();paintPiece(ghost,order[selected]);ghost.dataset.n=lab(order[selected]);Object.assign(ghost.style,{display:'block',width:t.width+'px',height:t.height+'px'});ghostD={x:t.left+t.width/2-r.left,y:t.top+t.height/2-r.top};placeGhost();grabAt=performance.now();trail=[];ghost.classList.remove('lift');void ghost.offsetWidth;ghost.classList.add('lift');setStatus('Holding piece '+(lab(order[selected]))+'. Move over another tile and open your fingers to swap.')}
 ghostT={x:x-r.left,y:y-r.top};if(pointer!==null){ghostD={...ghostT};placeGhost()}retarget(x,y)}
board.addEventListener('pointerdown',e=>{const tile=e.target.closest('.tile');if(!tile||solved||busy||e.button!==0)return;e.preventDefault();if(gestureGrab)cancelSelection();const i=+tile.dataset.index;secondTap=selected!==null;pointer=e.pointerId;pointerStart={x:e.clientX,y:e.clientY,i};board.setPointerCapture(e.pointerId);if(!secondTap)select(i);else target=i;refreshSelection()});
board.addEventListener('pointermove',e=>{if(e.pointerId!==pointer||!pointerStart)return;if(Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)>5)dragTo(e.clientX,e.clientY)});
board.addEventListener('pointerup',e=>{if(e.pointerId!==pointer)return;const to=cellAt(e.clientX,e.clientY),from=selected,wasSecond=secondTap,dragged=ghost.style.display==='block';if(mode==='slide'&&from!==null&&!dragged&&!wasSecond){pointer=null;pointerStart=null;ghost.style.display='none';swap(from,blankIdx());return}pointer=null;pointerStart=null;ghost.style.display='none';if(to!==null&&to!==from&&(dragged||wasSecond))swap(from,to);else if(wasSecond||dragged)cancelSelection();else{target=null;refreshSelection()}});
board.addEventListener('pointercancel',cancelSelection);
document.addEventListener('keydown',e=>{if(e.key==='Escape')cancelSelection()});
$('shuffle').onclick=()=>startPuzzle();$('new-demo').onclick=()=>startPuzzle(demoImage(++variant),'Demo image');
$('difficulty').addEventListener('click',e=>{const b=e.target.closest('button[data-n]');if(!b||busy)return;n=+b.dataset.n;document.querySelectorAll('[data-n]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});startPuzzle()});
const refBtn=$('hint');function showHint(){if(!image||busy||solved)return;board.style.backgroundImage='url("'+image+'")';board.style.backgroundSize='100% 100%';[...board.children].forEach(t=>t.style.visibility='hidden')}
function hideHint(){board.style.backgroundImage='';[...board.children].forEach(t=>t.style.visibility='')}
refBtn.addEventListener('pointerdown',e=>{refBtn.setPointerCapture(e.pointerId);showHint()});refBtn.addEventListener('pointerup',hideHint);refBtn.addEventListener('pointercancel',hideHint);refBtn.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();showHint()}});refBtn.addEventListener('keyup',hideHint);refBtn.addEventListener('blur',hideHint);
$('upload').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file||busy)return;if(!file.type.startsWith('image/'))return setStatus('Choose a valid image file.');const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();startPuzzle(squareImage(img,img.naturalWidth,img.naturalHeight),'Uploaded image')}catch{setStatus('Could not decode that image. Try a JPEG or PNG.')}finally{URL.revokeObjectURL(url)}});
function cameraUi(on){video.classList.toggle('active',on);$('camera-status').classList.toggle('on',on);$('camera-status').innerHTML='<i></i> '+(on?'CAMERA ON':'CAMERA OFF');$('camera').textContent=on?'■  Stop camera':'◉  Enable camera';$('capture').disabled=!on||busy}
function stopCamera(){cameraEpoch++;cameraPending=false;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;cameraUi(false);lastVideo=-1;pinch=false;smooth=null;cancelSelection();clearHand();$('camera').disabled=false;setStatus('Camera stopped. Mouse or touch controls remain available.')}
$('camera').onclick=async()=>{if(stream||cameraPending){stopCamera();return}if(!navigator.mediaDevices?.getUserMedia)return setStatus('Camera needs HTTPS or localhost. You can still upload a photo.');const token=++cameraEpoch;cameraPending=true;$('camera').disabled=true;setStatus('Requesting camera permission…');try{const next=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:960},height:{ideal:720},frameRate:{ideal:60}}});if(token!==cameraEpoch){next.getTracks().forEach(t=>t.stop());return}stream=next;video.srcObject=stream;await video.play();if(token!==cameraEpoch)return;stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{if(stream===next)stopCamera()}));cameraUi(true);setStatus('Camera ready. Capture a photo when you are ready.');if($('gesture').checked)loadModel()}catch(e){if(token===cameraEpoch){stopCamera();setStatus('Camera unavailable: '+(e.name==='NotAllowedError'?'permission denied.':e.message)+' Upload or use the demo instead.')}}finally{if(token===cameraEpoch){cameraPending=false;$('camera').disabled=false}}}
async function doCapture(){if(!stream||busy)return;const token=cameraEpoch;busy=true;cancelSelection();$('capture').disabled=true;$('countdown').hidden=false;for(let i=3;i>0;i--){if(token!==cameraEpoch)break;$('countdown').textContent=i;tone('count');await new Promise(r=>setTimeout(r,1000))}$('countdown').hidden=true;busy=false;$('capture').disabled=!stream;if(token!==cameraEpoch||!stream||!video.videoWidth){setStatus('Capture cancelled; camera not ready.');return}tone('capture');startPuzzle(squareImage(video,video.videoWidth,video.videoHeight,true),'Webcam photo');setShoot(false)}
$('capture').onclick=()=>enterShoot();
async function loadModel(){
 if(handModel||modelPromise)return modelPromise;
 modelPromise=(async()=>{const version='0.10.21',base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@'+version;
 const {HandLandmarker,FilesetResolver}=await import(base+'/vision_bundle.mjs');
 const files=await FilesetResolver.forVisionTasks(base+'/wasm');
 const options={baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.3,minHandPresenceConfidence:.3,minTrackingConfidence:.3};
 try{handModel=await HandLandmarker.createFromOptions(files,{...options,baseOptions:{...options.baseOptions,delegate:'GPU'}})}catch{handModel=await HandLandmarker.createFromOptions(files,{...options,baseOptions:{...options.baseOptions,delegate:'CPU'}})}
 if(stream&&$('gesture').checked)setStatus('Tracking ready. Show your hand, then pinch over a tile.');
 })().catch(e=>{console.warn('MediaPipe initialization:',e);if(stream)setStatus('Hand model could not load. Check internet access, then toggle hand tracking to retry. Mouse controls still work.');$('tracking-label').textContent='MODEL UNAVAILABLE';}).finally(()=>{modelPromise=null});
 $('tracking-label').textContent='LOADING HAND MODEL';if(stream)setStatus('Loading hand tracking model. This may take a moment…');return modelPromise;
}
function clearHand(){ctx.clearRect(0,0,overlay.width,overlay.height);tgt=disp=null;ratioS=null;streak=0;fx.forEach(f=>f.reset());fy.forEach(f=>f.reset());if(hover!==null||shownHover!==null){hover=null;shownHover=null;refreshSelection()}if(performance.now()>=hudUntil&&!shooting)$('gesture-hud').hidden=true;$('tracking-dot').classList.remove('active');$('tracking-label').textContent=stream&&$('gesture').checked?(handModel?'SHOW YOUR HAND':modelPromise?'LOADING HAND MODEL':'MODEL UNAVAILABLE'):'MOUSE / TOUCH READY'}
function resizeOverlay(){const r=arena.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h}return {r,dpr}}
function processHand(lm,now){
 const {r}=resizeOverlay();
 if(!lm){if(now-handSeen>180){if(gestureGrab&&!landing)cancelSelection();pinch=false;clearHand()}return}
 handSeen=now;const vw=video.videoWidth,vh=video.videoHeight,sc=Math.max(r.width/vw,r.height/vh),w=vw*sc,h=vh*sc,ox=(r.width-w)/2,oy=(r.height-h)/2;
 tgt=lm.map((p,i)=>({x:fx[i].f(ox+(1-p.x)*w,now),y:fy[i].f(oy+p.y*h,now)}));if(!disp)disp=tgt.map(p=>({...p}));
 const d=(i,j)=>Math.hypot((lm[i].x-lm[j].x)*vw,(lm[i].y-lm[j].y)*vh);
 const ratio=d(4,8)/Math.max(12,d(0,9));ratioS=ratioS==null?ratio:ratioS*.5+ratio*.5;
 const th=(pinchStyle==='touch'?.14+Number($('sensitivity').value)*.0016:.24+Number($('sensitivity').value)*.0032),want=pinch?ratioS<th+(pinchStyle==='touch'?.1:.17):ratioS<th;
 streak=want!==pinch?streak+1:0;const was=pinch;if(streak>=(want?1:2)){pinch=want;streak=0}
 const ax=(tgt[4].x+tgt[8].x)/2+r.left,ay=(tgt[4].y+tgt[8].y)/2+r.top;hover=cellAt(ax,ay);
 if(!pinch&&ratioS>th+.06&&hover!==null){aimTile=hover;aimT=now}
 if(hover!==shownHover){shownHover=hover;refreshSelection()}
 if(!busy&&!solved&&!landing&&pointer===null){
  if(pinch&&!was){const g=(aimTile!==null&&now-aimT<450)?aimTile:hover;if(g!==null){if(selected!==null)cancelSelection();gestureGrab=select(g);if(gestureGrab){tone('grab');navigator.vibrate?.(15);hud('🤏 GRABBED · PIECE '+(lab(order[selected]))+' — move it','grab')}}}
  if(pinch&&gestureGrab)dragTo(ax,ay);
  if(!pinch&&was&&gestureGrab){const gr=arena.getBoundingClientRect(),ref=trail.find(p=>now-p.t<=160)||ghostD;ghostT={x:ref.x,y:ref.y};release(selected,dropTarget(cellAt(ref.x+gr.left,ref.y+gr.top)))}
 }
 $('tracking-dot').classList.add('active');$('tracking-label').textContent=pinch&&gestureGrab&&selected!==null?'GRABBED PIECE '+(lab(order[selected])):landing?'DROPPING…':'HAND DETECTED';
 if(!shooting&&now>=hudUntil)setHud(pinch&&gestureGrab&&selected!==null?'🤏 HOLDING PIECE '+(lab(order[selected]))+(target!==null?' · OPEN FINGERS TO DROP':' · MOVE TO TARGET'):hover!==null&&!pinch?'✋ AIMING · PINCH TO GRAB':'✋ HAND OPEN · AIM AT A TILE',pinch&&gestureGrab?'grab':'aim');
}
function draw(){
 const {r,dpr}=resizeOverlay();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,r.width,r.height);if(shooting)return;
 if(selected!==null&&ghost.style.display==='block'){const t=board.children[selected].getBoundingClientRect();ctx.setLineDash([7,7]);ctx.strokeStyle='#ffdd83';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(t.left+t.width/2-r.left,t.top+t.height/2-r.top);ctx.lineTo(ghostD.x,ghostD.y);ctx.stroke();ctx.setLineDash([])}
 if(hint){const A=board.children[hint.from]?.getBoundingClientRect(),B=board.children[hint.to]?.getBoundingClientRect();if(A&&B){const x1=A.left+A.width/2-r.left,y1=A.top+A.height/2-r.top,x2=B.left+B.width/2-r.left,y2=B.top+B.height/2-r.top,g=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.globalAlpha=.65+.35*Math.sin(performance.now()/170);ctx.strokeStyle=ctx.fillStyle='#68b8ff';ctx.lineWidth=4;ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2-Math.cos(g)*14,y2-Math.sin(g)*14);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-Math.cos(g-.45)*22,y2-Math.sin(g-.45)*22);ctx.lineTo(x2-Math.cos(g+.45)*22,y2-Math.sin(g+.45)*22);ctx.closePath();ctx.fill();ctx.restore()}}
 if(!disp)return;
 if($('skeleton').checked){ctx.lineWidth=2.4;ctx.strokeStyle='#75ffdcc7';ctx.shadowColor='#6fffd8';ctx.shadowBlur=8;for(const [a,b] of connections){ctx.beginPath();ctx.moveTo(disp[a].x,disp[a].y);ctx.lineTo(disp[b].x,disp[b].y);ctx.stroke()}ctx.fillStyle='#e8fff8';disp.forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill()});ctx.shadowBlur=0}
 const cx=(disp[4].x+disp[8].x)/2,cy=(disp[4].y+disp[8].y)/2,th=(pinchStyle==='touch'?.14+Number($('sensitivity').value)*.0016:.24+Number($('sensitivity').value)*.0032),rad=pinch?11:12+Math.min(16,Math.max(0,((ratioS??th)-th)*70));
 const col=cursorColor,halo=lumOf(col)<.45?'#ffffffd9':'#000000b3',TAU=Math.PI*2;
 ctx.beginPath();ctx.arc(cx,cy,rad,0,TAU);if(pinch){ctx.fillStyle=col+'59';ctx.fill()}
 ctx.lineWidth=6.5;ctx.strokeStyle=halo;ctx.stroke();ctx.lineWidth=3.2;ctx.strokeStyle=col;ctx.stroke();
 ctx.fillStyle=halo;ctx.beginPath();ctx.arc(cx,cy,5.8,0,TAU);ctx.fill();ctx.fillStyle=col;ctx.beginPath();ctx.arc(cx,cy,4.2,0,TAU);ctx.fill();
}
let lastFrame=0;
function frame(now){
 const dt=Math.min(.05,Math.max(.001,(now-(lastFrame||now))/1000));lastFrame=now;
 if(tgt&&disp){const k=1-Math.exp(-dt/.012),since=Math.min(.04,Math.max(0,(now-handSeen)/1000));
  for(let i=0;i<21;i++){const vx=fx[i].dx,vy=fy[i].dx,w=Math.min(1,Math.max(0,(Math.hypot(vx,vy)-100)/250)),lead=(.03+since)*w,cl=v=>Math.max(-60,Math.min(60,v));disp[i].x+=(tgt[i].x+cl(vx*lead)-disp[i].x)*k;disp[i].y+=(tgt[i].y+cl(vy*lead)-disp[i].y)*k}}
 if(disp&&selected!==null&&gestureGrab&&pinch&&pointer===null&&!landing&&ghost.style.display==='block'){
  ghostT={x:(disp[4].x+disp[8].x)/2,y:(disp[4].y+disp[8].y)/2};trail.push({t:now,x:ghostD.x,y:ghostD.y});while(trail.length&&now-trail[0].t>300)trail.shift();
  const gr=arena.getBoundingClientRect();retarget(ghostT.x+gr.left,ghostT.y+gr.top)}
 if(ghostT&&ghost.style.display==='block'){const k=pointer!==null?1:1-Math.exp(-dt/(landing?.045:(now-grabAt<160?.05:.016)));ghostD.x+=(ghostT.x-ghostD.x)*k;ghostD.y+=(ghostT.y-ghostD.y)*k;placeGhost()}
 draw();
}
function loop(now){
 frameCount++;if(now-fpsStart>=1000){$('fps').textContent=Math.round(frameCount*1000/(now-fpsStart));fpsStart=now;frameCount=0}
 if(stream&&handModel&&$('gesture').checked&&video.readyState>=2&&video.currentTime!==lastVideo){
  lastVideo=video.currentTime;lastDetection=now;try{const result=handModel.detectForVideo(video,now);processHand(result.landmarks?.[0],now)}catch(e){console.warn('Hand inference:',e);try{handModel.close()}catch{}handModel=null;cancelSelection();clearHand();setStatus('Tracking stopped. Toggle hand tracking to retry or use mouse controls.')}
 }
 if(stream&&handModel&&$('gesture').checked&&now-handSeen>350&&pinch){cancelSelection();pinch=false;clearHand()}
 frame(now);requestAnimationFrame(loop)
}
$('gesture').onchange=()=>{cancelSelection();pinch=false;smooth=null;clearHand();if($('gesture').checked&&stream)loadModel()};
$('numbers').onchange=()=>board.classList.toggle('nonum',!$('numbers').checked);$('sensitivity').oninput=()=>$('sensitivity-value').value=$('sensitivity').value;
new ResizeObserver(()=>resizeOverlay()).observe(arena);
requestAnimationFrame(loop);setInterval(()=>{$('timer').textContent=timeText(elapsed())},200);
function createConfetti(){const frag=document.createDocumentFragment();for(let i=0;i<42;i++){const p=document.createElement('i');p.className='confetti-piece';p.style.left=(Math.random()*100)+'%';p.style.background=['#6fffd8','#68b8ff','#ffce79','#fff'][i%4];p.style.animationDelay=(Math.random()*.5)+'s';p.style.setProperty('--dx',(Math.random()*160-80)+'px');frag.append(p)}$('confetti').replaceChildren(frag);setTimeout(()=>$('confetti').replaceChildren(),2600)}
function complete(){
 solved=true;finished=Date.now();renderBoard();const seconds=elapsed();if(!Number.isFinite(bests[n])||seconds<bests[n]){bests[n]=seconds;save('-best',bests)}
 const record={id:Date.now().toString(),image,n,moves,seconds,date:new Date().toISOString()};gallery=[record,...gallery].slice(0,8);while(gallery.length>1&&!save('-gallery',gallery))gallery.pop();const persisted=save('-gallery',gallery);renderGallery();
 certificateRecord=record;$('win-summary').textContent=n+' × '+n+' solved in '+timeText(seconds)+' with '+moves+' moves'+(limit?' ('+(limit-moves)+' to spare).':'.');$('victory').hidden=false;updateStats();tone('win');createConfetti();setStatus(persisted?'Puzzle completed! Download your certificate or play again.':'Puzzle completed! Browser storage is full; this photo may not survive reloading.')
}
function renderGallery(){const g=$('gallery');g.replaceChildren();$('gallery-empty').hidden=gallery.length>0;gallery.forEach(rec=>{if(!rec.image)return;const b=document.createElement('button');b.className='gallery-item';b.title='Certificate for '+rec.n+' × '+rec.n+' puzzle';const img=document.createElement('img');img.src=rec.image;img.alt='Completed puzzle';const label=document.createElement('small');label.textContent=rec.n+'×'+rec.n+' · '+timeText(rec.seconds)+' · '+rec.moves+' moves';b.append(img,label);b.onclick=()=>openCertificate(rec);g.append(b)})}
$('clear-gallery').onclick=()=>{if(!gallery.length)return;if(confirm('Remove all saved completed pictures from this browser?')){gallery=[];save('-gallery',gallery);renderGallery()}};
function openCertificate(rec){certificateRecord=rec;$('player-name').value=stored('-name','');$('certificate-dialog').showModal();$('player-name').focus()}
$('win-cert').onclick=()=>openCertificate(certificateRecord);$('win-again').onclick=()=>startPuzzle();
$('close-cert').onclick=e=>{e.preventDefault();$('certificate-dialog').close()};
$('certificate-form').addEventListener('submit',e=>{e.preventDefault();const name=$('player-name').value.trim();if(!name||!certificateRecord)return;save('-name',name);downloadCertificate(name,certificateRecord);$('certificate-dialog').close()});
function downloadCertificate(name,rec){
 const c=document.createElement('canvas');c.width=1600;c.height=1100;const p=c.getContext('2d');p.fillStyle='#0d1b26';p.fillRect(0,0,c.width,c.height);p.strokeStyle='#80f6d8';p.lineWidth=6;p.strokeRect(48,48,1504,1004);p.strokeStyle='#325260';p.lineWidth=2;p.strokeRect(67,67,1466,966);p.textAlign='center';p.fillStyle='#80f6d8';p.font='bold 35px Arial';p.fillText('PUZZLEVISION',800,160);p.fillStyle='#f5faff';p.font='bold 65px Georgia';p.fillText('Certificate of Achievement',800,285);p.font='30px Arial';p.fillStyle='#b5cad2';p.fillText('Presented to',800,370);let font=78;do{p.font='bold '+font+'px Arial';font-=2}while(p.measureText(name).width>1320&&font>24);p.fillStyle='#f5faff';p.fillText(name,800,478);p.strokeStyle='#80f6d8';p.beginPath();p.moveTo(340,515);p.lineTo(1260,515);p.stroke();p.font='32px Arial';p.fillStyle='#c0d8df';p.fillText('For successfully completing the '+rec.n+' × '+rec.n+' PUZZLEVISION challenge',800,595);p.font='bold 42px Arial';p.fillStyle='#80f6d8';p.fillText(timeText(rec.seconds)+'   •   '+rec.moves+' moves',800,680);p.fillStyle='#f5faff';p.font='26px Arial';p.fillText(new Date(rec.date).toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'}),800,760);p.font='bold 32px Arial';p.fillText('JEET BANERJEE',800,918);p.font='23px Arial';p.fillStyle='#b5cad2';p.fillText('Designed & Developed by',800,958);c.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='PUZZLEVISION-Certificate.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)},'image/png')
}
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else setStatus('Fullscreen is not supported in this browser.')}catch{setStatus('Fullscreen is not available here.')}};
document.addEventListener('fullscreenchange',()=>{$('fullscreen').innerHTML=document.fullscreenElement?'⛶ <span>Exit fullscreen</span>':'⛶ <span>Fullscreen</span>'});
window.addEventListener('pagehide',()=>{if(stream)stopCamera()});
function restartKeepMenu(){const was=!$('start').hidden;startPuzzle();$('start').hidden=!was}
function setLimit(on){limitOn=on;save('-limit',on);syncLimitUi();restartKeepMenu()}
function syncLimitUi(){$('limit-toggle').checked=limitOn;$('st-limit').classList.toggle('active',limitOn);$('st-limit').textContent='Move limit: '+(limitOn?'ON':'OFF')}
$('limit-toggle').onchange=()=>setLimit($('limit-toggle').checked);$('st-limit').onclick=()=>setLimit(!limitOn);
$('fail-retry').onclick=()=>startPuzzle();$('fail-free').onclick=()=>setLimit(false);$('fail-new').onclick=()=>randomDemo();
syncLimitUi();
function showMoveHint(){
 if(solved||busy||shooting||!$('start').hidden||!order.length)return;
 let from=-1,to=-1;
 if(mode==='slide'){const b=blankIdx(),d=(x,y)=>Math.abs(Math.floor(x/n)-Math.floor(y/n))+Math.abs(x%n-y%n);let best=-99,cand=[];
  for(let a=0;a<n*n;a++){if(!adj(a,b))continue;const v=order[a];let sc=d(a,v)-d(b,v);if(v===lastSlid)sc-=5;if(sc>best){best=sc;cand=[a]}else if(sc===best)cand.push(a)}
  from=cand[Math.floor(Math.random()*cand.length)];to=b}
 else{const wrong=order.map((v,i)=>i).filter(i=>order[i]!==i);if(!wrong.length)return;const pair=wrong.filter(j=>order[order[j]]===j),pool=pair.length?pair:wrong;from=pool[Math.floor(Math.random()*pool.length)];to=order[from]}
 cancelSelection();hint={from,to};refreshSelection();tone('count');
 hud('💡 HINT · '+(mode==='slide'?'SLIDE PIECE '+lab(order[from])+' INTO THE EMPTY SQUARE':'MOVE PIECE '+lab(order[from])+' TO THE PURPLE SLOT'),'info',4500);
 clearTimeout(hintT);hintT=setTimeout(()=>{hint=null;refreshSelection()},4500)}
$('hint-move').onclick=showMoveHint;
document.addEventListener('keydown',e=>{if((e.key==='h'||e.key==='H')&&!/INPUT|TEXTAREA/.test(e.target.tagName))showMoveHint()});
function lumOf(c){const v=parseInt(c.slice(1),16);return(.2126*(v>>16&255)+.7152*(v>>8&255)+.0722*(v&255))/255}
const CURSOR_COLORS=[['Cyan','#6fffd8'],['Red','#ff3b3b'],['Blue','#3b82ff'],['Yellow','#ffe14a'],['Orange','#ff8a1f'],['Green','#3dff6a'],['Pink','#ff5fd0'],['White','#ffffff'],['Black','#000000']];
CURSOR_COLORS.forEach(([name,c])=>{const b=document.createElement('button');b.type='button';b.className='sw';b.dataset.c=c;b.title=name;b.setAttribute('aria-label',name+' cursor');b.style.background=c;$('swatches').insertBefore(b,$('cursor-color'))});
function setCursorColor(c){cursorColor=c;save('-cursor',c);$('cursor-color').value=c;$('cursor-preview').style.borderColor=c;$('cursor-preview').style.background=c+'59';document.querySelectorAll('#swatches .sw').forEach(b=>b.classList.toggle('active',b.dataset.c.toLowerCase()===c.toLowerCase()))}
$('swatches').addEventListener('click',e=>{const b=e.target.closest('.sw');if(b)setCursorColor(b.dataset.c)});
$('cursor-color').addEventListener('input',e=>setCursorColor(e.target.value));setCursorColor(cursorColor);
function setPinchStyle(v,say){pinchStyle=v;save('-pinch',v);document.querySelectorAll('[data-pinch]').forEach(b=>b.classList.toggle('active',b.dataset.pinch===v));if(say)hud(v==='touch'?'🤏 TOUCH PINCH · touch thumb and index fingertips':'🤏 EASY PINCH · just bring your fingers close','info',1800)}
document.querySelectorAll('[data-pinch]').forEach(b=>b.addEventListener('click',()=>setPinchStyle(b.dataset.pinch,true)));setPinchStyle(pinchStyle,false);
function setShoot(on){shooting=on;arena.classList.toggle('shooting',on);$('shoot-bar').hidden=!on;if(on){cancelSelection();$('start').hidden=true;hud('📷 GET READY · PRESS CAPTURE','info')}else{hudUntil=0;$('gesture-hud').hidden=true}}
function showStart(msg=''){cancelSelection();setShoot(false);$('start-msg').textContent=msg;$('start').hidden=false}
async function enterShoot(){if(busy)return;$('start').hidden=true;if(!stream)await $('camera').onclick();if(stream)setShoot(true);else showStart($('status').textContent)}
const randomDemo=()=>startPuzzle(demoImage(variant=Math.floor(Math.random()*360)),'Random demo');
$('st-random').onclick=randomDemo;$('st-photo').onclick=enterShoot;$('retake').onclick=enterShoot;$('menu-btn').onclick=()=>showStart();
$('st-upload').addEventListener('change',e=>{if(!e.target.files[0])return;$('upload').files=e.target.files;$('upload').dispatchEvent(new Event('change'))});
$('shoot-go').onclick=doCapture;$('shoot-cancel').onclick=()=>setShoot(false);
$('stop-cam').onclick=()=>{cancelSelection();setShoot(false);if(stream||cameraPending)stopCamera();hud('■ STOPPED','warn',1200)};
$('new-demo').onclick=randomDemo;$('win-new').onclick=()=>{$('victory').hidden=true;randomDemo()};$('win-photo').onclick=()=>{$('victory').hidden=true;enterShoot()};
document.addEventListener('click',e=>{const b=e.target.closest('button[data-mode]');if(!b||busy)return;mode=b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x===b||x.dataset.mode===mode));restartKeepMenu()});
startPuzzle(demoImage(Math.floor(Math.random()*360)),'Random demo');renderGallery();$('start').hidden=false;
