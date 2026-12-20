import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
const $=s=>document.querySelector(s), scene=new THREE.Scene();
scene.background=new THREE.Color(0x9bb7c0);scene.fog=new THREE.Fog(0x9bb7c0,24,58);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,100);camera.position.set(0,1.68,8);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;$("#game").appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe5f5ff,0x59645b,2.1));
const key=new THREE.DirectionalLight(0xffefd9,3.2);key.position.set(-7,13,8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-18;key.shadow.camera.right=18;key.shadow.camera.top=18;key.shadow.camera.bottom=-18;scene.add(key);
const fill=new THREE.PointLight(0xd7efff,35,28);fill.position.set(0,3.4,-5);scene.add(fill);
const mat=(c,r=.75,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function box(parent,w,h,d,x,y,z,material){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
const floor=box(scene,28,.25,24,0,-.15,0,mat(0xb9b9b1,.92));floor.receiveShadow=true;
const wallMat=mat(0xe8e5dc), dark=mat(0x26373a), trim=mat(0x34494a), wood=mat(0x76513a), metal=mat(0x9ba9a9,.35,.65);
box(scene,28,4,.28,0,1.9,-12,wallMat);box(scene,.28,4,24,-14,1.9,0,wallMat);box(scene,.28,4,24,14,1.9,0,wallMat);
box(scene,27.7,.18,.12,0,.2,-11.78,mat(0x9aab9f));box(scene,.12,.18,23.7,-13.78,.2,0,mat(0x9aab9f));
for(let x=-10;x<=10;x+=5){box(scene,.045,3.3,.04,x,2,-11.82,mat(0xc9d2cd));}
for(let x=-9;x<=9;x+=6){const lamp=box(scene,2.5,.07,.45,x,3.78,0,mat(0xfff1cf,.4));const light=new THREE.PointLight(0xffedce,26,10);light.position.set(x,3.45,0);scene.add(light)}
// entrance glazing
for(let x=-4;x<=4;x+=2)box(scene,1.85,2.8,.08,x,1.4,11.82,mat(0x9bbec0,.2,.3));
function product(parent,x,y,z,color){const g=new THREE.Group();parent.add(g);box(g,.23,.3,.2,x,y,z,mat(color,.55));box(g,.18,.045,.205,x,y+.17,z,mat(0xf1dfb8));return g}
const objects=[];
function makeShelf(x,z){const g=new THREE.Group();g.position.set(x,0,z);for(let y=.35;y<2.1;y+=.48){box(g,2.25,.09,.78,0,y,0,wood);box(g,2.25,.035,.04,0,y+.06,.36,mat(0x99765a));for(let i=0;i<5;i++){const colors=[0xd66c50,0xd8a33f,0x4c9a91,0x7394bd,0x83a85b];product(g,-.85+i*.42,y+.2,-.08,colors[(i+Math.floor(y*4))%colors.length])}}box(g,2.3,.12,.85,0,.12,0,dark);objects.push({kind:"shelf",mesh:g,cost:1200});scene.add(g);return g}
function make(kind,x,z){let g;if(kind==="shelf")return makeShelf(x,z);g=new THREE.Group();g.position.set(x,0,z);
 if(kind==="fridge"){box(g,1.55,2.1,.85,0,1.05,0,mat(0x9eafb0,.3,.35));box(g,1.35,1.78,.035,0,1.12,.445,mat(0x6f9ca0,.22,.2));box(g,.05,1.5,.05,.57,1.1,.49,metal);box(g,1.58,.08,.9,0,2.12,0,dark);for(let i=0;i<4;i++)box(g,1.25,.035,.7,0,.55+i*.38,0,metal)}
 else if(kind==="checkout"){box(g,2.1,.95,1.1,0,.48,0,mat(0x354b4a));box(g,1.3,.12,.9,-.15,1,0,mat(0x1d2829));box(g,.5,.08,.5,.65,1.12,-.1,mat(0x1b2425));box(g,.3,.25,.04,.65,1.25,-.35,mat(0x8bc4a7));}
 else{const pot=box(g,.5,.45,.5,0,.22,0,mat(0x986346));const stem=box(g,.08,.8,.08,0,.8,0,mat(0x447c52));for(let i=0;i<6;i++){const a=i*Math.PI/3;const leaf=box(g,.18,.42,.09,Math.cos(a)*.22,1.05+Math.sin(a*.7)*.15,Math.sin(a)*.22,mat(i%2?0x4e985e:0x70ad6c));leaf.rotation.z=-Math.cos(a)*.6;leaf.rotation.x=Math.sin(a)*.5}}
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(g);objects.push({kind,mesh:g,cost:kind==="fridge"?3500:kind==="checkout"?2800:450});return g}
makeShelf(-4,-3.5);makeShelf(0,-3.5);makeShelf(4,-3.5);make("fridge",-9,-7);make("fridge",9,-7);make("checkout",8,8);
let money=25000,build=null,selected=null,yaw=0,pitch=0,locked=false,toastTimer;
function toast(t){$("#toast").textContent=t;$("#toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("#toast").classList.remove("show"),2200)}
function updateCash(){$("#cash").textContent="₽ "+money.toLocaleString("ru-RU")}
document.querySelectorAll("[data-build]").forEach(b=>b.onclick=()=>{build=b.dataset.build;$("#buildPanel").classList.add("hidden");toast("Коснитесь пола, чтобы разместить предмет")});
$("#playMode").onclick=()=>{$("#buildPanel").classList.add("hidden");build=null;toast("Магазин открыт. Осмотритесь!")};
$("#closePanel").onclick=()=>$("#buildPanel").classList.add("hidden");$("#menuToggle").onclick=()=>$("#buildPanel").classList.toggle("hidden");
const ray=new THREE.Raycaster(),center=new THREE.Vector2(0,0);
function place(){ray.setFromCamera(center,camera);const hit=ray.intersectObject(floor)[0];if(!hit)return;const cost={shelf:1200,fridge:3500,checkout:2800,plant:450}[build];if(money<cost){toast("Недостаточно средств");return}money-=cost;selected=make(build,THREE.MathUtils.clamp(hit.point.x,-11,11),THREE.MathUtils.clamp(hit.point.z,-9,9));updateCash();build=null;toast("Предмет размещён")}
renderer.domElement.addEventListener("click",()=>{if(build){place();return}if(!isMobile)renderer.domElement.requestPointerLock?.()});
document.addEventListener("pointerlockchange",()=>locked=document.pointerLockElement===renderer.domElement);
document.addEventListener("mousemove",e=>{if(locked){yaw-=e.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.0022,-1.15,1.15)}});
const isMobile=matchMedia("(pointer:coarse)").matches;let joyX=0,joyY=0,lookTouch=null,lastTouch=null;
const joy=$("#joystick"),stick=$("#stick");
if(isMobile){renderer.domElement.addEventListener("touchstart",e=>{for(const t of e.changedTouches){if(t.clientX>innerWidth*.42){lookTouch=t.identifier;lastTouch={x:t.clientX,y:t.clientY}}}},{passive:false});
renderer.domElement.addEventListener("touchmove",e=>{for(const t of e.changedTouches)if(t.identifier===lookTouch&&lastTouch){yaw-=(t.clientX-lastTouch.x)*.006;pitch=THREE.MathUtils.clamp(pitch-(t.clientY-lastTouch.y)*.006,-1.15,1.15);lastTouch={x:t.clientX,y:t.clientY}}},{passive:false});
renderer.domElement.addEventListener("touchend",e=>{for(const t of e.changedTouches)if(t.identifier===lookTouch){lookTouch=null;lastTouch=null}})}
function joyMove(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const len=Math.hypot(dx,dy),max=39;if(len>max){dx=dx/len*max;dy=dy/len*max}joyX=dx/max;joyY=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`}
joy.addEventListener("pointerdown",e=>{joy.setPointerCapture(e.pointerId);joyMove(e)});joy.addEventListener("pointermove",e=>{if(e.buttons)joyMove(e)});function joyEnd(){joyX=joyY=0;stick.style.transform="translate(0,0)"}joy.addEventListener("pointerup",joyEnd);joy.addEventListener("pointercancel",joyEnd);
$("#rotateObject").onclick=()=>{if(selected)selected.rotation.y+=Math.PI/2;else toast("Сначала разместите предмет")};
$("#actionBtn").onclick=()=>{const near=objects.find(o=>o.kind==="checkout"&&o.mesh.position.distanceTo(camera.position)<4);if(near){money+=250;updateCash();toast("Тестовая оплата: +₽ 250")}else toast("Подойдите к кассе или выберите строительство")};
const keys={};addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyR"&&selected)selected.rotation.y+=Math.PI/2;if(e.code==="Escape")$("#buildPanel").classList.toggle("hidden")});addEventListener("keyup",e=>keys[e.code]=false);
const npcMat=[mat(0x527b71),mat(0x9b6b4d),mat(0x526d9a),mat(0x8a8b57)],npcs=[];
for(let i=0;i<5;i++){const g=new THREE.Group();box(g,.42,.8,.28,0,.55,0,npcMat[i%4]);const head=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),mat(0xc99573));head.position.y=1.08;g.add(head);g.position.set(-8+i*3,0,-8+(i%2)*2);scene.add(g);npcs.push({mesh:g,phase:i*1.7,speed:.25+i*.04})}
const socket=window.io?.();const peers={},avatars={};socket?.on("player:update",p=>{peers[p.id]=p;if(!avatars[p.id]){const g=new THREE.Group();box(g,.45,1.3,.35,0,.65,0,mat(0x55a98b));scene.add(g);avatars[p.id]=g}avatars[p.id].position.set(p.x,0,p.z);avatars[p.id].rotation.y=p.yaw});socket?.on("player:left",id=>{delete peers[id];if(avatars[id]){scene.remove(avatars[id]);delete avatars[id]}});
let last=0,clock=new THREE.Clock();function animate(t){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04),forward=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joyY,side=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joyX;const speed=4.2*(keys.ShiftLeft?1.5:1);camera.position.x+=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed*dt;camera.position.z+=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*speed*dt;camera.position.x=THREE.MathUtils.clamp(camera.position.x,-12.5,12.5);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-10.5,10.5);camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;
npcs.forEach(n=>{n.phase+=dt*n.speed;n.mesh.position.x=THREE.MathUtils.clamp(n.mesh.position.x+Math.sin(n.phase)*dt*.6,-11,11);n.mesh.position.z=THREE.MathUtils.clamp(n.mesh.position.z+Math.cos(n.phase*.7)*dt*.45,-9,9);n.mesh.rotation.y=Math.atan2(Math.cos(n.phase),-Math.sin(n.phase))});$("#customers").textContent=npcs.length;
if(socket&&t-last>100){socket.emit("player:update",{x:camera.position.x,z:camera.position.z,yaw});last=t}$("#online").textContent=1+Object.keys(peers).length;renderer.render(scene,camera)}
animate(0);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
try{if(isMobile&&screen.orientation?.lock)screen.orientation.lock("landscape").catch(()=>{})}catch{}
toast("Добро пожаловать! Выберите строительство или начните игру.");
