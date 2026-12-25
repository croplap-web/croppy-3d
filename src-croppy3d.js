// Crop Lap: Croppy 3D v2 (rigged Meshy model; clips: Idle, Casual_Walk; procedural wave/coffee/hop/spin/dance/nod/look)
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import ICON from '../icon.min.svg';
import WORD from '../word.min.svg';
import { makeChair, makeBrew, between, navyInk } from './brew.js';
import { setupUAL } from './ual.js';
import { makeBag, makeBear, makeEnv, makeBox, setFlaps, makeStand } from './pack.js';

const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const bell = t => Math.sin(Math.PI * cl(t));
// smooth in/out envelope: ramps up during [0,a], down during [1-b,1]
const env = (t, a = .18, b = .18) => ease(cl(t / a)) * ease(cl((1 - t) / b));

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _v1 = V(), _v2 = V(), _v3 = V(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();

// Rotate `bone` so that the direction bone->child points toward world direction `dir`, blended by w.
function aim(bone, child, dir, w) {
  if (w <= 0) return;
  bone.updateWorldMatrix(true, false); child.updateWorldMatrix(false, false);
  const bp = _v1.setFromMatrixPosition(bone.matrixWorld), cp = _v2.setFromMatrixPosition(child.matrixWorld);
  const cur = _v3.subVectors(cp, bp).normalize();
  const rot = _q1.setFromUnitVectors(cur, _v2.copy(dir).normalize());
  // world rotation -> local: q_local' = qp^-1 * rot * qp * q_local
  const qp = bone.parent.getWorldQuaternion(_q2);
  const ql = qp.clone().invert().multiply(rot).multiply(qp).multiply(bone.quaternion);
  bone.quaternion.slerp(ql, w);
}
// Rotate bone around a world axis by angle
function turnWorld(bone, axis, ang) {
  if (!ang) return;
  const qp = bone.parent.getWorldQuaternion(_q2);
  const r = _q1.setFromAxisAngle(axis, ang);
  bone.quaternion.premultiply(qp.clone().invert().multiply(r).multiply(qp));
}

function shadowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(20,40,50,.42)'); r.addColorStop(1, 'rgba(20,40,50,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Crop Lap takeaway cup: white body, navy sleeve, light-blue lid
function makeCup() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf7f9fa, roughness: .45 });
  const navy = new THREE.MeshStandardMaterial({ color: 0x274c59, roughness: .55 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x9fd3ee, roughness: .4 });
  // printed body: official Crop Lap icon + wordmark on the front (u=.5 after offset faces +Z)
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const cx = cv.getContext('2d');
  cx.fillStyle = '#6a9fd3'; cx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.offset.x = .5; tex.wrapS = THREE.RepeatWrapping;
  const draw = (svg, x, y, w, h) => new Promise(r => { const im = new Image(); im.onload = () => { cx.drawImage(navyInk(im, w, h), x, y, w, h); tex.needsUpdate = true; r(); }; im.onerror = r; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  draw(ICON, 256 - 80, 18, 160, 144); draw(WORD, 256 - 85, 168, 170, 50);
  const printed = new THREE.MeshStandardMaterial({ map: tex, roughness: .45 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.075, .058, .2, 32, 1, true), printed); g.add(body);
  const base = new THREE.Mesh(new THREE.CircleGeometry(.058, 24), new THREE.MeshStandardMaterial({ color: 0x6a9fd3, roughness: .45 })); base.rotation.x = Math.PI / 2; base.position.y = -.1; g.add(base);
  const brown = new THREE.MeshStandardMaterial({ color: 0x4a2a1c, roughness: .5 });
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .022, 28), brown); lid.position.y = .11; g.add(lid);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(.06, .074, .018, 28), brown); top.position.y = .129; g.add(top);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.012, 10, 8), brown); dot.position.set(0, .138, .042); g.add(dot);
  // steam
  const st = document.createElement('canvas'); st.width = st.height = 64; const sg = st.getContext('2d');
  const rg = sg.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,255,255,.85)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); sg.fillStyle = rg; sg.fillRect(0, 0, 64, 64);
  const smat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(st), transparent: true, depthWrite: false });
  g.userData.steam = [0, 1, 2].map(i => { const s = new THREE.Sprite(smat.clone()); s.scale.setScalar(.06); g.add(s); return s; });
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}

// Actions: dur in seconds; f(t) returns layer weights/params
const ACTIONS = {
  jump: { dur: .8 }, pack: { dur: 8 }, hang: { dur: 1.3 }, brew: { dur: 17 }, chill: { dur: 13 }, wave: { dur: 2.6 }, coffee: { dur: 7 }, hop: { dur: 1.1 }, spin: { dur: 1.5 }, dance: { dur: 2.8 }, nod: { dur: 1.2 }, look: { dur: 2.6 }, walk: { dur: 3.4 },
};

