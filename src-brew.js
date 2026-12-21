// V60 brew props: gooseneck kettle, V60 dripper on a glass server, streams and drips
import * as THREE from 'three';
const lathe = (pts, mat, seg = 36) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);

// official logo inked in solid navy so it reads on the sky-blue print
export function navyInk(im, w, h, col = '#1d3f73') { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; }
export function makeBrew(ICON, WORD) {
  const steel = new THREE.MeshStandardMaterial({ color: 0x2d3338, roughness: .35, metalness: .6 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: .6 });
  const ceramic = new THREE.MeshStandardMaterial({ color: 0x1d3f73, roughness: .3, side: THREE.DoubleSide });
  const rimM = new THREE.MeshStandardMaterial({ color: 0x274c59, roughness: .35 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xf4fbfe, roughness: .12, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide });
  const coffeeM = new THREE.MeshStandardMaterial({ color: 0x3b1f12, roughness: .3 });
  const groundsM = new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: .9 });
  const paper = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: .9, side: THREE.DoubleSide });
  const waterM = new THREE.MeshStandardMaterial({ color: 0xcfeefc, roughness: .1, transparent: true, opacity: .75 });
  const streamC = new THREE.MeshStandardMaterial({ color: 0x4a2414, roughness: .25 });

  // kettle: spout points +X, handle on -X, origin = body center bottom
  const kettle = new THREE.Group();
  kettle.add(lathe([[0, 0], [.085, 0], [.092, .02], [.09, .1], [.07, .135], [.03, .145], [0, .148]], steel));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.016, 12, 8), wood); knob.position.y = .155; kettle.add(knob);
  const sc = new THREE.CatmullRomCurve3([new THREE.Vector3(.08, .025, 0), new THREE.Vector3(.13, .03, 0), new THREE.Vector3(.17, .09, 0), new THREE.Vector3(.2, .15, 0), new THREE.Vector3(.235, .16, 0)]);
  kettle.add(new THREE.Mesh(new THREE.TubeGeometry(sc, 24, .009, 8), steel));
  const hc = new THREE.CatmullRomCurve3([new THREE.Vector3(-.085, .12, 0), new THREE.Vector3(-.15, .12, 0), new THREE.Vector3(-.16, .06, 0), new THREE.Vector3(-.088, .03, 0)]);
  kettle.add(new THREE.Mesh(new THREE.TubeGeometry(hc, 20, .013, 8), wood));
  kettle.userData.tip = new THREE.Vector3(.24, .158, 0); kettle.userData.grip = new THREE.Vector3(-.15, .085, 0);

  // server (glass) with coffee level, dripper on top
  const server = new THREE.Group();
  server.add(lathe([[0, 0], [.07, 0], [.085, .04], [.08, .1], [.06, .15], [.058, .19], [.062, .2]], glass));
  const lev = new THREE.Mesh(new THREE.CylinderGeometry(.078, .07, 1, 28), coffeeM); lev.position.y = 0; server.add(lev); server.userData.level = lev;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(.062, .006, 6, 28), rimM); lip.rotation.x = Math.PI / 2; lip.position.y = .2; server.add(lip);
  server.userData.spout = new THREE.Vector3(.066, .2, 0); server.userData.grip = new THREE.Vector3(-.085, .1, 0);
  const sh = new THREE.Mesh(new THREE.TorusGeometry(.04, .011, 8, 16, Math.PI), rimM); sh.position.set(-.085, .1, 0); sh.rotation.z = Math.PI / 2; server.add(sh);

  const dripper = new THREE.Group();
  dripper.add(lathe([[.02, 0], [.024, 0], [.1, .11], [.104, .115], [.098, .115], [.02, .006]], ceramic));
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .008, 32), ceramic); plate.position.y = -.002; dripper.add(plate);
  dripper.add(lathe([[.018, .012], [.09, .108], [.093, .124]], paper));
  const bed = new THREE.Mesh(new THREE.CircleGeometry(.055, 24), groundsM); bed.rotation.x = -Math.PI / 2; bed.position.y = .06; dripper.add(bed); dripper.userData.bed = bed;
  dripper.position.y = .205; server.add(dripper); server.userData.dripper = dripper;

  // Crop Lap coffee bag (sky blue, wordmark + icon on the front); origin = bottom center, mouth on top
  const bag = new THREE.Group();
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 384; const bx = bc.getContext('2d');
  bx.fillStyle = '#5a92cc'; bx.fillRect(0, 0, 256, 384);
  const btex = new THREE.CanvasTexture(bc); btex.colorSpace = THREE.SRGBColorSpace; btex.anisotropy = 4;
  const drawB = (svg, x, y, w, h) => { const im = new Image(); im.onload = () => { bx.drawImage(navyInk(im, w, h), x, y, w, h); btex.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); };
  if (ICON) drawB(ICON, 73, 120, 110, 99); if (WORD) drawB(WORD, 43, 232, 170, 49);
  const bagM = new THREE.MeshStandardMaterial({ color: 0x5a92cc, roughness: .6 }), front = new THREE.MeshStandardMaterial({ map: btex, color: 0xc4d0dc, roughness: .6 });
  // stand-up pouch: deep gusseted bottom, tapering to a flat sealed top
  const bagG = new THREE.BoxGeometry(.17, .26, .12, 1, 8, 1); { const p = bagG.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getY(i) + .13) / .26; p.setZ(i, p.getZ(i) * (1 - .78 * u * u)); p.setX(i, p.getX(i) * (1 + .04 * (1 - u))); } bagG.computeVertexNormals(); }
  const body = new THREE.Mesh(bagG, [bagM, bagM, bagM, bagM, front, bagM]); body.position.y = .13; bag.add(body);
  const seal = new THREE.Mesh(new THREE.BoxGeometry(.172, .02, .02), bagM); seal.position.y = .265; bag.add(seal);
  bag.userData.mouth = new THREE.Vector3(0, .27, 0); bag.userData.grip = new THREE.Vector3(.02, .07, .0);
  // tear-off top strip (opens) and the beans
  const strip = new THREE.Mesh(new THREE.BoxGeometry(.172, .03, .028), bagM); strip.position.y = .285; bag.add(strip); bag.userData.strip = strip;
  const beanM = new THREE.MeshStandardMaterial({ color: 0x4a2a17, roughness: .5 });
  const beanG = new THREE.SphereGeometry(.012, 8, 6); beanG.scale(1, .72, .62);
  const beans = new THREE.InstancedMesh(beanG, beanM, 18); beans.count = 18;
  // aroma swirl + sparkles
  const ac = document.createElement('canvas'); ac.width = ac.height = 64; const ag = ac.getContext('2d');
  const rg = ag.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,246,230,.95)'); rg.addColorStop(.45, 'rgba(240,214,182,.55)'); rg.addColorStop(1, 'rgba(240,214,182,0)'); ag.fillStyle = rg; ag.fillRect(0, 0, 64, 64);
  const aTex = new THREE.CanvasTexture(ac);
  const aroma = [0, 1, 2, 3, 4, 5].map(() => new THREE.Sprite(new THREE.SpriteMaterial({ map: aTex, transparent: true, depthWrite: false, depthTest: false })));
  const sc2 = document.createElement('canvas'); sc2.width = sc2.height = 64; const sg = sc2.getContext('2d'); sg.fillStyle = '#f2b632'; sg.beginPath();
  for (let i = 0; i < 8; i++) { const r = i % 2 ? 9 : 30, a = i * Math.PI / 4; sg.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } sg.fill();
  const spTex = new THREE.CanvasTexture(sc2);
  const sparks = [0, 1, 2].map(() => new THREE.Sprite(new THREE.SpriteMaterial({ map: spTex, transparent: true, depthWrite: false, depthTest: false })));
  const gstream = new THREE.Mesh(new THREE.CylinderGeometry(.007, .004, 1, 8, 1, true), groundsM);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, 1, 8, 1, true), waterM);
  const drip = new THREE.Mesh(new THREE.SphereGeometry(.007, 8, 6), coffeeM);
  aroma.concat(sparks).forEach(s => s.renderOrder = 10);
  const g = new THREE.Group(); g.add(kettle, server, stream, drip, bag, gstream, beans, ...aroma, ...sparks);
  g.userData = { kettle, server, dripper, stream, drip, waterM, streamC, bed, bag, gstream, beans, aroma, sparks };
  return g;
}

