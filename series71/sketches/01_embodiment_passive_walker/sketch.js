// ============================================
// 01 体のかたちも知能 ─ モータも制御もない「受動歩行」。ゆるい坂を、重力だけで 2 本の脚が歩く
// 脚 2 本のコンパスの模型：腰に質量 mH、各脚に質量 m。足が着く瞬間に衝突でエネルギーを失い、坂を下ることで取りもどす
// 坂の角度と脚の質量の位置で「歩き続ける・転ぶ」が決まる → 歩きの一部は体のかたちがつくっている（制御なし）
// ↑↓ 坂の角度 / ← → 脚の質量の位置 / M 腰の重さ / スペース 押す（じゃまする）/ R はじめから
// ============================================

const GR = 9.81;                          // 重力（m/s²）
const LEG = 1.0;                          // 脚の長さ（m）
const SIM_DT = 0.002;                     // ★ 物理の 1 歩（秒）。4 次のルンゲ–クッタで進める
// 3° の坂・腰 10 kg・脚 5 kg（真ん中）でくり返し歩くときの、足が着いた直後の状態 [支える脚の角, 振る脚の角, 角速度 2 つ]
const GAIT0 = [-0.2186688029391506, -0.32338855805881234, 1.0923835898655265, -0.377373948899938];
let prm = { mH: 10, m: 5, a: 0.5, b: 0.5, slope: (3 * Math.PI) / 180 };   // ★ a = 足から脚の質量まで、b = 脚の質量から腰まで
let st, footX = 0, footY = 0, steps = 0, fallen = false, fallTime = 0, stepT = 0, stepLens = [], energyHist = [], hipTrail = [], lastLoss = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { st = GAIT0.slice(); footX = 0; footY = 0; steps = 0; fallen = false; stepT = 0; stepLens = []; energyHist = []; hipTrail = []; lastLoss = 0; }
// ★ 運動方程式 M(q) q'' = 右辺（ラグランジュの方法で求めた）。q = [θ1 支える脚, θ2 振る脚]（鉛直から、前へ倒れると +）
function walkDeriv(p, s) {
  let l = p.a + p.b, A = p.mH * l * l + p.m * p.a * p.a + p.m * l * l, D = p.m * p.b * p.b, mlb = p.m * l * p.b;
  let c = Math.cos(s[0] + s[1]), sn = Math.sin(s[0] + s[1]), Bc = mlb * c;
  let r1 = mlb * sn * s[3] * s[3] + GR * (p.mH * l + p.m * p.a + p.m * l) * Math.sin(s[0]);
  let r2 = mlb * sn * s[2] * s[2] - GR * p.m * p.b * Math.sin(s[1]);
  let det = A * D - Bc * Bc;
  return [s[2], s[3], (D * r1 - Bc * r2) / det, (A * r2 - Bc * r1) / det];
}
function walkPts(p, s, fx, fy) {          // 足・脚の質量・腰・振る脚の質量・振る足の位置
  let l = p.a + p.b, s1 = Math.sin(s[0]), c1 = Math.cos(s[0]), s2 = Math.sin(s[1]), c2 = Math.cos(s[1]), hip = [fx + l * s1, fy + l * c1];
  return { foot: [fx, fy], m1: [fx + p.a * s1, fy + p.a * c1], hip, m2: [hip[0] + p.b * s2, hip[1] - p.b * c2], foot2: [hip[0] + l * s2, hip[1] - l * c2] };
}
function walkVels(p, s) {
  let l = p.a + p.b, c1 = Math.cos(s[0]), s1 = Math.sin(s[0]), vh = [l * c1 * s[2], -l * s1 * s[2]];
  return { m1: [p.a * c1 * s[2], -p.a * s1 * s[2]], hip: vh, m2: [vh[0] + p.b * Math.cos(s[1]) * s[3], vh[1] + p.b * Math.sin(s[1]) * s[3]] };
}
function walkEnergy(p, s, fy) {          // 運動エネルギーと位置エネルギー（高さ = 鉛直）
  let q = walkPts(p, s, 0, fy || 0), v = walkVels(p, s), k2 = (u) => u[0] * u[0] + u[1] * u[1];
  let ke = 0.5 * (p.m * k2(v.m1) + p.mH * k2(v.hip) + p.m * k2(v.m2)), pe = GR * (p.m * q.m1[1] + p.mH * q.hip[1] + p.m * q.m2[1]);
  return { ke, pe, e: ke + pe };
}
function angMom(p, s, fx, fy, px, py, which) {   // 点 (px, py) まわりの角運動量（which: 全体 / 支える脚の質量 / 振る脚の質量）
  let q = walkPts(p, s, fx, fy), v = walkVels(p, s), cr = (r, u, mm) => mm * ((r[0] - px) * u[1] - (r[1] - py) * u[0]);
  if (which === 'all') return cr(q.m1, v.m1, p.m) + cr(q.hip, v.hip, p.mH) + cr(q.m2, v.m2, p.m);
  return which === 'm1' ? cr(q.m1, v.m1, p.m) : cr(q.m2, v.m2, p.m);
}
// ★ 足が着く瞬間（衝突）：脚の役目が入れかわる。①新しい足まわりの全体の角運動量 ②腰まわりの、後ろ脚の角運動量 が保存される
function impactMap(p, s) {
  let pre = walkPts(p, s, 0, 0), f2 = pre.foot2, hip = pre.hip, qn = [-s[1], -s[0]];
  let H1 = angMom(p, s, 0, 0, f2[0], f2[1], 'all'), H2 = angMom(p, s, 0, 0, hip[0], hip[1], 'm1');
  let col = (w) => { let t = [qn[0], qn[1], w[0], w[1]]; return [angMom(p, t, f2[0], f2[1], f2[0], f2[1], 'all'), angMom(p, t, f2[0], f2[1], hip[0], hip[1], 'm2')]; };
  let c1 = col([1, 0]), c2 = col([0, 1]), det = c1[0] * c2[1] - c2[0] * c1[1];
  return [qn[0], qn[1], (H1 * c2[1] - c2[0] * H2) / det, (c1[0] * H2 - H1 * c1[1]) / det];
}
function strikeGap(p, s) { return s[0] - s[1] - 2 * p.slope; }   // 0 になると両足が坂の上（足が着く）
// 1 歩ぶん（dt）進める。足が着いたら、その瞬間を二分法で探して衝突させる。戻り値：'step' / 'fall' / ''
function advance(p, dt) {
  let n = rk4((x) => walkDeriv(p, x), st, dt), ev = '';
  if (n[0] - p.slope > 0.05 && strikeGap(p, st) < 0 && strikeGap(p, n) >= 0) {
    let lo = 0, hi = dt;
    for (let k = 0; k < 30; k++) { let mid = (lo + hi) / 2; if (strikeGap(p, rk4((x) => walkDeriv(p, x), st, mid)) < 0) lo = mid; else hi = mid; }
    let pre = rk4((x) => walkDeriv(p, x), st, hi), q = walkPts(p, pre, footX, footY), ke0 = walkEnergy(p, pre).ke;
    stepLens.push(Math.hypot(q.foot2[0] - footX, q.foot2[1] - footY)); if (stepLens.length > 60) stepLens.shift();
    footX = q.foot2[0]; footY = q.foot2[1]; st = impactMap(p, pre); lastLoss = ke0 - walkEnergy(p, st).ke; steps++; stepT = 0; ev = 'step';
  } else st = n;
  stepT += dt;
  if (Math.abs(st[0]) > 1.25 || !st.every(isFinite) || stepT > 3) ev = 'fall';
  return ev;
}

