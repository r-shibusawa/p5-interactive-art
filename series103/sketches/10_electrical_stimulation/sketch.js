// ============================================
// 10 電気刺激で筋を動かす ─ 神経の通り道に短い電気のパルスを送ると、筋が縮む（機能的電気刺激の模型）。
// 刺激が弱いと何も起きず（しきい値）、強くすると参加する筋の線維が増え、やがて頭打ちになる。使いつづけると疲れて力が落ちる。
// ひざから下を持ち上げて、目標の角度に保つ。決めた強さの刺激（フィードバックなし）と、角度を見て強さを直す刺激（PID）をくらべる
// 運動：J·θ'' = 筋のトルク − m·g·l·sinθ − b·θ'。筋の活動と疲労は 1 次おくれ。4 次のルンゲ–クッタ法、刻み 5 ms
// しくみの模型です。本物の刺激は専門家が安全を確かめて行うもので、まねをしてはいけません。PID の話は series20 へ
// ↑↓ 目標の角度　W おもり（外からの変化）　← → 早送り　スペース 止める　R 最初から　S 画像を保存
// ============================================

const ITH10 = 20, IS10 = 25, IMAX10 = 100;            // ★ しきい値、効き方の広がり、上限 [mA]（模型の値）
const J10 = 0.35, MGL10 = 8.6, B10 = 2, TMAX10 = 25;  // 慣性 [kg·m²]、重さのトルク [N·m]、粘り [N·m·s]、筋の最大トルク [N·m]
const TA10 = 0.1, FMIN10 = 0.3, TF10 = 25, TR10 = 90; // 筋の活動のおくれ [秒]、疲れきったときの力の割合、疲れる・回復する時定数 [秒]
const KP10 = 40, KI10 = 40, KD10 = 8;                 // ★ PID のゲイン（角度の差 [rad] → 電流 [mA]）
const DT10 = 0.005, SPAN10 = 60;                      // RK4 の刻み [秒]、グラフの長さ [秒]
let goalDeg10 = 45, load10 = 0, fast10 = 2, run10 = true, legs10 = [], rec10 = [], t10 = 0, acc10 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { goalDeg10 = 45; load10 = 0; fast10 = 2; run10 = true; restart10(); }
function restart10() { legs10 = [legNew10(false), legNew10(true)]; rec10 = []; t10 = 0; acc10 = 0; }
// ---- 模型。状態 y = [角度 θ, 角速度 ω, 筋の活動 a（0〜1）, 元気さ f（1 = 元気、疲れると FMIN10 へ）]
function recruit10(I) { return I <= ITH10 ? 0 : 1 - Math.exp(-(I - ITH10) / IS10); }           // 刺激の強さ → 参加する線維の割合
function invRecruit10(r) { return r <= 0 ? 0 : ITH10 - IS10 * Math.log(1 - Math.min(0.999, r)); }
function deriv10(I, extra) { let u = recruit10(I); return (t, y) => [y[1], (TMAX10 * y[2] * y[3] - (MGL10 + extra) * Math.sin(y[0]) - B10 * y[1]) / J10, (u - y[2]) / TA10, (-(y[3] - FMIN10) * y[2]) / TF10 + ((1 - y[3]) * (1 - y[2])) / TR10]; }
function legNew10(fb) { return { fb, y: [0, 0, 0, 1], I: 0, sum: 0 }; }
function fixedI10(deg) { return invRecruit10((MGL10 * Math.sin((deg * Math.PI) / 180)) / TMAX10); }   // 元気で、おもりがないときに、ちょうど目標でつり合う強さ
function legStep10(L, deg, extra) {      // 1 刻み：強さを決める → RK4 で進める
  if (L.fb) { let e = (deg * Math.PI) / 180 - L.y[0], raw = ITH10 + KP10 * e + L.sum - KD10 * L.y[1]; L.I = clampv(raw, 0, IMAX10); if (raw === L.I || (raw > IMAX10 && e < 0) || (raw < 0 && e > 0)) L.sum += KI10 * e * DT10; }   // 上限・下限にいるときは積分を止める
  else L.I = fixedI10(deg);
  L.y = rk4Step(deriv10(L.I, extra), L.y, 0, DT10);
  if (L.y[0] < -0.1) { L.y[0] = -0.1; L.y[1] = 0; } if (L.y[0] > 2) { L.y[0] = 2; L.y[1] = 0; }                                       // 関節の動ける範囲
}
function runLeg10(fb, deg, extra, sec) { let L = legNew10(fb), o = []; for (let k = 0; k < Math.round(sec / DT10); k++) { legStep10(L, deg, extra); if (k % 200 === 199) o.push((L.y[0] * 180) / Math.PI); } return { L, o }; }

