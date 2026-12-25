// Motion-captured clips from Quaternius' Universal Animation Library (CC0 1.0, quaternius.com) retargeted onto Croppy's Mixamo-named rig.
// Hands are left at Croppy's own open pose (his fingers aren't rigged for the source's grip).
// Spine/neck/head copy the source rotation relative to its rest pose; arms and legs copy bone directions (robust to Croppy's short limbs and A-pose).
import * as THREE from 'three';

const MAP = [
  // torso bones carry the apron, so they get only part of the source bend/twist (f) to keep the apron flat and the logo readable
  ['pelvis', null, 'Hips', null, 0, .3], ['spine_01', null, 'Spine', null, 0, .25], ['spine_02', null, 'Spine1', null, 0, .25], ['spine_03', null, 'Spine2', null, 0, .3],
  ['neck_01', null, 'Neck', null, 0, .6], ['Head', null, 'Head', null],
  ['upperarm_l', 'lowerarm_l', 'LeftArm', 'LeftForeArm', 1], ['lowerarm_l', 'hand_l', 'LeftForeArm', 'LeftHand', 1],
  ['upperarm_r', 'lowerarm_r', 'RightArm', 'RightForeArm', -1], ['lowerarm_r', 'hand_r', 'RightForeArm', 'RightHand', -1],
  ['thigh_l', 'calf_l', 'LeftUpLeg', 'LeftLeg'], ['calf_l', 'foot_l', 'LeftLeg', 'LeftFoot'], ['foot_l', 'ball_l', 'LeftFoot', 'LeftToeBase'],
  ['thigh_r', 'calf_r', 'RightUpLeg', 'RightLeg'], ['calf_r', 'foot_r', 'RightLeg', 'RightFoot'], ['foot_r', 'ball_r', 'RightFoot', 'RightToeBase'],
];
const P = o => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
const Q = o => o.getWorldQuaternion(new THREE.Quaternion());

function basis(right, up) { const r = right.clone().normalize(), u = up.clone().sub(r.clone().multiplyScalar(up.dot(r))).normalize(), f = new THREE.Vector3().crossVectors(r, u); return new THREE.Matrix4().makeBasis(r, u, f); }

export async function setupUAL(loader, url, model, B, aim, opt = {}) {
  const g = await loader.loadAsync(url); const src = g.scene; src.updateMatrixWorld(true);
  const S = n => src.getObjectByName(n);
  const pairs = MAP.map(([s, sc, t, tc, side, f]) => ({ s: S(s), sc: sc && S(sc), t: B(t), tc: tc && B(tc), side: side || 0, f: f ?? 1 })).filter(p => p.s && p.t && (!p.sc || p.tc));
  // rest poses: source as loaded (bind), target as it stands now (model-root space)
  model.updateMatrixWorld(true);
  const mInv = Q(model).invert();
  const tPos = o => P(o).applyMatrix4(new THREE.Matrix4().copy(model.matrixWorld).invert());
  pairs.forEach(p => { p.sRest = Q(p.s); p.tRest = mInv.clone().multiply(Q(p.t)); });
  // facing alignment source world -> target model space, from hips-to-hips and pelvis-to-head axes
  const Rs = basis(P(S('thigh_r')).sub(P(S('thigh_l'))), P(S('Head')).sub(P(S('pelvis'))));
  const Rt = basis(tPos(B('RightUpLeg')).sub(tPos(B('LeftUpLeg'))), tPos(B('Head')).sub(tPos(B('Hips'))));
  const R = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().multiplyMatrices(Rt, Rs.clone().invert()));
  const Ri = R.clone().invert();
  const leftSign = Math.sign(tPos(B('LeftUpLeg')).x - tPos(B('RightUpLeg')).x) || 1;
  const pel = S('pelvis'), footS = S('foot_l'); const pelY0 = P(pel).y, hS = pelY0 - P(footS).y;
  const hT = tPos(B('Hips')).y - tPos(B('LeftFoot')).y; // hips height in model units

  const mixer = new THREE.AnimationMixer(src); const acts = {};
  for (const c of g.animations) { const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); acts[c.name] = a; }
  const abd = opt.abduct ?? .5; // keep arms clear of Croppy's round body
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qI = new THREE.Quaternion(), d = new THREE.Vector3();
  return {
    names: Object.keys(acts),
    act: n => acts[n],
    // set clip weights (missing names -> 0) and advance
    mix(dt, w, speed = {}) { let sum = 0; for (const n in acts) { const x = w[n] || 0; acts[n].setEffectiveWeight(x); acts[n].timeScale = speed[n] ?? 1; sum += x; }
      if (sum < 1e-3) acts.Idle_Loop && acts.Idle_Loop.setEffectiveWeight(1); mixer.update(dt); src.updateMatrixWorld(true); },
    restart(n) { acts[n] && acts[n].reset().play(); },
    // pose Croppy from the source skeleton; returns the vertical body offset in model units
    apply(w) { if (w <= 0) return 0; const Qm = Q(model);
      for (const p of pairs) {
        if (!p.sc) { // rotation relative to rest, carried into Croppy's frame
          qa.copy(Q(p.s)).multiply(qb.copy(p.sRest).invert()); if (p.f < 1) qa.copy(qI.slerp(qa, p.f)), qI.identity(); // source delta (world)
          const want = Qm.clone().multiply(R).multiply(qa).multiply(Ri).multiply(p.tRest);
          p.t.parent.updateWorldMatrix(true, false); const local = Q(p.t.parent).invert().multiply(want);
          p.t.quaternion.slerp(local, w); p.t.updateWorldMatrix(false, false);
        } else {
          d.copy(P(p.sc)).sub(P(p.s)).normalize().applyQuaternion(R);
          if (p.side) { d.x += leftSign * p.side * abd; d.normalize(); }
          aim(p.t, p.tc, d.applyQuaternion(Qm), w);
        }
      }
      return (P(pel).y - pelY0) / hS * hT * w;
    },
  };
}
