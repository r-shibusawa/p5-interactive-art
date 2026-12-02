// ============================================
// 06 ドメインランダム化 ─ 質量・摩擦・遅れを毎回ばらばらにした「たくさんの世界」で制御を調整すると、知らない「現実」でも成功しやすい
// 課題：箱を押して 1 m 先で止める（PD 制御 F = kp·(目標 − x) − kd·v）。32 個の世界の平均点がいちばん高い (kp, kd) を総当たりでえらぶ
// 幅 0（名目値だけ）だと現実の遅れで行き過ぎて失敗。広すぎると、どの世界でもそこそこの「平凡な」ゲインになり、現実の摩擦に負ける
// 「現実」= 隠れた本当の値を持つ別のシミュレーション（毎回少しずつちがう）
// ← → ランダム化の幅 / スペース 動きをもう一度 / H 隠れた値を見る / R 別の「現実」
// ============================================

const NOMINAL = { m: 1, mu: 0.2, delay: 0, noise: 0.002 };                       // ★ シミュレータの名目値（遅れはステップ = 10 ms 単位）
const WIDTHS = [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1.0, 1.3, 1.6];        // ★ ためすランダム化の幅
const N_WORLDS = 32, N_REAL = 40;                                    // ★ 調整に使う世界の数、「現実」でためす回数
let widx = 0, runs = [], hidden, showHidden = false, animT = 0, realSeed = 73;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newReal(73);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newReal(sd) {
  realSeed = sd; seedRng(sd);
  hidden = { m: rndRange(1.3, 1.7), mu: rndRange(0.22, 0.3), delay: Math.round(rndRange(3, 6)), seed: sd };
  runs = WIDTHS.map((w, i) => { seedRng(500 + i); return { w, tn: makeTuner(randomWorlds(NOMINAL, w, N_WORLDS)), succ: null }; });   // 幅ごとに同じ種 → R で変わるのは「現実」だけ
  animT = 0;
}
function work(ms) {                       // 1 コマに ms ミリ秒だけ調整を進める（今の幅を先に）
  let t0 = performance.now(), order = [widx, ...runs.map((r, i) => i).filter((i) => i !== widx)];
  for (let i of order) {
    let r = runs[i];
    while (!r.tn.done && performance.now() - t0 < ms) tunerWork(r.tn, 1);
    if (r.tn.done && r.succ === null) { let g = tunerGains(r.tn); r.succ = realSuccess(hidden, g[0], g[1], N_REAL); }
    if (performance.now() - t0 >= ms) break;
  }
}