function draw() {
  background(...BG);
  if (!fallen) for (let k = 0; k < 8; k++) { if (advance(prm, SIM_DT) === 'fall') { fallen = true; fallTime = millis(); break; } }
  else if (millis() - fallTime > 3000) restart();
  let q = walkPts(prm, st, footX, footY), en = walkEnergy(prm, st, footY);
  if (frameCount % 2 === 0 && !fallen) { energyHist.push([en.ke, en.e]); if (energyHist.length > 400) energyHist.shift(); hipTrail.push(q.hip.slice()); if (hipTrail.length > 300) hipTrail.shift(); }
  let deg = (prm.slope * 180) / Math.PI;
  hudTitle('受動歩行：モータなしで、坂と重力と脚のかたちだけで歩く', '↑↓ 坂の角度 ' + fmtN(deg, 1) + '°　← → 脚の質量の位置（腰から）' + fmtN(prm.b, 2) + ' m　M 腰の重さ ' + prm.mH + ' kg（脚は ' + prm.m + ' kg）　スペース 押す　R はじめから');
  // ---- 歩く様子（腰が画面の中央に来るように動かす）
  let sc = Math.min(230, height * 0.33), vx = width * 0.3, vy = height * 0.42, tx = (xx) => vx + (xx - q.hip[0]) * sc, ty = (yy) => vy - (yy - q.hip[1] + 0.55) * sc;
  noStroke(); fill(214, 206, 192);
  let gx0 = q.hip[0] - vx / sc, gx1 = q.hip[0] + (width * 0.56 - vx) / sc, gy = (xx) => -xx * Math.tan(prm.slope);
  beginShape(); vertex(tx(gx0), ty(gy(gx0))); vertex(tx(gx1), ty(gy(gx1))); vertex(tx(gx1), height); vertex(tx(gx0), height); endShape(CLOSE);
  stroke(...DIMC); strokeWeight(1); for (let xx = Math.ceil(gx0 * 2) / 2; xx < gx1; xx += 0.5) line(tx(xx), ty(gy(xx)), tx(xx) - 8, ty(gy(xx)) + 10);
  stroke(...STEEL, 90); strokeWeight(2); polyline(hipTrail.map((h) => [tx(h[0]), ty(h[1])]));
  strokeWeight(7); stroke(...INK); line(tx(q.foot[0]), ty(q.foot[1]), tx(q.hip[0]), ty(q.hip[1]));
  stroke(...ORANGE); line(tx(q.hip[0]), ty(q.hip[1]), tx(q.foot2[0]), ty(q.foot2[1]));
  noStroke(); fill(...INK); circle(tx(q.m1[0]), ty(q.m1[1]), 10 + prm.m * 1.6); fill(...ORANGE); circle(tx(q.m2[0]), ty(q.m2[1]), 10 + prm.m * 1.6);
  fill(...STEEL); circle(tx(q.hip[0]), ty(q.hip[1]), 14 + prm.mH * 1.4);
  noStroke(); fill(...INK); textSize(18); textAlign(LEFT, BASELINE);
  text(fallen ? '転んだ！（3 秒後にもう一度）' : steps + ' 歩め', 30, height - 70);
  note('黒 = 体を支える脚、オレンジ = 振り出す脚。どちらの関節にもモータはない', 30, height - 44, DIMC, 13);
  // ---- グラフ：1 歩ごとの歩幅と、エネルギー
  let px = width * 0.6, pw = width - px - 40;
  let g1 = { x: px, y: 120, w: pw, h: height * 0.26, x0: 0, x1: 60, y0: 0, y1: 0.9 };
  plotAxes(g1, '歩数（最近 60 歩）', '1 歩ごとの歩幅（m）：同じ値が続く = くり返す歩き方', [0, 20, 40, 60], [0, 0.3, 0.6, 0.9]);
  noStroke(); fill(...ORANGE); for (let i = 0; i < stepLens.length; i++) circle(gX(g1, i), gY(g1, stepLens[i]), 6);
  let g2 = { x: px, y: g1.y + g1.h + 80, w: pw, h: height * 0.22, x0: 0, x1: 400, y0: 0, y1: 40 };
  plotAxes(g2, '時間（最近 13 秒）', '運動エネルギー（J）：坂を下って増え、足が着くたびにガクッと減る', [], [0, 20, 40]);
  drawCurve(g2, energyHist.map((e) => e[0]), STEEL, 2);
  note('増える分（位置エネルギーから）= 減る分（衝突）になると、同じ歩きがくり返される', px, g2.y + g2.h + 56, DIMC, 13);
  note('いまの 1 歩の衝突で失った運動エネルギー：' + fmtN(lastLoss, 2) + ' J', px, g2.y + g2.h + 82, INK, 14);
  drawSelfTest();
}

