// ============================================
// 12 歩行をはかる ─ 歩行の研究では、カメラで関節の角度を、床の板（床反力計）で床からの力をはかり、2 つを合わせて関節のモーメントを計算する。
// 逆動力学：足 → すね → 太もも の順に、ニュートンの式（力）とオイラーの式（回転）を解いて、関節が出しているはずの力とモーメントを求める。
// 角度は 10 個の代表点をなめらかにつないだ合成（3〜5 次のフーリエ級数）、床からの力は 2 つ山の式。角度と力は別々に合成した模型で、だれの記録でもない
// 体の節の長さ・質量の割合は、教科書に書かれる値。股関節は一定の速さで進むとした。歩くロボット（シリーズ 78）ではなく、人の歩行の「はかり方」の話
// ← → 歩く速さ　↑ ↓ 再生の速さ　G 床からの力を無視して計算　スペース 止める／動かす　S 画像を保存
// ============================================

const MASS12 = 70, HGT12 = 1.7, GG12 = 9.81, NP12 = 200, STANCE12 = 0.62;   // ★ 体重 [kg]、身長 [m]、重力、1 周期の点の数、足が床に着いている割合
const PH12 = [0, 0.08, 0.15, 0.30, 0.45, 0.50, 0.60, 0.73, 0.85, 0.95];      // 1 周期（かかとが着いてから次に着くまで = 0〜1）の代表点
const TH12 = [24, 22, 18, 4, -13, -17, -10, 10, 24, 26];                     // 太ももの角度 [°]（鉛直から、前が正）
const KN12 = [5, 14, 18, 10, 6, 10, 36, 60, 33, 5];                          // ひざの曲がり [°]
const AN12 = [0, -5, 0, 6, 13, 9, -15, -6, 1, 1];                            // 足首 [°]（つま先が上がる向きが正）
let speed12 = 1.1, gait12 = null, ph12 = 0, rate12 = 0.35, useGrf12 = true, paused12 = false, four12 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gait12 = makeGait(speed12, true);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function fourier12(P, V, nh) {           // 代表点を周期的な 3 次曲線でつなぎ、nh 次までのフーリエ級数にする
  let n = P.length, x = [], sl = V.map((v, k) => { let a = (k + n - 1) % n, b = (k + 1) % n; return (V[b] - V[a]) / (((P[b] - P[a]) % 1 + 1) % 1); });
  for (let i = 0; i < NP12; i++) { let p = i / NP12, k = 0; while (k < n - 1 && P[k + 1] <= p) k++; let b = (k + 1) % n, w = ((P[b] - P[k]) % 1 + 1) % 1, u = (p - P[k]) / w; x.push((1 + 2 * u) * (1 - u) ** 2 * V[k] + u * (1 - u) ** 2 * w * sl[k] + u * u * (3 - 2 * u) * V[b] + u * u * (u - 1) * w * sl[b]); }
  let c = []; for (let h = 0; h <= nh; h++) { let a = 0, b = 0; for (let i = 0; i < NP12; i++) { let q = 2 * Math.PI * h * i / NP12; a += x[i] * Math.cos(q); b += x[i] * Math.sin(q); } c.push([a * (h ? 2 : 1) / NP12, 2 * b / NP12]); }
  return c;
}
function evalF12(c, p) { let s = 0; for (let h = 0; h < c.length; h++) s += c[h][0] * Math.cos(2 * Math.PI * h * p) + c[h][1] * Math.sin(2 * Math.PI * h * p); return s; }
function grf12(p, v) {                   // 床からの力 [N]（前向き, 上向き）。上向きの平均 × 2 本の足 = 体重、前向きの合計 = 0 になるように決めた式
  let q = p / STANCE12; if (q >= 1) return [0, 0]; let b = 0.3 * v - 0.01, a = Math.PI / 4 / STANCE12 - b / 3, bw = MASS12 * GG12;
  return [-0.13 * v / 1.1 * Math.sin(2 * Math.PI * q) * bw, (a * Math.sin(Math.PI * q) + b * Math.sin(3 * Math.PI * q)) * bw];
}
function strideT(v) { return Math.sqrt(1.1 / v); }   // 1 周期の時間 [s]（足が床の上をすべらないように、歩幅の変わり方と合わせた）
function legPose12(t1, t2, t3) {         // 節の角度 [rad]（t1 太もも・t2 すね：鉛直から、t3 足：水平から）→ 位置 [m]。股関節が原点、x 前、y 上
  let lt = 0.245 * HGT12, ls = 0.246 * HGT12, kn = [lt * Math.sin(t1), -lt * Math.cos(t1)], an = [kn[0] + ls * Math.sin(t2), kn[1] - ls * Math.cos(t2)];
  let ft = (u, w) => [an[0] + u * Math.cos(t3) - w * Math.sin(t3), an[1] + u * Math.sin(t3) + w * Math.cos(t3)];   // 足に付いた座標（u 前、w 上）
  return { t: [t1, t2, t3], hip: [0, 0], kn, an, heel: ft(-0.05, -0.07), toe: ft(0.2, -0.07), ft, com: [[0.433 * kn[0], 0.433 * kn[1]], [kn[0] + 0.433 * (an[0] - kn[0]), kn[1] + 0.433 * (an[1] - kn[1])], ft(0.07, -0.035)] };
}
const SEGM12 = [0.100, 0.0465, 0.0145], SEGR12 = [0.323 * 0.245, 0.302 * 0.246, 0.475 * 0.152];   // 太もも・すね・足：質量 ÷ 体重、回転半径 ÷ 身長
function cross12(r, f) { return r[0] * f[1] - r[1] * f[0]; }
function inverseDyn(ps, acc, alp, F, cop) {   // 1 つの時刻：姿勢、重心の加速度、角加速度、床からの力とその場所 → 関節のモーメント [股, ひざ, 足首]（N·m）
  let M = [0, 0, 0], fd = F, pd = cop, md = 0, pj = [ps.hip, ps.kn, ps.an], hipF = null;
  for (let j = 2; j >= 0; j--) {
    let m = SEGM12[j] * MASS12, I = m * (SEGR12[j] * HGT12) ** 2, c = ps.com[j], fp = [m * acc[j][0] - fd[0], m * (acc[j][1] + GG12) - fd[1]];          // 力の式：近い側の関節の力
    let mp = I * alp[j] - md - cross12([pd[0] - c[0], pd[1] - c[1]], fd) - cross12([pj[j][0] - c[0], pj[j][1] - c[1]], fp);                             // 回転の式：近い側のモーメント（重心のまわり）
    M[j] = mp; md = -mp; fd = [-fp[0], -fp[1]]; pd = pj[j]; hipF = fp;
  }
  return { M, hipF };
}
function makeGait(v, withF) {            // 1 周期ぶんの姿勢・力・モーメント
  if (!four12) four12 = [fourier12(PH12, TH12, 3), fourier12(PH12, KN12, 5), fourier12(PH12, AN12, 5)];
  let T = strideT(v), dt = T / NP12, am = Math.sqrt(v / 1.1), D = Math.PI / 180, ps = [], out = [];
  for (let i = 0; i < NP12; i++) { let p = i / NP12, h = evalF12(four12[0], p) * am, k = Math.max(0, 5 + (evalF12(four12[1], p) - 5) * (0.6 + 0.4 * am)), a = evalF12(four12[2], p) * am, q = legPose12(h * D, (h - k) * D, (h - k + a) * D); q.ang = [h, k, a]; ps.push(q); }
  let d2 = (f, i) => (f(ps[(i + 1) % NP12]) - 2 * f(ps[i]) + f(ps[(i + NP12 - 1) % NP12])) / (dt * dt);
  for (let i = 0; i < NP12; i++) {
    let p = i / NP12, q = clampv(p / STANCE12, 0, 1), F = withF ? grf12(p, v) : [0, 0], cop = ps[i].ft(-0.05 + 0.23 * q * q * (3 - 2 * q), -0.07);
    let acc = [0, 1, 2].map((j) => [d2((s) => s.com[j][0], i), d2((s) => s.com[j][1], i)]), alp = [0, 1, 2].map((j) => d2((s) => s.t[j], i)), r = inverseDyn(ps[i], acc, alp, F, cop);
    out.push({ p, ps: ps[i], ang: ps[i].ang, F: grf12(p, v), cop, M: r.M, hipF: r.hipF, acc });
  }
  return { T, v, out };
}