function drawLeg10(cx, cy, L, col, name) {   // いすにすわった脚の絵：もも（水平）と、ひざから下
  let a = L.y[0], len = 170, fx = cx + len * Math.sin(a), fy = cy + len * Math.cos(a); stroke(...LINEC); strokeWeight(30); line(cx - 120, cy, cx, cy); stroke(...col); strokeWeight(24); line(cx, cy, fx, fy); strokeWeight(16); line(fx, fy, fx + 42 * Math.cos(a), fy - 42 * Math.sin(a));
  let g = (goalDeg10 * Math.PI) / 180; stroke(...MAGE); strokeWeight(2); drawingContext.setLineDash([7, 7]); line(cx, cy, cx + 210 * Math.sin(g), cy + 210 * Math.cos(g)); drawingContext.setLineDash([]);
  noStroke(); fill(...AMBR, 60 + 190 * L.y[2]); rect(cx - 100, cy - 25, 24, 10, 3); rect(cx - 50, cy - 25, 24, 10, 3);   // 電極（明るさ = 筋の活動。点滅はさせない）
  if (load10) { fill(...DIMC); circle(fx, fy, 34); fill(...DAWN); textSize(11); textAlign(CENTER, CENTER); text('おもり', fx, fy); }
  note(name, cx - 120, cy - 52, col, 15); note('角度 ' + fmtN((a * 180) / Math.PI, 1) + '°　刺激 ' + fmtN(L.I, 1) + ' mA', cx - 120, cy + 222, INK, 14); note('筋の活動 ' + fmtN(100 * L.y[2], 0) + ' %　元気さ ' + fmtN(100 * L.y[3], 0) + ' %', cx - 120, cy + 242, DIMC, 13);
}
function draw() {
  dawnBg();
  hudTitle('電気刺激で筋を動かす：角度を見ながら強さを直す（機能的電気刺激の模型）', '↑↓ 目標の角度（' + goalDeg10 + '°）　W おもり（' + (load10 ? 'あり' : 'なし') + '）　← → 早送り（× ' + fast10 + '）　スペース ' + (run10 ? '止める' : '動かす') + '　R 最初から　S 画像を保存');
  if (run10) { acc10 += (fast10 * Math.min(deltaTime, 50)) / 1000; while (acc10 >= DT10) { acc10 -= DT10; for (let L of legs10) legStep10(L, goalDeg10, load10); t10 += DT10; if (Math.round(t10 / DT10) % 20 === 0) { rec10.push({ t: t10, a: legs10.map((L) => (L.y[0] * 180) / Math.PI), I: legs10.map((L) => L.I), f: legs10.map((L) => L.y[3]), g: goalDeg10 }); if (rec10.length > SPAN10 * 10) rec10.shift(); } } }
  drawLeg10(170, 172, legs10[0], AMBR, '決めた強さのまま（フィードバックなし）'); drawLeg10(170, 508, legs10[1], MINT, '角度を見て直す（PID）');
  // ---- 右上：時間変化
  let t0 = rec10.length ? rec10[0].t : 0, xs = rec10.map((r) => r.t - t0), mk = (y, h, y1, yl, yt) => ({ x: 480, y, w: 440, h, x0: 0, x1: SPAN10, y0: 0, y1, yl, yt });
  let ga = mk(130, 200, 100, '角度 [°]（点線：目標）', [0, 45, 90]), gi = mk(385, 130, IMAX10, '刺激の強さ [mA]', [0, ITH10, 50, 100]), gf = mk(570, 110, 1, '元気さ（疲労）', [0, 0.5, 1]);
  for (let g of [ga, gi, gf]) plotAxes(g, g === gf ? '時間 [秒]' : '', g.yl, g === gf ? [0, 20, 40, 60] : [], g.yt);
  drawingContext.setLineDash([6, 6]); drawCurve(ga, rec10.map((r) => r.g), MAGE, 1.5, xs); drawingContext.setLineDash([]);
  [AMBR, MINT].forEach((c, k) => { drawCurve(ga, rec10.map((r) => r.a[k]), c, 2.5, xs); drawCurve(gi, rec10.map((r) => r.I[k]), c, 2, xs); drawCurve(gf, rec10.map((r) => r.f[k]), c, 2, xs); });
  note('疲れると同じ刺激でも力が落ちる。PID は刺激を強めて補うが、上限（' + IMAX10 + ' mA）がある', 480, 740, DIMC, 12);
  // ---- 右：効き方の曲線
  let g = { x: 990, y: 130, w: Math.max(200, width - 1040), h: 200, x0: 0, x1: IMAX10, y0: 0, y1: 1 }, c0 = []; for (let i = 0; i <= 100; i++) c0.push(recruit10(i));
  plotAxes(g, '刺激の強さ [mA]', '参加する線維の割合', [0, ITH10, 50, 100], [0, 0.5, 1]); drawCurve(g, c0, SKYC, 2.5); [AMBR, MINT].forEach((c, k) => { noStroke(); fill(...c); circle(gX(g, legs10[k].I), gY(g, recruit10(legs10[k].I)), 12); });
  note('← しきい値より弱いと 0', gX(g, ITH10) + 6, g.y + g.h - 12, DIMC, 12);
  let tx = 990; note('目標との差（いま）', tx, 420, INK, 15); legs10.forEach((L, k) => note((k ? 'PID　　　　　' : '決めた強さ　　') + fmtN((L.y[0] * 180) / Math.PI - goalDeg10, 1) + '°', tx, 448 + k * 26, k ? MINT : AMBR, 15));
  note('目標でつり合うのに要る力', tx, 520, INK, 14); note(fmtN((MGL10 + load10) * Math.sin((goalDeg10 * Math.PI) / 180), 1) + ' N·m（最大 ' + TMAX10 + ' N·m）', tx, 542, DIMC, 13);
  note('しくみの模型です。', tx, 600, AMBR, 13); note('本物の電気刺激は、専門家が', tx, 620, DIMC, 13); note('安全を確かめて行います。', tx, 640, DIMC, 13); note('まねをしないでください', tx, 660, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) goalDeg10 = Math.min(80, goalDeg10 + 5);
  if (key === DOWN_ARROW) goalDeg10 = Math.max(10, goalDeg10 - 5);
  if (key === RIGHT_ARROW) fast10 = Math.min(8, fast10 * 2);
  if (key === LEFT_ARROW) fast10 = Math.max(1, fast10 / 2);
  if (key === 'w' || key === 'W') load10 = load10 ? 0 : 5;
  if (key === ' ') run10 = !run10;
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('electrical_stimulation', 'png');
  return false;
}

