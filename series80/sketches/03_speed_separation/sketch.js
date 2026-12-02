// ============================================
// 03 人が近づくと遅くなる（速度と間隔の監視）─ 協働ロボットの腕が左右に動く。人（マウス）との距離 d に応じて速さを決める。
// 守る間隔（考え方を簡単にした式）S = v_h·(tr + ts) + v·tr + v²/(2a) + C
//   v_h·(tr + ts)：ロボットが気づいて止まるまでに人が近づく分、v·tr：反応するまでにロボットが進む分、v²/(2a)：ブレーキの分、C：余り。ts = v/a
// S ≤ d となるいちばん速い v（2 次方程式の正の解）で動く。距離はセンサで tr 秒おくれて届く
// もう 1 つの考え方：ぶつかっても痛くない速さに抑える（力の制限）。ばねの接触で、いちばん強い力 = v·√(m·k)。数字はおもちゃの値
// ↑↓ 反応時間 tr / ← → 人の速さの見積もり v_h / P 力の制限 あり ⇔ なし / A 人を自動で歩かせる ⇔ マウス / R 最初から
// ============================================

const TRS3 = [0.1, 0.2, 0.3, 0.5];        // ★ 反応時間の候補（秒）
const VHS = [0.5, 1.0, 1.6, 2.0];         // ★ 人の歩く速さの見積もり（m/s）
const VR_MAX = 1.5, BRK = 2.0, ACC3 = 1.0, CSEP = 0.1;   // ★ 腕の先のいちばん速い速さ、ブレーキの減速、加速（m/s²）、余り C（m）
const M_EFF = 2, K_EFF = 7500, F_MAX = 60;  // ★ 接触のおもちゃのモデル：ぶつかる部分の重さ（kg）、ばね（N/m）、許す力（N）
const BASE3 = [3.4, 1.8], L1 = 0.7, L2 = 0.6, RTIP = 1.1, PR3 = 0.15;   // 腕の根元・長さ、先の円の半径、人の体の半径（m）
const PX3 = 150, OX3 = 30, OY3 = 120, W3 = 4.8, H3 = 3.6;
let trI = 1, vhI = 1, pflOn = false, autoP = true, sim3 = null, hist3 = [], zoneBuf = null, contactCurve = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  sim3 = newSim3(); zoneBuf = createGraphics(48, 36); makeContact();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function sepDist(v, vh, tr) { let ts = v / BRK; return vh * (tr + ts) + v * tr + (v * v) / (2 * BRK) + CSEP; }   // 守る間隔 S
function vAllow(d, vh, tr) {             // S(v) = d の正の解（d が足りなければ 0）
  let B = tr + vh / BRK, c0 = vh * tr + CSEP - d;
  return c0 >= 0 ? 0 : BRK * (-B + Math.sqrt(B * B - (2 * c0) / BRK));
}
function vPfl() { return F_MAX / Math.sqrt(M_EFF * K_EFF); }          // ぶつかってもいちばん強い力が F_MAX 以下の速さ
function contactSim(v, dt) {              // ばねの接触（m x'' = −k x）を RK4 で：押しこみが最大になるまで。戻り値 [時刻ごとの力], 最大の力, 最大の押しこみ
  let x = 0, u = v, out = [0], fmax = 0, xmax = 0, f = (s) => [s[1], (-K_EFF * s[0]) / M_EFF];
  for (let k = 0; k < 20000 && u > 0; k++) {
    let s = [x, u], k1 = f(s), k2 = f([x + (dt / 2) * k1[0], u + (dt / 2) * k1[1]]), k3 = f([x + (dt / 2) * k2[0], u + (dt / 2) * k2[1]]), k4 = f([x + dt * k3[0], u + dt * k3[1]]);
    x += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); u += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    out.push(K_EFF * x); fmax = Math.max(fmax, K_EFF * x); xmax = Math.max(xmax, x);
  }
  return { out, fmax, xmax };
}
function makeContact() { contactCurve = contactSim(VR_MAX, 0.0002).out; }
function newSim3() { return { phi: Math.PI, dir: 1, v: 0, t: 0, person: [0.5, 1.8], pv: [0, 0], buf: [], moving: [], contacts: 0 }; }
function armPts(phi) { let tip = [RTIP * Math.cos(phi), RTIP * Math.sin(phi)], q = ik2(tip[0], tip[1], L1, L2, 1), j = fk2(q, L1, L2); return [BASE3, [BASE3[0] + j[0][0], BASE3[1] + j[0][1]], [BASE3[0] + j[1][0], BASE3[1] + j[1][1]]]; }
function segDist(p, a, b) { let dx = b[0] - a[0], dy = b[1] - a[1], t = clampv(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function armDist(p, phi) { let a = armPts(phi); return Math.min(segDist(p, a[0], a[1]), segDist(p, a[1], a[2])) - PR3; }
function walker(t) {                      // 自動の人：近づいて、少し止まって、離れる（速さ 1 m/s 以下）
  let c = t % 12, x = c < 4 ? 0.5 + 0.48 * c : c < 6 ? 2.42 : c < 10 ? 2.42 - 0.48 * (c - 6) : 0.5;
  return [x, 1.8 + 0.6 * Math.sin(t * 0.4)];
}
function sim3Step(s, vh, tr, pfl, dt, pos) {   // 1 コマ：人を動かす → 遅れて届く距離から速さを決める → 腕を動かす
  let old = s.person; s.person = pos; s.t += dt;
  s.pv = [(pos[0] - old[0]) / dt, (pos[1] - old[1]) / dt];
  let d = armDist(s.person, s.phi); s.buf.push(d);
  let lag = Math.round(tr / dt), dSeen = s.buf.length > lag ? s.buf[s.buf.length - 1 - lag] : s.buf[0];   // センサの遅れ
  if (s.buf.length > 120) s.buf.shift();
  let vt = Math.min(VR_MAX, vAllow(dSeen, vh, tr)); if (pfl) vt = Math.max(vt, Math.min(VR_MAX, vPfl()));
  s.v = vt < s.v ? Math.max(vt, s.v - BRK * dt) : Math.min(vt, s.v + ACC3 * dt);
  s.phi += (s.dir * s.v * dt) / RTIP; if (s.phi > 1.45 * Math.PI) { s.phi = 1.45 * Math.PI; s.dir = -1; } if (s.phi < 0.55 * Math.PI) { s.phi = 0.55 * Math.PI; s.dir = 1; }
  let dn = armDist(s.person, s.phi); if (dn <= 0 && s.v > 0.01) s.contacts++;
  return { d: dn, dSeen, vt };
}

function draw() {
  navyBoard();
  hudTitle('人が近づくと遅くなる：速度と間隔の監視、力の制限', '↑↓ 反応時間 tr　← → 人の速さの見積もり v_h　P 力の制限 あり ⇔ なし　A 人を自動で歩かせる ⇔ マウス　R 最初から　（式は考え方を簡単にしたもの、数字はおもちゃ）');
  let tr = TRS3[trI], vh = VHS[vhI], sx = (x) => OX3 + x * PX3, sy = (y) => OY3 + (H3 - y) * PX3;
  let pos = autoP ? walker(sim3.t + 1 / 60) : [clampv((mouseX - OX3) / PX3, 0, W3), clampv(H3 - (mouseY - OY3) / PX3, 0, H3)];
  let pnow = sim3.person, sp = Math.hypot(pos[0] - pnow[0], pos[1] - pnow[1]), lim = 3 / 60; if (sp > lim) pos = [pnow[0] + (pos[0] - pnow[0]) * lim / sp, pnow[1] + (pos[1] - pnow[1]) * lim / sp];   // マウスでも人は 3 m/s まで
  let r = sim3Step(sim3, vh, tr, pflOn, 1 / 60, pos);
  hist3.push([sim3.v, r.vt, r.d]); if (hist3.length > 600) hist3.shift();
  // ---- 床と、速さの区域（今の腕の形からの距離で色分け）
  zoneBuf.noStroke(); let stopD = vh * tr + CSEP, fullD = sepDist(VR_MAX, vh, tr);
  for (let j = 0; j < 36; j++) for (let i = 0; i < 48; i++) {
    let p = [(i + 0.5) * W3 / 48, H3 - (j + 0.5) * H3 / 36], d = armDist(p, sim3.phi) + PR3;
    zoneBuf.fill(...(d < stopD ? [110, 84, 26] : d < fullD ? [34, 58, 92] : PANEL)); zoneBuf.rect(i, j, 1, 1);
  }
  noSmooth(); image(zoneBuf, OX3, OY3, W3 * PX3, H3 * PX3); smooth(); noFill(); stroke(...LINEC); rect(OX3, OY3, W3 * PX3, H3 * PX3);
  stroke(...DIMC, 120); strokeWeight(1); noFill(); arc(sx(BASE3[0]), sy(BASE3[1]), 2 * RTIP * PX3, 2 * RTIP * PX3, -1.45 * Math.PI, -0.55 * Math.PI);
  let ap = armPts(sim3.phi); stroke(...INK); strokeWeight(14); line(sx(ap[0][0]), sy(ap[0][1]), sx(ap[1][0]), sy(ap[1][1])); strokeWeight(10); line(sx(ap[1][0]), sy(ap[1][1]), sx(ap[2][0]), sy(ap[2][1]));
  noStroke(); fill(...AMB); circle(sx(ap[2][0]), sy(ap[2][1]), 16); fill(...DIMC); rect(sx(BASE3[0]) - 22, sy(BASE3[1]) - 22, 44, 44, 6);
  fill(...LILAC); circle(sx(sim3.person[0]), sy(sim3.person[1]), PR3 * 2 * PX3); fill(...BG); textSize(12); textAlign(CENTER, CENTER); text('人', sx(sim3.person[0]), sy(sim3.person[1]));
  legend(OX3 + 10, OY3 + H3 * PX3 + 22, [[[110, 84, 26], '止まる区域（d < v_h·tr + C）'], [[34, 58, 92], 'ゆっくりの区域'], [AMB, '腕の先（速さ v を測る点）']]);
  note('人を自動で歩かせる：' + (autoP ? 'オン（A でマウスに）' : 'オフ（マウスが人）'), OX3 + 380, OY3 + H3 * PX3 + 26, DIMC, 13);
  // ---- 右：数
  let rx = 790; panelBox(rx, 120, 460, 220);
  note('d = ' + fmtN(r.d, 2) + ' m（センサの値 ' + fmtN(r.dSeen, 2) + ' m）', rx + 16, 148, INK, 16);
  note('許される速さ ' + fmtN(r.vt, 2) + ' m/s　今の速さ ' + fmtN(sim3.v, 2) + ' m/s', rx + 16, 176, sim3.v < 0.01 ? AMB : GRN, 16);
  let ts = sim3.v / BRK;
  note('S = ' + fmtN(vh * (tr + ts), 2) + '（人）+ ' + fmtN(sim3.v * tr, 2) + '（反応）+ ' + fmtN((sim3.v * sim3.v) / (2 * BRK), 2) + '（ブレーキ）+ ' + CSEP + ' = ' + fmtN(sepDist(sim3.v, vh, tr), 2) + ' m', rx + 16, 206, INK, 14);
  note('tr = ' + tr + ' 秒　v_h = ' + vh + ' m/s　a = ' + BRK + ' m/s²　止まる区域 ' + fmtN(stopD, 2) + ' m', rx + 16, 234, DIMC, 13);
  note('力の制限：' + (pflOn ? 'あり（' + fmtN(vPfl(), 2) + ' m/s までは近くでも動く）' : 'なし（近いと止まる）'), rx + 16, 262, pflOn ? SKY : DIMC, 14);
  note('動いている腕に人がふれた回数：' + sim3.contacts, rx + 16, 290, sim3.contacts ? CORAL : GRN, 14);
  note('腕の先 ' + VR_MAX + ' m/s でぶつかると、いちばん強い力 ' + fmtN(VR_MAX * Math.sqrt(M_EFF * K_EFF), 0) + ' N', rx + 16, 318, DIMC, 13);
  let g = { x: rx + 40, y: 380, w: 420, h: 140, x0: 0, x1: 600, y0: 0, y1: VR_MAX * 1.1 };
  plotAxes(g, '最後の 10 秒', '腕の先の速さ（実線）と許される速さ（点線）m/s', [], [0, VR_MAX]);
  stroke(...SKY); strokeWeight(1.5); let pa = hist3.map((h, i) => [gX(g, i), gY(g, h[1])]); for (let i = 0; i + 1 < pa.length; i += 3) line(pa[i][0], pa[i][1], pa[i + 1][0], pa[i + 1][1]);
  drawCurve(g, hist3.map((h) => h[0]), GRN, 2);
  let fm = VR_MAX * Math.sqrt(M_EFF * K_EFF), g2 = { x: rx + 40, y: 580, w: 420, h: 120, x0: 0, x1: contactCurve.length, y0: 0, y1: fm * 1.1 };
  plotAxes(g2, '時間（' + fmtN(contactCurve.length * 0.2, 0) + ' ms）', '接触の力（N）：' + VR_MAX + ' m/s でぶつかったとき（RK4）', [], [0, F_MAX, Math.round(fm)]);
  drawCurve(g2, contactCurve, CORAL, 2);
  stroke(...GRN); strokeWeight(1.5); dashLine(g2.x, gY(g2, F_MAX), g2.x + g2.w, gY(g2, F_MAX), 6, 4); note('許す力 ' + F_MAX + ' N（おもちゃの値）', g2.x + g2.w - 170, gY(g2, F_MAX) - 6, GRN, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) trI = Math.min(TRS3.length - 1, trI + 1);
  if (key === DOWN_ARROW) trI = Math.max(0, trI - 1);
  if (key === RIGHT_ARROW) vhI = Math.min(VHS.length - 1, vhI + 1);
  if (key === LEFT_ARROW) vhI = Math.max(0, vhI - 1);
  if (key === 'p' || key === 'P') pflOn = !pflOn;
  if (key === 'a' || key === 'A') autoP = !autoP;
  if (key === 'r' || key === 'R') { sim3 = newSim3(); hist3 = []; }
  return false;
}

// やってみよう
// 1. マウスで人を腕に近づけよう。どのくらいの距離から遅くなり、どこで止まる？
// 2. 反応時間を 0.1 → 0.5 秒にすると、止まる区域・ゆっくりの区域はどれだけ広がる？
// 3. v_h を実際より小さく見積もる（0.5 m/s）と、マウスで速く近づいたときに何が起きる？（ふれた回数）
// 4. P で力の制限を入れると、近くでもゆっくり動き続ける。作業は速くなるが、何をがまんしている？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let vh = 1.0, tr = 0.2;
  check('許される速さ v を式に戻すと S(v) = d（d = 0.5, 1, 2 m、1e-9）', [0.5, 1, 2].every((d) => near(sepDist(vAllow(d, vh, tr), vh, tr), d, 1e-9)));
  check('d ≤ v_h·tr + C なら許される速さは 0、d が大きいほど速く動ける', vAllow(vh * tr + CSEP, vh, tr) === 0 && vAllow(0.6, vh, tr) < vAllow(0.9, vh, tr) && vAllow(0.9, vh, tr) < vAllow(1.5, vh, tr));
  let v = 0.8, ts = v / BRK, parts = vh * tr + vh * ts + v * tr + (v * v) / (2 * BRK) + CSEP;
  check('S = 人が近づく分 + 反応の分 + ブレーキの分 + 余り（4 つを別々に足した値と一致）', near(sepDist(v, vh, tr), parts, 1e-12));
  let c = contactSim(1.2, 0.0002), fc = 1.2 * Math.sqrt(M_EFF * K_EFF);
  check('ばねの接触（RK4）：いちばん強い力 = v·√(m·k)（0.5% 以内）', Math.abs(c.fmax - fc) / fc < 0.005);
  check('ばねの接触：ばねにたまる力学的エネルギー ½k·x² = ぶつかる前の運動エネルギー ½m·v²（0.5% 以内）', Math.abs(0.5 * K_EFF * c.xmax * c.xmax - 0.5 * M_EFF * 1.44) / (0.5 * M_EFF * 1.44) < 0.005);
  check('力の制限の速さでぶつかると、いちばん強い力 = 許す力 F_MAX（1e-9）', near(vPfl() * Math.sqrt(M_EFF * K_EFF), F_MAX, 1e-9));
  let s = newSim3(); for (let k = 0; k < 1500; k++) sim3Step(s, 1.0, 0.2, false, 1 / 60, walker((k + 1) / 60));
  let s2 = newSim3(); for (let k = 0; k < 1500; k++) sim3Step(s2, 1.0, 0.2, false, 1 / 60, walker((k + 1) / 60));
  check('人が 1 m/s 以下で近づく 25 秒の自動の場面：動いている腕に一度もふれない（同じ計算は 2 回とも同じ）', s.contacts === 0 && s.phi === s2.phi);
  reportSelfTest();
}

// ==================================================
// ここから下は「安全の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（安全標識：濃い紺の地に白い文字、黄色 = 注意、緑 = 安全。色だけでなく形や線でも区別する）
const BG = [11, 22, 40];                 // 背景（濃い紺）
const INK = [236, 240, 246];             // 文字（白）
const AMB = [255, 194, 51], GRN = [60, 203, 138], SKY = [120, 186, 250], CORAL = [255, 120, 100], LILAC = [190, 160, 250];
const DIMC = [140, 154, 176], PANEL = [20, 35, 60], LINEC = [58, 78, 110], GRIDC = [17, 31, 53];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function navyBoard() {                  // 紺の地にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hazardRect(x, y, w, h, col, gap, round) {   // 黄色と紺のしま模様（立ち入り禁止の印）。しまは長方形（round なら円）の中だけ
  if (!(w > 1 && h > 1)) return;
  push(); let ctx = drawingContext; ctx.save(); ctx.beginPath();
  if (round) ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI); else ctx.rect(x, y, w, h);
  ctx.clip();
  noStroke(); fill(...BG); rect(x, y, w, h);
  stroke(...(col || AMB)); strokeWeight((gap || 16) * 0.45);
  for (let s = -h; s < w + h; s += gap || 16) line(x + s, y + h, x + s + h, y);
  ctx.restore(); pop();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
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
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 2 関節の腕（根元が原点）。順運動学と逆運動学（届かない点は届くいちばん近い点にする）
function fk2(q, l1, l2) { let x1 = l1 * Math.cos(q[0]), y1 = l1 * Math.sin(q[0]); return [[x1, y1], [x1 + l2 * Math.cos(q[0] + q[1]), y1 + l2 * Math.sin(q[0] + q[1])]]; }
function ik2(x, y, l1, l2, elbow) {
  let r = Math.hypot(x, y), lo = Math.abs(l1 - l2) + 1e-6, hi = l1 + l2 - 1e-6, rr = clampv(r, lo, hi);
  if (r < 1e-9) { x = rr; y = 0; } else { x *= rr / r; y *= rr / r; }
  let c2 = clampv((rr * rr - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1), q2 = (elbow || 1) * Math.acos(c2);
  return [Math.atan2(y, x) - Math.atan2(l2 * Math.sin(q2), l1 + l2 * Math.cos(q2)), q2];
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前, 点線か], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s, dash] of items) { stroke(...c); strokeWeight(3); if (dash) dashLine(x, y, x + 18, y, 4, 3); else line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