function draw() {
  boardBg();
  if (!paused12) ph12 = (ph12 + Math.min(deltaTime, 50) / 1000 / gait12.T * rate12) % 1;
  let i = Math.floor(ph12 * NP12) % NP12, c = gait12.out[i], o = gait12.out[(i + NP12 / 2) % NP12], bw = MASS12 * GG12;
  hudTitle('歩行をはかる：関節の角度と床からの力から、関節のモーメントを計算する', '← → 歩く速さ ' + fmtN(speed12, 1) + ' m/s（1 分に ' + fmtN(120 / gait12.T, 0) + ' 歩）　↑↓ 再生 ' + fmtN(rate12, 2) + ' 倍　G 床からの力 ' + (useGrf12 ? 'あり' : '無視して計算') + '　スペース 止める／動かす　S 画像を保存');
  drawWalker12(c, o);
  // ---- まん中：角度、右：モーメント
  let xt = [0, 20, 40, 60, 80, 100], nm = ['股（太ももの角度）', 'ひざ（曲がり）', '足首（つま先が上がる向き +）'], yr = [[-40, 40], [0, 80], [-30, 30]], sg = ['前へ振り出す向き +', '伸ばす向き +', 'つま先を上げる向き +'], mr = [[-3, 3], [-2, 2], [-2, 1]];
  for (let k = 0; k < 3; k++) {
    let g = { x: 560, y: 150 + k * 140, w: 290, h: 92, x0: 0, x1: 100, y0: yr[k][0], y1: yr[k][1] }, h = Object.assign({}, g, { x: 930, w: 300, y0: mr[k][0], y1: mr[k][1] });
    plotAxes(g, '', nm[k] + ' [°]', xt, k === 1 ? [0, 40, 80] : [yr[k][0], 0, yr[k][1]]); shade12(g); drawCurve(g, gait12.out.map((q) => q.ang[k]), SKYC, 2.5, gait12.out.map((q) => q.p * 100));
    plotAxes(h, '', ['股', 'ひざ', '足首'][k] + 'のモーメント [N·m/kg]（' + sg[k] + '）', xt, [mr[k][0], 0, mr[k][1]]); shade12(h); stroke(...DIMC); strokeWeight(1); line(h.x, gY(h, 0), h.x + h.w, gY(h, 0)); drawCurve(h, gait12.out.map((q) => q.M[k] / MASS12), ORGC, 2.5, gait12.out.map((q) => q.p * 100));
    stroke(...YELC); strokeWeight(1); line(gX(g, ph12 * 100), g.y, gX(g, ph12 * 100), g.y + g.h); line(gX(h, ph12 * 100), h.y, gX(h, ph12 * 100), h.y + h.h);
  }
  let g4 = { x: 560, y: 570, w: 290, h: 100, x0: 0, x1: 100, y0: -0.3, y1: 1.3 };
  plotAxes(g4, '1 周期の中の位置 [%]（うすい帯 = 足が床に着いている）', '床からの力 ÷ 体重（緑 = 上向き、紫 = 前向き）', xt, [0, 0.5, 1]); shade12(g4);
  drawCurve(g4, gait12.out.map((q) => q.F[1] / bw), GRNC, 2.5, gait12.out.map((q) => q.p * 100)); drawCurve(g4, gait12.out.map((q) => q.F[0] / bw), VIOC, 2, gait12.out.map((q) => q.p * 100)); stroke(...YELC); strokeWeight(1); line(gX(g4, ph12 * 100), g4.y, gX(g4, ph12 * 100), g4.y + g4.h);
  let x = 930; note('歩幅（1 周期で進む長さ）' + fmtN(speed12 * gait12.T, 2) + ' m　1 周期 ' + fmtN(gait12.T, 2) + ' s', x, 580, INK, 13);
  note('足首のけり出しの最大 ' + fmtN(-Math.min(...gait12.out.map((q) => q.M[2])) / MASS12, 2) + ' N·m/kg', x, 604, ORGC, 14);
  note('2 つ山：体重を受け止める山と、けり出す山。', x, 632, DIMC, 13); note('まん中の谷では、体が弧の上を通っている', x, 650, DIMC, 13);
  note('床に着いている割合は 62 % で固定（本当は速いほど短い）', x, 672, DIMC, 12);
  toyNote('　角度と力は別々に合成。だれの記録でもない'); drawSelfTest();
}
function shade12(g) { noStroke(); fill(255, 255, 255, 14); rect(g.x, g.y, g.w * STANCE12, g.h); }
function drawWalker12(c, o) {            // 歩く人の横顔（トレッドミルの上。1 m = 290 ピクセル）
  let sc = 290, cx = 270, fl = 660, low = Math.max(-c.ps.heel[1], -c.ps.toe[1], -o.ps.heel[1], -o.ps.toe[1]), hy = fl - low * sc, P = (q) => [cx + q[0] * sc, hy - q[1] * sc];
  stroke(...DIMC); strokeWeight(3); line(60, fl + 3, 500, fl + 3); strokeWeight(1.5); let off = (ph12 * speed12 * gait12.T * sc) % 48; for (let x = 500 - off; x > 60; x -= 48) line(x, fl + 4, x - 10, fl + 14);
  let leg = (q, col, w) => { let h = P(q.hip), k = P(q.kn), a = P(q.an), e = P(q.heel), t = P(q.toe); stroke(...col); strokeWeight(w); line(h[0], h[1], k[0], k[1]); strokeWeight(w * 0.8); line(k[0], k[1], a[0], a[1]); strokeWeight(w * 0.5); line(a[0], a[1], e[0], e[1]); line(a[0], a[1], t[0], t[1]); line(e[0], e[1], t[0], t[1]); };
  leg(o.ps, [70, 98, 92], 20);
  stroke(...INK); strokeWeight(26); line(cx, hy, cx + 4, hy - 0.42 * sc); noStroke(); fill(...INK); circle(cx + 8, hy - 0.58 * sc, 56);
  let s = Math.sin(2 * Math.PI * ph12 + 1.6) * 0.5; stroke(110, 138, 130); strokeWeight(11); line(cx + 2, hy - 0.4 * sc, cx + 2 - 95 * Math.sin(s), hy - 0.4 * sc + 95 * Math.cos(s));
  leg(c.ps, [226, 226, 214], 18);
  let js = [c.ps.hip, c.ps.kn, c.ps.an]; for (let k = 0; k < 3; k++) { let q = P(js[k]), m = c.M[k] / MASS12, r = 14 + 26 * Math.min(1.6, Math.abs(m)); stroke(...ORGC); strokeWeight(4); noFill(); if (Math.abs(m) > 0.05) arc(q[0], q[1], r * 2, r * 2, m > 0 ? -Math.PI * 0.75 : Math.PI * 0.25, m > 0 ? Math.PI * 0.25 : Math.PI * 1.25); noStroke(); fill(...ORGC); circle(q[0], q[1], 11); }
  if (c.F[1] > 5) { let q = P(c.cop); stroke(...GRNC); strokeWeight(5); arrowLine(q[0], fl, q[0] + c.F[0] * 0.28, fl - c.F[1] * 0.28, 14); }
  note(c.p < 0.12 ? 'かかとが着いて体重を受ける' : c.p < 0.42 ? '片足で体を運ぶ' : c.p < STANCE12 ? 'けり出し' : '足を前へ振る', 60, 134, YELC, 16); note('緑 = 床からの力　オレンジの弧 = 関節のモーメント', 60, 700, DIMC, 13);
}

