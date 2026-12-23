// ============================================
// 10 デマンド型ペースメーカ ─ 「自分の拍が来ているあいだは何もしない。一定時間来なければ刺激を出す」という決まりだけの模型。
// タイマーは、自分の拍を感じたとき（感知）と刺激を出したとき（ペーシング）に 0 にもどる。タイマーが補充間隔に届いたら刺激を出す。
// 自分の拍の間隔が補充間隔より短ければ刺激は 1 回も出ず、長くなったり抜けたりしたときだけ、すきまを埋める。
// 計算は 1 ms きざみの整数の時刻で進める。心電図は合成した模型（刺激による拍は、幅の広い QRS の模型）。
// 「目標からのずれを見て働きかける」フィードバックの考え方はシリーズ 20・51 で扱った
// ↑↓ 補充間隔　← → 自分の拍の間隔　D 自分の拍を 4 秒止める　O ペースメーカを切る／入れる　スペース 止める　S 画像を保存
// ============================================

const ESC0_10 = 1000, IVL0_10 = 800;     // ★ 補充間隔 [ms]、自分の拍の間隔 [ms]（はじめの値）
const JIT10 = 25, PPAUSE10 = 0.06;       // ★ 自分の拍の間隔のゆらぎ [ms]、1 拍ごとに 2〜4 秒止まる確率
const SPAN10 = 9;                        // 画面に出す時間 [s]
let paced10 = null;                      // 刺激による拍の波の組（setup で作る）
let cfg10 = null, st10 = null, ev10 = [], paused10 = false, acc10 = 0;

