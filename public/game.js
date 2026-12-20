import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
const root=document.querySelector("#game");
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9db7c2);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,250);camera.position.set(0,1.7,7);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x59636a,2));
const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(-5,12,7);sun.castShadow=true;scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(28,22),new THREE.MeshStandardMaterial({color:0xb8b8b2,roughness:.85}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
function wall(x,y,z,w,h,d){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:0xe4e1d8}));m.position.set(x,y,z);m.receiveShadow=true;scene.add(m)}
wall(0,2,-11,28,4,.3);wall(-14,2,0,.3,4,22);wall(14,2,0,.3,4,22);
const objects=[];function addObject(kind,x=0,z=0){let mesh, color=0x8c6545;
 if(kind==="shelf"){mesh=new THREE.Group();for(let y=.35;y<2;y+=.48){const board=new THREE.Mesh(new THREE.BoxGeometry(2,.09,.65),new THREE.MeshStandardMaterial({color:0x76513a}));board.position.y=y;mesh.add(board);for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.BoxGeometry(.2,.25,.2),new THREE.MeshStandardMaterial({color:[0xe6a33b,0x58a7a0,0xc85b55][i%3]}));p.position.set(-.75+i*.38,y+.17,0);mesh.add(p)}}}
 else{const sizes={fridge:[1.6,2.1,.8],checkout:[2,.95,1],plant:[.55,1,.55]};const geo=new THREE.BoxGeometry(...(sizes[kind]||[1,1,1]));mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:kind==="fridge"?0x9dbbc4:kind==="checkout"?0x393e47:0x4c8b52,metalness:.15,roughness:.6}));mesh.position.y=sizes[kind][1]/2;}
 mesh.position.x=x;mesh.position.z=z;mesh.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(mesh);objects.push(mesh);return mesh}
addObject("shelf",-4,-3);addObject("shelf",0,-3);addObject("shelf",4,-3);addObject("fridge",-8,-7);addObject("checkout",8,7);
const keys={};addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyR"&&selected)selected.rotation.y+=Math.PI/2});addEventListener("keyup",e=>keys[e.code]=false);
let yaw=0,pitch=0,locked=false,selected=null,build=null;renderer.domElement.addEventListener("click",()=>{if(!build)renderer.domElement.requestPointerLock()});document.addEventListener("pointerlockchange",()=>locked=document.pointerLockElement===renderer.domElement);document.addEventListener("mousemove",e=>{if(locked){yaw-=e.movementX*.002;pitch=Math.max(-1.1,Math.min(1.1,pitch-e.movementY*.002))}});
document.querySelectorAll("[data-build]").forEach(b=>b.onclick=()=>{build=b.dataset.build;document.exitPointerLock?.()});document.querySelector("#finish").onclick=()=>{build=null};
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2(0,0);renderer.domElement.addEventListener("click",e=>{if(build){ray.setFromCamera(mouse,camera);const hit=ray.intersectObject(floor)[0];if(hit){selected=addObject(build,hit.point.x,hit.point.z);build=null}}});
const socket=window.io?.();let peers={};socket?.on("player:update",p=>peers[p.id]=p);socket?.on("player:left",id=>delete peers[id]);
let last=0;function animate(t){requestAnimationFrame(animate);const f=.12*(keys.ShiftLeft?1.8:1),forward=(keys.KeyW?1:0)-(keys.KeyS?1:0),side=(keys.KeyD?1:0)-(keys.KeyA?1:0);camera.position.x+=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*f;camera.position.z+=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*f;camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;if(socket&&t-last>70){socket.emit("player:update",{x:camera.position.x,z:camera.position.z,yaw});last=t}document.querySelector("#online").textContent="Онлайн: "+(1+Object.keys(peers).length);renderer.render(scene,camera)}animate(0);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
