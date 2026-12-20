// Crop Lap: Croppy 3D (real model from Meshy, animated in three.js)
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const bell = t => Math.sin(Math.PI * Math.min(1, Math.max(0, t)));

// Each action returns pose deltas for normalized time t (0..1)
const ACTIONS = {
  wave: { dur: 2.2, f: t => ({ wave: bell(t) * Math.sin(t * Math.PI * 8) * .32 + bell(t) * .05, ry: bell(t) * .25, rz: Math.sin(t * Math.PI * 4) * .03 * bell(t) }) },
  hop: { dur: 1.1, f: t => { // anticipation squash, jump, land squash
    let y = 0, s = 0;
    if (t < .18) s = -bell(t / .18 / 2) * .12;
    else if (t < .72) { const u = (t - .18) / .54; y = 4 * u * (1 - u) * .32; s = u < .5 ? .08 * (1 - u * 2) : 0; }
    else s = -bell((t - .72) / .28) * .1;
    return { y, sq: s, wave: bell(t) * .3 };
  } },
  spin: { dur: 1.5, f: t => ({ ry: ease(t) * Math.PI * 2, y: bell(t) * .12, sq: -bell(t) * .03 }) },
  dance: { dur: 2.4, f: t => ({ rz: Math.sin(t * Math.PI * 6) * .14 * bell(t), y: Math.abs(Math.sin(t * Math.PI * 6)) * .07 * bell(t), ry: Math.sin(t * Math.PI * 3) * .35 * bell(t), wave: Math.sin(t * Math.PI * 6) * .4 * bell(t) }) },
  walk: { dur: 3.2, f: t => { const w = bell(Math.min(1, t * 4)) * bell(Math.min(1, (1 - t) * 4)); return { rz: Math.sin(t * Math.PI * 12) * .07 * w, y: Math.abs(Math.sin(t * Math.PI * 12)) * .045 * w, wave: Math.sin(t * Math.PI * 12) * .18 * w, walk: ease(t) }; } },
  look: { dur: 2.4, f: t => ({ ry: Math.sin(t * Math.PI * 2) * .6 * bell(t), rx: -.05 * bell(t) }) },
  nod: { dur: 1.2, f: t => ({ rx: Math.sin(t * Math.PI * 4) * .12 * bell(t), sq: -Math.abs(Math.sin(t * Math.PI * 4)) * .03 * bell(t) }) },
};

function shadowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(20,40,50,.45)'); r.addColorStop(1, 'rgba(20,40,50,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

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
  cam.position.set(0, .2, 5.1); cam.lookAt(0, .12, 0);

  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = opt.data ? await loader.parseAsync(opt.data, '') : await loader.loadAsync(opt.src || 'croppy.glb');
  const model = gltf.scene;
  let mesh; model.traverse(o => { if (o.isMesh) mesh = o; });
  const mat = mesh.material;
  mat.metalness = 0; mat.metalnessMap = null; mat.roughness = .62; mat.side = THREE.FrontSide;

  // normalize: height 2, feet at y=-1, centered
  const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const k = 2 / size.y; model.scale.setScalar(k); model.position.set(-ctr.x * k, -box.min.y * k - 1, -ctr.z * k);
  const pivot = new THREE.Group(); // feet pivot for squash/tilt
  const body = new THREE.Group(); body.add(model); pivot.add(body); pivot.position.y = -1; body.position.y = 1;
  const root = new THREE.Group(); root.add(pivot); scene.add(root);

  // shadow
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -1.0; scene.add(sh);

  // Waving arm: bend the raised arm region around its shoulder in the vertex shader
  // Region given in normalized model space (after scale): x<armX, y>armY (character's right hand, viewer's left)
  const inv = new THREE.Matrix4().copy(mesh.matrixWorld);
  model.updateMatrixWorld(true);
  const U = { uWave: { value: 0 }, uShoulder: { value: new THREE.Vector3(opt.sx ?? -.5, opt.sy ?? .18, 0) }, uX: { value: new THREE.Vector2(opt.x0 ?? -.30, opt.x1 ?? -.40) }, uY: { value: new THREE.Vector2(opt.y0 ?? .12, opt.y1 ?? .28) }, uM: { value: new THREE.Matrix4() }, uMi: { value: new THREE.Matrix4() }, uDbg: { value: opt.debug ? 1 : 0 } };
  // matrices map mesh-local <-> "body space" (the normalized space the region is defined in)
  const toBody = new THREE.Matrix4().copy(body.matrixWorld).invert().multiply(mesh.matrixWorld);
  U.uM.value.copy(toBody); U.uMi.value.copy(toBody).invert();
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform float uWave; uniform vec3 uShoulder; uniform vec2 uX; uniform vec2 uY; uniform mat4 uM; uniform mat4 uMi; varying float vW;
mat3 rotZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vec3 bp=(uM*vec4(position,1.)).xyz; float w=smoothstep(uX.x,uX.y,bp.x)*smoothstep(uY.x,uY.y,bp.y); vW=w;
mat3 R=rotZ(uWave*w); objectNormal=(uMi*vec4(R*(mat3(uM)*objectNormal),0.)).xyz;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed=(uMi*vec4(uShoulder+R*(bp-uShoulder),1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vW; uniform float uDbg;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(uDbg>0.5) gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,0.,0.),vW*.7);');
  };

  // state
  let act = null, actT = 0, posX = 0, fromX = 0, toX = 0, face = 0, dragging = false, lastX = 0, yaw = 0, yawV = 0, look = new THREE.Vector2(), lookT = new THREE.Vector2();
  const clock = new THREE.Timer(); let time = 0, visible = true, raf = 0, idleNext = 4;

  function pose(dt) {
    time += dt;
    let p = { y: 0, sq: 0, rx: 0, ry: 0, rz: 0, wave: 0 };
    if (act) {
      actT += dt / ACTIONS[act].dur;
      if (actT >= 1) { if (act === 'walk') posX = toX; act = null; idleNext = time + 3 + Math.random() * 3; }
      else p = Object.assign(p, ACTIONS[act].f(actT));
    } else if (!opt.manual && time > idleNext) { const R = range(); const L = R > .25 ? ['walk', 'walk', 'wave', 'hop', 'look', 'nod', 'dance', 'spin'] : ['wave', 'hop', 'look', 'nod', 'dance', 'spin']; play(L[Math.floor(Math.random() * L.length)]); }
    if (p.walk !== undefined) { root.position.x = fromX + (toX - fromX) * p.walk; const dir = Math.sign(toX - fromX); face += ((p.walk < .92 ? dir * 1.1 : 0) - face) * .12; } else { root.position.x = posX; face *= .88; }
    sh.position.x = root.position.x;
    if (!act && !hasPtr) { lookT.set(Math.sin(time * .5) * .5, Math.sin(time * .37) * .2); }
    // idle breathing + sway
    const br = Math.sin(time * 2.1) * .012, sw = Math.sin(time * 1.1) * .025;
    // drag inertia + spring back to front
    if (!dragging) { yawV *= .92; yaw += yawV; yaw *= .965; }
    look.lerp(lookT, .08);
    pivot.scale.set(1 - p.sq * .6 - br * .4, 1 + p.sq + br, 1 - p.sq * .6 - br * .4);
    pivot.position.y = -1 + p.y;
    pivot.rotation.set(p.rx + look.y * .12, yaw + face + p.ry + look.x * .45, p.rz + sw * .4);
    U.uWave.value = p.wave + .04 * Math.sin(time * 1.7);
    sh.scale.setScalar(1 - p.y * .9); sh.material.opacity = 1 - p.y * 1.2;
  }
  function frame() {
    raf = 0; if (!visible) return;
    clock.update(); pose(Math.min(.05, clock.getDelta()));
    renderer.render(scene, cam);
    raf = requestAnimationFrame(frame);
  }
  function range() { const hw = Math.tan(cam.fov * Math.PI / 360) * cam.position.z * cam.aspect; return Math.max(0, hw - .75); }
  function play(a) { if (!ACTIONS[a]) return; if (a === 'walk') { const R = range(); if (R < .2) a = 'hop'; else { fromX = posX; let t; do { t = (Math.random() * 2 - 1) * R; } while (Math.abs(t - posX) < R * .5 && R > .2 && Math.random() < .9); toX = t; } } act = a; actT = 0; }

  // interaction
  const cv = renderer.domElement; let downX = 0, moved = false;
  cv.addEventListener('pointerdown', e => { dragging = true; moved = false; lastX = downX = e.clientX; cv.style.cursor = 'grabbing'; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX; lastX = e.clientX; if (Math.abs(e.clientX - downX) > 4) moved = true;
    yawV = dx * .012; yaw += yawV;
  });
  const up = () => { if (!dragging) return; dragging = false; cv.style.cursor = 'grab'; if (!moved) play(['hop', 'spin', 'wave', 'dance', 'nod'][Math.floor(Math.random() * 5)]); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  let hasPtr = false, ptrT = 0;
  const gl = e => { const r = cv.getBoundingClientRect(); const cx = r.left + r.width / 2 + root.position.x / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.z * cam.aspect) * r.width, cy = r.top + r.height * .35; const p = e.touches ? e.touches[0] : e; if (!p) return; lookT.set(Math.max(-1, Math.min(1, (p.clientX - cx) / 300)), Math.max(-1, Math.min(1, (p.clientY - cy) / 300))); hasPtr = true; clearTimeout(ptrT); ptrT = setTimeout(() => hasPtr = false, 2500); };
  window.addEventListener('pointermove', gl, { passive: true }); window.addEventListener('touchmove', gl, { passive: true }); window.addEventListener('pointerdown', gl, { passive: true });

  const ro = new ResizeObserver(() => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); });
  ro.observe(el);
  if ('IntersectionObserver' in window && !opt.manual) new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !raf) { clock.update(); raf = requestAnimationFrame(frame); } }).observe(el);

  idleNext = 2.5; if (!opt.manual) { play(opt.action || 'wave'); raf = requestAnimationFrame(frame); }
  return {
    play,
    renderAt(a, t, yawDeg = 0) { act = null; time = 0; yaw = yawDeg * Math.PI / 180; yawV = 0; let p; if (a && ACTIONS[a]) { act = a; actT = t - .0001; } pose(.0001); renderer.render(scene, cam); },
  };
}
window.Croppy3D = { mount };