// ---- ペースメーカの模型（ここが本体）
function pmNew(cfg) { return { t: 0, last: 0, nextI: cfg.ivl, nI: 0, nP: 0, rs: cfg.seed || 1 }; }
function pmTick(s, cfg) {                // 1 ms 進める。起きたこと（'i' = 自分の拍、'p' = 刺激、'' = なし）を返す
  s.t++; let out = '';
  if (s.t >= s.nextI) {                  // 自分の拍（同じ ms なら、自分の拍が先 → 刺激は出ない）
    out = 'i'; s.nI++;
    rngPush(s.rs); let jit = Math.round((cfg.jit || 0) * randn()), stop = rnd() < (cfg.pPause || 0) ? 2000 + Math.floor(2000 * rnd()) : 0; s.rs = rngState; rngPop();
    s.nextI = s.t + Math.max(250, cfg.ivl + jit) + stop;
  } else if (cfg.on && s.t - s.last >= cfg.esc) {   // タイマーが補充間隔に届いた → 刺激
    out = 'p'; s.nP++;
    s.nextI = Math.max(s.nextI, s.t + cfg.ivl);     // 刺激による拍は、自分の拍のリズムもリセットする
  }
  if (out) s.last = s.t;                 // どちらの拍でも、タイマーを 0 にもどす
  return out;
}
function pmRun(cfg, durMs, dropAt, dropMs) {   // durMs ミリ秒ぶん動かして、起きたことの列を返す（dropAt に自分の拍を dropMs 止める）
  let s = pmNew(cfg), out = [];
  for (let k = 0; k < durMs; k++) { if (s.t === dropAt) s.nextI = s.t + dropMs; let e = pmTick(s, cfg); if (e) out.push({ t: s.t, k: e }); }
  return out;
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  // ★ 刺激による拍（模型）：P 波なし、幅の広い QRS、逆向きの T
  paced10 = wavesWith({ P: { a: 0 }, Q: { a: 0 }, R: { c: 0.07, h: 0.06, a: 0.9 }, S: { c: 0.15, h: 0.05, a: 0.35 }, T: { c: 0.36, h: 0.10, a: 0.35, ax: -120 } });
  selfTest();
  cfg10 = { ivl: IVL0_10, esc: ESC0_10, on: true, jit: JIT10, pPause: PPAUSE10, seed: 10 };
  st10 = pmNew(cfg10); ev10 = [];
  for (let k = 0; k < 7000; k++) stepOne10();     // はじめから画面に波形が出ているように、7 秒ぶん進めておく
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function stepOne10() { let e = pmTick(st10, cfg10); if (e) { ev10.push({ t: st10.t, k: e }); if (ev10.length > 60) ev10.shift(); } }

function draw() {
  monitorBg();
  hudTitle('デマンド型ペースメーカ：拍が来なければ刺激を出す、来ればタイマーをもどす', '↑↓ 補充間隔　← → 自分の拍の間隔　D 自分の拍を 4 秒止める　O ペースメーカを切る／入れる　スペース 止める／動かす　S 画像を保存');
  if (!paused10) { acc10 += Math.min(deltaTime, 50); while (acc10 >= 1) { stepOne10(); acc10 -= 1; } }
  let tNow = st10.t / 1000, t0 = tNow - SPAN10;
  // ---- 上：心電図
  let g = { x: 70, y: 150, w: 880, h: 210, x0: t0, x1: tNow, y0: -0.9, y1: 1.5 };
  plotAxes(g, '', 'II 誘導 [mV]（合成した模型）', [], [-0.5, 0, 0.5, 1]);
  let pts = [];
  for (let px = 0; px <= g.w; px += 1) {
    let t = t0 + (px / g.w) * SPAN10, v = 0;
    for (let e of ev10) { let d = t - e.t / 1000; if (d > -0.3 && d < 0.5) v += ecgBeat(d, 1, e.k === 'p' ? paced10 : ECG_WAVES); }
    pts.push([g.x + px, gY(g, v)]);
  }
  stroke(...GRNC); strokeWeight(2); polyline(pts);
  for (let e of ev10) {
    let te = e.t / 1000; if (te < t0 + 0.05 || te > tNow) continue;
    let x = gX(g, te);
    if (e.k === 'p') { stroke(...AMBC); strokeWeight(2); line(x, gY(g, 0), x, gY(g, 0.9)); noteC('刺激', x, g.y + g.h - 8, AMBC, 12); }
    else noteC('自', x, g.y + g.h - 8, CYANC, 12);
  }
  // ---- 下：タイマー
  let top = Math.max(1500, cfg10.esc * 1.25), g2 = { x: 70, y: 420, w: 880, h: 170, x0: t0, x1: tNow, y0: 0, y1: top };
  plotAxes(g2, '時間 [s]（右が今、' + SPAN10 + ' 秒ぶん）', 'タイマー：前の拍からの時間 [ms]', [Math.ceil(t0), Math.ceil(t0) + 2, Math.ceil(t0) + 4, Math.ceil(t0) + 6, Math.ceil(t0) + 8].filter((v) => v <= tNow), [0, 500, 1000, 1500].filter((v) => v <= top));
  let saw = [], prevT = null;
  for (let e of ev10) { let te = e.t / 1000; if (prevT !== null && te >= t0) { saw.push([Math.max(prevT, t0), Math.max(0, (Math.max(prevT, t0) - prevT) * 1000)], [te, (te - prevT) * 1000], null); } prevT = te; }
  if (prevT !== null) saw.push([Math.max(prevT, t0), Math.max(0, (Math.max(prevT, t0) - prevT) * 1000)], [tNow, (tNow - prevT) * 1000], null);
  stroke(...(cfg10.on ? CYANC : DIMC)); strokeWeight(2);
  for (let k = 0; k + 1 < saw.length; k += 3) line(gX(g2, saw[k][0]), gY(g2, saw[k][1]), gX(g2, saw[k + 1][0]), gY(g2, saw[k + 1][1]));
  stroke(...(cfg10.on ? REDC : LINEC)); strokeWeight(1.5); line(g2.x, gY(g2, cfg10.esc), g2.x + g2.w, gY(g2, cfg10.esc));
  noteR('補充間隔 ' + cfg10.esc + ' ms' + (cfg10.on ? '（ここに届いたら刺激）' : '（ペースメーカは切ってある）'), g2.x + g2.w - 8, gY(g2, cfg10.esc) - 6, cfg10.on ? REDC : DIMC, 13);
  note('「自」= 自分の拍を感じてタイマーを 0 に。「刺激」= タイマーが補充間隔に届いたので刺激を出して 0 に。刺激による拍は幅が広い（模型）', 70, 652, DIMC, 13);
  note('自分の拍は、平均の間隔 ± ' + JIT10 + ' ms のゆらぎと、ときどき 2〜4 秒の休み（種つきの乱数）をもつ模型。D でも 4 秒止められる', 70, 674, DIMC, 13);
  // ---- 右：数値
  let x = 990, tot = st10.nI + st10.nP;
  note('ペースメーカ', x, 160, DIMC, 13); note(cfg10.on ? '入っている' : '切ってある', x + 100, 160, cfg10.on ? GRNC : AMBC, 15);
  note('補充間隔', x, 200, DIMC, 13); note(cfg10.esc + ' ms', x + 100, 200, REDC, 17);
  note('（1 分あたり ' + fmtN(60000 / cfg10.esc, 0) + ' 回を下回らせない）', x, 222, DIMC, 13);
  note('自分の拍の間隔', x, 262, DIMC, 13); note(cfg10.ivl + ' ms', x + 110, 262, CYANC, 17);
  note('（1 分あたり ' + fmtN(60000 / cfg10.ivl, 0) + ' 回）', x, 284, DIMC, 13);
  note('自分の拍　' + st10.nI + ' 回', x, 340, CYANC, 15);
  note('刺激　　　' + st10.nP + ' 回', x, 364, AMBC, 15);
  note('刺激の割合　' + (tot ? fmtN(100 * st10.nP / tot, 0) : '0') + ' %', x, 388, INK, 15);
  let gap = 0; for (let k = 1; k < ev10.length; k++) gap = Math.max(gap, ev10[k].t - ev10[k - 1].t);
  note('最近のいちばん長い間隔', x, 440, DIMC, 13); note(gap + ' ms', x, 462, INK, 17);
  note(cfg10.on ? '→ 補充間隔をこえない' : '→ 止まったぶんだけ長くなる', x, 484, DIMC, 13);
  note(cfg10.ivl <= cfg10.esc ? '自分の拍のほうが速い：ふだんは' : '自分の拍のほうが遅い：ほとんどの', x, 540, DIMC, 13);
  note(cfg10.ivl <= cfg10.esc ? '刺激なし。休みのときだけ埋める' : '拍が刺激によるものになる', x, 558, DIMC, 13);
  toyNote('実際の機器の設定や動作を表すものではありません'); drawSelfTest();
}

function keyPressed() {
  if (key === UP_ARROW) cfg10.esc = Math.min(2000, cfg10.esc + 50);
  if (key === DOWN_ARROW) cfg10.esc = Math.max(400, cfg10.esc - 50);
  if (key === RIGHT_ARROW) cfg10.ivl = Math.min(2000, cfg10.ivl + 50);
  if (key === LEFT_ARROW) cfg10.ivl = Math.max(400, cfg10.ivl - 50);
  if (key === 'd' || key === 'D') st10.nextI = st10.t + 4000;
  if (key === 'o' || key === 'O') cfg10.on = !cfg10.on;
  if (key === ' ') paused10 = !paused10;
  if (key === 's' || key === 'S') saveCanvas('demand_pacemaker', 'png');
  return false;
}

// やってみよう
// 1. D で自分の拍を止めよう。最初の刺激は、最後の自分の拍から何 ms 後に出る？ タイマーのグラフで確かめよう
// 2. → で自分の拍を遅くしていこう。間隔が何 ms をこえると、刺激が出はじめる？
// 3. O でペースメーカを切ってから D を押そう。「最近のいちばん長い間隔」はどうなる？
// 4. ↑↓ で補充間隔を変えよう。短くしすぎると、自分の拍があるのに何が起きる？
// 5. ★ PPAUSE10 を 0.3 にすると、刺激の割合はどのくらいになる？

// ---- 自己テスト（ゆらぎなしの決まった条件で）
function selfTest() {
  selfTestResults = [];
  let base = { on: true, jit: 0, pPause: 0, seed: 1 };
  let gaps = (ev) => ev.map((e, i) => e.t - (i ? ev[i - 1].t : 0));
  let a = pmRun(Object.assign({}, base, { ivl: 800, esc: 1000 }), 60000);
  check('自分の拍の間隔 800 ms < 補充間隔 1000 ms：60 秒で刺激は 0 回、自分の拍は 75 回', a.length === 75 && a.every((e) => e.k === 'i'));
  let b = pmRun(Object.assign({}, base, { ivl: 1500, esc: 1000 }), 60000);
  check('自分の拍の間隔 1500 ms > 補充間隔 1000 ms：60 回すべて刺激で、どれも前の拍のちょうど 1000 ms 後', b.length === 60 && b.every((e) => e.k === 'p') && gaps(b).every((d) => d === 1000));
  let c = pmRun(Object.assign({}, base, { ivl: 800, esc: 1000 }), 30000, 10000, 5000), gc = gaps(c), nP = c.filter((e) => e.k === 'p').length;
  let okP = c.every((e, i) => e.k !== 'p' || gc[i] === 1000), after = c.filter((e) => e.t > 15000);
  check('10 秒目に自分の拍を 5 秒止める：刺激が ' + nP + ' 回入り、間隔は 1000 ms をこえない。もどったあとは刺激なし', nP === 5 && Math.max(...gc) === 1000 && okP && after.length > 10 && after.every((e) => e.k === 'i'));
  let d = pmRun(Object.assign({}, base, { ivl: 800, esc: 1000, on: false }), 30000, 10000, 5000);
  check('ペースメーカを切って同じことをすると、刺激は 0 回で、いちばん長い間隔は 5000 ms をこえる', d.every((e) => e.k === 'i') && Math.max(...gaps(d)) > 5000);
  let e0 = pmRun(Object.assign({}, base, { ivl: 1000, esc: 1000 }), 20000);
  check('間隔がちょうど同じ（1000 ms）なら、自分の拍が先（刺激は 0 回、拍は 20 回）', e0.length === 20 && e0.every((e) => e.k === 'i'));
  // ゆらぎと休みを入れても、きまりは変わらない
  let rc = { ivl: 800, esc: 1000, on: true, jit: 25, pPause: 0.06 };
  let r1 = pmRun(Object.assign({ seed: 7 }, rc), 120000), r2 = pmRun(Object.assign({ seed: 7 }, rc), 120000), r3 = pmRun(Object.assign({ seed: 8 }, rc), 120000);
  let g1 = gaps(r1), n1 = r1.filter((e) => e.k === 'p').length;
  check('ゆらぎと休みがあっても（120 秒、刺激 ' + n1 + ' 回）：どの間隔も 1000 ms 以下、刺激はどれもちょうど 1000 ms 後', n1 >= 3 && n1 < r1.length && Math.max(...g1) === 1000 && r1.every((e, i) => e.k !== 'p' || g1[i] === 1000));
  let hs = (ev) => valHash(ev.map((e) => (e.t + (e.k === 'p' ? 0.5 : 0)) * 1e-3));
  check('同じ種なら同じ拍の列、ちがう種ならちがう列', r1.length === r2.length && hs(r1) === hs(r2) && hs(r1) !== hs(r3));
  let w = 0, lo = 999, hi = -1; for (let i = 0; i <= 250; i++) { let v = ecgBeat(i / 1000, 1, paced10); if (Math.abs(v) > 0.05) { lo = Math.min(lo, i); hi = Math.max(hi, i); } }
  w = hi - lo; let n0 = 0; for (let i = -60; i <= 60; i++) if (Math.abs(ecgBeat(i / 1000, 1)) > 0.05) n0++;
  check('刺激による拍の模型は QRS の幅が広い（' + w + ' ms、ふつうの拍の模型は約 ' + n0 + ' ms）', w > 120 && w < 250 && n0 < 110 && n0 > 40);
  reportSelfTest();
}

// ==================================================
// ここから下は「心臓と循環の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（心電図モニタの画面：濃い紺の地、赤 = 心臓・拍、水色 = 測った値、緑 = 波形）
const BGC = [9, 14, 26];                 // 背景（濃い紺）
const INK = [232, 236, 242];             // 文字（オフホワイト）
const REDC = [255, 98, 98], CYANC = [120, 220, 240], GRNC = [112, 232, 152], AMBC = [255, 198, 92], VIOC = [186, 160, 255];
const OKC = [112, 232, 152], BADC = [255, 98, 98];
const DIMC = [132, 148, 170], PANEL = [15, 23, 40], LINEC = [44, 60, 88], FAINT = [26, 38, 60];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function monitorBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 心電図を合成する道具（心臓ベクトルの模型）
// 心臓の電気を、正面から見た平面の 1 本の矢印 H(t) で表す。H は P・Q・R・S・T の「なめらかな山」の和。
// 山 = 0.5·(1 + cos(π·(t − c)/h))（|t − c| < h のときだけ。c = 山の中心の時刻、h = 半分の幅）
// 時刻 t は R 波の頂点を 0 とする秒。a = 大きさ [mV]、ax = 向き [度]（右向きが 0°、下向きが +90°）
const ECG_WAVES = [
  { name: 'P', c: -0.160, h: 0.045, a: 0.15, ax: 50 },
  { name: 'Q', c: -0.030, h: 0.014, a: 0.12, ax: -130 },
  { name: 'R', c: 0.000, h: 0.022, a: 1.10, ax: 60 },
  { name: 'S', c: 0.030, h: 0.016, a: 0.25, ax: -110 },
  { name: 'T', c: 0.260, h: 0.090, a: 0.32, ax: 45 },
];
const LEAD_NAMES = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'];
function hannBump(t, c, h) { let d = (t - c) / h; return d <= -1 || d >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * d)); }
function heartVec(t, wv, turnDeg) {    // 時刻 t の心臓ベクトル [mV]。turnDeg で全体を回す（電気軸を変える）
  let hx = 0, hy = 0;
  for (let w of wv || ECG_WAVES) {
    let b = hannBump(t, w.c, w.h); if (b === 0) continue;
    let th = (w.ax + (turnDeg || 0)) * Math.PI / 180;
    hx += w.a * b * Math.cos(th); hy += w.a * b * Math.sin(th);
  }
  return [hx, hy];
}
// アイントホーフェンの三角形：右手 RA・左手 LA・左足 LL を正三角形の頂点に置く。
// 電極の電位は「心臓ベクトル · 電極の方向」に比例。誘導は電位の差なので、I + III = II は作り方から必ず成り立つ
const LIMB_K = 1 / Math.sqrt(3);         // 誘導ベクトルの長さを 1 にする係数
const LIMB_DIR = [[-Math.sqrt(3) / 2, -0.5], [Math.sqrt(3) / 2, -0.5], [0, 1]];   // RA, LA, LL の方向（y は下向きが正）
function limbPot(hx, hy) { return LIMB_DIR.map((u) => LIMB_K * (hx * u[0] + hy * u[1])); }   // [ΦRA, ΦLA, ΦLL]
function leadsOf(hx, hy) {             // → [I, II, III, aVR, aVL, aVF]（mV）
  let [ra, la, ll] = limbPot(hx, hy);
  return [la - ra, ll - ra, ll - la, ra - (la + ll) / 2, la - (ra + ll) / 2, ll - (ra + la) / 2];
}
function ecgBeat(t, li, wv, turnDeg) { let h = heartVec(t, wv, turnDeg); return leadsOf(h[0], h[1])[li === undefined ? 1 : li]; }   // 1 拍ぶん（t は R からの秒）
function ecgRecord(beatList, fs, dur, li, turnDeg) {   // 拍のリスト [{ t: R の時刻, wv: 波の組（省略可） }] → 長さ dur 秒の記録（mV、fs Hz）
  let n = Math.round(dur * fs), out = new Float64Array(n);
  for (let b of beatList) {
    let i0 = Math.max(0, Math.ceil((b.t - 0.45) * fs)), i1 = Math.min(n - 1, Math.floor((b.t + 0.75) * fs));
    for (let i = i0; i <= i1; i++) out[i] += ecgBeat(i / fs - b.t, li, b.wv, turnDeg);
  }
  return out;
}
function wavesWith(changes) {          // もとの波の組を写して、一部だけ変える：wavesWith({ P: { a: 0 }, T: { c: 0.3 } })
  return ECG_WAVES.map((w) => Object.assign({}, w, changes[w.name] || {}));
}
function beatTimes(rr, t0) { let out = [], t = t0 || 0; for (let v of rr) { out.push(t); t += v; } return out; }   // RR 間隔の列 → R の時刻の列
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), 0, 1) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), 0, 1) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt の値）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(...FAINT);
  for (let v of xt || []) line(gX(g, v), g.y + 1, gX(g, v), g.y + g.h - 1);
  for (let v of yt || []) line(g.x + 1, gY(g, v), g.x + g.w - 1, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt || []) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt || []) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(RIGHT, BASELINE); fill(...DIMC); textSize(12);
  if (xl) text(xl, g.x + g.w, g.y + g.h + 32);
  textAlign(LEFT, BASELINE); if (yl) text(yl, g.x, g.y - 7);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。枠の外の x は描かない
  let pts = [];
  for (let i = 0; i < arr.length; i++) {
    let xv = xs ? xs[i] : i; if (!isFinite(arr[i]) || xv < g.x0 || xv > g.x1) continue;
    pts.push([gX(g, xv), gY(g, arr[i])]);
  }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawFn(g, fn, col, sw, n) {    // 関数 fn(x) を n 点で描く
  let pts = []; n = n || Math.round(g.w);
  for (let i = 0; i <= n; i++) { let xv = g.x0 + (g.x1 - g.x0) * i / n, yv = fn(xv); if (isFinite(yv)) pts.push([gX(g, xv), gY(g, yv)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawStrip(g, arr, fs, tNow, col, sw) {   // 流れる波形：記録 arr（fs Hz、くり返し）の、時刻 tNow までの (g.x1 − g.x0) 秒を描く
  let span = g.x1 - g.x0, n = arr.length, pts = [], stepN = Math.max(1, Math.floor(span * fs / (g.w * 1.5)));
  let i1 = Math.floor(tNow * fs), i0 = i1 - Math.floor(span * fs);
  for (let i = i0; i <= i1; i += stepN) { let v = arr[((i % n) + n) % n]; pts.push([g.x + (i - i0) / (span * fs) * g.w, gY(g, v)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function valHash(a) {                  // 数の列を 1e-6 に丸めて作る整数のハッシュ（同じ種 → 同じ値、を確かめる）
  let h = 0x811c9dc5;
  for (let v of a) { let q = Math.round(v * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
