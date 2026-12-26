// horse + tack + man, as many as you like
import { THREE, pack, crowd } from './engine.js'; import { horseMats } from './horse.js'; import { manMat, pennon } from './mats.js';
export async function load() { const [H, M] = await Promise.all([pack('assets/horse'), pack('assets/hussar')]); return { H, M, hc: H.clip('gallopL'), up: M.clip('up'), level: M.clip('level'), lower: M.clip('lower') }; }
let uid = 0;
export function troop(L, n, { coat = 'any', lod = 0, pose = 'level', flag = true } = {}) {
  const g = new THREE.Group(), hm = horseMats(coat), clip = L[pose], id = uid++; hm.head[1].uni.eyeAt.value.fromArray(L.H.j.eyeAt); const A = [], B = [], add = (list, geo, [m, q], c) => { m.name += '_' + id; const k = crowd(geo, m, c, n, q); g.add(k); list.push(k); return k; };
  add(A, L.H.geo('skin' + Math.min(2, lod)), hm.skin, L.hc); if (lod < 2) add(A, L.H.geo('head'), hm.head, L.hc); add(A, L.H.geo('hoof'), hm.hoof, L.hc); if (lod < 3) add(A, L.H.geo(['hair', 'hair1', 'hair2'][lod]), hm.hair, L.hc); add(A, L.H.geo(lod < 2 ? 'tack' : 'tack2'), manMat('tack'), L.hc);
  add(B, L.M.geo('man' + lod), manMat('man'), clip); if (lod < 2) add(B, L.M.geo('face'), manMat('face'), clip); if (flag) { const f = pennon(L.M, clip, n); f.material.name += '_' + id; g.add(f); B.push(f); }
  let long = clip.strides || 1; g.pose = k => { const c = L[k]; long = c.strides || 1; for (const m of B) m.setClip(c); }; g.put = (i, mat, phase, tint = .5, own = i * .37) => { for (const c of A) c.setMatrixAt(i, mat), c.go.setXYZ(i, phase, tint, own); for (const c of B) c.setMatrixAt(i, mat), c.go.setXYZ(i, long > 1 ? Math.min(.996, Math.max(0, phase / long)) : phase, tint, own); }; g.done = () => { for (const c of [...A, ...B]) c.instanceMatrix.needsUpdate = c.go.needsUpdate = true; }; g.show = k => { for (const c of [...A, ...B]) c.count = k; }; return g;
}
