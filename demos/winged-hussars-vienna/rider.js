// horse + tack + man, as many as you like
import { THREE, pack, crowd } from './engine.js'; import { horseMats } from './horse.js'; import { manMat, pennon } from './mats.js';
// all their gaits lie in one texture each, for the horse and for the man, so that a gait can pass into the next: put(.., { k, phase, w }) is a second pose and how much of it
const LOW = ['standL', 'walkL', 'trotL'], PACE = ['stand', 'walk', 'trot', 'greet'], names = (M, L) => L.filter(k => M.j[k]);
export const reins = (H, M) => { const long = M.j.lower?.strides || 1; const A = H.atlas(names(H, ['gallopL', ...PACE]), ['greet']), B = M.atlas(names(M, ['up', 'level', 'lower', ...PACE, ...LOW]), ['greet', 'lower']); return { H, M, A, B, man: (k, ph) => B.row(B.atlas[k] || !LOW.includes(k) ? k : k.slice(0, -1), k === 'lower' ? ph / long : ph), horse: k => A.atlas[k] ? k : LOW.includes(k) ? k.slice(0, -1) : 'gallopL' }; };
export async function load() { const [H, M] = await Promise.all([pack('assets/horse'), pack('assets/hussar')]); return reins(H, M); }
let uid = 0; const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
export function troop(L, n, { coat = 'any', lod = 0, pose = 'level', flag = true } = {}) {
  const g = new THREE.Group(), hm = horseMats(coat), id = uid++; hm.head[1].uni.eyeAt.value.fromArray(L.H.j.eyeAt); const A = [], B = [], add = (list, geo, [m, q], c) => { m.name += '_' + id; const k = crowd(geo, m, c, n, q); g.add(k); list.push(k); return k; };
  add(A, L.H.geo('skin' + Math.min(2, lod)), hm.skin, L.A); if (lod < 2) add(A, L.H.geo('head'), hm.head, L.A); add(A, L.H.geo('hoof'), hm.hoof, L.A); if (lod < 3) add(A, L.H.geo(['hair', 'hair1', 'hair2'][lod]), hm.hair, L.A); add(A, L.H.geo(lod < 2 ? 'tack' : 'tack2'), manMat('tack'), L.A);
  { const [m, q] = manMat('man'), j = L.M.j.lance; add(B, L.M.geo('man' + lod), [m, j && L.M.j.pennon !== 0 && flag !== 'none' ? { ...q, rod: { bone: j.bone, tie: j.tie, axis: j.axis } } : q], L.B); } if (lod < 2) add(B, L.M.geo('face'), manMat('face'), L.B); if (flag) { const f = pennon(L.M, L.B, n); f.material.name += '_' + id; g.add(f); B.push(f); }
  let now = pose; const all = [...A, ...B];
  g.pose = k => { now = k; for (const m of B) m.stream?.(['stand', 'walk', 'greet'].includes(k) ? 0 : 1); };
  g.put = (i, mat, phase, tint = .5, own = i * .37, two = null, empty = false) => { const a = L.A.row(L.horse(now), phase), b = L.man(now, phase), w = two?.w || 0, a2 = w ? L.A.row(L.horse(two.k), two.phase) : a, b2 = w ? L.man(two.k, two.phase) : b; for (const c of A) c.setMatrixAt(i, mat), c.go.setXYZ(i, a, tint, own), c.mix.setXYZ(i, a2, w, 1); for (const c of B) c.setMatrixAt(i, empty ? NONE : mat), c.go.setXYZ(i, b, tint, own), c.mix.setXYZ(i, b2, w, 1); };
  g.done = () => { for (const c of all) c.instanceMatrix.needsUpdate = c.go.needsUpdate = c.mix.needsUpdate = true; }; g.show = k => { for (const c of all) c.count = k; }; g.reach = k => { for (const c of all) c.userData.reach = k; }; return g;
}
