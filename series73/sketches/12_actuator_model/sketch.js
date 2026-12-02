// ============================================
// 12 モータのくせを入れる ─ 命令した速さは、すぐには出ない（遅れ）・上限がある（最大速度）・ギアにすき間がある（バックラッシュ）・センサも遅れる
// 関節の角度を P 制御（モータの速さ = K × (目標 − 角度)）で目標へ。K をシミュレータの中で総当たりして決める
// くせのない理想のモータで決めると K は最大 → 「現実」ではガタガタふるえる。くせを入れたモデルで決めると、ほどよい K になって落ち着く
// 「現実」= くせの本当の値を持つ別のシミュレーション（本物のモータではない）
// B L V D 調整に使うモデルのくせ（バックラッシュ・遅れ・最大速度・センサの遅れ）/ ← → 手で決める K / H 隠れた値 / R 別の「現実」
// ============================================

const ACT_DT = 0.005, ACT_N = 600;                          // ★ 制御の刻み（200 回/秒）、ためす長さ（3 秒）
const K_LIST = [1, 2, 4, 8, 15, 30, 60, 120, 190];          // ★ ためすゲイン K（K·dt < 1 の範囲）
const QUIRK = { tau: 0.03, vmax: 3, b: 0.04, d: 2 };         // ★ 調整に使うモデルのくせ：遅れの時定数 [秒]、最大速度 [rad/s]、すき間 [rad]、センサの遅れ [ステップ]
const IDEAL = { tau: 0, vmax: 1e9, b: 0, d: 0 };
let use = [true, true, true, true], hidden, showHidden = false, kHand = 30, best = null, runsShown = null, animN = 0, realSeed = 73;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newReal(73);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newReal(sd) { realSeed = sd; seedRng(sd); hidden = { tau: rndRange(0.03, 0.05), vmax: rndRange(2.4, 3.2), b: rndRange(0.04, 0.07), d: Math.round(rndRange(2, 4)) }; retune(); }
function stepTarget(n) { let t = n * ACT_DT; return t < 0.2 ? 0 : t < 1.6 ? 1 : 0.3; }   // ★ 目標の角度 [rad]：0 → 1 → 0.3
function modelNow() { return { tau: use[1] ? QUIRK.tau : 0, vmax: use[2] ? QUIRK.vmax : 1e9, b: use[0] ? QUIRK.b : 0, d: use[3] ? QUIRK.d : 0 }; }
function motorStep(s, u, m) {             // ★ モータとギアの 1 ステップ：s = { x（モータの角度）, y（関節の角度）, vm（モータの速さ） }
  s.vm = m.tau > 0 ? s.vm + (u - s.vm) * Math.min(1, ACT_DT / m.tau) : u;   // 1 次遅れ
  s.vm = clampv(s.vm, -m.vmax, m.vmax);                                    // 最大速度
  s.x += s.vm * ACT_DT;
  s.y = clampv(s.y, s.x - m.b / 2, s.x + m.b / 2);                         // バックラッシュ：すき間の中では関節は動かない
}
function runMotor(m, K, tgt, keep) {      // P 制御で ACT_N ステップ。点数 J = 誤差の面積 + 0.01 × モータの向きが変わった回数
  let s = { x: 0, y: 0, vm: 0 }, buf = new Float64Array(16), iae = 0, rev = 0, prev = 0, ys = keep ? [] : null;
  for (let n = 0; n < ACT_N; n++) {
    buf[n % 16] = s.y; let ym = n >= m.d ? buf[(n - m.d) % 16] : 0;          // センサは d ステップ前の角度
    motorStep(s, K * (tgt(n) - ym), m);
    let sg = Math.sign(s.vm); if (sg !== 0 && prev !== 0 && sg !== prev) rev++; if (sg !== 0) prev = sg;
    iae += Math.abs(tgt(n) - s.y) * ACT_DT; if (keep) ys.push(s.y);
  }
  return { iae, rev, J: iae + 0.01 * rev, ys };
}
function tuneK(m) { let bi = 0, sc = K_LIST.map((K) => runMotor(m, K, stepTarget, false).J); for (let i = 1; i < sc.length; i++) if (sc[i] < sc[bi]) bi = i; return { K: K_LIST[bi], scores: sc }; }
function retune() {
  let a = tuneK(IDEAL), b = tuneK(modelNow());
  best = { ideal: a, model: b };
  runsShown = [runMotor(hidden, a.K, stepTarget, true), runMotor(hidden, b.K, stepTarget, true), runMotor(hidden, kHand, stepTarget, true)];
  animN = 0;
}