export async function mount(el, opt = {}) {
  const W = () => el.clientWidth || 300, H = () => el.clientHeight || 360;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!opt.manual });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(W(), H());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .9;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe3ff, 1.2); rim.position.set(-3, 2, -3); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9cb8c4, .5));

  const cam = new THREE.PerspectiveCamera(28, W() / H(), .1, 50);
  const camZ = opt.camZ || 5.1, camY = opt.camY ?? .12;
  cam.position.set(0, camY + .08, camZ); cam.lookAt(0, camY, 0);

  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = opt.data ? await loader.parseAsync(opt.data, '') : await loader.loadAsync(opt.src || 'croppy.glb');
  const model = gltf.scene;
  let mesh; model.traverse(o => { if (o.isSkinnedMesh || (o.isMesh && !mesh)) mesh = o; });
  mesh.frustumCulled = false;
  const mat = mesh.material; mat.metalness = 0; mat.metalnessMap = null; mat.roughness = .62; mat.side = THREE.FrontSide;
  const B = n => model.getObjectByName('mixamorig' + n) || model.getObjectByName('mixamorig:' + n);
  const bone = { hips: B('Hips'), spine: B('Spine'), spine2: B('Spine2'), neck: B('Neck'), head: B('Head'),
    lUp: B('LeftUpLeg'), lLeg: B('LeftLeg'), lFoot: B('LeftFoot'), rUp: B('RightUpLeg'), rLeg: B('RightLeg'), rFoot: B('RightFoot'),
    rArm: B('RightArm'), rFore: B('RightForeArm'), rHand: B('RightHand'), lArm: B('LeftArm'), lFore: B('LeftForeArm'), lHand: B('LeftHand') };

  // normalize: height 2, feet at y=-1 (model units: 1.9 tall)
  const k = 2 / 1.9; model.scale.setScalar(k); model.position.set(0, -1, 0);
  const pivot = new THREE.Group(); pivot.add(model); // feet pivot
  const root = new THREE.Group(); root.add(pivot); scene.add(root);
  // dance = motion-captured clip (Quaternius UAL, CC0) retargeted at runtime; everything else stays procedural
  model.updateMatrixWorld(true);
  const ualUrl = opt.ual !== undefined ? opt.ual : (typeof opt.src === 'string' && /croppy\.glb$/.test(opt.src) ? opt.src.replace(/croppy\.glb$/, 'dance.glb') : null);
  let U = null, dn = 0; if (ualUrl) { try { U = await setupUAL(loader, ualUrl, model, B, aim, opt); } catch (e) { U = null; } }

  // official Crop Lap logo printed clearly on the apron: a patch conformed to the apron surface (raycast in bind pose), riding the spine bone
  if (opt.apron !== false) { model.updateMatrixWorld(true);
    const aw = opt.apronW || .6, ah = aw * .767, ay = opt.apronY ?? -.2, nx = 16, ny = 14, pg = new THREE.PlaneGeometry(aw, ah, nx, ny), pp = pg.attributes.position;
    // surface depth of the apron under each patch vertex (precomputed by raycasting the bind pose; 17x15 grid)
    const AZ = [329,340,358,377,395,408,421,429,432,429,420,406,390,370,352,331,324,326,341,361,380,397,411,423,431,434,431,423,409,392,373,354,333,322,323,342,364,383,399,414,425,433,436,433,426,412,394,376,356,335,320,319,345,367,388,404,417,428,435,438,436,429,415,398,380,361,338,316,320,348,371,392,408,420,431,438,440,438,432,419,403,384,365,342,318,321,350,375,395,411,423,434,440,443,441,435,423,407,389,369,346,318,320,351,377,396,413,426,436,442,445,443,437,426,411,393,371,347,318,317,348,375,396,414,428,438,445,447,445,438,428,413,394,372,347,316,313,345,372,395,415,429,440,446,449,446,439,429,415,395,372,344,313,308,341,370,395,415,430,441,447,450,447,441,431,415,395,370,341,308,315,349,378,403,424,439,450,458,461,458,450,439,424,403,378,349,315,300,337,369,395,415,428,442,449,451,447,441,431,414,395,369,338,302,294,333,366,392,411,427,438,445,447,445,437,427,411,392,365,333,294,293,332,367,392,411,425,436,443,446,443,435,425,411,392,366,331,292,292,331,366,392,411,425,435,443,445,443,435,425,411,391,366,331,293];
    if (opt.apronCompute) { const rc = new THREE.Raycaster(), ms = []; model.traverse(o => { if (o.isMesh) ms.push(o); }); const out = [];
      for (let i = 0; i < pp.count; i++) { rc.set(V(pp.getX(i), pp.getY(i) + ay, 3), V(0, 0, -1)); const h = rc.intersectObjects(ms, false)[0]; out.push(h ? Math.round(h.point.z * 1000 + 4) : 300); } window.__AZOUT = out; }
    for (let i = 0; i < pp.count; i++) pp.setXYZ(i, pp.getX(i), pp.getY(i) + ay, (AZ[i] || 400) / 1000);
    pg.computeVertexNormals();
    const c = document.createElement('canvas'); c.width = 600; c.height = 460; const cx = c.getContext('2d');
    const g2 = cx.createRadialGradient(300, 215, 230, 300, 215, 300); g2.addColorStop(0, 'rgba(246,240,229,1)'); g2.addColorStop(1, 'rgba(246,240,229,0)'); cx.fillStyle = g2; cx.fillRect(0, 0, 600, 460);
    const at = new THREE.CanvasTexture(c); at.colorSpace = THREE.SRGBColorSpace; at.anisotropy = 4;
    const dr = (svg, x, y, w, h, b) => { const im = new Image(); im.onload = () => { const ink = navyInk(im, w, h, '#0b1f47'); for (let a = 0; a < 6.28; a += .785) cx.drawImage(ink, x + Math.cos(a) * b, y + Math.sin(a) * b, w, h); cx.drawImage(ink, x, y, w, h); at.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); };
    dr(ICON, 180, 4, 240, 216, 4.5); dr(WORD, 24, 232, 552, 159, 4.5);
    const am = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: at, transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    scene.add(am); (bone.spine || bone.hips).attach(am); }

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -1.0; scene.add(sh);

  const cup = makeCup(); cup.visible = false; scene.add(cup);
  let packP = null, packObjs = [], packX = 0, packFace = 0, packY = 0; const P0 = 1, PI_ = 2.1;
  let brewP = null, brewX = 0, chairP = null, chX0 = 0, chS = 0, seatH = .5; const SK = 1.9, SS = 2.3;

  // animation clips
  const mixer = new THREE.AnimationMixer(model);
  const clip = n => gltf.animations.find(a => a.name === n);
  const aWalk = mixer.clipAction(clip(opt.walkClip || 'Walking') || clip('Casual_Walk'));
  const rest = []; model.traverse(o => { if (o.isBone) rest.push([o, o.quaternion.clone(), o.position.clone()]); });
  aWalk.play(); aWalk.setEffectiveWeight(0); const wSpd = opt.walkSpeed || .8; aWalk.timeScale = 1.1 * wSpd / .5;
  let hangR = true, wPre = .4, wPost = .4, hangH = .5, sitting = false, sitW = 0, walkW = 0, walkDur = 3.4, onDone = null, jumpH = .5, pointW = 0, pointUntil = -1, pointL = true, pointBoth = false;
  const gP = V(), gPlane = new THREE.Plane(V(0, 0, 1), 0), pointP = V(), ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 0, 1), -.3);

  // state
  let act = null, actT = 0, posX = 0, fromX = 0, toX = 0, face = 0, dragging = false, lastX = 0, yaw = 0, yawV = 0;
  const look = new THREE.Vector2(), lookT = new THREE.Vector2();
  const clock = new THREE.Timer(); let time = 0, visible = true, raf = 0, idleNext = 4, hasPtr = false, ptrT = 0, lastAct = '';
  const UP = V(0, 1, 0), RIGHT = V(1, 0, 0), FWD = V(0, 0, 1);

  function update(dt) {
    time += dt;
    let a = act, t = 0;
    if (act) {
      actT += dt / (act === 'walk' ? walkDur : ACTIONS[act].dur); t = actT;
      if (actT >= 1) { if (act === 'walk' || act === 'jump' || act === 'hang') posX = toX; if (onDone) { const f = onDone; onDone = null; setTimeout(f, 0); } lastAct = act; act = null; a = null; idleNext = time + 2.5 + Math.random() * 3; }
    } else if (!opt.manual && time > idleNext && lastAct !== 'pack') { if (opt.idle === false) { idleNext = time + 8 + Math.random() * 6; play(['nod', 'look', 'wave', 'coffee'][Math.floor(Math.random() * 4)]); } else pickIdle(); }

    // chill = bring a chair from the left, sit and sip slowly
    let cupE = -1, cupSip = 0, chSit = -1, chWalk = 0, chX = 0, chFace = 0, chGrab = 0, chRel = 0;
    if (a === 'chill') { const T = t * 13, S = chS;
      if (!chairP) { scene.add(chairP = makeChair(seatH)); }
      const w1 = ease(cl((T - .2) / 1.2)), dr = ease(cl((T - 1.9) / 1.7)), st = ease(cl((T - 3.7) / .9));
      chX = S - .65 * w1 + 1.35 * dr - .7 * st;
      const cx = chX0 + 1.35 * dr, rot = 1 - ease(cl((T - 3.7) / .8)); chairP.position.set(cx, -1, -.22 * (1 - rot)); chairP.rotation.y = -Math.PI / 2 * rot; chairP.rotation.z = Math.sin(T * 9) * .02 * (T > 1.9 && T < 3.6 ? 1 : 0);
      chairP.scale.setScalar(ease(cl(T / .4)) * (1 - ease(cl((T - 12.3) / .6)))); chairP.visible = true;
      chWalk = (T > .3 && T < 1.35) || (T > 2 && T < 3.5) || (T > 3.8 && T < 4.5) ? 1 : 0;
      aWalk.timeScale = (T > 1.9 && T < 3.6 ? -1 : 1) * Math.abs(aWalk.timeScale);
      chFace = T < 3.7 ? -1.2 : -1.2 * (1 - ease(cl((T - 3.7) / .8)));
      chGrab = cl((T - 1.4) / .4) * (1 - cl((T - 3.6) / .3));
      chSit = T > 4.6 && T < 11.7 ? 1 : 0;
      chRel = cl((T - 5) / .8) * (1 - cl((T - 11.2) / .5));
      cupE = ease(cl((T - 5.4) / .6)) * (1 - ease(cl((T - 10.8) / .6)));
      cupSip = Math.max(bell((T - 6.4) / 1.6), bell((T - 8.7) / 1.6));
    } else if (chairP) { chairP.visible = false; aWalk.timeScale = Math.abs(aWalk.timeScale); }
    packFace = 0; packY = 0;
    if (a === 'pack') { const T = t * ACTIONS.pack.dur, n = packObjs.length, k0 = Math.floor((T - P0) / PI_);
      if (T > P0 && k0 < n) { const u = (T - P0) / PI_ - k0; packFace = u < .2 ? -.55 * ease(u / .2) : u < .32 ? -.55 : u < .62 ? -.55 + 1.2 * ease((u - .32) / .3) : u < .78 ? .65 : .65 * (1 - ease((u - .78) / .22)); }
      const te = T - (P0 + n * PI_ + 1.15); if (te > 0 && te < .6) packY = Math.sin(te / .6 * Math.PI) * .12; }
    // walk clip weight
    const wantWalk = (a === 'walk' && t * walkDur > wPre * .75 && t * walkDur < walkDur - wPost * .9) || chWalk ? 1 : 0;
    walkW += (wantWalk - walkW) * Math.min(1, dt * 6);
    aWalk.setEffectiveWeight(walkW);
    for (const [o, q, p] of rest) { o.quaternion.copy(q); o.position.copy(p); }
    dn = U && a === 'dance' ? env(t, .1, .12) : 0; if (dn > 0) U.mix(dt, { Dance_Loop: 1 });
    mixer.update(dt);

    // root transforms
    let y = 0, sq = 0, rx = 0, ry = 0, rz = 0, ce = 0;
    // coffee = drink (first 6.2s) + energized reaction: happy bounces, fist pumps, then a proud pose
    let joy = 0; if (a === 'coffee') { const T = t * 7; ce = cl((T - 3) / 4); t = cl(T / 3); joy = T > 1.45 && T < 3.1 ? cl((T - 1.45) / 1.65) : 0;
      if (joy > 0) { y = Math.abs(Math.sin(joy * Math.PI * 3)) * .08 * (1 - joy * .5); sq = -Math.max(0, Math.cos(joy * Math.PI * 6)) * .035; }
      if (ce > 0) { const b = cl(ce / .62); y = Math.abs(Math.sin(b * Math.PI * 3)) * .13 * (1 - b * .4) * (ce < .62 ? 1 : 0); sq = ce < .62 ? -Math.max(0, Math.cos(b * Math.PI * 6)) * .05 : -bell(cl((ce - .62) / .12)) * .06; } }
    if (a === 'hop') {
      if (t < .2) sq = -bell(t / .2 / 2) * .1;
      else if (t < .74) { const u = (t - .2) / .54; y = 4 * u * (1 - u) * .3; sq = u < .5 ? .06 * (1 - u * 2) : 0; }
      else sq = -bell((t - .74) / .26) * .08;
    } else if (a === 'spin') { ry = ease(t) * Math.PI * 2; y = bell(t) * .1; }
    else if (a === 'jump') {
      if (t < .2) sq = -bell(t / .2 / 2) * .12;
      else if (t < .8) { const u = (t - .2) / .6; y = 4 * u * (1 - u) * jumpH; sq = u < .5 ? .07 * (1 - u * 2) : 0; }
      else sq = -bell((t - .8) / .2) * .1;
    }
    else if (a === 'hang') {
      // one-hand vault: plant a hand on the grab point G, swing the body over it, land on the other side
      const dir = Math.sign(toX - fromX) || -1, gx = gP.x, a0 = gx - dir * .42, a1 = gx + dir * .75;
      if (t < .25) { const u = t / .25; root.position.x = fromX + (a0 - fromX) * u; y = Math.sin(u * Math.PI / 2) * .04; }
      else if (t < .72) { const u = (t - .25) / .47, sw = Math.sin(u * Math.PI); root.position.x = a0 + (a1 - a0) * u; y = .04 + sw * hangH; rz = -dir * .55 * sw; }
      else { const u = (t - .72) / .28; root.position.x = a1 + (toX - a1) * u; y = .04 * (1 - u); sq = -bell(u) * .1; }
    }
    else if (a === 'dance' && !U) { const e = env(t, .12, .12); rz = Math.sin(t * Math.PI * 8) * .12 * e; y = Math.abs(Math.sin(t * Math.PI * 8)) * .06 * e; ry = Math.sin(t * Math.PI * 4) * .4 * e; }
    if (a === 'walk') { const T = t * walkDur, u = cl((T - wPre) / (walkDur - wPre - wPost)), sm = (wPre && wPost) ? u * u * (3 - 2 * u) * .25 + u * .75 : u; root.position.x = fromX + (toX - fromX) * sm; const dir = Math.sign(toX - fromX); face += ((wPost === 0 || T < walkDur - wPost - .05 ? dir * 1.2 : 0) - face) * Math.min(1, dt * 8); }
    else if (a === 'pack') { root.position.x = posX; face += (packFace - face) * Math.min(1, dt * 9); }
    else if (a === 'chill') { root.position.x = chX; face += (chFace - face) * Math.min(1, dt * 8); }
    else if (a === 'brew') { root.position.x = posX; face += ((t < .87 ? -.5 : 0) - face) * Math.min(1, dt * 4); }
    else if (a === 'hang') { const dir = Math.sign(toX - fromX); face += (dir * (t > .15 && t < .75 ? .6 : 1.2) - face) * Math.min(1, dt * 9); }
    else if (a === 'jump') { const u = cl((t - .2) / .6); root.position.x = fromX + (toX - fromX) * (u * u * (3 - 2 * u)); const dir = Math.sign(toX - fromX); face += ((t < .85 ? dir * .55 : 0) - face) * Math.min(1, dt * 9); }
    else { root.position.x = posX; face += (0 - face) * Math.min(1, dt * 7); }
    sh.position.x = root.position.x;
    if (!dragging) { yawV *= .92; yaw += yawV; yaw *= .965; }
    pivot.scale.set(1 - sq * .6, 1 + sq, 1 - sq * .6);
    sitW += ((chSit >= 0 ? chSit : sitting ? 1 : 0) - sitW) * Math.min(1, dt * 4);
    pivot.position.y = y + packY - .4 * sitW;
    pivot.rotation.set(rx, yaw + face + ry, rz);
    sh.scale.setScalar(1 - y * .9); sh.material.opacity = (1 - y * 1.2) * (1 - sitW);
    model.updateMatrixWorld(true);

    // procedural bone layers (applied on top of the clip pose)
    if (dn > 0) { pivot.position.y += U.apply(dn) * k; model.updateMatrixWorld(true); }
    { const br = Math.sin(time * 2.2), iw = (1 - walkW) * (1 - dn);
      turnWorld(bone.spine, RIGHT, br * .025 * iw); turnWorld(bone.spine2, FWD, Math.sin(time * 1.1) * .03 * iw);
      turnWorld(bone.rArm, FWD, (-.06 + Math.sin(time * 2.2 + .5) * .05) * iw); turnWorld(bone.lArm, FWD, (.06 - Math.sin(time * 2.2 + .5) * .05) * iw); }
    if (!act && !hasPtr) lookT.set(Math.sin(time * .5) * .45, Math.sin(time * .37) * .15);
    look.lerp(lookT, Math.min(1, dt * 5));
    const lookW = a === 'spin' || a === 'coffee' || a === 'brew' || a === 'chill' || a === 'pack' ? .2 : 1;
    turnWorld(bone.neck, UP, look.x * .35 * lookW); turnWorld(bone.head, UP, look.x * .3 * lookW);
    turnWorld(bone.head, RIGHT, look.y * .25 * lookW);

    { const want = time < pointUntil && (!a || a === 'nod' || a === 'look') ? 1 : 0; pointW += (want - pointW) * Math.min(1, dt * 6);
      if (pointW > .01 && pointBoth) { // both hands present the target ("right here!"), with an inviting pulse
        const pu = Math.sin(time * 6.5) * .5 + .5;
        for (const [arm, fore, hand, sx] of [[bone.lArm, bone.lFore, bone.lHand, 1], [bone.rArm, bone.rFore, bone.rHand, -1]]) {
          // hands open outward and forward-down toward the target, framing the apron logo instead of covering it
          const dn = pointP.y < root.position.y + .3, d = V(sx * .4 + cl((pointP.x - root.position.x) * .2, -.25, .25), dn ? -.6 - .3 * pu : .1 + .2 * pu, .6).normalize();
          aim(arm, fore, d, pointW); fore.updateWorldMatrix(true, false); aim(fore, hand, d.clone().add(V(0, .25 * pu, 0)).normalize(), pointW); }
        const lx = cl((pointP.x - root.position.x) * .5, -.4, .4); turnWorld(bone.neck, UP, lx * pointW); turnWorld(bone.head, RIGHT, (pointP.y < root.position.y + .3 ? .3 : -.05) * pointW); }
      else if (pointW > .01) { const arm = pointL ? bone.lArm : bone.rArm, fore = pointL ? bone.lFore : bone.rFore, hand = pointL ? bone.lHand : bone.rHand;
        arm.updateWorldMatrix(true, false); const sp = V().setFromMatrixPosition(arm.matrixWorld); const d = pointP.clone().sub(sp); d.y = Math.max(d.y, -.15 * d.length()); d.z += .35; d.normalize();
        aim(arm, fore, d, pointW); fore.updateWorldMatrix(true, false); aim(fore, hand, d, pointW);
        turnWorld(bone.neck, UP, (pointL ? .35 : -.35) * pointW); } }
    if (sitW > .01) { const sw = Math.sin(time * (a === 'chill' ? .9 : 2.4)) * (a === 'chill' ? .07 : .12);
      aim(bone.lUp, bone.lLeg, V(.12, -.12, 1), sitW); aim(bone.rUp, bone.rLeg, V(-.12, -.12, 1), sitW);
      bone.lLeg.updateWorldMatrix(true, false); bone.rLeg.updateWorldMatrix(true, false);
      aim(bone.lLeg, bone.lFoot, V(0, -1, .25 + sw), sitW); aim(bone.rLeg, bone.rFoot, V(0, -1, .25 - sw), sitW); }
    if (a === 'wave') {
      const e = env(t, .2, .22), s = Math.sin(t * Math.PI * 7);
      aim(bone.rArm, bone.rFore, V(-.55, .8, .2), e);
      bone.rFore.updateWorldMatrix(true, false);
      aim(bone.rFore, bone.rHand, V(-.15 + s * .45, 1, .25), e);
      turnWorld(bone.head, FWD, -.12 * e); turnWorld(bone.spine2, FWD, .06 * e * s);
    }
    if (a === 'nod') { const e = env(t, .15, .15); turnWorld(bone.head, RIGHT, Math.sin(t * Math.PI * 4) * .28 * e); }
    if (a === 'look') { const e = env(t, .2, .2); turnWorld(bone.neck, UP, Math.sin(t * Math.PI * 2) * .55 * e); turnWorld(bone.head, RIGHT, -.12 * e); }
    if (a === 'hang') { const dir = Math.sign(toX - fromX) || -1, e = cl((t - .05) / .15) * cl((.58 - t) / .1), R = hangR;
      const A = R ? bone.rArm : bone.lArm, F = R ? bone.rFore : bone.lFore, Hd = R ? bone.rHand : bone.lHand, oa = R ? bone.lArm : bone.rArm, OF = R ? bone.lFore : bone.rFore;
      A.updateWorldMatrix(true, false); const sp = V().setFromMatrixPosition(A.matrixWorld), d = gP.clone().sub(sp);
      aim(A, F, d, e); F.updateWorldMatrix(true, false); const fp = V().setFromMatrixPosition(F.matrixWorld); aim(F, Hd, gP.clone().sub(fp), e);
      aim(oa, OF, V(-dir * .35, .5, .5), Math.sin(cl((t - .2) / .55) * Math.PI) * .2);
      const sw = Math.sin(cl((t - .25) / .47) * Math.PI);
      aim(bone.lUp, bone.lLeg, V(dir * 1.1 * sw, -1 + 1.05 * sw, .25), sw * .9); aim(bone.rUp, bone.rLeg, V(dir * 1.1 * sw, -1 + .95 * sw, .45), sw * .9); }
    if (a === 'coffee' && ce > 0) { const e = cl(ce / .08) * (1 - ease(cl((ce - .9) / .1))), pump = ce < .62 ? 1 : 0, s = Math.sin(ce * Math.PI * 12);
      if (pump) { aim(bone.rArm, bone.rFore, V(-.35, .85 + .15 * s, .25), e); aim(bone.lArm, bone.lFore, V(.35, .85 - .15 * s, .25), e); bone.rFore.updateWorldMatrix(true, false); bone.lFore.updateWorldMatrix(true, false); aim(bone.rFore, bone.rHand, V(-.1, 1, .2), e); aim(bone.lFore, bone.lHand, V(.1, 1, .2), e); turnWorld(bone.head, RIGHT, -.15 * e); }
      else { const h = ease(cl((ce - .62) / .1)) * e; aim(bone.rArm, bone.rFore, V(-.75, -.5, -.05), h); aim(bone.lArm, bone.lFore, V(.75, -.5, -.05), h); bone.rFore.updateWorldMatrix(true, false); bone.lFore.updateWorldMatrix(true, false); aim(bone.rFore, bone.rHand, V(.6, -.3, .3), h); aim(bone.lFore, bone.lHand, V(-.6, -.3, .3), h); turnWorld(bone.spine2, RIGHT, -.08 * h); turnWorld(bone.head, RIGHT, (-.12 + Math.sin(ce * 30) * .04) * h); turnWorld(bone.neck, UP, .2 * h); }
    }
    if (a === 'jump') { const e = bell((t - .15) / .7) * .8; aim(bone.rArm, bone.rFore, V(-.6, .7, .3), e); aim(bone.lArm, bone.lFore, V(.6, .7, .3), e); }
    if (a === 'hop') { const e = bell(t) * .85; aim(bone.rArm, bone.rFore, V(-.55, .75, .3), e); aim(bone.lArm, bone.lFore, V(.55, .75, .3), e); }
    if (a === 'dance') { const e = env(t, .12, .12) * (U ? .9 : .8), s = Math.sin(t * Math.PI * 8); aim(bone.rArm, bone.rFore, V(-.6, .55 + .35 * s, .3), e); aim(bone.lArm, bone.lFore, V(.6, .55 - .35 * s, .3), e); }

    if (a === 'coffee' && joy > 0) { const e = cl(joy / .12), s2 = Math.sin(joy * Math.PI * 8); aim(bone.rArm, bone.rFore, V(-.35, .85 + .15 * s2, .25), e); bone.rFore.updateWorldMatrix(true, false); aim(bone.rFore, bone.rHand, V(-.1, 1, .2), e); turnWorld(bone.head, RIGHT, -.18 * e); turnWorld(bone.spine2, FWD, Math.sin(joy * Math.PI * 8) * .06 * e); }
    if (a === 'chill' && chGrab > 0) { const cp = chairP.position, top = cp.y + seatH + .5;
      turnWorld(bone.spine2, RIGHT, .22 * chGrab); turnWorld(bone.spine, RIGHT, .1 * chGrab);
      reach(bone.rArm, bone.rFore, bone.rHand, V(cp.x + .3, cp.y + seatH + .72, cp.z - .38), chGrab); reach(bone.lArm, bone.lFore, bone.lHand, V(cp.x + .3, cp.y + seatH + .72, cp.z + .38), chGrab); }
    if (a === 'chill' && chRel > 0) { turnWorld(bone.spine2, RIGHT, -.1 * chRel); turnWorld(bone.head, FWD, Math.sin(time * .7) * .1 * chRel); turnWorld(bone.neck, UP, -.12 * chRel);
      aim(bone.rArm, bone.rFore, V(-.3, -.75, .55), chRel * .8); bone.rFore.updateWorldMatrix(true, false); aim(bone.rFore, bone.rHand, V(-.05, -.3, 1), chRel * .8); }
    // coffee: bring cup in (left hand), sip twice, happy wiggle, put away
    cup.visible = (a === 'coffee' && ce === 0) || (a === 'chill' && cupE > .02) || (a === 'brew' && t > .5);
    if (brewP) brewP.visible = a === 'brew';
    if (a === 'brew') brewStep(t);
    if (packP) packP.visible = a === 'pack' || (!a && lastAct === 'pack'); // the closed box stays until the next action
    if (a === 'pack') packStep(t);
    if (a === 'coffee' || (a === 'chill' && cupE > .02)) { const ch = a === 'chill';
      const e = ch ? cupE : lastAct === 'brew' && t < .5 ? Math.min(1, env(t, .1, .1) + 1 - cl(t / .1)) : env(t, .1, .1);
      const sip = ch ? cupSip : bell((t - .3) / .3); // one sip, then the joy kicks in right away
      aim(bone.lArm, bone.lFore, V(.25 - sip * .1, -.15 + sip * .4, .95), e);
      bone.lFore.updateWorldMatrix(true, false);
      aim(bone.lFore, bone.lHand, V(-.65 - sip * .15, .3 + sip * .25, .65), e);
      turnWorld(bone.head, RIGHT, (.1 * sip - .05) * e); turnWorld(bone.neck, UP, .18 * e);
      turnWorld(bone.spine2, RIGHT, .08 * sip * e);
      if (!ch && t > .45 && t < .62) { const h = bell((t - .45) / .17); turnWorld(bone.head, FWD, Math.sin(t * 90) * .1 * h); }
      bone.lHand.updateWorldMatrix(true, false);
      const hp = V().setFromMatrixPosition(bone.lHand.matrixWorld);
      const mid = B('LeftHandMiddle1'), m2 = B('LeftHandMiddle2'); m2.updateWorldMatrix(true, false);
      const mp = V().setFromMatrixPosition(m2.matrixWorld);
      const g = hp.clone().lerp(mp, .55); // palm/finger grip point
      const fy = yaw + face, tilt = sip * .75;
      const cs = ch ? (opt.cupScale || 1.5) * k * (.3 + .7 * cupE) : (opt.cupScale || 1.5) * k * (lastAct === 'brew' ? 1 : 0.3 + .7 * ease(cl(t / .08))) * (1 - ease(cl((t - .92) / .08)) * .7);
      const n = V(-.55, 0, .83).applyAxisAngle(UP, fy).normalize(); // from palm into the cup (inward + forward)
      cup.quaternion.setFromEuler(new THREE.Euler(-tilt * .7, fy * .3 - .35 * (1 - sip), tilt * .4));
      const axisUp = UP.clone().applyQuaternion(cup.quaternion);
      cup.position.copy(g).addScaledVector(n, .075 * cs * .62).addScaledVector(axisUp, .012 * cs);
      cup.scale.setScalar(cs);
      cup.userData.steam.forEach((s, i) => { const u = (time * .7 + i / 3) % 1; s.position.set(Math.sin(u * 7 + i) * .02, .16 + u * .22, 0); s.material.opacity = (1 - sip) * .55 * bell(u); s.scale.setScalar(.05 + u * .07); });
    }
  }

  const gripM = [B('LeftHandMiddle2'), B('RightHandMiddle2')];
  function grip(side) { const h = side ? bone.rHand : bone.lHand, m = gripM[side ? 1 : 0]; h.updateWorldMatrix(true, false); m.updateWorldMatrix(true, false); return V().setFromMatrixPosition(h.matrixWorld).lerp(V().setFromMatrixPosition(m.matrixWorld), .55); }
  function reach(A, F, Hd, target, w) { A.updateWorldMatrix(true, false); aim(A, F, target.clone().sub(V().setFromMatrixPosition(A.matrixWorld)), w); F.updateWorldMatrix(true, false); aim(F, Hd, target.clone().sub(V().setFromMatrixPosition(F.matrixWorld)), w); }
  function brewStep(tt) {
    if (!brewP) { brewP = makeBrew(ICON, WORD); scene.add(brewP); }
    const BT = tt * 17, tb = cl(BT / 6), t = cl((BT - 6) / 11);
    const U = brewP.userData, Kt = U.kettle, Sv = U.server, Dr = U.dripper, base = V(brewX, -1, .25);
    const pop = ease(cl(tb / .1)), out = 1 - ease(cl((t - .93) / .07));
    // server + dripper on the floor (until picked up)
    const pick = ease(cl((t - .56) / .07)), back = ease(cl((t - .8) / .06));
    Dr.scale.setScalar(1 - ease(cl((t - .5) / .05))); Dr.position.y = .205 + ease(cl((t - .5) / .05)) * .1;
    const level = cl((t - .17) / .33) * .8 - cl((t - .66) / .1) * .65;
    U.server.userData.level.scale.y = Math.max(.001, level * .16); U.server.userData.level.position.y = level * .08;
    U.bed.material.color.setHex(t > .14 ? 0x3a2416 : 0x6b4a32); U.bed.visible = t > .02; U.bed.scale.setScalar(.4 + .6 * ease(cl(t / .1)));
    // cup: appears on the floor next to the server, filled there, then carried to the left hand
    const cs = (opt.cupScale || 1.5) * k * ease(cl((t - .5) / .05)), fy = yaw + face;
    let cupTop = null;
    if (t > .5) {
      const fl = V(brewX + .5, -1 + .1 * cs, .3), lift = ease(cl((t - .86) / .06)), toL = ease(cl((t - .92) / .07));
      const gR = grip(true), carry = gR.clone().add(V(.02, -.03, .08));
      const lw = toL; if (lw > 0) { aim(bone.lArm, bone.lFore, V(.25, -.15, .95), lw); bone.lFore.updateWorldMatrix(true, false); aim(bone.lFore, bone.lHand, V(-.65, .3, .65), lw); }
      const gL = grip(false), n = V(-.55, 0, .83).applyAxisAngle(UP, fy).normalize(), inL = gL.clone().addScaledVector(n, .075 * cs * .62).addScaledVector(UP, .012 * cs);
      cup.position.copy(fl).lerp(carry, lift).lerp(inL, toL);
      cup.quaternion.identity().slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, fy * .3 - .35, 0)), Math.max(lift * .5, toL));
      cup.scale.setScalar(cs); cup.userData.steam.forEach(s => s.material.opacity = 0); cup.updateMatrixWorld(true); cupTop = cup.localToWorld(V(0, .14, 0));
      if (lift > 0) reach(bone.rArm, bone.rFore, bone.rHand, cup.position.clone().add(V(-.06, 0, -.02)), lift * (1 - toL) * .95);
    }
    // kettle: right hand, pours over the dripper
    const kw = (BT > 6 ? 1 : 0) * ease(cl((t - .03) / .06)) * (1 - ease(cl((t - .45) / .06))), pour = ease(cl((t - .11) / .04)) * (1 - ease(cl((t - .43) / .03)));
    Kt.visible = BT > 6 && t < .53; Kt.scale.setScalar(SK * ease(cl(t / .05)) * (1 - ease(cl((t - .47) / .05))));
    const dTop = base.clone().add(V(0, (.205 + .1) * SS, 0)), qy = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI);
    const qPour = qy.clone().multiply(new THREE.Quaternion().setFromAxisAngle(FWD, -.55 * pour - .1));
    const gR = grip(true);
    const hold = gR.clone().sub(Kt.userData.grip.clone().multiplyScalar(SK).applyQuaternion(qy));
    const tipT = dTop.clone().add(V(Math.sin(time * 3) * .03, .3, 0));
    const pourPos = tipT.clone().sub(Kt.userData.tip.clone().multiplyScalar(SK).applyQuaternion(qPour));
    Kt.position.copy(hold).lerp(pourPos, kw); Kt.quaternion.copy(qy).slerp(qPour, kw);
    if (kw > 0) { const hW = Kt.position.clone().add(Kt.userData.grip.clone().multiplyScalar(SK).applyQuaternion(Kt.quaternion)); reach(bone.rArm, bone.rFore, bone.rHand, hW, kw * .95); }
    // server: picked up with right hand, pours into the cup
    const sw = pick * (1 - back);
    const qS = new THREE.Quaternion().setFromAxisAngle(FWD, -.9 * ease(cl((t - .63) / .05)) * (1 - ease(cl((t - .76) / .04))));
    let sPos = base.clone();
    if (cupTop && sw > 0) { const spT = cupTop.clone().add(V(-.04, .16, 0)); const pp = spT.sub(Sv.userData.spout.clone().multiplyScalar(SS).applyQuaternion(qS)); sPos.lerp(pp, sw); }
    Sv.position.copy(sPos); Sv.quaternion.identity().slerp(qS, sw); Sv.scale.setScalar(SS * pop * (1 - ease(cl((t - .88) / .06))));
    if (sw > 0) { const hW = Sv.position.clone().add(Sv.userData.grip.clone().multiplyScalar(SS).applyQuaternion(Sv.quaternion)); reach(bone.rArm, bone.rFore, bone.rHand, hW, sw * .95); }
    brewP.updateMatrixWorld(true);
    // bag: open it, sniff it (happy shiver + aroma swirl), then tip the beans into the V60
    const Bg = U.bag, SB = 2.5;
    const toFace = ease(cl((tb - .1) / .1)) * (1 - ease(cl((tb - .52) / .08))), toDrip = ease(cl((tb - .55) / .1)) * (1 - ease(cl((tb - .9) / .08)));
    Bg.visible = BT < 6.1; Bg.scale.setScalar(SB * ease(cl(tb / .06)) * (1 - ease(cl((tb - .93) / .07))));
    Bg.userData.strip.visible = tb < .2; Bg.userData.strip.position.set(-ease(cl((tb - .15) / .05)) * .05, .285 + ease(cl((tb - .15) / .05)) * .04, 0);
    let pourB = 0, mouthW = null;
    if (Bg.visible) {
      const tip = ease(cl((tb - .64) / .06)) * (1 - ease(cl((tb - .86) / .05))); pourB = tip;
      bone.head.updateWorldMatrix(true, false); const hp = V().setFromMatrixPosition(bone.head.matrixWorld);
      const qF = new THREE.Quaternion().setFromAxisAngle(FWD, -.45), qD = new THREE.Quaternion().setFromAxisAngle(FWD, .3 + 2.1 * tip);
      const gR2 = grip(true), hold = gR2.clone().sub(Bg.userData.grip.clone().multiplyScalar(SB));
      const fT = hp.clone().add(V(-.16, .1, .3)).sub(Bg.userData.mouth.clone().multiplyScalar(SB).applyQuaternion(qF));
      const dT = dTop.clone().add(V(.02, .2, 0)).sub(Bg.userData.mouth.clone().multiplyScalar(SB).applyQuaternion(qD));
      Bg.position.copy(hold).lerp(fT, toFace).lerp(dT, toDrip); Bg.quaternion.identity().slerp(qF, toFace).slerp(qD, toDrip);
      const hW = Bg.position.clone().add(Bg.userData.grip.clone().multiplyScalar(SB).applyQuaternion(Bg.quaternion)); reach(bone.rArm, bone.rFore, bone.rHand, hW, .35 + .6 * Math.max(toFace, toDrip));
      Bg.updateMatrixWorld(true); mouthW = Bg.localToWorld(Bg.userData.mouth.clone());
      // sniff: head tilts up, eyes on the bag, refreshing shiver
      const sn = ease(cl((tb - .22) / .06)) * (1 - ease(cl((tb - .5) / .06))), sh = bell(cl((tb - .36) / .16));
      turnWorld(bone.neck, UP, -.35 * toFace); turnWorld(bone.head, RIGHT, -.3 * sn);
      turnWorld(bone.spine, FWD, Math.sin(time * 38) * .07 * sh); turnWorld(bone.head, FWD, Math.sin(time * 38 + 1) * .09 * sh);
      // aroma swirl from the open bag to the nose
      const nose = hp.clone().add(V(-.02, .05, .34));
      U.aroma.forEach((sp, i) => { const u = (time * .8 + i / 6) % 1, w = sn * bell(u); sp.visible = w > .01; const p = mouthW.clone().lerp(nose, u); p.x += Math.sin(u * 9 + i) * .07; p.y += u * .3; p.z += Math.cos(u * 9 + i) * .04; sp.position.copy(p); sp.scale.setScalar(.16 + u * .22); sp.material.opacity = Math.min(1, w * 1.4); });
      U.sparks.forEach((sp, i) => { const u = cl((tb - .38 - i * .03) / .12), w = bell(u); sp.visible = w > .01; sp.position.copy(hp).add(V([.38, -.05, .42][i], [.18, .42, .3][i] + u * .08, .3)); sp.scale.setScalar(.06 + .08 * w); sp.material.opacity = w; sp.material.rotation = time * 3 + i; });
    } else { U.aroma.forEach(sp => sp.visible = false); U.sparks.forEach(sp => sp.visible = false); }
    // beans fall into the V60 and stay there until the dripper is taken away
    const Bn = U.beans, M4 = new THREE.Matrix4(), bq = new THREE.Quaternion(), bs = V(1, 1, 1).multiplyScalar(SS * .9);
    Bn.visible = tb > .66 && t < .5;
    if (Bn.visible) { const bedW = Dr.localToWorld(V(0, .06, 0)), u = cl((tb - .66) / .22);
      for (let i = 0; i < 18; i++) { const s0 = i / 18 * .8, tau = (u - s0) * 1.3, ang = i * 2.4, rr = .025 * SS * Math.sqrt(i / 18), rest = bedW.clone().add(V(Math.cos(ang) * rr, (i % 3) * .008, Math.sin(ang) * rr * .6));
        let p; if (tau <= 0 && tb < .9) p = V(0, -50, 0); else if (tau < .35 && tb < .9 && mouthW) { const f = tau / .35; p = mouthW.clone().lerp(rest, f); p.y += (1 - f * f) * 0 - 0; } else p = rest;
        bq.setFromEuler(new THREE.Euler(i, i * 1.7, i * .3)); M4.compose(p, bq, bs); Bn.setMatrixAt(i, M4); }
      Bn.instanceMatrix.needsUpdate = true; }
    const Gs = U.gstream; Gs.visible = false;
    // streams
    const St = U.stream, Dp = U.drip; St.visible = false; Dp.visible = false;
    if (pour > .3) { St.visible = true; St.material = U.waterM; between(St, Kt.localToWorld(Kt.userData.tip.clone()), Dr.localToWorld(V(0, .07, 0))); }
    const cp = ease(cl((t - .66) / .03)) * (1 - ease(cl((t - .75) / .03)));
    if (cp > .3 && cupTop) { St.visible = true; St.material = U.streamC; between(St, Sv.localToWorld(Sv.userData.spout.clone()), cupTop.clone().add(V(0, -.02, 0)), 1.2); }
    // eyes on the tools: kettle/V60 first, then the pour into the cup
    const lk = ease(cl((tb - .55) / .08)) * (1 - ease(cl((t - .9) / .08))), lc = ease(cl((t - .5) / .08));
    turnWorld(bone.neck, UP, (-.55 + .1 * lc) * lk); turnWorld(bone.head, RIGHT, (.32 + .1 * lc) * lk);
    if (t > .16 && t < .52) { Dp.visible = true; const u = (time * 2.2) % 1, y0 = base.y + .2 * SS, y1 = base.y + (.02 + level * .16) * SS; Dp.position.set(base.x, y0 + (y1 - y0) * u * u, base.z); Dp.scale.setScalar(SS); }
  }
  function packSetup(list) {
    if (packP) { scene.remove(packP); packP = null; }
    packP = new THREE.Group(); scene.add(packP);
    const box = makeBox(ICON, WORD), stand = makeStand(); packP.add(box, stand); packP.userData = { box, stand };
    packObjs = (list && list.length ? list : ['bag']).slice(0, 6).map(n => { const o = n === 'cup' ? makeCup() : n === 'bear' ? makeBear() : n === 'env' ? makeEnv(ICON, WORD) : makeBag(ICON, WORD);
      if (n === 'cup') { o.userData.grip = V(0, .06, 0); o.userData.base = .1; o.userData.steam.forEach(s => s.visible = false); o.userData.sc = (opt.cupScale || 1.5) * k * .7; } else o.userData.sc = n === 'bag' ? 1.3 : n === 'bear' ? 1.1 : 1.5;
      packP.add(o); return o; });
    packX = posX; ACTIONS.pack.dur = P0 + packObjs.length * PI_ + 2.8;
  }
  function packStep(tt) {
    const D = ACTIONS.pack.dur, T = tt * D, n = packObjs.length, { box, stand } = packP.userData;
    const out = 1, pop = ease(cl(T / .5));
    const bx = packX + .9, sx = packX - .8;
    box.position.set(bx, -1, .12); box.scale.setScalar(pop * .82);
    stand.position.set(sx, -1, .3); stand.scale.setScalar(ease(cl(T / .5)) * (1 - ease(cl((T - (P0 + n * PI_)) / .35))));
    const tEnd = P0 + n * PI_; setFlaps(box, cl((T - tEnd - .05) / .9));
    const sp = cl((T - tEnd - .95) / .25); box.userData.seal.visible = sp > 0; box.userData.seal.scale.setScalar(sp > 0 ? (1 + .25 * Math.sin(sp * Math.PI)) * ease(sp) : 1);
    const top = V(sx, -1 + .525, .3);
    let hT = null, wR = 0;
    packObjs.forEach((o, i) => {
      const u = (T - P0 - i * PI_) / PI_, sc = o.userData.sc, gp = o.userData.grip.clone().multiplyScalar(sc), base = (o.userData.base || 0) * sc;
      const slot = V(bx + (n > 1 ? -.24 + .48 * i / (n - 1) : 0), -1 + .02 + base, .12 + (i % 2 ? -.08 : .07));
      const rel = V(slot.x, -1 + .38 + .2 + base, slot.z), onStand = top.clone().add(V(0, base, 0));
      const s0 = ease(cl((u + .12) / .12)); o.visible = u > -.12 && T < tEnd + .9; o.scale.setScalar(sc * s0 * (u > 1 ? out : 1)); o.quaternion.identity();
      if (u < .28) o.position.copy(onStand);
      else if (u < .72) { const m = ease(cl((u - .3) / .32)); o.position.copy(onStand).lerp(rel, m); o.position.y += Math.sin(m * Math.PI) * .18; }
      else { const f = cl((u - .72) / .12); o.position.copy(rel).lerp(slot, f * f); }
      if (u > -.1 && u < 1) { wR = ease(cl((u - .04) / .18)) * (1 - ease(cl((u - .74) / .12)));
        const a0 = onStand.clone().add(gp), a1 = rel.clone().add(gp), m = ease(cl((u - .3) / .32));
        hT = a0.clone().lerp(a1, m); hT.y += Math.sin(m * Math.PI) * .18;
        turnWorld(bone.head, RIGHT, .22 * wR + .15 * bell((u - .72) / .16)); turnWorld(bone.spine2, RIGHT, .1 * wR); }
    });
    if (hT && wR > 0) reach(bone.rArm, bone.rFore, bone.rHand, hT, wR * .95);
    // ta-da: arms open toward the closed box
    const td = cl((T - tEnd - 1.1) / 1.4), e = ease(cl(td / .2)) * (1 - ease(cl((td - .8) / .2)));
    if (e > 0) { const s = Math.sin(td * Math.PI * 6) * .12; aim(bone.rArm, bone.rFore, V(-.5, .78 + s, .3), e); aim(bone.lArm, bone.lFore, V(.5, .78 - s, .3), e); bone.rFore.updateWorldMatrix(true, false); bone.lFore.updateWorldMatrix(true, false); aim(bone.rFore, bone.rHand, V(-.15, 1, .2), e); aim(bone.lFore, bone.lHand, V(.15, 1, .2), e); turnWorld(bone.neck, UP, .35 * e); turnWorld(bone.head, RIGHT, -.1 * e); }
  }
  function render() { renderer.render(scene, cam); }
  function frame() {
    raf = 0; if (!visible) return;
    clock.update(); update(Math.min(.05, clock.getDelta())); render();
    raf = requestAnimationFrame(frame);
  }
  function range() { const hw = Math.tan(cam.fov * Math.PI / 360) * cam.position.z * cam.aspect; return Math.max(0, hw - .75); }
  function px2x(px) { const hw = Math.tan(cam.fov * Math.PI / 360) * cam.position.z * cam.aspect; return (px / W() * 2 - 1) * hw; }
  function pickIdle() {
    const R = range();
    const L = ['wave', 'coffee', 'coffee', 'hop', 'look', 'nod', 'dance', 'spin'];
    if (R > .5) L.push('walk', 'walk', 'walk', 'walk', 'walk');
    let n; do { n = L[Math.floor(Math.random() * L.length)]; } while (n === lastAct);
    play(n);
  }
  function play(a) {
    if (!ACTIONS[a]) return;
    if (a === 'pack') packSetup(['bag']);
    if (act === 'walk') posX = root.position.x;
    if (a === 'brew') { const R = range(); brewX = posX - 1.3; }
    if (a === 'chill') { chS = posX; chX0 = posX - 1.35; model.updateMatrixWorld(true); bone.hips.updateWorldMatrix(true, false); seatH = Math.max(.25, V().setFromMatrixPosition(bone.hips.matrixWorld).y - pivot.position.y - .4 + 1 - .12); if (chairP) { scene.remove(chairP); chairP = null; } }
    if (a === 'walk') { const R = range(); if (R < .5) a = 'hop'; else { fromX = posX; let tt, i = 0; do { tt = (Math.random() * 2 - 1) * R; } while (Math.abs(tt - posX) < Math.max(.5, R * .6) && ++i < 30); toX = tt; wPre = wPost = .4; walkDur = .8 + Math.abs(toX - fromX) / wSpd; } }
    act = a; actT = 0;
  }

  // interaction
  const cv = renderer.domElement; let downX = 0, moved = false;
  cv.addEventListener('pointerdown', e => { dragging = true; moved = false; lastX = downX = e.clientX; cv.style.cursor = 'grabbing'; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; if (Math.abs(e.clientX - downX) > 4) moved = true; yawV = dx * .012; yaw += yawV; });
  const up = () => { if (!dragging) return; dragging = false; cv.style.cursor = 'grab'; if (!moved && (!act || act === 'walk')) { if (act === 'walk') posX = root.position.x; play(['hop', 'spin', 'wave', 'dance', 'nod', 'coffee'][Math.floor(Math.random() * 6)]); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  if (opt.pass) { // wide canvas laid over page content: let clicks through, but a tap on Croppy still reacts
    cv.style.pointerEvents = 'none';
    window.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom) return; const hw = Math.tan(cam.fov * Math.PI / 360) * cam.position.z * cam.aspect; const cx = r.left + r.width / 2 + root.position.x / (2 * hw) * r.width, half = r.width * .5 / hw; if (Math.abs(e.clientX - cx) < half && (!act || act === 'walk')) { if (act === 'walk') posX = root.position.x; play(['hop', 'spin', 'wave', 'dance', 'nod', 'coffee'][Math.floor(Math.random() * 6)]); } }, { passive: true });
  }
  const gl = e => { const r = cv.getBoundingClientRect(); const hw = Math.tan(cam.fov * Math.PI / 360) * cam.position.z * cam.aspect; const cx = r.left + r.width / 2 + root.position.x / (2 * hw) * r.width, cy = r.top + r.height * .3; const p = e.touches ? e.touches[0] : e; if (!p) return; lookT.set(cl((p.clientX - cx) / 300, -1, 1), cl((p.clientY - cy) / 300, -1, 1)); hasPtr = true; clearTimeout(ptrT); ptrT = setTimeout(() => hasPtr = false, 2500); };
  window.addEventListener('pointermove', gl, { passive: true }); window.addEventListener('touchmove', gl, { passive: true }); window.addEventListener('pointerdown', gl, { passive: true });

  const ro = new ResizeObserver(() => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); });
  ro.observe(el);
  if ('IntersectionObserver' in window && !opt.manual) new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !raf) { clock.update(); raf = requestAnimationFrame(frame); } }).observe(el);

  idleNext = 3; if (!opt.manual) { play(opt.action || 'wave'); raf = requestAnimationFrame(frame); }
  return {
    play,
    // point at a screen position (client coords); holds for `ms`
    point(cx, cy, ms = 2600, both = false) { pointBoth = !!both; const r = renderer.domElement.getBoundingClientRect(); const n = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(n, cam); ray.ray.intersectPlane(plane, pointP); pointL = pointP.x > root.position.x; pointUntil = time + ms / 1000; if (act === 'walk' || act === 'jump') posX = root.position.x; if (act) { act = null; if (onDone) { const f = onDone; onDone = null; setTimeout(f, 0); } } idleNext = time + 4; lookT.set(pointL ? .8 : -.8, cl((cy - r.top - r.height * .3) / 300, -1, 1)); hasPtr = true; clearTimeout(ptrT); ptrT = setTimeout(() => hasPtr = false, ms); },
    // hop to a pixel x inside the canvas; resolves on landing
    hopTo(px, h = .5) { return new Promise(res => { if (act === 'walk' || act === 'jump') posX = root.position.x; fromX = posX; toX = px2x(px); jumpH = h; act = 'jump'; actT = 0; onDone = res; }); },
    walkTo(px, flow = 0) { return new Promise(res => { if (act === 'walk' || act === 'jump') posX = root.position.x; fromX = posX; toX = px2x(px); wPre = flow & 1 ? 0 : .4; wPost = flow & 2 ? 0 : .4; walkDur = wPre + wPost + Math.abs(toX - fromX) / wSpd; act = 'walk'; actT = 0; onDone = res; }); },
    // one-hand vault over a grab point (canvas px gx, gy), landing at px
    hang(px, gx, gy) { return new Promise(res => { if (act === 'walk' || act === 'jump' || act === 'hang') posX = root.position.x; fromX = posX; toX = px2x(px); const n = new THREE.Vector2(gx / W() * 2 - 1, -(gy / H()) * 2 + 1); ray.setFromCamera(n, cam); ray.ray.intersectPlane(gPlane, gP); model.updateMatrixWorld(true); bone.rArm.updateWorldMatrix(true, false); const shY = V().setFromMatrixPosition(bone.rArm.matrixWorld).y - pivot.position.y; const dr = Math.sign(toX - fromX) || -1, xr = V().setFromMatrixPosition(bone.rArm.matrixWorld).x, xl = V().setFromMatrixPosition(bone.lArm.matrixWorld).x; hangR = (xr - xl) * dr > 0; const A = hangR ? bone.rArm : bone.lArm, Hd = hangR ? bone.rHand : bone.lHand; Hd.updateWorldMatrix(true, false); const L = V().setFromMatrixPosition(A.matrixWorld).distanceTo(V().setFromMatrixPosition(Hd.matrixWorld)); gP.z = .1; hangH = Math.max(.08, Math.min(.5, gP.y + L * .9 - shY)); act = 'hang'; actT = 0; onDone = res; }); },
    busy() { return !!act; },
    sit(on = true) { sitting = on; if (act === 'walk') { posX = root.position.x; act = null; } },
    jumpTo(px) { posX = toX = px2x(px); root.position.x = posX; },
    act(a) { return new Promise(res => { play(a); onDone = res; }); },
    // pack the cart into a Crop Lap box: items = ['bag','bag','cup','bear','env']
    pack(items) { return new Promise(res => { if (act === 'walk') posX = root.position.x; packSetup(items); act = 'pack'; actT = 0; onDone = res; }); },
    setCam(px, py, pz, tx, ty, tz) { cam.position.set(px, py, pz); cam.lookAt(tx, ty, tz); },
    // test hook: advance the simulation by dt seconds and draw
    tick(dt) { update(dt); render(); },
    // test hook: render action a at normalized time t
    renderAt(a, t, yawDeg = 0) { yaw = yawDeg * Math.PI / 180; yawV = 0; lookT.set(0, 0); look.set(0, 0); hasPtr = true; time = 0; if (a === 'walk') { fromX = -.6; toX = .6; walkDur = 3.2; } act = a || null; actT = a ? t : 0; mixer.setTime(t * 3); walkW = a === 'walk' ? 1 : 0; update(0); render(); },
  };
}
window.Croppy3D = { mount };