function keyPressed() {
  if (key === UP_ARROW) prm.slope = Math.min((9 * Math.PI) / 180, prm.slope + (0.5 * Math.PI) / 180);
  if (key === DOWN_ARROW) prm.slope = Math.max(0, prm.slope - (0.5 * Math.PI) / 180);
  if (key === RIGHT_ARROW) { prm.b = Math.min(0.8, Math.round((prm.b + 0.1) * 10) / 10); prm.a = LEG - prm.b; }
  if (key === LEFT_ARROW) { prm.b = Math.max(0.2, Math.round((prm.b - 0.1) * 10) / 10); prm.a = LEG - prm.b; }
  if (key === 'm' || key === 'M') prm.mH = prm.mH === 10 ? 20 : prm.mH === 20 ? 2 : 10;
  if (key === ' ' && !fallen) st[3] += 0.6;      // 振る脚を前へ押す
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. ↑ で坂を 4° にすると、歩幅のグラフが 2 つの値を交互にとる（2 歩でひとまわり）。5° では？
// 2. ↓ で 0°（平ら）にすると何歩で止まる？ エネルギーはどこへ消えた？
// 3. ← で脚の質量を腰に近づける（b = 0.3）と、1° でも歩ける。体のかたちが歩きやすさを変える
// 4. M で腰を軽く（2 kg）すると？ 歩く途中でスペースを押して、立ち直れるか見よう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let p = { mH: 10, m: 5, a: 0.5, b: 0.5, slope: (3 * Math.PI) / 180 }, s0 = [0.2, -0.1, -1.0, 0.5], e0 = walkEnergy(p, s0).e, s = s0;
  for (let k = 0; k < 100; k++) s = rk4((x) => walkDeriv(p, x), s, 0.001);
  check('足が着くまでの間（0.1 秒）、全エネルギーは保存（ルンゲ–クッタ、相対誤差 < 1e-6）', Math.abs(walkEnergy(p, s).e - e0) / Math.abs(e0) < 1e-6);
  let okM = true; for (let k = 0; k < 20; k++) { let th = -1 + 0.1 * k, l = p.a + p.b, A = p.mH * l * l + p.m * p.a * p.a + p.m * l * l, D = p.m * p.b * p.b, B = p.m * l * p.b * Math.cos(th); if (!(A > 0 && A * D - B * B > 0)) okM = false; }
  check('質量行列 M(q) は正定値（どの姿勢でも加速度が 1 つに決まる）', okM);
  let pre = [0.3234, 0.2186, 1.2, 0.3], post = impactMap(p, pre), f2 = walkPts(p, pre, 0, 0).foot2, hip = walkPts(p, pre, 0, 0).hip;
  check('衝突：新しい足まわりの角運動量が前後で同じ', near(angMom(p, pre, 0, 0, f2[0], f2[1], 'all'), angMom(p, post, f2[0], f2[1], f2[0], f2[1], 'all'), 1e-9));
  check('衝突：運動エネルギーは必ず減る（' + fmtN(walkEnergy(p, pre).ke, 2) + ' → ' + fmtN(walkEnergy(p, post).ke, 2) + ' J）', walkEnergy(p, post).ke < walkEnergy(p, pre).ke);
  check('衝突のあとも両足が坂の上（脚の役目が入れかわるだけ）', near(strikeGap(p, post), strikeGap(p, pre), 1e-12));
  let keep = [st, footX, footY, steps, stepT, stepLens, lastLoss]; st = GAIT0.slice(); footX = 0; footY = 0; stepLens = []; stepT = 0;
  let ev = '', n = 0; while (ev !== 'step' && ev !== 'fall' && n < 2000) { ev = advance(p, SIM_DT); n++; }
  check('3° の坂：1 歩（約 ' + fmtN(n * SIM_DT, 2) + ' 秒）でもとの状態にもどる = くり返し歩ける（誤差 < 1e-3）', ev === 'step' && maxAbsDiff(st, GAIT0) < 1e-3);
  let drop = stepLens[0] * Math.sin(p.slope) * GR * (p.mH + 2 * p.m);
  check('1 歩で坂を下りて得るエネルギー ' + fmtN(drop, 2) + ' J = 衝突で失う運動エネルギー ' + fmtN(lastLoss, 2) + ' J（1% 以内）', Math.abs(drop - lastLoss) / lastLoss < 0.01);
  [st, footX, footY, steps, stepT, stepLens, lastLoss] = keep;
  reportSelfTest();
}

