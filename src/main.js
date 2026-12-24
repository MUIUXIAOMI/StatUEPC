import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
<canvas id="world"></canvas>
<div class="topbar"><b><i>РЖД</i> · 3D СТАНЦИЯ</b><span id="where">ПРИВОКЗАЛЬНАЯ ПЛОЩАДЬ</span></div>
<div class="hint" id="hint">Левый джойстик — движение · Правая часть экрана — обзор</div>
<div class="crosshair"></div>
<div class="joystick" id="stick"><div class="stick-knob" id="knob"></div></div>
<div class="lookzone" id="lookzone"></div>
<div class="actions"><button id="run">БЕГ</button><button id="jump">↑</button><button id="use">E</button></div>
<div class="toast" id="toast"></div>
<div class="start" id="start"><section><div class="logo">РЖД</div><h1>Железнодорожная станция</h1><p>3D-прогулка от первого лица. Исследуй вокзал, площадь, платформы и поезд.</p><button id="enter">НАЧАТЬ ИГРУ</button><small>Для лучшей работы открой на телефоне в горизонтальном режиме.</small></section></div>
`;
const canvas=document.querySelector('#world');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)); renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x9baab8); scene.fog=new THREE.Fog(0x9baab8,55,175);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.1,240);
const hemi=new THREE.HemisphereLight(0xdcecff,0x535b63,2.1); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe6ce,2.6); sun.position.set(-35,48,28); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-85,right:85,top:85,bottom:-85}); scene.add(sun);
const mats={
 concrete:new THREE.MeshStandardMaterial({color:0x777e84,roughness:.92}),
 wall:new THREE.MeshStandardMaterial({color:0xbfc4c8,roughness:.72}),
 dark:new THREE.MeshStandardMaterial({color:0x252c33,roughness:.65}),
 red:new THREE.MeshStandardMaterial({color:0xb91f2b,roughness:.5}),
 glass:new THREE.MeshPhysicalMaterial({color:0x547487,metalness:.45,roughness:.18,transparent:true,opacity:.88}),
 steel:new THREE.MeshStandardMaterial({color:0x71808b,metalness:.72,roughness:.32}),
 yellow:new THREE.MeshStandardMaterial({color:0xe9c83d,roughness:.8}),
 wood:new THREE.MeshStandardMaterial({color:0x805a3b,roughness:.8}),
 green:new THREE.MeshStandardMaterial({color:0x315e3d,roughness:1}),
 white:new THREE.MeshStandardMaterial({color:0xe8e9e7,roughness:.65})
};
function block(w,h,d,m,x,y,z,shadow=true){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;scene.add(o);return o}
function cylinder(r,h,m,x,y,z){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,18),m);o.position.set(x,y,z);o.castShadow=true;scene.add(o);return o}
function label(txt,x,y,z,w=10,h=2){
 const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');
 ctx.fillStyle='#20252b';ctx.fillRect(0,0,1024,256);ctx.fillStyle='#fff';ctx.font='bold 104px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,512,130);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex}));s.position.set(x,y,z);s.scale.set(w,h,1);scene.add(s);return s;
}
// Large modern terminal
block(62,13,17,mats.wall,0,6.5,-25); block(63,.65,17,mats.red,0,9.3,-25);
block(64,.5,18,mats.dark,0,13.2,-25);
block(24,9,.35,mats.glass,0,6.5,-16.2);
for(let x=-11;x<=11;x+=5.5) block(.18,8.8,.22,mats.steel,x,6.5,-15.95);
block(24,.65,1.2,mats.red,0,11.1,-15.8);
for(let x=-29;x<=29;x+=5.8){if(Math.abs(x)<13)continue;block(4.1,5.5,.18,mats.dark,x,5.4,-16.15);block(3.85,5.2,.08,mats.glass,x,5.4,-16.02)}
for(let x=-8;x<=8;x+=4)block(1.35,3.8,.22,mats.dark,x,1.9,-15.75);
label('РЖД  ·  ВОКЗАЛ',-20,10.8,-15.7,13,2.6);
label('КАССЫ  ·  ЗАЛ ОЖИДАНИЯ',0,8,-15.65,13,1.6);
// Forecourt, tactile paving, shelter
block(170,.55,115,mats.concrete,0,-.38,15,false);
block(48,.07,1.3,mats.yellow,0,-.04,-8,false);
block(22,.4,25,mats.dark,-43,6,-13);
for(let x of [-52,-44,-36])block(.35,6,.35,mats.steel,x,3,-13);
function bench(x,z){for(let i=0;i<4;i++)block(3.6,.18,.28,mats.wood,x,1.05,z+i*.32);for(let xx of [x-1.3,x+1.3]){block(.18,1.15,.18,mats.steel,xx,.6,z+.45);block(.18,.18,1.6,mats.steel,xx,.34,z+.45)}}
[-30,-12,15,34].forEach((x,i)=>bench(x,4+(i%2)*7));
function planter(x,z){block(4,.75,2.5,mats.dark,x,.38,z);for(let i=0;i<9;i++){const a=i*Math.PI*2/9;const bush=cylinder(.32,1.7,mats.green,x+Math.cos(a)*.7,1.4,z+Math.sin(a)*.4);bush.scale.set(1,.8,1)}}
[-35,-15,17,38].forEach(x=>planter(x,0));
for(let x=-56;x<=56;x+=18){block(.2,8,.2,mats.steel,x,4,10);block(2,.2,.8,mats.white,x,8,10);const l=new THREE.PointLight(0xffdca8,.85,19);l.position.set(x,7.6,10);scene.add(l)}
// Platforms and rails
for(let p=0;p<2;p++){const z=-51-p*9;block(170,.7,6,mats.wall,0,.1,z,false);block(170,.09,.55,mats.yellow,0,.5,z+2.35,false);
 for(let x=-82;x<84;x+=2.5)block(.17,.18,6,mats.wood,x,.2,z,false);
 for(const dz of [-1.25,1.25])block(170,.17,.18,mats.steel,0,.43,z+dz,false)}
// Passenger train, windows and doors
for(let i=0;i<5;i++){const x=-37+i*19;block(17.5,4.4,5.2,mats.white,x,2.9,-67);block(17.5,.65,.1,mats.red,x,1.55,-64.35);block(17.5,.3,.1,mats.red,x,4.8,-64.35);
 for(let j=0;j<5;j++){block(2.4,1.45,.12,mats.glass,x-6.2+j*3.1,3.5,-64.28)}
 block(1.3,2.8,.13,mats.red,x+1.2,2.5,-64.2);
 for(let xx of [x-5.8,x+5.8]){const wheel=cylinder(.7,.38,mats.dark,xx,.85,-64.2);wheel.rotation.z=Math.PI/2}}
label('ПЛАТФОРМА № 1',0,5.5,-47,10,2);
block(5,3.5,.3,mats.dark,28,4,-15);label('РАСПИСАНИЕ  ·  ПУТИ',28,4.3,-14.7,6,1.5);
// Distant catenary poles
for(let x=-75;x<=75;x+=20){block(.25,15,.25,mats.steel,x,7.5,-59);block(4,.18,.18,mats.steel,x,14.7,-59)}
// World boundary and collision with station facade / tracks
const obstacles=[{x:0,z:-25,w:62,d:17},{x:0,z:-51,w:170,d:6},{x:0,z:-60,w:170,d:6}];
const player={x:0,z:16,y:1.72,vy:0};let yaw=0,pitch=0,active=false,running=false;
const toast=document.querySelector('#toast');
function notify(t){toast.textContent=t;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2100)}
function collides(x,z){return obstacles.some(o=>Math.abs(x-o.x)<o.w/2+1&&Math.abs(z-o.z)<o.d/2+1)}
function interact(){if(player.z<-8&&player.z>-19&&Math.abs(player.x)<14)notify('Вокзал: главный вход, кассы и зал ожидания.');else if(player.z<-43)notify('Платформа. Рядом стоит пассажирский поезд.');else if(player.x>20&&player.z<-8)notify('Информационное табло станции.');else notify('Ты осматриваешь привокзальную площадь.')}
document.querySelector('#enter').addEventListener('click',()=>{active=true;document.querySelector('#start').classList.add('hidden');notify('Добро пожаловать на станцию!')});
document.querySelector('#use').addEventListener('click',interact);
document.querySelector('#run').addEventListener('touchstart',e=>{e.preventDefault();running=true},{passive:false});
document.querySelector('#run').addEventListener('touchend',()=>running=false);
document.querySelector('#jump').addEventListener('pointerdown',()=>{if(player.y<=1.73)player.vy=7.1});
// Virtual joystick
const stick=document.querySelector('#stick'),knob=document.querySelector('#knob');let joy={x:0,y:0},joyId=null;
function joyMove(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=r.width*.32,len=Math.hypot(dx,dy);if(len>max){dx*=max/len;dy*=max/len}joy.x=dx/max;joy.y=dy/max;knob.style.transform=`translate(${dx}px,${dy}px)`}
stick.addEventListener('pointerdown',e=>{joyId=e.pointerId;stick.setPointerCapture(joyId);joyMove(e)});
stick.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e)});
function joyEnd(){joyId=null;joy={x:0,y:0};knob.style.transform='translate(0,0)'}
stick.addEventListener('pointerup',joyEnd);stick.addEventListener('pointercancel',joyEnd);
// Drag on right side to look around; pointer capture keeps movement smooth
const look=document.querySelector('#lookzone');let lookId=null,lastX=0,lastY=0;
look.addEventListener('pointerdown',e=>{lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;look.setPointerCapture(lookId)});
look.addEventListener('pointermove',e=>{if(e.pointerId!==lookId||!active)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.004;pitch=Math.max(-1.25,Math.min(1.25,pitch-dy*.0035))});
look.addEventListener('pointerup',()=>lookId=null);look.addEventListener('pointercancel',()=>lookId=null);
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')interact();if(e.code==='Space'&&player.y<=1.73)player.vy=7.1});
addEventListener('keyup',e=>{keys[e.code]=false});
const clock=new THREE.Clock();
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04);
 if(active){
  let sx=joy.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),sy=joy.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);
  const mag=Math.hypot(sx,sy);if(mag>1){sx/=mag;sy/=mag}
  const sp=(running||keys.ShiftLeft?11:5.7)*dt;
  const dx=(sx*Math.cos(yaw)-sy*Math.sin(yaw))*sp,dz=(sx*Math.sin(yaw)+sy*Math.cos(yaw))*sp;
  const nx=THREE.MathUtils.clamp(player.x+dx,-78,78),nz=THREE.MathUtils.clamp(player.z+dz,-75,53);
  if(!collides(nx,player.z))player.x=nx;if(!collides(player.x,nz))player.z=nz;
  player.vy-=19*dt;player.y+=player.vy*dt;if(player.y<1.72){player.y=1.72;player.vy=0}
  camera.position.set(player.x,player.y,player.z);camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
  document.querySelector('#where').textContent=player.z<-42?'ПЛАТФОРМЫ И ПОЕЗД':player.z<-10?'ВОКЗАЛ':'ПРИВОКЗАЛЬНАЯ ПЛОЩАДЬ';
 }
 renderer.render(scene,camera);
}
frame();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
