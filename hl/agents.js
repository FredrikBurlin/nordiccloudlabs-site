/**
 * Agents: think, then build, with many hands. Six small agents hop across a
 * rounded plinth, each placing or removing one block per hop, until the ridge
 * from the Nordic Cloud Labs mark stands. A dashed line shows where each agent
 * is heading next, and the lead agent's target column is the one highlight.
 * Pointing is directing: every agent turns toward the pointer and builds a
 * peak there. When the pointer leaves, they rebuild the ridge.
 * Reduced motion: the finished ridge, with the agents resting on it.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, unproj, tween, tset, tval, tdone,
  flatDot, mk, place, pointer, put, register, disposer, solid, seg, reducedMotion,
} = HL;

const N = 9, CELL = 14, FOOT = 10.5, EXT = N * CELL, STEP = 6, AG = 6, HOP = 380;
const pk = (u, v, cu, cv, h, s) => h * Math.exp(-((u - cu) ** 2 + (v - cv) ** 2) / s);
const ridge = (c) => pk(c.u, c.v, 0.5, 0.46, 60, 0.03) + pk(c.u, c.v, 0.15, 0.78, 28, 0.035) + pk(c.u, c.v, 0.82, 0.18, 38, 0.03);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-6, -6, -5], [EXT + 6, EXT + 6, -5], [EXT + 6, -6, -5], [-6, EXT + 6, -5], [0, 0, 72]], 200, 172);
  const P = proj(C), front = facing(C);
  let R = value;
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-6, -6, EXT + 6, EXT + 6, 9, 2.2);
  put(solid(g), prism(P, front, pr, pi, -5, 0));
  const cols = [], byCell = new Map();
  for (let s = 0; s <= 2 * (N - 1); s++) for (let i = 0; i < N; i++) {
    const j = s - i; if (j < 0 || j >= N) continue;
    const x0 = i * CELL + (CELL - FOOT) / 2, y0 = j * CELL + (CELL - FOOT) / 2;
    const [ring, inner] = rings(x0, y0, x0 + FOOT, y0 + FOOT, 2.2, 0.8);
    const c = { i, j, u: i / (N - 1), v: j / (N - 1), ring, inner, el: solid(g), lvl: 0, goal: 0, tw: tween(0.6, 420), drawn: NaN, claimed: null, lit: false };
    cols.push(c); byCell.set(i + "," + j, c);
  }
  const still = reducedMotion();
  const top = (c) => Math.max(0.6, c.lvl * STEP);
  const cx = (c) => (c.i + 0.5) * CELL, cy = (c) => (c.j + 0.5) * CELL;
  function setGoals(fn) {
    const now = performance.now();
    cols.forEach((c) => {
      c.goal = Math.round(fn(c) / STEP);
      if (still) { c.lvl = c.goal; tset(c.tw, top(c), now, 0); }
    });
  }
  const trails = mk("path", { class: "nf dash" }, g);
  const agents = [];
  for (let a = 0; a < AG; a++) {
    const c = cols[Math.floor(rnd() * cols.length)];
    agents.push({ from: c, to: c, k: tween(1, HOP), dot: flatDot(g, C, 1.1, a === 0 ? "dot" : "dot m") });
  }
  let focus = null;

  function pick(a) {
    let best = null, bs = Infinity;
    for (const c of cols) {
      if (c.lvl === c.goal || (c.claimed && c.claimed !== a)) continue;
      const d = Math.hypot(c.i - a.to.i, c.j - a.to.j) + (focus ? 0.8 * Math.hypot(c.i - focus.i, c.j - focus.j) : 0) - Math.abs(c.goal - c.lvl) * 0.15 + rnd() * 0.6;
      if (d < bs) { bs = d; best = c; }
    }
    return best;
  }

  const B = register(stage, (_dt, now) => {
    let moving = false, trail = "";
    for (const a of agents) {
      if (tdone(a.k, now)) {
        const c = a.to;
        if (c.lvl !== c.goal && c.claimed === a) { c.lvl += c.goal > c.lvl ? 1 : -1; tset(c.tw, top(c), now, 0); }
        c.claimed = null;
        const next = still ? null : pick(a);
        if (next) { next.claimed = a; a.from = a.to; a.to = next; a.k = tween(0, HOP); tset(a.k, 1, now, 60); moving = true; }
      } else moving = true;
      const k = tval(a.k, now), f = a.from, t = a.to;
      const x = cx(f) + (cx(t) - cx(f)) * k, y = cy(f) + (cy(t) - cy(f)) * k;
      const z = top(f) + (top(t) - top(f)) * k + 9 * Math.sin(Math.PI * k) + 1;
      place(a.dot, P(x, y, z));
      if (!tdone(a.k, now)) trail += seg(P(x, y, z), P(cx(t), cy(t), top(t) + 1));
    }
    trails.setAttribute("d", trail);
    let open = 0;
    for (const c of cols) {
      const h = tval(c.tw, now);
      if (!tdone(c.tw, now)) moving = true;
      if (h !== c.drawn) { c.drawn = h; put(c.el, prism(P, front, c.ring, c.inner, 0, Math.max(0.6, h))); }
      const lit = !!c.claimed && c.claimed === agents[0];
      if (lit !== c.lit) { c.lit = lit; c.el.sil.classList.toggle("hi", lit); }
      open += Math.abs(c.goal - c.lvl);
    }
    read.textContent = open ? `${AG} agents, ${open} blocks to go` : focus ? `${AG} agents, built where you pointed` : `${AG} agents, built`;
    return moving;
  });
  bag.add(B.unregister);
  bag.add(pointer(stage, {
    move: (p) => {
      const w = unproj(C, p[0], p[1], 0);
      const c = byCell.get(clamp(Math.floor(w[0] / CELL), 0, N - 1) + "," + clamp(Math.floor(w[1] / CELL), 0, N - 1));
      if (c === focus) return; focus = c;
      setGoals((d) => Math.max(ridge(d) * 0.5, 60 * Math.max(0, 1 - Math.hypot(d.i - c.i, d.j - c.j) / R)));
      B.wake();
    },
    leave: () => { focus = null; setGoals(ridge); B.wake(); },
  }));
  setGoals(ridge);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { R = v; }, destroy: bag.dispose };
}

hairline({
  name: "agents",
  means: "Six small agents hop across a plinth, placing one block at a time until a mountain ridge stands; point anywhere and they build a peak there.",
  rules: [2, 3, 5, 8],
  range: [2.5, 3.5, 5],
  tour: null,
  mount,
});