function draw() {
  blueprint();
  hudTitle('モータのくせを入れる：遅れ・最大速度・ギアのすき間を知ってから調整する', 'B L V D 調整に使うモデルのくせ　← → 手で決める K　H 隠れた値　R 別の「現実」');
  animN = (animN + 2) % ACT_N;
  // ---- 左上：モータとギア（「現実」・くせありで決めた K）
  let r = runsShown[1], yNow = r.ys[animN], cx = 150, cy = 230, R = 70;
  for (let [ang, col, lab, ox] of [[yNow, YEL, '関節（K = ' + best.model.K + '）', 0], [runsShown[0].ys[animN], CORAL, '関節（K = ' + best.ideal.K + '）', 220]]) {
    noFill(); stroke(...LINEC); strokeWeight(2); circle(cx + ox, cy, 2 * R);
    stroke(...col); strokeWeight(5); line(cx + ox, cy, cx + ox + R * Math.cos(-ang), cy + R * Math.sin(-ang));
    stroke(...MINT); strokeWeight(2); let ta = stepTarget(animN); line(cx + ox, cy, cx + ox + (R + 14) * Math.cos(-ta), cy + (R + 14) * Math.sin(-ta));
    note(lab, cx + ox - 60, cy + R + 30, col, 13);
  }
  note('緑 = 目標の角度', cx - 60, cy + R + 52, MINT, 12);
  // ---- グラフ：「現実」での動き
  let g = { x: 70, y: 400, w: width - 560, h: 230, x0: 0, x1: 3, y0: -0.2, y1: 1.3 }, ts = r.ys.map((v, i) => i * ACT_DT);
  plotAxes(g, '時刻 [秒]', '「現実」での関節の角度 [rad]', [0, 1, 2, 3], [0, 0.5, 1]);
  drawCurve(g, r.ys.map((v, i) => stepTarget(i)), MINT, 1, ts);
  drawCurve(g, runsShown[0].ys, CORAL, 1.5, ts); drawCurve(g, runsShown[2].ys, SKY, 1, ts); drawCurve(g, r.ys, YEL, 2.5, ts);
  stroke(...INK); strokeWeight(1); line(gX(g, animN * ACT_DT), g.y, gX(g, animN * ACT_DT), g.y + g.h);
  legend(g.x + 10, g.y + g.h + 50, [[CORAL, '理想のモータで決めた K = ' + best.ideal.K + '（向きが変わった回数 ' + runsShown[0].rev + '）'], [YEL, 'くせを入れて決めた K = ' + best.model.K + '（' + r.rev + ' 回）'], [SKY, '手で決めた K = ' + kHand + '（← →、' + runsShown[2].rev + ' 回）']]);
  // ---- 右：K ごとの点数
  let rx = width - 450, bx = rx + 90, by = 130, bw = 300;
  panelBox(rx, 100, 430, 520);
  note('K ごとの点数 J（小さいほど良い）', rx + 16, by - 4, INK, 14);
  let mxJ = Math.max(...best.ideal.scores, ...best.model.scores);
  for (let i = 0; i < K_LIST.length; i++) {
    let y = by + 14 + i * 34;
    note('K ' + K_LIST[i], rx + 16, y + 18, DIMC, 13);
    noStroke(); fill(...(K_LIST[i] === best.ideal.K ? CORAL : [120, 70, 64])); rect(bx, y, (best.ideal.scores[i] / mxJ) * bw, 12, 2);
    fill(...(K_LIST[i] === best.model.K ? YEL : [130, 110, 50])); rect(bx, y + 14, (best.model.scores[i] / mxJ) * bw, 12, 2);
  }
  note('赤 = 理想のモータ、黄 = くせを入れたモデル', rx + 16, by + 340, DIMC, 12);
  let qn = ['B すき間 ' + QUIRK.b + ' rad', 'L 遅れ ' + QUIRK.tau * 1000 + ' ms', 'V 最大 ' + QUIRK.vmax + ' rad/s', 'D センサ遅れ ' + QUIRK.d * 5 + ' ms'];
  note('調整に使うモデルのくせ（オン = ■）', rx + 16, by + 372, INK, 13);
  for (let i = 0; i < 4; i++) note((use[i] ? '■ ' : '□ ') + qn[i], rx + 16 + (i % 2) * 200, by + 398 + Math.floor(i / 2) * 22, use[i] ? YEL : DIMC, 13);
  if (showHidden) note('「現実」：すき間 ' + fmtN(hidden.b, 3) + '、遅れ ' + fmtN(hidden.tau * 1000, 0) + ' ms、最大 ' + fmtN(hidden.vmax, 2) + '、センサ ' + hidden.d * 5 + ' ms', rx + 16, by + 460, ORNG, 12);
  else note('H で「現実」の隠れた値', rx + 16, by + 460, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  let k = { b: 0, B: 0, l: 1, L: 1, v: 2, V: 2, d: 3, D: 3 }[key];
  if (k !== undefined) { use[k] = !use[k]; retune(); }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { let i = K_LIST.indexOf(kHand); kHand = K_LIST[clampv(i + (key === RIGHT_ARROW ? 1 : -1), 0, K_LIST.length - 1)]; retune(); }
  if (key === 'h' || key === 'H') showHidden = !showHidden;
  if (key === 'r' || key === 'R') newReal(realSeed + 1);
  return false;
}

// やってみよう
// 1. B L V D を全部オフにすると（理想のモータ）、黄と赤は同じ K になる。「現実」ではどうなる？
// 2. くせを 1 つだけオンにして、どのくせがいちばん効くか調べよう
// 3. ← → で K を手で変えて、ふるえ始める K をさがそう
// 4. 本物のロボットでモータを強くしすぎると、ギアがすり減ったり音が出たりする。点数 J のどこにそれが入っている？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let one = () => 1, K = 40, a = runMotor(IDEAL, K, one, true), okE = true;
  for (let n of [1, 10, 50, 200]) if (!near(a.ys[n - 1], 1 - Math.pow(1 - K * ACT_DT, n), 1e-12)) okE = false;
  check('理想のモータの P 制御 = 式 1 − (1 − K·dt)^n', okE);
  let s = { x: 0, y: 0, vm: 0 }, m = { tau: 0, vmax: 1e9, b: 0.05, d: 0 };
  for (let k = 0; k < 20; k++) motorStep(s, 1, m); let y0 = s.y; for (let k = 0; k < 6; k++) motorStep(s, -1, m);
  check('バックラッシュ：すき間（0.05）より小さく戻しても関節は動かない', s.y === y0 && near(y0, 0.1 - 0.025, 1e-12));
  let s2 = { x: 0, y: 0, vm: 0 }, okV = true, m2 = { tau: 0, vmax: 2, b: 0, d: 0 }; for (let k = 0; k < 50; k++) { let x0 = s2.x; motorStep(s2, 500, m2); if (s2.x - x0 > 2 * ACT_DT + 1e-12) okV = false; }
  check('最大速度をこえない', okV && near(s2.vm, 2, 1e-12));
  let s3 = { x: 0, y: 0, vm: 0 }, m3 = { tau: 0.05, vmax: 1e9, b: 0, d: 0 }; for (let k = 0; k < 30; k++) motorStep(s3, 2, m3);
  check('1 次遅れ：速さ = u (1 − (1 − dt/τ)^n)', near(s3.vm, 2 * (1 - Math.pow(1 - ACT_DT / 0.05, 30)), 1e-12));
  let ti = tuneK(IDEAL), tm = tuneK(QUIRK);
  check('理想のモータで調整すると K は最大、くせを入れると小さい K', ti.K === K_LIST[K_LIST.length - 1] && tm.K < ti.K);
  let hid = { tau: 0.04, vmax: 2.6, b: 0.05, d: 3 };
  check('「現実」では、理想で決めた K の方がモータの向きが 3 倍以上よく変わる（ふるえる）', runMotor(hid, ti.K, stepTarget, false).rev >= 3 * runMotor(hid, tm.K, stepTarget, false).rev);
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
