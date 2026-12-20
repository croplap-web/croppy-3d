// V60 brew props: gooseneck kettle, V60 dripper on a glass server, streams and drips
import * as THREE from 'three';
const lathe = (pts, mat, seg = 36) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);

export function makeBrew() {
  const steel = new THREE.MeshStandardMaterial({ color: 0x2d3338, roughness: .35, metalness: .6 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: .6 });
  const ceramic = new THREE.MeshStandardMaterial({ color: 0x9fd3ee, roughness: .35, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({ color: 0xdff1fa, roughness: .08, transparent: true, opacity: .38, depthWrite: false, side: THREE.DoubleSide });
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
  const lip = new THREE.Mesh(new THREE.TorusGeometry(.062, .004, 6, 28), glass); lip.rotation.x = Math.PI / 2; lip.position.y = .2; server.add(lip);
  server.userData.spout = new THREE.Vector3(.066, .2, 0); server.userData.grip = new THREE.Vector3(-.085, .1, 0);
  const sh = new THREE.Mesh(new THREE.TorusGeometry(.04, .009, 8, 16, Math.PI), glass); sh.position.set(-.085, .1, 0); sh.rotation.z = Math.PI / 2; server.add(sh);

  const dripper = new THREE.Group();
  dripper.add(lathe([[.02, 0], [.024, 0], [.1, .11], [.104, .115], [.098, .115], [.02, .006]], ceramic));
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .008, 32), ceramic); plate.position.y = -.002; dripper.add(plate);
  dripper.add(lathe([[.018, .012], [.09, .108], [.093, .124]], paper));
  const bed = new THREE.Mesh(new THREE.CircleGeometry(.055, 24), groundsM); bed.rotation.x = -Math.PI / 2; bed.position.y = .06; dripper.add(bed); dripper.userData.bed = bed;
  dripper.position.y = .205; server.add(dripper); server.userData.dripper = dripper;

  const stream = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, 1, 8, 1, true), waterM);
  const drip = new THREE.Mesh(new THREE.SphereGeometry(.007, 8, 6), coffeeM);
  const g = new THREE.Group(); g.add(kettle, server, stream, drip);
  g.userData = { kettle, server, dripper, stream, drip, waterM, streamC, bed };
  return g;
}

// stretch a cylinder between two world points
const _u = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function between(m, a, b, r = 1) {
  _d.subVectors(b, a); const L = _d.length(); m.position.copy(a).addScaledVector(_d, .5);
  m.quaternion.setFromUnitVectors(_u, _d.normalize()); m.scale.set(r, L, r);
}