function draw() {
  blueprint();
  work(7);
  hudTitle('ドメインランダム化：ばらばらな世界で調整すると、知らない「現実」でも成功しやすい', '← → ランダム化の幅　スペース 動きをもう一度　H 隠れた値を見る　R 別の「現実」');
  let r = runs[widx], tn = r.tn;
  // ---- 左：ゲインの表（色 = 32 個の世界の平均点）
  let hx = 110, hy = 140, cw = 40, ch = 30;
  note('幅 ' + r.w + ' の世界で、(kp, kd) の平均点', hx - 70, hy - 26, INK, 15);
  for (let i = 0; i < KP_LIST.length; i++) for (let j = 0; j < KD_LIST.length; j++) {
    let k = i * KD_LIST.length + j, v = k < tn.i ? tn.scores[k] / 1.3 : -1;
    noStroke(); fill(...(v < 0 ? [30, 50, 80] : [PANEL[0] + v * (YEL[0] - PANEL[0]), PANEL[1] + v * (YEL[1] - PANEL[1]), PANEL[2] + v * (YEL[2] - PANEL[2])])); rect(hx + j * cw, hy + i * ch, cw - 2, ch - 2, 3);
    if (k === tn.best && tn.done) { noFill(); stroke(...CORAL); strokeWeight(3); rect(hx + j * cw, hy + i * ch, cw - 2, ch - 2, 3); }
  }
  for (let i = 0; i < KP_LIST.length; i++) note('kp ' + KP_LIST[i], hx - 62, hy + i * ch + 19, DIMC, 12);
  for (let j = 0; j < KD_LIST.length; j++) note('' + KD_LIST[j], hx + j * cw + 12, hy + KP_LIST.length * ch + 16, DIMC, 12);
  note('kd →', hx + KD_LIST.length * cw + 6, hy + KP_LIST.length * ch + 16, DIMC, 12);
  note(tn.done ? 'えらんだゲイン（赤い枠）kp = ' + tunerGains(tn)[0] + '、kd = ' + tunerGains(tn)[1] : '調整中… ' + tn.i + ' / ' + tn.scores.length, hx - 70, hy + KP_LIST.length * ch + 46, tn.done ? CORAL : DIMC, 14);
  // ---- 中央：世界ごとの動き（12 個）と「現実」
  let tx = 470, ty = 130, tw = Math.max(300, width - tx - 440), sc = tw / 1.3, rows = 12;
  note('調整に使った世界のうち 12 個（同じゲイン）', tx, ty - 14, INK, 14);
  if (tn.done) {
    let g = tunerGains(tn); animT = Math.min(PUSH_N - 1, animT + 2);
    for (let k = 0; k <= rows; k++) {
      let isReal = k === rows, y = ty + 10 + k * 34 + (isReal ? 20 : 0), ep = isReal ? realTrial(hidden, g[0], g[1], 0, true) : pushEpisode(tn.ws[k], g[0], g[1], k + 1, true), x = ep.xs[animT];
      stroke(...LINEC); strokeWeight(1); line(tx, y + 14, tx + tw, y + 14);
      noStroke(); fill(MINT[0], MINT[1], MINT[2], 50); rect(tx + (PUSH_GOAL - 0.05) * sc, y, 0.1 * sc, 16);
      fill(...(isReal ? CORAL : ep.ok ? SKY : ORNG)); rect(tx + clampv(x, -0.1, 1.3) * sc - 8, y, 16, 14, 2);
      if (isReal) note('「現実」 ' + (ep.ok ? '成功' : '失敗'), tx + tw + 8, y + 12, CORAL, 13);
      else note('m ' + fmtN(tn.ws[k].m, 2) + '  μ ' + fmtN(tn.ws[k].mu, 2) + '  遅れ ' + tn.ws[k].delay, tx + tw + 8, y + 12, ep.ok ? DIMC : ORNG, 11);
    }
    note('緑の帯 = 目標 ±5 cm（ここで止まれば成功）', tx, ty + 10 + (rows + 1) * 34 + 40, MINT, 12);
  }
  // ---- 右下：幅と「現実」での成功率
  let g2 = { x: 110, y: 470, w: 300, h: 180, x0: 0, x1: 1.6, y0: 0, y1: 1 };
  plotAxes(g2, 'ランダム化の幅', '「現実」での成功率（' + N_REAL + ' 回）', [0, 0.4, 0.8, 1.2, 1.6], [0, 0.5, 1]);
  let pts = runs.filter((q) => q.succ !== null).map((q) => [gX(g2, q.w), gY(g2, q.succ)]);
  stroke(...CORAL); strokeWeight(2); polyline(pts);
  for (let q of runs) if (q.succ !== null) { noStroke(); fill(...(q === r ? YEL : CORAL)); circle(gX(g2, q.w), gY(g2, q.succ), q === r ? 12 : 7); }
  note('狭すぎ → 現実の遅れで行き過ぎる', g2.x, g2.y + g2.h + 50, DIMC, 12); note('広すぎ → ゲインが小さく、現実の摩擦で手前に止まる', g2.x, g2.y + g2.h + 68, DIMC, 12);
  if (showHidden) note('「現実」：m ' + fmtN(hidden.m, 2) + '  μ ' + fmtN(hidden.mu, 2) + '  遅れ ' + hidden.delay + '（±1）', tx, height - 46, ORNG, 14);
  else note('名目値：m 1  μ 0.2  遅れ 0　　H で「現実」の隠れた値', tx, height - 46, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) { widx = Math.min(WIDTHS.length - 1, widx + 1); animT = 0; }
  if (key === LEFT_ARROW) { widx = Math.max(0, widx - 1); animT = 0; }
  if (key === ' ') animT = 0;
  if (key === 'h' || key === 'H') showHidden = !showHidden;
  if (key === 'r' || key === 'R') newReal(realSeed + 1);
  return false;
}