// やってみよう
// 1. → で早送りして、60 秒たったときの 2 本の脚の角度をくらべよう。オレンジの脚が下がるのはなぜ？
// 2. W でおもりをつけると、2 本の脚はどうなる？ PID の脚の刺激の強さは？
// 3. 目標を 80° にして長く待つと、PID でも保てなくなることがある。刺激のグラフのどこを見れば分かる？
// 4. ★ KI10（積分のゲイン）を 0 にすると、目標との差は 0 になる？

// ---- 自己テスト（模型の計算だけを使う）
function selfTest() {
  selfTestResults = [];
  let r = []; for (let i = 0; i <= 200; i++) r.push(recruit10(i));
  check('効き方の曲線：しきい値 ' + ITH10 + ' mA まで 0、その先は増えつづけ、1 をこえずに頭打ち', r.slice(0, ITH10 + 1).every((v) => v === 0) && r.every((v, i) => i <= ITH10 || (v > r[i - 1] && v < 1)) && r[200] > 0.99);
  check('増え方はだんだん小さくなる（10 mA ごとの増えぶん）', [30, 40, 50, 60, 70].every((i) => r[i + 10] - r[i] < r[i] - r[i - 10] + 1e-12) && near(recruit10(invRecruit10(0.4)), 0.4, 1e-12));
  let y = [0.3, 0, 0.1, 1], f = (t, q) => [q[1], (TMAX10 * 0.1 - MGL10 * Math.sin(q[0]) - B10 * q[1]) / J10]; let q = [0.3, 0]; for (let k = 0; k < 4000; k++) q = rk4Step(f, q, 0, DT10);
  check('一定の力でのつり合いの角度は、式 sinθ = 力 ÷ (m·g·l) と一致（1e-6 以内）', near(Math.sin(q[0]), (TMAX10 * y[2]) / MGL10, 1e-6));
  let e0 = (s) => 0.5 * J10 * s[1] * s[1] - MGL10 * Math.cos(s[0]), g = (t, s) => [s[1], (-MGL10 * Math.sin(s[0])) / J10], s = [1, 0], a = e0(s); for (let k = 0; k < 2000; k++) s = rk4Step(g, s, 0, DT10);
  check('粘りも筋もなければ、10 秒ゆらしてもエネルギーは保たれる（相対 1e-6 以内）', Math.abs((e0(s) - a) / a) < 1e-6 && Math.abs(s[1]) + Math.abs(s[0]) > 0.01);
  let A = runLeg10(false, 45, 0, 40), B = runLeg10(true, 45, 0, 40), ea = Math.abs(A.o[39] - 45), eb = Math.abs(B.o[39] - 45);
  check('40 秒後：決めた強さだけの脚は疲れて ' + fmtN(ea, 0) + '° ずれるが、PID の脚は目標の ±2° 以内（' + fmtN(eb, 2) + '°）', ea > 8 && eb < 2);
  let C = runLeg10(true, 45, 5, 30);
  check('おもりをつけても、PID なら 30 秒後に ±2° 以内。刺激はいつも 0〜' + IMAX10 + ' mA', Math.abs(C.o[29] - 45) < 2 && C.L.I >= 0 && C.L.I <= IMAX10 && C.L.I > B.L.I - 5);
  check('元気さは ' + FMIN10 + '〜1 の間で、使うほど下がる', B.L.y[3] < 0.95 && B.L.y[3] >= FMIN10 && A.L.y[3] <= 1);
  reportSelfTest();
}