// stretch a cylinder between two world points
const _u = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function between(m, a, b, r = 1) {
  _d.subVectors(b, a); const L = _d.length(); m.position.copy(a).addScaledVector(_d, .5);
  m.quaternion.setFromUnitVectors(_u, _d.normalize()); m.scale.set(r, L, r);
}

// simple wooden chair with a Crop Lap sky-blue cushion; origin = floor under the seat centre
export function makeChair(seatH) {
  const wood = new THREE.MeshStandardMaterial({ color: 0x9a6a42, roughness: .55 });
  const cush = new THREE.MeshStandardMaterial({ color: 0xa9cbea, roughness: .8 });
  const g = new THREE.Group(), box = (w, h, d, x, y, z, m = wood) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  const W = .95, D = .62, T = .07;
  box(W, T, D, 0, seatH - T / 2, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.07, seatH - T, .07, sx * (W / 2 - .04), (seatH - T) / 2, sz * (D / 2 - .04));
  for (const sx of [-1, 1]) box(.07, 1.05, .07, sx * (W / 2 - .05), seatH + .52, -D / 2 + .05);
  box(W + .04, .16, .06, 0, seatH + 1.0, -D / 2 + .05); box(W - .1, .08, .05, 0, seatH + .7, -D / 2 + .05); box(W - .1, .08, .05, 0, seatH + .42, -D / 2 + .05);
  const c = box(W - .06, .05, D - .06, 0, seatH + .025, .01, cush); c.scale.set(1, 1, 1);
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}