// やってみよう
// 1. 幅 0 でえらんだゲインは、名目の世界では成功するのに「現実」では失敗する。どんな失敗？（行き過ぎ？ 手前？）
// 2. 幅を広げていくと、成功率はどこでいちばん高くなる？ R で別の「現実」でもためそう
// 3. N_WORLDS を 8 にすると、結果はどう変わる？（世界が少ないと、たまたまの組み合わせに合わせてしまう）
// 4. randomWorlds() の遅れの範囲を 2 倍にすると、選ばれるゲインはどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(1); let w0 = randomWorlds(NOMINAL, 0, 8);
  check('幅 0：ランダム化した世界は全部、名目値と同じ', w0.every((p) => p.m === 1 && p.mu === 0.2 && p.delay === 0));
  let a = pushEpisode(NOMINAL, 80, 16, 3, true), b = pushEpisode(NOMINAL, 80, 16, 3, true);
  check('同じ種なら同じ動き（くり返せる）', a.xs.join() === b.xs.join() && a.xs.length === PUSH_N);
  check('名目の世界：kp 80・kd 16 は成功、kp 10 は摩擦に負けて手前で止まる', a.ok && !pushEpisode(NOMINAL, 10, 16, 3, false).ok);
  check('遅れ 12 ステップ・kp 240・kd 2 は行き過ぎて失敗', !pushEpisode({ m: 1, mu: 0.2, delay: 12, noise: 0.002 }, 240, 2, 3, false).ok);
  seedRng(2); let ws = randomWorlds(NOMINAL, 0.5, 4), t1 = makeTuner(ws), t2 = makeTuner(ws);
  tunerWork(t1, 1000); while (!t2.done) tunerWork(t2, 1);
  check('少しずつ調整しても、一度に調整しても同じ結果', t1.best === t2.best && t1.scores.join() === t2.scores.join());
  check('えらんだゲインの点 ≥ ほかの全部の点', t1.scores.every((v) => v <= t1.scores[t1.best]));
  let hid = { m: 1.5, mu: 0.26, delay: 4, seed: 9 }, s1 = realSuccess(hid, 60, 12, 10);
  check('「現実」の成功率は 0〜1 で、同じ回数なら毎回同じ', s1 >= 0 && s1 <= 1 && s1 === realSuccess(hid, 60, 12, 10));
  reportSelfTest();
}

