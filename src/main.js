import './style.css';
import * as THREE from 'three';
import { createShowAtmosphere } from './show-atmosphere.js';
import { CharacterMotor } from './character-motor.js';
import { makeInPlace } from './motion.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const $ = (s) => document.querySelector(s);
const container = $('#scene');
const loading = $('#loading');
const keys = new Set();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let firstPerson = false;
let yaw = 0;
let pitch = .22;
let zoomDistance = 5.5;
let cameraDistance = zoomDistance;

let player, mixer, currentAction, idleAction;
let playerReady = false;
let performanceName = null;
const actions = new Map();
const locomotionSpeeds = new Map();
const actor = new THREE.Group();
actor.position.set(0, 0, 6);
actor.rotation.y = Math.PI;
const motor = new CharacterMotor(actor.position);
const velocity = motor.velocity;
const obstacles = [];
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { loading.textContent = 'Không khởi tạo được đồ họa 3D. Hãy bật tăng tốc phần cứng hoặc thử trình duyệt khác.'; }
if (renderer) init();
function init() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#202a48');
  scene.fog = new THREE.Fog('#202a48', 42, 100);
  scene.add(actor);
  const camera = new THREE.PerspectiveCamera(65, 1, .1, 130);
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .65, ...extra });
  const rose = mat('#d16f82'), gold = mat('#ffd89d'), dark = mat('#28354b'), wood = mat('#735466');
  function mesh(geometry, material, x, y, z, shadow = true) {
    const o = new THREE.Mesh(geometry, material); o.position.set(x,y,z); o.castShadow = shadow; o.receiveShadow = true; scene.add(o); return o;
  }
  const box = (w,h,d,m,x,y,z) => mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);
  scene.add(new THREE.HemisphereLight('#c2e0ff', '#49364e', 1.2));
  const key = new THREE.DirectionalLight('#ffe4b8', 1.8); key.position.set(6,22,10); key.castShadow=true; key.shadow.mapSize.set(1024,1024); Object.assign(key.shadow.camera,{left:-25,right:25,top:25,bottom:-25}); key.shadow.bias=-.001; scene.add(key);
  // A continuous 64 x 68 metre venue: main stage, runway and audience floor.
  box(64,.4,68,mat('#313e58'),0,-.25,10);
  box(44,.12,28,wood,0,-.02,-5);
  box(10,.14,26,wood,0,-.01,20);
  for(let x=-21;x<=21;x+=3) box(.025,.015,28,mat('#ca9790'),x,.05,-5);
  for(const side of [-1,1]){box(.12,.08,28,gold,side*22,.05,-5);box(.12,.08,26,gold,side*5,.07,20)}
  // Huge back wall with scalloped velvet curtain and LED birthday screen.
  box(48,14,1,dark,0,7,-20);
  const curtain = mat('#b74764');
  for(let i=0;i<38;i++){const x=-23+i*1.24;const o=mesh(new THREE.CylinderGeometry(.7,.7,14,12),curtain,x,7,-19.3);o.scale.z=.6;}
  box(22,8,.3,mat('#efb2a2'),0,7,-18.4);
  function sign(text,sub){const c=document.createElement('canvas');c.width=2048;c.height=768;const ctx=c.getContext('2d');ctx.fillStyle='#f8d4ba';ctx.fillRect(0,0,c.width,c.height);ctx.textAlign='center';ctx.fillStyle='#804255';ctx.font='bold 125px sans-serif';ctx.fillText(text,1024,280);ctx.font='bold 150px sans-serif';ctx.fillText(sub,1024,475);ctx.font='44px sans-serif';ctx.fillText('HÔM NAY, BẠN LÀ NGÔI SAO!',1024,620);const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:texture})}
  mesh(new THREE.PlaneGeometry(21.5,7.5),sign('HAPPY BIRTHDAY','HUY HOÀNG'),0,7,-18.2,false);
  for(let x=-10;x<=10;x+=2)mesh(new THREE.SphereGeometry(.1,8,8),mat('#ffe4a1',{emissive:'#ffba50',emissiveIntensity:2}),x,11.2,-18);
  // Trusses and overhead moving light beams.
  const beams=[];
  for(const z of [-15,0,14]){
    for(const side of [-1,1])box(.3,13,.3,gold,side*23,6.5,z);
    box(46,.3,.3,gold,0,13,z);
    for(let x=-18;x<=18;x+=9){box(.6,.55,.7,dark,x,12.6,z);const color=x%2===0?'#ffd599':'#f7a2c4';const spot=new THREE.SpotLight(color,75,30,.4,.65,1.1);spot.position.set(x,12,z);spot.target.position.set(x*.8,0,z+3);if(x===0)scene.add(spot,spot.target);const cone=mesh(new THREE.ConeGeometry(3.5,12,20,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.045,depthWrite:false,side:THREE.DoubleSide}),x,6,z,false);beams.push({spot,cone,x,z});}
  }
  // Speakers, balloons and a birthday cake you can walk up to.
  for(const side of [-1,1])for(const z of [-13,0]){box(1.8,3.6,1.5,dark,side*20,1.8,z);obstacles.push({x:side*20,z,r:1.5});for(let y=1;y<=3;y+=1.3){const speaker=mesh(new THREE.CylinderGeometry(.5,.5,.1,24),mat('#111b30'),side*20,y,z+.8);speaker.rotation.x=Math.PI/2;}}
  for(const side of [-1,1])for(let i=0;i<7;i++){const x=side*(17+Math.sin(i)*1.1),z=-16+(i%3)*.55,y=3+(i%4)*.65;const b=mesh(new THREE.SphereGeometry(.55,16,12),mat(['#f19cb7','#f7d28f','#94d5d1'][i%3]),x,y,z);b.scale.y=1.2;box(.016,y,.016,gold,x,y/2,z)}
  const cakeX=7,cakeZ=-9;
  mesh(new THREE.CylinderGeometry(1.5,1.5,.15,32),gold,cakeX,.1,cakeZ);
  for(let i=0;i<3;i++)mesh(new THREE.CylinderGeometry(1.25-i*.28,1.25-i*.28,.65,32),mat(i%2?'#ef99ae':'#fff1d5'),cakeX,.5+i*.65,cakeZ);
  for(let i=0;i<5;i++){let a=i*Math.PI*2/5;const x=cakeX+Math.cos(a)*.45,z=cakeZ+Math.sin(a)*.45;box(.08,.4,.08,rose,x,2.25,z);mesh(new THREE.SphereGeometry(.08,8,8),mat('#ffe193',{emissive:'#ffc35e',emissiveIntensity:3}),x,2.5,z)}
  obstacles.push({x:cakeX,z:cakeZ,r:1.9});
  // Seating surrounds the runway, giving the venue a readable scale.
  for(const side of [-1,1])for(let row=0;row<7;row++)for(let col=0;col<6;col++){const x=side*(8+col*2.5),z=11+row*3.5;box(1.5,.2,1.3,rose,x,.65,z);box(1.5,1.2,.2,rose,x,1.1,z+.6);for(const dx of [-.55,.55])box(.1,.65,.1,dark,x+dx,.3,z);obstacles.push({x,z,r:.9})}
  // Batch stationary meshes sharing materials: one draw call per material/shadow type.
  const batches=new Map();
  for(const object of [...scene.children]){if(!object.isMesh||!object.material.isMeshStandardMaterial)continue;object.updateMatrix();const id=object.material.uuid+object.castShadow;const batch=batches.get(id)||{material:object.material,shadow:object.castShadow,objects:[]};batch.objects.push(object);batches.set(id,batch)}
  for(const batch of batches.values()){if(batch.objects.length<2)continue;const geometries=batch.objects.map(o=>o.geometry.clone().applyMatrix4(o.matrix));const merged=mergeGeometries(geometries);if(merged){const combined=new THREE.Mesh(merged,batch.material);combined.castShadow=batch.shadow;combined.receiveShadow=true;scene.add(combined);batch.objects.forEach(o=>{scene.remove(o);o.geometry.dispose()})}geometries.forEach(g=>g.dispose())}
  const atmosphere=createShowAtmosphere(scene);
  let effectsPaused=reducedMotion;
  let showTime=0;
  const effectsButton=$('#effects-button');
  const updateEffectsButton=()=>{effectsButton.textContent=effectsPaused?'Bật hiệu ứng':'Dừng hiệu ứng';effectsButton.setAttribute('aria-pressed',String(!effectsPaused))};
  updateEffectsButton();
  effectsButton.onclick=()=>{effectsPaused=!effectsPaused;updateEffectsButton()};
  container.dataset.audience=String(atmosphere.audienceCount);
  container.dataset.ledPanels=String(atmosphere.ledPanelCount);
  // Use the model's own rig and authored clips inside a movement parent.
  const loader=new GLTFLoader();
  const audio = $('#birthday-audio');
  const musicButton = $('#music-button');
  let musicButtonUsed = false;
  let musicPlaying = false;
  let autoDanceEnabled = false;
  let lastDance = null;

  function updateMusicButton() {
    musicButton.textContent = audio.paused || audio.ended ? 'Phát nhạc ♫' : 'Tạm dừng ♫';
    musicButton.setAttribute('aria-pressed', String(!audio.paused && !audio.ended));
  }

  async function playMusic() {
    try {
      await audio.play();
    } catch (error) {
      updateMusicButton();
      if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') {
        musicButton.textContent = 'Thử phát lại ♫';
      }
    }
  }

  audio.addEventListener('play', () => {
    autoDanceEnabled = true;
    updateMusicButton();
  });
  audio.addEventListener('playing', () => { musicPlaying = true; });
  for (const event of ['pause', 'ended', 'error']) {
    audio.addEventListener(event, () => {
      musicPlaying = false;
      updateMusicButton();
    });
  }
  musicButton.onclick = () => {
    musicButtonUsed = true;
    if (audio.paused || audio.ended) void playMusic();
    else audio.pause();
  };

  async function loadPlayer(){
    const gltf=await loader.loadAsync('/assets/tripo_convert_15eb50cf-e3db-4627-b703-1ef3be496a4b.glb');player=gltf.scene;
    const clips=gltf.animations;
    const bounds=new THREE.Box3().setFromObject(player);const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());const scale=1.8/size.y;player.scale.setScalar(scale);player.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);player.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});actor.add(player);
    mixer=new THREE.AnimationMixer(player);
    for(const clip of clips){
      const locomotion=clip.name==='walk'||clip.name==='run';
      if(locomotion){
        const track=clip.tracks.find(t=>t.name==='pelvis.position'),pelvis=player.getObjectByName('pelvis');
        player.updateWorldMatrix(true,true);
        const travel=new THREE.Vector3().fromArray(track.values,track.values.length-3).sub(new THREE.Vector3().fromArray(track.values));
        travel.applyMatrix3(new THREE.Matrix3().setFromMatrix4(pelvis.parent.matrixWorld));travel.y=0;
        locomotionSpeeds.set(clip.name,travel.length()/clip.duration);
      }
      actions.set(clip.name,mixer.clipAction(locomotion?makeInPlace(clip,player):clip));
    }
    // No idle clip is supplied: hold a relaxed frame of “agree” between actions.
    idleAction=actions.get('agree');if(idleAction){idleAction.play();idleAction.paused=true;idleAction.time=.1;currentAction=idleAction;mixer.update(0)}
    const labels={walk:'Đi bộ tại chỗ',cheer:'Cổ vũ',dance_02:'Nhảy điệu 1',dance_05:'Nhảy điệu 2',agree:'Đồng ý',heart_pose:'Tạo hình trái tim',flip:'Nhào lộn',afraid:'Ngạc nhiên',box_02:'Đấm bốc',angry_02:'Giận dỗi',clap:'Vỗ tay',run:'Chạy tại chỗ'};
    $('#animation-select').innerHTML='';for(const name of actions.keys()){const option=new Option(labels[name]||name,name);$('#animation-select').add(option)}$('#animation-select').disabled=false;$('#play-animation').disabled=false;loading.hidden=true;loading.style.display='none';$('#state-label').textContent='Huy Hoàng · Sẵn sàng';playerReady=true;
  }
  async function loadStageGuest(){
    const {scene:guest}=await loader.loadAsync('/assets/tripo_convert_dc31f3bf-2c0d-44b9-8a27-90be13a631f9.glb');
    const bounds=new THREE.Box3().setFromObject(guest),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    const scale=1.75/size.y,x=-2.8,z=-11,stageTop=.04;
    guest.name='stage-guest';guest.scale.setScalar(scale);
    guest.position.set(x-center.x*scale,stageTop-bounds.min.y*scale,z-center.z*scale);
    // The supplied static mesh is dense; keep it out of the dynamic shadow pass.
    guest.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true}});
    scene.add(guest);obstacles.push({x,z,r:.45});
    container.dataset.stageGuestReady='true';
  }
  async function loadFriend() {
    const { scene: friend } = await loader.loadAsync('/assets/friend.glb');
    const bounds = new THREE.Box3().setFromObject(friend);
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 2 / bounds.getSize(new THREE.Vector3()).y;
    friend.scale.setScalar(scale);
    friend.position.set(-7 - center.x * scale, -bounds.min.y * scale, -9 - center.z * scale);
    scene.add(friend);
    obstacles.push({x:-7,z:-9,r:1.3});
  }

  loadPlayer().then(async () => {
    await Promise.all([
      loadFriend().catch(console.error),
      loadStageGuest().catch(error => {
        console.error(error);
        container.dataset.stageGuestReady = 'false';
      }),
    ]);
    if (!musicButtonUsed && audio.paused) void playMusic();
  }).catch(error => {
    console.error(error);
    loading.textContent = 'Không tải được nhân vật. Hãy tải lại trang để thử lại.';
  });

  function playNextDance() {
    const choices = ['dance_02', 'dance_05', 'heart_pose'].filter(name => name !== lastDance && actions.has(name));
    if (!choices.length) return;
    lastDance = choices[Math.floor(Math.random() * choices.length)];
    play(lastDance, false);
  }
  function play(name,loop=true){const next=actions.get(name);const loopMode=loop?THREE.LoopRepeat:THREE.LoopOnce;if(!next||(next===currentAction&&!next.paused&&next.loop===loopMode))return;if(currentAction)currentAction.fadeOut(.18);next.reset();next.enabled=true;next.paused=false;next.setEffectiveWeight(1);next.setEffectiveTimeScale(1);next.setLoop(loopMode,loop?Infinity:1);next.clampWhenFinished=!loop;next.fadeIn(.18).play();currentAction=next;}
  function idle(){if(!idleAction)return;if(currentAction!==idleAction||!idleAction.paused){currentAction?.fadeOut(.2);idleAction.reset().setEffectiveWeight(1).fadeIn(.2).play();idleAction.time=.1;idleAction.paused=true;currentAction=idleAction}}
  $('#play-animation').onclick=()=>{if(!player)return;autoDanceEnabled=false;keys.clear();velocity.set(0,0,0);performanceName=$('#animation-select').value;play(performanceName);$('#state-label').textContent=$('#animation-select').selectedOptions[0].text};
  $('#stop-animation').onclick=()=>{autoDanceEnabled=false;performanceName=null;idle()};
  function switchView(){firstPerson=!firstPerson;$('#camera-button').textContent=`Góc nhìn: ${firstPerson?'thứ nhất':'thứ ba'} · V`;$('#view-label').textContent=firstPerson?'Góc nhìn thứ nhất':'Góc nhìn thứ ba';}
  $('#camera-button').onclick=switchView;
  window.addEventListener('keydown',e=>{if($('#wish-dialog').open||['SELECT','INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){e.preventDefault();keys.add(k)}if(!e.repeat&&k==='v')switchView();if(!e.repeat&&k==='e'&&!$('#interaction').hidden)openWish()});
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
  document.querySelectorAll('[data-move]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.move)};for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,()=>keys.delete(b.dataset.move))});
  let drag=null;container.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};container.setPointerCapture(e.pointerId);container.focus()});container.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.005;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-drag.y)*.004,-.5,.95);drag.x=e.clientX;drag.y=e.clientY});for(const event of ['pointerup','pointercancel','lostpointercapture'])container.addEventListener(event,()=>drag=null);
  const setZoom=(amount)=>{zoomDistance=THREE.MathUtils.clamp(zoomDistance+amount,2,18)};
  container.addEventListener('wheel',e=>{e.preventDefault();setZoom(e.deltaY*.012)},{passive:false});
  $('#zoom-in').onclick=()=>setZoom(-1.5);$('#zoom-out').onclick=()=>setZoom(1.5);
  $('#reset-camera').onclick=()=>{zoomDistance=5.5;yaw=0;pitch=.22};
  const touches=new Map();let pinchDistance=null;
  container.addEventListener('pointerdown',e=>{touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2){drag=null;const [a,b]=[...touches.values()];pinchDistance=Math.hypot(a.x-b.x,a.y-b.y)}});
  container.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2){drag=null;const [a,b]=[...touches.values()],distance=Math.hypot(a.x-b.x,a.y-b.y);if(pinchDistance!==null)setZoom((pinchDistance-distance)*.035);pinchDistance=distance}});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])container.addEventListener(event,e=>{touches.delete(e.pointerId);pinchDistance=null});
  const resize=()=>{renderer.setSize(container.clientWidth,container.clientHeight);camera.aspect=container.clientWidth/container.clientHeight;camera.updateProjectionMatrix()};new ResizeObserver(resize).observe(container);resize();
  const clock=new THREE.Clock();const desired=new THREE.Vector3();const target=new THREE.Vector3();const cameraOffset=new THREE.Vector3();const direction=new THREE.Vector3();const up=new THREE.Vector3(0,1,0);const headOffset=new THREE.Vector3(0,1.5,0);const lookDirection=new THREE.Vector3();const cakePosition=new THREE.Vector3(cakeX,0,cakeZ);let initial=true;
  document.addEventListener('visibilitychange',()=>{keys.clear();motor.stop();clock.start()});
  renderer.setAnimationLoop(()=>{
    const dt=Math.min(clock.getDelta(),.1);
    const paused=$('#wish-dialog').open;
    if(player){const forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),side=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);const moving=!paused&&Boolean(forward||side);
      direction.set(side,0,-forward);if(moving)direction.normalize().applyAxisAngle(up,yaw);else direction.set(0,0,0);
      const speed=keys.has('shift')?4.5:1.6;
      const valid=(x,z)=>Math.abs(x)<30&&z>-17.5&&z<42&&!obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.4);
      if(!paused)motor.advance(dt,direction,speed,valid);
      actor.position.copy(motor.renderPosition);actor.rotation.y=motor.renderAngle;
      if(!paused&&velocity.lengthSq()>.001){performanceName=null;const gait=keys.has('shift')?'run':'walk';play(gait);currentAction?.setEffectiveTimeScale(THREE.MathUtils.clamp(velocity.length()/locomotionSpeeds.get(gait),.25,2));$('#state-label').textContent=keys.has('shift')?'Huy Hoàng · Đang chạy':'Huy Hoàng · Đang đi';
      }else if(!paused && !performanceName){
        if (autoDanceEnabled && musicPlaying && !audio.paused) {
          if (!lastDance || currentAction !== actions.get(lastDance) || currentAction.paused) playNextDance();
          $('#state-label').textContent = 'Huy Hoàng · Đang biểu diễn';
        } else {
          idle();
          $('#state-label').textContent = 'Huy Hoàng · Sẵn sàng';
        }
      }
      if(mixer&&!paused)mixer.update(dt);player.visible=!firstPerson;
      cameraDistance=THREE.MathUtils.damp(cameraDistance,zoomDistance,10,dt);const fov=firstPerson?THREE.MathUtils.mapLinear(cameraDistance,2,18,40,90):65;if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}target.copy(actor.position).add(headOffset);if(firstPerson){camera.position.copy(target);lookDirection.set(-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).add(target);camera.lookAt(lookDirection)}else{desired.set(Math.sin(yaw)*Math.cos(pitch)*cameraDistance,Math.sin(pitch)*cameraDistance+.6,Math.cos(yaw)*Math.cos(pitch)*cameraDistance);if(initial)cameraOffset.copy(desired);else cameraOffset.lerp(desired,1-Math.exp(-10*dt));camera.position.copy(target).add(cameraOffset);camera.lookAt(target)}initial=false;
      $('#interaction').hidden=actor.position.distanceTo(cakePosition)>3.5;
    }
    if(!effectsPaused&&!paused){
      showTime+=dt;
      atmosphere.update(showTime);
      beams.forEach((b,i)=>{b.spot.target.position.x=b.x+Math.sin(showTime*.35+i)*3});
    }
    container.dataset.showTime=String(showTime);
    renderer.render(scene,camera);
    // Read-only state for integration checks and diagnostics.
    container.dataset.zoom=String(cameraDistance);container.dataset.drawCalls=String(renderer.info.render.calls);container.dataset.position=JSON.stringify(actor.position.toArray());container.dataset.animation=currentAction?.getClip().name||'';container.dataset.view=firstPerson?'first':'third';container.dataset.ready=String(playerReady);
  });
}
function openWish(){keys.clear();$('#wish-dialog').showModal()}$('#wish-button').onclick=openWish;$('#interact-button').onclick=openWish;$('#close-dialog').onclick=()=>$('#wish-dialog').close();$('#celebrate-button').onclick=()=>$('#wish-dialog').close();$('#fullscreen-button').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('#fullscreen-button').textContent='Không hỗ trợ'}};