// ==================================================
// ここから下は「脳と機械をつなぐ道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜明けの実験室：青みがかった黒、ミントとやわらかいマゼンタ、オフホワイトの文字）
const DAWN = [11, 17, 28];               // 背景（夜明け前の青みがかった黒）
const INK = [240, 236, 226];             // 文字（オフホワイト）
const MINT = [122, 226, 190], MAGE = [232, 138, 196], AMBR = [246, 200, 110], SKYC = [120, 180, 246], OKC = [122, 226, 150], BADC = [255, 116, 116];
const DIMC = [150, 168, 186], PANEL = [20, 30, 46], LINEC = [52, 72, 96];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function dawnBg() { background(...DAWN); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
function button3(x, y, w, h, s, on) {   // 押せる場所・えらばれているものの箱
  stroke(...(on ? MINT : LINEC)); strokeWeight(on ? 2.5 : 1); fill(...PANEL); rect(x, y, w, h, 8);
  noStroke(); fill(...(on ? INK : DIMC)); textSize(14); textAlign(CENTER, CENTER); text(s, x + w / 2, y + h / 2); textAlign(LEFT, BASELINE);
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 微分方程式の道具：4 次のルンゲ–クッタ法（RK4、固定刻み dt）
function rk4Step(f, y, t, dt) {        // f(t, y) は変化の速さの配列を返す
  let n = y.length, k1 = f(t, y), k2 = f(t + dt / 2, y.map((v, i) => v + (dt / 2) * k1[i])), k3 = f(t + dt / 2, y.map((v, i) => v + (dt / 2) * k2[i])), k4 = f(t + dt, y.map((v, i) => v + dt * k3[i])), o = new Array(n);
  for (let i = 0; i < n; i++) o[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return o;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