// ==================================================
// ここから下は「シミュレータの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（設計図：濃い青の紙、白い線、工事の黄色とさんご色）
const BG = [14, 38, 72];                 // 背景（設計図の青）
const INK = [226, 240, 250];             // 文字（うすい水色がかった白）
const YEL = [255, 204, 40], CORAL = [240, 116, 96], SKY = [120, 196, 236], MINT = [130, 220, 170], LILAC = [184, 164, 240], ORNG = [250, 160, 70];
const DIMC = [140, 168, 200], PANEL = [22, 54, 96], LINEC = [56, 92, 140], GRIDC = [30, 62, 104];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
// 画面への変換：vw = { ox, oy, s }（画面の原点と 1 m あたりの画素数）。y は上向き
function scrX(vw, x) { return vw.ox + x * vw.s; }
function scrY(vw, y) { return vw.oy - y * vw.s; }
let paperBuf = null;
function blueprint() {                  // 設計図の方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...(x % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...(y % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndIn(st, i) {                // 配列 st の i 番目を種にした mulberry32（並列の世界ごとに別の乱数列）
  st[i] = (st[i] + 0x6d2b79f5) >>> 0;
  let t = st[i];
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// ---- 箱を押して目標の位置に止める（1 次元のロボットの課題）。世界 p = { m（質量）, mu（摩擦）, delay（命令が届くまでのステップ数）, noise（位置センサのノイズ [m]） }
const PUSH_DT = 0.01, PUSH_N = 300, PUSH_GOAL = 1.0, PUSH_FMAX = 20, PUSH_G = 9.8;   // ★ 刻み・ステップ数（3 秒）・目標 [m]・最大の力 [N]
const KP_LIST = [10, 20, 40, 60, 80, 120, 160, 240], KD_LIST = [2, 4, 8, 12, 16, 24];   // ★ PD 制御のゲインの候補
const pushRing = new Float64Array(64);   // 遅れのための輪（リングバッファ）
function pushEpisode(p, kp, kd, seed, keep) {   // ★ 1 回ためす。成功 = 3 秒後に目標から 5 cm 以内で止まっていて、行き過ぎが 8 cm 未満
  let x = 0, v = 0, over = 0, reach = -1, st = [seed >>> 0 || 1], xs = keep ? [] : null, fr = p.mu * p.m * PUSH_G, d = clampv(p.delay, 0, 63);
  pushRing.fill(0);
  for (let n = 0; n < PUSH_N; n++) {
    let xm = x + (p.noise || 0) * (rndIn(st, 0) * 2 - 1);
    let F = clampv(kp * (PUSH_GOAL - xm) - kd * v, -PUSH_FMAX, PUSH_FMAX);   // PD 制御（速度は測れるとする）
    pushRing[n % 64] = F; let Fa = n >= d ? pushRing[(n - d) % 64] : 0;     // d ステップ遅れて届く力
    if (Math.abs(v) < 1e-9 && Math.abs(Fa) <= fr) v = 0;                    // 静止摩擦で動かない
    else { let sg = v !== 0 ? Math.sign(v) : Math.sign(Fa), vn = v + (PUSH_DT * (Fa - fr * sg)) / p.m; if (v !== 0 && Math.sign(vn) !== Math.sign(v)) vn = 0; v = vn; }
    x += PUSH_DT * v; x = clampv(x, -5, 5); v = clampv(v, -20, 20);
    over = Math.max(over, x - PUSH_GOAL); if (reach < 0 && Math.abs(x - PUSH_GOAL) < 0.05) reach = n * PUSH_DT;
    if (keep) xs.push(x);
  }
  let ok = Math.abs(x - PUSH_GOAL) < 0.05 && Math.abs(v) < 0.05 && over < 0.08;
  return { ok, score: ok ? 1 + 0.3 * (1 - reach / (PUSH_N * PUSH_DT)) : 0, xs };   // 成功を早くするほど少し高い点
}
function randomWorlds(c, w, n) {          // ★ ドメインランダム化：中心 c のまわりに、幅 w でばらばらな世界を n 個（w = 0 なら全部 c と同じ）
  let out = [];
  for (let i = 0; i < n; i++) out.push({ m: Math.max(0.3, c.m * (1 + (rnd() * 2 - 1) * 0.9 * w)), mu: Math.max(0.02, c.mu * (1 + (rnd() * 2 - 1) * 0.8 * w)), delay: Math.round(c.delay + rnd() * 10 * w), noise: 0.002 });
  return out;
}
function makeTuner(ws) { return { ws, i: 0, scores: new Float64Array(KP_LIST.length * KD_LIST.length), best: -1, done: false }; }
function tunerWork(tn, budget) {          // ゲインの組を budget 個だけためす（1 コマに少しずつ）。全部の世界の平均点がいちばん高い組を覚える
  while (!tn.done && budget-- > 0) {
    let kp = KP_LIST[Math.floor(tn.i / KD_LIST.length)], kd = KD_LIST[tn.i % KD_LIST.length], s = 0;
    for (let j = 0; j < tn.ws.length; j++) s += pushEpisode(tn.ws[j], kp, kd, j + 1, false).score;
    tn.scores[tn.i] = s / Math.max(1, tn.ws.length);
    if (tn.best < 0 || tn.scores[tn.i] > tn.scores[tn.best]) tn.best = tn.i;
    if (++tn.i >= tn.scores.length) tn.done = true;
  }
}
function tunerGains(tn) { let b = Math.max(0, tn.best); return [KP_LIST[Math.floor(b / KD_LIST.length)], KD_LIST[b % KD_LIST.length]]; }
function realTrial(hid, kp, kd, k, keep) { // 「現実」で k 回目：隠れた値のまわりで毎回少しちがう（摩擦 ±10%、遅れ ±1）
  let st = [(hid.seed + 7919 * k) >>> 0 || 1], p = { m: hid.m, mu: hid.mu * (0.9 + 0.2 * rndIn(st, 0)), delay: Math.max(0, hid.delay + Math.floor(rndIn(st, 0) * 3) - 1), noise: 0.002 };
  return pushEpisode(p, kp, kd, 1000 + k, keep);
}
function realSuccess(hid, kp, kd, n) { let s = 0; for (let k = 0; k < n; k++) if (realTrial(hid, kp, kd, k, false).ok) s++; return s / n; }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-12, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