// ==================================================
// ここから下は「フィジカル AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房の朝：明るい灰色の作業台、信号のオレンジ = 行動・命令、鋼の青 = 知覚・センサ）
const BG = [236, 233, 227];             // 背景（あたたかい明るい灰色）
const INK = [34, 36, 42];               // 文字（濃い墨色）
const ORANGE = [226, 100, 28], STEEL = [44, 98, 150], TEAL = [20, 130, 112], PLUM = [132, 72, 156], GOLD = [184, 134, 10], CRIM = [200, 50, 60];
const DIMC = [112, 108, 102], PANEL = [224, 220, 212], LINEC = [184, 178, 168], OKC = [34, 136, 70];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapPi(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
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
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function sampleFrom(p) { let u = rnd() * sumOf(p), c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; }   // 確率 p[i] で i を返す
// ---- 行列の道具（行列 = 配列の配列）。同次変換 T = [[R, t], [0, 1]]
function eyeM(n) { let a = []; for (let i = 0; i < n; i++) { a.push(new Array(n).fill(0)); a[i][i] = 1; } return a; }
function matMul(a, b) { return a.map((r) => b[0].map((_, j) => { let s = 0; for (let k = 0; k < r.length; k++) s += r[k] * b[k][j]; return s; })); }
function matVec(a, v) { return a.map((r) => { let s = 0; for (let k = 0; k < r.length; k++) s += r[k] * v[k]; return s; }); }
function transpose(a) { return a[0].map((_, j) => a.map((r) => r[j])); }
function det3(m) { return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); }
function maxAbsDiff(a, b) { let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Array.isArray(a[i]) || ArrayBuffer.isView(a[i]) ? maxAbsDiff(a[i], b[i]) : Math.abs(a[i] - b[i])); return d; }
function orthoErr(m) { return maxAbsDiff(matMul(transpose(m), m), eyeM(m.length)); }   // |RᵀR − I| の最大
function se2(x, y, th) { let c = Math.cos(th), s = Math.sin(th); return [[c, -s, x], [s, c, y], [0, 0, 1]]; }   // 2D の同次変換（回転 th、平行移動 (x, y)）
function rigidInv(m) {                 // 剛体の同次変換の逆：[[Rᵀ, −Rᵀ t], [0, 1]]（2D でも 3D でも）
  let n = m.length - 1, out = eyeM(n + 1);
  for (let i = 0; i < n; i++) { out[i][n] = 0; for (let j = 0; j < n; j++) { out[i][j] = m[j][i]; out[i][n] -= m[j][i] * m[j][n]; } }
  return out;
}
function applyT(m, p) { let v = matVec(m, p.concat([1])); return v.slice(0, p.length); }   // 点 p に同次変換をかける
// ---- 物理の道具
function rk4(f, x, dt) {               // ★ 4 次のルンゲ–クッタ：x' = f(x) を dt だけ進める
  let k1 = f(x), k2 = f(x.map((v, i) => v + 0.5 * dt * k1[i])), k3 = f(x.map((v, i) => v + 0.5 * dt * k2[i])), k4 = f(x.map((v, i) => v + dt * k3[i]));
  return x.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
function lagNew(n, v0) { return { buf: new Array(Math.max(1, n + 1)).fill(v0), k: 0 }; }   // 遅れの箱：n 回前に入れた値が出てくる
function lagPush(d, v) { d.buf[d.k] = v; d.k = (d.k + 1) % d.buf.length; return d.buf[d.k]; }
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
function drawCurve(g, arr, col, sw, xOf) {   // arr[i] を x = xOf(i)（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xOf ? xOf(i) : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); fill(drawingContext.strokeStyle); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : CRIM)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
