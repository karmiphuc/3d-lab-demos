// the bare mesh: every surface as grey clay with the edges of its quads drawn. bare(film) -> a function that puts everything back
export function bare(F) {
  const done = new Map(), undo = [], mats = new Set();
  F.s.traverse(m => {
    if (!m.isMesh) return; if (m.material.isShaderMaterial || m.material.isMeshBasicMaterial) { const v = m.visible; m.visible = false; undo.push(() => { m.visible = v; }); return; }
    const g = m.geometry, ix = g.index; if (!ix) return; let q = done.get(g);
    if (!q) {
      const n = ix.count, I = ix.array; q = new g.constructor(); for (const [k, a] of Object.entries(g.attributes)) { if (a.isInstancedBufferAttribute) { q.setAttribute(k, a); continue; } const s = a.itemSize, A = new a.array.constructor(n * s); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) A[i * s + j] = a.array[I[i] * s + j]; q.setAttribute(k, new a.constructor(A, s, a.normalized)); }
      // two triangles that share a long edge are one quad: that edge is left out
      const P = g.attributes.position.array, X = new Float32Array(n * 3), D = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { for (let j = 0; j < 3; j++) X[(i + j) * 3 + j] = 1; const L = [0, 1, 2].map(j => { const a = I[i + (j + 1) % 3] * 3, b = I[i + (j + 2) % 3] * 3; return Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]); }); let e = -1; for (const o of [-3, 3]) { if (i + o < 0 || i + o >= n) continue; const S = [I[i + o], I[i + o + 1], I[i + o + 2]], c = [0, 1, 2].filter(j => S.includes(I[i + j])); if (c.length === 2) { const j = 3 - c[0] - c[1]; if (L[j] >= Math.max(...L) * .86) { e = j; if ((o === 3) === ((i / 3) % 2 === 0)) break; } } } if (e >= 0) for (let j = 0; j < 3; j++) D[(i + j) * 3 + e] = 1; }
      const A3 = g.attributes.position.constructor; q.setAttribute('qB', new A3(X, 3)); q.setAttribute('qD', new A3(D, 3)); if (g.isInstancedBufferGeometry) Object.defineProperty(q, 'instanceCount', { get: () => g.instanceCount, set: v => { g.instanceCount = v; } }); done.set(g, q);
    }
    m.geometry = q; undo.push(() => { m.geometry = g; }); const M = m.material; if (mats.has(M)) return; mats.add(M); const c = M.onBeforeCompile, k = M.customProgramCacheKey, lawn = /grass|leaf|petal/.test(M.name);
    M.onBeforeCompile = s => { c.call(M, s); s.vertexShader = 'attribute vec3 qB,qD;varying vec3 vB,vD;\n' + s.vertexShader.replace('void main() {', 'void main() {vB=qB;vD=qD;'); const i = s.fragmentShader.lastIndexOf('}'); s.fragmentShader = 'varying vec3 vB,vD;\n' + s.fragmentShader.slice(0, i) + `{vec3 w=fwidth(vB)*${lawn ? '.55' : '1.05'};vec3 e=smoothstep(w*.25,w,vB)+step(.5,vD);float l=min(min(min(e.x,e.y),e.z),1.);l=mix(l,1.,.94*smoothstep(.22,.60,max(max(w.x,w.y),w.z)));float sh=.30+.70*clamp(dot(normalize(vNormal),normalize(vec3(-.35,.75,.55))),0.,1.);vec3 clay=${lawn ? 'vec3(.20,.20,.185)' : 'vec3(.42,.40,.365)'}*sh;gl_FragColor.rgb=mix(${lawn ? 'clay*.45' : 'vec3(.93,.60,.20)*1.1'},clay,l);gl_FragColor.rgb=air(gl_FragColor.rgb,vWp);}` + s.fragmentShader.slice(i); };
    M.customProgramCacheKey = () => k.call(M) + '_bare'; M.needsUpdate = true; undo.push(() => { M.onBeforeCompile = c; M.customProgramCacheKey = k; M.needsUpdate = true; });
  });
  const sky = F.s.background; F.s.background = null; undo.push(() => { F.s.background = sky; }); return () => { undo.reverse().forEach(f => f()); done.forEach(q => q.dispose()); };
}
