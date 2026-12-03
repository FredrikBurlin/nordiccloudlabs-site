/**
 * Fjäll: think, then build. A field of pillars on a rounded plinth stands for
 * a build. It opens flat while one bright diagonal sweeps across it: the AI
 * reading the ground ("thinking"). Then the pillars rise, staggered outward
 * from the summit, into the ridge from the Nordic Cloud Labs mark ("building"),
 * and rest there ("built"). Pointing is asking: the pillars around the pointer
 * are rebuilt into a new peak, staggered outward from where you point. When
 * the pointer leaves, the field thinks once more and rebuilds the ridge.
 * Adapted from Hairline's Terrain; discrete builds use the 700ms tween.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, unproj, tween, tset, tval, tdone,
  flatDot, mk, place, pointer, put, register, disposer, solid, reducedMotion,
} = HL;

const N = 11, CELL = 12, FOOT = 9.4, HMAX = 66, EXT = N * CELL, PB = 5, LOW = 1.2;
const THINK = 2200, RETHINK = 1100, STEP = 38;

const falloff = (u) =>
  u <= 0 ? 1 : u <= 0.417 ? 1 - (u / 0.417) * 0.6875 : u <= 1 ? 0.3125 - ((u - 0.417) / 0.583) * 0.2185 : 0.094;
const peak = (u, v, cu, cv, h, s) => h * Math.exp(-((u - cu) ** 2 + (v - cv) ** 2) / s);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.42);
  fit(C, [[-6, -6, -PB], [EXT + 6, EXT + 6, -PB], [EXT + 6, -6, -PB], [-6, EXT + 6, -PB], [0, 0, 74]], 200, 172);
  const P = proj(C), front = facing(C);
  let R = value * CELL;

  const g = mk("g", {}, svg), cols = [];
  const [pr, pi] = rings(-6, -6, EXT + 6, EXT + 6, 9, 2.2);
  put(solid(g), prism(P, front, pr, pi, -PB, 0));
  const still = reducedMotion();
  for (let s = 0; s <= 2 * (N - 1); s++) for (let i = 0; i < N; i++) {
    const j = s - i;
    if (j < 0 || j >= N) continue;
    const u = i / (N - 1), v = j / (N - 1);
    const h0 = 2 + peak(u, v, 0.5, 0.46, 72, 0.02) + peak(u, v, 0.2, 0.72, 34, 0.026) + peak(u, v, 0.78, 0.22, 44, 0.02);
    const x0 = i * CELL + (CELL - FOOT) / 2, y0 = j * CELL + (CELL - FOOT) / 2;
    const [ring, inner] = rings(x0, y0, x0 + FOOT, y0 + FOOT, 2.2, 0.8);
    cols.push({ i, j, h0, ring, inner, tw: tween(still ? h0 : LOW), el: solid(g), drawn: NaN, lit: false });
  }

  const mark = mk("g", {}, g), md = [];
  for (let k = 0; k < 9; k++) md.push(flatDot(mark, C, 0.5, k === 4 ? "dot" : "dot m"));
  const summit = cols.reduce((a, b) => (b.h0 > a.h0 ? b : a));
  const byCell = new Map();
  cols.forEach((c) => byCell.set(c.i + "," + c.j, c));
  let mc = null, want = summit;

  // phase: "think" (a bright diagonal sweeps), "build" (tweens running), "built"
  let phase = still ? "built" : "think", t0 = performance.now(), thinkFor = THINK, over = null, cell = null;
  const pos = (c) => `${(68.02 - c.j * 0.012).toFixed(2)}° N  ${(18.5 + c.i * 0.012).toFixed(2)}° E`;

  function build(from, height) {
    const now = performance.now();
    for (const c of cols) tset(c.tw, height(c), now, Math.hypot(c.i - from.i, c.j - from.j) * STEP);
    phase = "build";
  }
  const ridge = (c) => c.h0;
  const toward = (c) => {
    const dx = (c.i + 0.5) * CELL - over[0], dy = (c.j + 0.5) * CELL - over[1];
    return Math.max(c.h0, HMAX * falloff(Math.hypot(dx, dy) / R));
  };

  function light(c, on) { if (c.lit !== on) { c.lit = on; c.el.sil.classList.toggle("hi", on); } }

  const B = register(stage, (_dt, now) => {
    let moving = false, built = 0;
    let band = -1;
    if (phase === "think") {
      const k = (now - t0) / thinkFor;
      band = Math.floor((k * 1.6 % 1) * (2 * N - 1));
      if (k >= 1) build(want === summit ? summit : want, over ? toward : ridge);
      moving = true;
    }
    for (const c of cols) {
      const h = Math.max(0.6, tval(c.tw, now)) + (phase === "think" && Math.abs(c.i + c.j - band) <= 0 ? 6 : 0);
      if (!tdone(c.tw, now)) moving = true; else built++;
      if (h !== c.drawn) { c.drawn = h; put(c.el, prism(P, front, c.ring, c.inner, 0, h)); }
      light(c, phase === "think" ? c.i + c.j === band : h > 40 && (!cell || Math.hypot(c.i - cell.i, c.j - cell.j) <= R / CELL));
    }
    if (phase === "build") read.textContent = built < cols.length ? `building ${built} / ${cols.length}` : "";
    if (phase === "build" && built === cols.length) { phase = "built"; read.textContent = pos(over ? cell : summit); }
    if (phase === "think") read.textContent = "thinking";
    if (want !== mc) { mc = want; mc.el.g.after(mark); }
    const hm = Math.max(0.6, mc.drawn || 0.6);
    md.forEach((el, k) => place(el, P((mc.i + 0.5) * CELL + ((k % 3) - 1) * 2.2, (mc.j + 0.5) * CELL + (Math.floor(k / 3) - 1) * 2.2, hm)));
    return moving;
  });
  bag.add(B.unregister);
  if (still) read.textContent = pos(summit);

  bag.add(pointer(stage, {
    move: (p) => {
      over = unproj(C, p[0], p[1], 0);
      const c = byCell.get(clamp(Math.floor(over[0] / CELL), 0, N - 1) + "," + clamp(Math.floor(over[1] / CELL), 0, N - 1));
      if (c === cell) return;
      cell = c; want = c;
      build(c, toward);
      B.wake();
    },
    leave: () => {
      over = null; cell = null; want = summit;
      if (reducedMotion()) { build(summit, ridge); }
      else {
        const now = performance.now();
        for (const c of cols) tset(c.tw, LOW + c.h0 * 0.15, now, Math.hypot(c.i - summit.i, c.j - summit.j) * STEP * 0.5);
        phase = "think"; t0 = now; thinkFor = RETHINK;
      }
      B.wake();
    },
  }));
  bag.add(() => svg.replaceChildren());

  return { set: (v) => { R = v * CELL; }, destroy: bag.dispose };
}

hairline({
  name: "fjall",
  means: "A field of pillars thinks, then builds a mountain ridge; point anywhere and it rebuilds a peak there.",
  rules: [2, 3, 5, 8],
  range: [1.5, 3, 4.5],
  tour: null,
  mount,
});