function keyPressed() {
  let old = speed12;
  if (key === RIGHT_ARROW) speed12 = Math.min(1.7, +(speed12 + 0.1).toFixed(1));
  if (key === LEFT_ARROW) speed12 = Math.max(0.6, +(speed12 - 0.1).toFixed(1));
  if (key === UP_ARROW) rate12 = Math.min(1, +(rate12 + 0.05).toFixed(2));
  if (key === DOWN_ARROW) rate12 = Math.max(0.05, +(rate12 - 0.05).toFixed(2));
  if (key === 'g' || key === 'G') { useGrf12 = !useGrf12; gait12 = makeGait(speed12, useGrf12); }
  if (old !== speed12) gait12 = makeGait(speed12, useGrf12);
  if (key === ' ') paused12 = !paused12;
  if (key === 's' || key === 'S') saveCanvas('gait_analysis', 'png');
  return false;
}

// やってみよう
// 1. スペースで止めながら、床からの力の 2 つの山がどの瞬間かを見よう。谷のとき、足はどこにある？
// 2. → で速くすると、山と谷の差はどうなる？ 足首のモーメントは？
// 3. G で床からの力を無視すると、関節のモーメントはどれだけ小さくなる？ 床反力計がないと何が分からない？
// 4. ★ KN12 の 60 を 30 にすると（ひざが曲がりにくい模型）、足先は床にぶつかる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  // 動かない足：太ももを 30°、すね 10°、足は水平。床からの力なし → 重さだけのモーメント（手計算）
  let ps = legPose12(Math.PI / 6, Math.PI / 18, 0), z = [[0, 0], [0, 0], [0, 0]], r = inverseDyn(ps, z, [0, 0, 0], [0, 0], [0, 0]), m = SEGM12.map((v) => v * MASS12), lt = 0.245 * HGT12, ls = 0.246 * HGT12, s30 = 0.5, s10 = Math.sin(Math.PI / 18);
  let hand = GG12 * (m[0] * 0.433 * lt * s30 + m[1] * (lt * s30 + 0.433 * ls * s10) + m[2] * (lt * s30 + ls * s10 + 0.07));
  check('止まっている足の股のモーメント = 手計算の重さのモーメント（' + fmtN(hand, 2) + ' N·m、1e-9 以内）', near(r.M[0], hand, 1e-9) && hand > 10);
  check('足首も：足の重さ × 0.07 m（' + fmtN(m[2] * GG12 * 0.07, 3) + ' N·m）', near(r.M[2], m[2] * GG12 * 0.07, 1e-9));
  let F = [30, 700], cp = [ps.an[0] + 0.1, ps.an[1] - 0.07], r2 = inverseDyn(ps, z, [0, 0, 0], F, cp); check('床からの力を足すと、足首のモーメントは「足首からの外積」だけ変わる', near(r2.M[2] - r.M[2], -cross12([0.1, -0.07], F), 1e-9) && near(r2.M[0] - r.M[0], -cross12(cp, F), 1e-9));
  let g = makeGait(1.1, true), fz = 0, fx = 0, bw = MASS12 * GG12, n = 20000; for (let k = 0; k < n; k++) { let f = grf12((k + 0.5) / n, 1.1); fx += f[0] / n; fz += f[1] / n; }
  check('床からの力：2 本の足の上向きの力の平均 = 体重（' + fmtN(2 * fz / bw, 4) + '）、前後の力の平均 = 0', near(2 * fz / bw, 1, 1e-4) && near(fx / bw, 0, 1e-6));
  let f = []; for (let k = 0; k <= 100; k++) f.push(grf12(k / 100 * STANCE12 * 0.9999, 1.1)[1] / bw); let p1 = Math.max(...f.slice(0, 50)), p2 = Math.max(...f.slice(51)), va = f[50]; check('上向きの力は 2 つ山（山 ' + fmtN(p1, 2) + '・' + fmtN(p2, 2) + '、谷 ' + fmtN(va, 2) + '）で、体重の 1 倍を超える', p1 > 1.02 && p2 > 1.02 && va < 0.95);
  let c = g.out[60], a = c.acc, q = [0, 1, 2].reduce((s, j) => s + m[j] * (a[j][1] + GG12), 0) - c.F[1]; check('股の力 = 足全体の質量 × 加速度 + 重さ − 床からの力（力の合計が合う）', near(c.hipF[1], q, 1e-9) && c.hipF[1] < -300);
  let an = g.out.map((o) => o.M[2] / MASS12), mi = Math.min(...an), at = an.indexOf(mi) / NP12; check('足首のモーメントは、けり出しの時期（40〜55 %）に最大（' + fmtN(-mi, 2) + ' N·m/kg）', -mi > 1 && -mi < 2 && at > 0.4 && at < 0.55);
  let belt = (g.out[24].ps.heel[0] - g.out[84].ps.heel[0]) / (0.3 * g.T); check('床に着いている足は、歩く速さで後ろへ流れる（' + fmtN(belt, 2) + ' m/s、設定 1.1 の 12 % 以内）', Math.abs(belt / 1.1 - 1) < 0.12);
  reportSelfTest();
}

// ==================================================
// ここから下は「筋肉と運動の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館と黒板：深い緑がかった石板の地、チョークの白、あたたかいオレンジ = 筋・力、空色 = 電気・はかった値）
const BGC = [20, 34, 32];                // 背景（黒板）
const INK = [240, 240, 230];             // 文字（チョークの白）
const ORGC = [255, 164, 84], SKYC = [122, 204, 246], GRNC = [150, 226, 150], REDC = [255, 116, 104], YELC = [250, 222, 120], VIOC = [200, 176, 250];
const OKC = [150, 226, 150], BADC = [255, 116, 104];
const DIMC = [156, 176, 168], PANEL = [27, 45, 42], LINEC = [72, 98, 92], FAINT = [42, 64, 60];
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
function boardBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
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
