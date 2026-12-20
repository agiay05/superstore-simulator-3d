import * as THREE from 'three';
import { STARTING_CASH } from '@marketverse/shared';
import { connectStore, type StoreRoom } from './network';

const root = document.querySelector<HTMLDivElement>('#app')!;
root.innerHTML = `
<div class="hud">
<header><div class="brand"><i>◆</i> MARKETVERSE 3D</div><div class="stats">ДЕНЬ <b>01</b>　 ДЕНЬГИ <b id="cash">$40</b>　 ЗАПАС <b id="stock">0</b>　 ПОКУПАТЕЛИ <b id="customers">0</b></div></header>
<div class="objective"><b>● МАГАЗИН ОТКРЫТ</b><small id="hint">E — принять поставку у коробки или обслужить очередь на кассе</small></div>
<div class="cross">＋</div><div class="bottom"><button id="action">E　ВЗАИМОДЕЙСТВИЕ</button><div class="help">WASD — движение　 МЫШЬ — обзор　 SHIFT — бег</div></div>
<div class="toast" id="toast"></div><div class="mobile"><button data-k="KeyW">▲</button><br><button data-k="KeyA">◀</button><button data-k="KeyS">▼</button><button data-k="KeyD">▶</button></div>
<div class="start" id="start"><section><div class="eyebrow">YOUR STORE. YOUR STORY.</div><input id="room-code" maxlength="12" placeholder="КОД КОМНАТЫ (необязательно)" style="margin-top:16px;padding:12px 14px;border:1px solid #ffffff35;border-radius:9px;background:#10231f;color:#fff;width:min(320px,80vw)"><h1>ТВОЙ МАГАЗИН.<br><em>ТВОИ ПРАВИЛА.</em></h1><p>Начни с небольшого магазина и преврати его в любимое место района.</p><button id="play">ОТКРЫТЬ МАГАЗИН　→</button></section></div>
</div>`;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9c5c6');
scene.fog = new THREE.Fog('#a9c5c6', 18, 48);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .1, 100);
camera.position.set(0, 1.7, 7);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
root.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe4f4ff, 0x354039, 2));
const sun = new THREE.DirectionalLight(0xffedcf, 3);
sun.position.set(-5, 10, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun);

const material = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: .72 });
function block(w: number, h: number, d: number, color: string, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh;
}
block(18, .2, 18, '#c5b9a2', 0, -.12, 0);
block(18, 5, .25, '#d7ded6', 0, 2.4, -9);
block(.25, 5, 18, '#d7ded6', -9, 2.4, 0);
block(.25, 5, 18, '#d7ded6', 9, 2.4, 0);
block(18, .18, 18, '#f2eee4', 0, 5, 0);
for (let i = -1; i <= 1; i++) { block(3.2, 2.5, .12, '#243b39', i * 5, 2.2, -8.84); block(3.05, 2.32, .08, '#a9c5c6', i * 5, 2.2, -8.75); }
for (let r = 0; r < 2; r++) {
  const x = r ? -3.2 : 3.2; block(3.2, .12, 1, '#3c5149', x, .35, -1.7);
  for (let level = 0; level < 3; level++) {
    block(3.2, .1, .95, '#3c5149', x, .75 + level * .85, -1.7);
    block(3.22, .06, .08, '#c59a60', x, .82 + level * .85, -1.22);
    for (let j = 0; j < 7; j++) block(.28, .35, .28, ['#d36d51', '#e4b64d', '#719a76', '#8c81b7'][(j + level) % 4], x - 1.3 + j * .43, 1 + level * .85, -1.7);
  }
}
const delivery = block(.85, .65, .7, '#bd8a50', -5, .36, 3.8);
block(.87, .07, .72, '#e6c58d', -5, .72, 3.8);
const till = block(2.4, 1.05, 1.1, '#435c54', 0, .53, 5);
block(.45, .3, .38, '#172c2a', -.65, 1.2, 4.8);
const buyer = new THREE.Group();
const body = new THREE.Mesh(new THREE.CapsuleGeometry(.32, .65, 4, 8), material('#6686a1')); body.position.y = .82;
const head = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), material('#d7a47f')); head.position.y = 1.48;
buyer.add(body, head); buyer.position.set(5, 0, -4); scene.add(buyer);
const remotePlayers = new Map<string, THREE.Group>();
function makeAvatar(skin = 'moss') {
  const avatar = new THREE.Group();
  const colors: Record<string, string> = { moss: '#668f70', ocean: '#6686a1', sunset: '#bd795e', violet: '#8875ad' };
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.28, .62, 4, 8), material(colors[skin] ?? colors.moss));
  torso.position.y = .82;
  const face = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), material('#d7a47f'));
  face.position.y = 1.48;
  avatar.add(torso, face); scene.add(avatar); return avatar;
}
function applyRemotePlayer(data: { sessionId: string; name?: string; x: number; z: number; skin?: string }) {
  if (data.sessionId === room?.sessionId) return;
  let avatar = remotePlayers.get(data.sessionId);
  if (!avatar) { avatar = makeAvatar(data.skin); remotePlayers.set(data.sessionId, avatar); }
  avatar.position.set(data.x, 0, data.z);
}

let cash = STARTING_CASH, stock = 0, active = false, yaw = 0, pitch = 0, room: StoreRoom | null = null;
const keys = new Set<string>();
const toast = document.querySelector<HTMLElement>('#toast')!;
function notify(message: string) { toast.textContent = message; toast.classList.add('show'); window.setTimeout(() => toast.classList.remove('show'), 1900); }
function updateCash(value: number) { cash = value; document.querySelector('#cash')!.textContent = '
function act() {
  if (!room) { notify('Подключись к комнате, чтобы играть.'); return; }
  if (camera.position.distanceTo(delivery.position) < 3) {
    room.send('restock');
  } else if (camera.position.distanceTo(till.position) < 3) {
    room.send('checkout');
  } else {
    notify('Подойди к коробке поставки или к кассе.');
  }
}

