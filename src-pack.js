// "Croppy packs your box": Crop Lap box with flaps, a stand, and the cart items (bag, cup, bear, drip envelope)
import * as THREE from 'three';
import { navyInk } from './brew.js';

const SKY = 0x5a92cc;
function printTex(w, h, bg, ICON, WORD, lay) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const draw = (svg, a) => { if (!svg || !a) return; const im = new Image(); im.onload = () => { const ink = navyInk(im, a[2], a[3], '#0e2550'); for (let t = 0; t < 6.28; t += .785) x.drawImage(ink, a[0] + Math.cos(t) * 1.5, a[1] + Math.sin(t) * 1.5, a[2], a[3]); x.drawImage(ink, a[0], a[1], a[2], a[3]); tex.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); };
  draw(ICON, lay.icon); draw(WORD, lay.word);
  return tex;
}
export function makeBag(ICON, WORD) {
  const g = new THREE.Group();
  const tex = printTex(256, 384, '#5a92cc', ICON, WORD, { icon: [73, 120, 110, 99], word: [43, 232, 170, 49] });
  const side = new THREE.MeshStandardMaterial({ color: 0x5a92cc, roughness: .6 }), front = new THREE.MeshStandardMaterial({ map: tex, color: 0xc4d0dc, roughness: .6 });
  const geo = new THREE.BoxGeometry(.17, .26, .12, 1, 8, 1); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getY(i) + .13) / .26; p.setZ(i, p.getZ(i) * (1 - .78 * u * u)); p.setX(i, p.getX(i) * (1 + .04 * (1 - u))); } geo.computeVertexNormals(); }
  const body = new THREE.Mesh(geo, [side, side, side, side, front, side]); body.position.y = .13; g.add(body);
  const seal = new THREE.Mesh(new THREE.BoxGeometry(.172, .03, .028), side); seal.position.y = .275; g.add(seal);
  g.userData = { grip: new THREE.Vector3(0, .25, 0), base: 0 };
  return g;
}
export function makeBear() {
  const g = new THREE.Group(), fur = new THREE.MeshStandardMaterial({ color: 0x9a6a43, roughness: .95 }), light = new THREE.MeshStandardMaterial({ color: 0xd9b48a, roughness: .9 }), dark = new THREE.MeshStandardMaterial({ color: 0x1d1410, roughness: .3 }), bow = new THREE.MeshStandardMaterial({ color: SKY, roughness: .5 });
  const S = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), m); s.position.set(x, y, z); s.scale.set(sx, sy, sz); g.add(s); return s; };
  S(.085, fur, 0, .1, 0, 1, 1.1, .9); S(.04, light, 0, .095, .062, 1, 1.2, .5);
  S(.068, fur, 0, .225, 0); S(.03, light, 0, .21, .058, 1, .8, .7); S(.011, dark, 0, .222, .083);
  S(.009, dark, -.026, .245, .058); S(.009, dark, .026, .245, .058);
  S(.026, fur, -.055, .285, 0); S(.026, fur, .055, .285, 0); S(.014, light, -.055, .285, .016); S(.014, light, .055, .285, .016);
  S(.032, fur, -.088, .13, .02, .8, 1.2, .8); S(.032, fur, .088, .13, .02, .8, 1.2, .8);
  S(.036, fur, -.05, .03, .045, 1, .8, 1.2); S(.036, fur, .05, .03, .045, 1, .8, 1.2);
  const b1 = S(.022, bow, -.022, .165, .06, 1.1, .7, .5), b2 = S(.022, bow, .022, .165, .06, 1.1, .7, .5); S(.01, bow, 0, .165, .064);
  g.userData = { grip: new THREE.Vector3(0, .24, 0), base: 0 };
  return g;
}
export function makeEnv(ICON, WORD) {
  const g = new THREE.Group();
  const tex = printTex(160, 240, '#f6f9fc', ICON, WORD, { icon: [45, 60, 70, 63], word: [22, 140, 116, 34] });
  const c = tex.image.getContext('2d'); c.fillStyle = '#5a92cc'; c.fillRect(0, 0, 160, 26); c.fillRect(0, 214, 160, 26);
  const w = new THREE.MeshStandardMaterial({ color: 0xf6f9fc, roughness: .8 }), f = new THREE.MeshStandardMaterial({ map: tex, roughness: .8 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(.13, .19, .012), [w, w, w, w, f, w]); m.position.y = .095; g.add(m);
  g.userData = { grip: new THREE.Vector3(0, .17, 0), base: 0 };
  return g;
}
// open Crop Lap box (origin = bottom center) with 4 hinged flaps + a round logo seal for the top
export function makeBox(ICON, WORD) {
  const W = .95, H = .46, D = .6, T = .018;
  const g = new THREE.Group();
  const kraft = new THREE.MeshStandardMaterial({ color: SKY, roughness: .75 }), inner = new THREE.MeshStandardMaterial({ color: 0xdfeaf4, roughness: .9, side: THREE.DoubleSide });
  const tex = printTex(512, 248, '#5a92cc', ICON, WORD, { icon: [196, 26, 120, 108], word: [146, 150, 220, 64] });
  const front = new THREE.MeshStandardMaterial({ map: tex, color: 0xd2dce6, roughness: .75 });
  const wall = (w, h, d, x, y, z, mF) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mF ? [kraft, kraft, kraft, kraft, mF, inner] : [kraft, kraft, kraft, kraft, kraft, inner]); m.position.set(x, y, z); g.add(m); return m; };
  wall(W, T, D, 0, T / 2, 0);
  wall(W, H, T, 0, H / 2, D / 2, front); const bk = wall(W, H, T, 0, H / 2, -D / 2); bk.rotation.y = Math.PI;
  const l = wall(D, H, T, -W / 2, H / 2, 0); l.rotation.y = -Math.PI / 2; const r = wall(D, H, T, W / 2, H / 2, 0); r.rotation.y = Math.PI / 2;
  const flaps = [];
  const flap = (len, wid, px, pz, axis, dirSign) => { const p = new THREE.Group(); p.position.set(px, H, pz); const m = new THREE.Mesh(axis === 'x' ? new THREE.BoxGeometry(wid, .012, len) : new THREE.BoxGeometry(len, .012, wid), [kraft, kraft, inner, kraft, kraft, kraft]);
    if (axis === 'x') m.position.z = -dirSign * len / 2; else m.position.x = -dirSign * len / 2; p.add(m); g.add(p); p.userData = { axis, s: dirSign }; flaps.push(p); return p; };
  flap(D / 2 - .01, W - .02, 0, D / 2, 'x', 1); flap(D / 2 - .01, W - .02, 0, -D / 2, 'x', -1);
  flap(W / 2 - .02, D - .04, W / 2, 0, 'z', 1); flap(W / 2 - .02, D - .04, -W / 2, 0, 'z', -1);
  const st = document.createElement('canvas'); st.width = st.height = 256; const sx = st.getContext('2d'); sx.fillStyle = '#1d3f73'; sx.beginPath(); sx.arc(128, 128, 126, 0, 7); sx.fill();
  const stex = new THREE.CanvasTexture(st); stex.colorSpace = THREE.SRGBColorSpace;
  if (ICON) { const im = new Image(); im.onload = () => { const ink = document.createElement('canvas'); ink.width = ink.height = 300; const k = ink.getContext('2d'); k.drawImage(im, 0, 0, 300, 270); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#fff'; k.fillRect(0, 0, 300, 300); sx.drawImage(ink, 58, 62, 140, 140); stex.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ICON); }
  const seal = new THREE.Mesh(new THREE.CircleGeometry(.12, 40), new THREE.MeshStandardMaterial({ map: stex, roughness: .4 })); seal.rotation.x = -Math.PI / 2; seal.position.y = H + .03; g.add(seal);
  g.userData = { W, H, D, flaps, seal };
  return g;
}
// set flap openness: 1 = open (flipped outward), 0 = closed; sides close first
export function setFlaps(box, closeT) {
  const o = .8 * Math.PI;
  box.userData.flaps.forEach((p, i) => { const side = i >= 2, u = side ? Math.min(1, closeT / .55) : Math.max(0, (closeT - .4) / .6), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, a = o * (1 - e) + (side ? 0 : .02 * (i ? 1 : -1));
    if (p.userData.axis === 'x') p.rotation.x = p.userData.s * a; else p.rotation.z = -p.userData.s * a;
    p.position.y = box.userData.H + (side ? 0 : .012 * e); });
}
export function makeStand() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xf4f8fb, roughness: .5 }), a = new THREE.MeshStandardMaterial({ color: SKY, roughness: .5 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.17, .2, .5, 32), m); c.position.y = .25; g.add(c);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(.185, .185, .03, 32), a); top.position.y = .51; g.add(top);
  g.userData.top = .525; return g;
}
