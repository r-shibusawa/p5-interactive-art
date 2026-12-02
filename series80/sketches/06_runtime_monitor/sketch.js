// ============================================
// 06 監視して切りかえる（シンプレックス構成）─ 運搬ロボットが周回コースを速く走る。速さを決めるのは「学習した制御器」（お手本をまねたリッジ回帰）。
// でも学習した制御器は、横切る人のことを知らない。そこで監視役が毎コマ「この命令のあと、急ブレーキ（安全な制御器）で止まれるか」を計算する。
// 止まる道のりが、人が来るかもしれない横断の区間にかかるなら、安全な制御器に切りかえる。危なくなくなったら学習した制御器に戻す
// 人の速さの見積もりは 0.8 m/s。本当の人がそれより速いと、保証はくずれる（↑↓ で試せる）
// M 監視役 あり ⇔ なし / ← → 進める速さ（1・2・4 倍）/ ↑↓ 本当の人の歩く速さ / R 最初から
// ============================================

const SL6 = 6, RC6 = 1.6, LTOT = 2 * SL6 + 2 * Math.PI * RC6;   // ★ コース：まっすぐの長さと、カーブの半径（m）
const VMAX6 = 3.0, ALAT = 2.0, A_ACC = 1.2, A_DEC = 1.5, A_BRK = 3.0;   // ★ 最高速、カーブの横の加速度、加速・ふつうの減速・急ブレーキ（m/s²）
const VH_EST = 0.8, ZONE6 = 0.55, PERS_R = 0.45;   // ★ 人の速さの見積もり、横断の区間の半分の長さ、人が「コースの上にいる」幅（m）
const CROSS6 = [3, SL6 + Math.PI * RC6 + 3];       // 横断の位置（コースの道のり s）
const PSPEEDS = [0.5, 0.8, 1.2];                   // ★ 本当の人の速さの候補
const PY6 = 1.5;                                   // ★ 人が行ったり来たりする幅（コースから ± m）
const DT6 = 1 / 60;
let th6 = null, sim6 = null, monOn = true, spd6 = 1, psI = 1, hist6 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  th6 = trainLearned(); sim6 = newSim6();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function wrapS(s) { return ((s % LTOT) + LTOT) % LTOT; }
function trackXY(s) {                     // 道のり s → コースの上の点（m）。下のまっすぐ → 右のカーブ → 上 → 左
  s = wrapS(s); let lx = 2.2, rx = lx + SL6, cy = 2.9;
  if (s < SL6) return [lx + s, cy - RC6];
  s -= SL6; if (s < Math.PI * RC6) { let a = -Math.PI / 2 + s / RC6; return [rx + RC6 * Math.cos(a), cy + RC6 * Math.sin(a)]; }
  s -= Math.PI * RC6; if (s < SL6) return [rx - s, cy + RC6];
  s -= SL6; let a = Math.PI / 2 + s / RC6; return [lx + RC6 * Math.cos(a), cy + RC6 * Math.sin(a)];
}
function isCurve(s) { s = wrapS(s); return (s >= SL6 && s < SL6 + Math.PI * RC6) || s >= 2 * SL6 + Math.PI * RC6; }
function vLim(s) { return isCurve(s) ? Math.sqrt(ALAT * RC6) : VMAX6; }
function expertAcc(s, v) {                // お手本：先のカーブに間に合うように減速する、いちばん速い走り方
  let vt = VMAX6; for (let d = 0; d <= 6; d += 0.1) vt = Math.min(vt, Math.sqrt(vLim(s + d) ** 2 + 2 * A_DEC * d));
  return clampv(3 * (vt - v), -A_DEC, A_ACC);
}
function feat6(s, v) { let c = (d) => (isCurve(s + d) ? 1 : 0); return [1, v, v * v, c(0.5), c(1.5), c(2.5), c(3.5), v * c(1.5), v * c(3.5)]; }
function learnedAcc(th, s, v) { return clampv(dotv(th, feat6(s, v)), -A_BRK, A_ACC); }
function trainData() { let F = [], y = []; rngPush(606); for (let i = 0; i < 2000; i++) { let s = rnd() * LTOT, v = rnd() * 3.2; F.push(feat6(s, v)); y.push(expertAcc(s, v)); } rngPop(); return { F, y }; }
function trainLearned() { let d = trainData(); return ridgeFit(d.F, d.y, 1e-3); }
function newSim6() { return { s: 0.5, v: 0, t: 0, ys: [-PY6, 1.0], dirs: [1, -1], pause: [0, 0], fb: false, okRun: 0, switches: 0, fbTime: 0, hits: 0, inHit: [false, false], laps: [], lapStart: 0, firstSwitchT: -1, firstHitT: -1 }; }
function zoneHit(sa, sb, c) { for (let k = -1; k <= 1; k++) { let cc = c + k * LTOT; if (sb >= cc - ZONE6 && sa <= cc + ZONE6) return true; } return false; }   // [sa, sb] が区間にかかるか
function fallbackSafe(s, v, ys) {         // 監視役：今の (s, v) から急ブレーキで止まるまでの道のりが、人が来うる区間にかからないか
  let tb = v / A_BRK + DT6, sEnd = s + (v * v) / (2 * A_BRK) + 0.05;
  for (let k = 0; k < CROSS6.length; k++) if (Math.abs(ys[k]) - PERS_R <= VH_EST * tb && zoneHit(s, sEnd, CROSS6[k])) return false;
  return true;
}
function peopleStep(m, ps, dt) {          // 人：コースを横切って行ったり来たり（端で 0.8 秒休む）。目の前の区間にロボットがいれば待つ
  for (let k = 0; k < 2; k++) {
    if (m.pause[k] > 0) { m.pause[k] -= dt; continue; }
    let toward = m.ys[k] * m.dirs[k] < 0, robotIn = zoneHit(m.s, m.s, CROSS6[k]) || zoneHit(m.s - 0.6, m.s + 0.6, CROSS6[k]);
    if (toward && Math.abs(m.ys[k]) < 1.0 && Math.abs(m.ys[k]) > PERS_R && robotIn) continue;
    m.ys[k] += m.dirs[k] * ps * dt;
    if (Math.abs(m.ys[k]) >= PY6) { m.ys[k] = Math.sign(m.ys[k]) * PY6; m.dirs[k] *= -1; m.pause[k] = 0.8; }
  }
}
function sim6Step(m, th, mon, ps) {       // 1 コマ
  peopleStep(m, ps, DT6);
  let aL = learnedAcc(th, m.s, m.v), v1 = clampv(m.v + aL * DT6, 0, VMAX6 + 0.5), s1 = m.s + ((m.v + v1) / 2) * DT6;
  let useFb = false;
  if (mon) {
    let ok = fallbackSafe(s1, v1, m.ys);  // 学習した命令を 1 コマ使ったあとでも、まだ止まれるか
    if (!ok) { if (!m.fb) { m.switches++; if (m.firstSwitchT < 0) m.firstSwitchT = m.t; } m.fb = true; m.okRun = 0; }
    else if (m.fb && ++m.okRun >= 10) m.fb = false;   // 10 コマ続けて大丈夫なら戻す
    useFb = m.fb;
  }
  let a = useFb ? -A_BRK : aL, vn = clampv(m.v + a * DT6, 0, VMAX6 + 0.5);
  let sOld = m.s; m.s += ((m.v + vn) / 2) * DT6; m.v = vn; m.t += DT6; if (useFb) m.fbTime += DT6;
  if (Math.floor(m.s / LTOT) > Math.floor(sOld / LTOT)) { m.laps.push(m.t - m.lapStart); m.lapStart = m.t; }
  for (let k = 0; k < 2; k++) {
    let hit = zoneHit(m.s, m.s, CROSS6[k]) && Math.abs(m.ys[k]) < PERS_R && m.v > 0.05;
    if (hit && !m.inHit[k]) { m.hits++; if (m.firstHitT < 0) m.firstHitT = m.t; }
    m.inHit[k] = hit;
  }
  return useFb;
}

function draw() {
  navyBoard();
  hudTitle('監視して切りかえる：学習した制御器と、安全な制御器（シンプレックス構成）', 'M 監視役 あり ⇔ なし　← → 進める速さ（1・2・4 倍）　↑↓ 本当の人の歩く速さ（見積もりは ' + VH_EST + ' m/s）　R 最初から');
  let fbNow = false; for (let k = 0; k < spd6; k++) { fbNow = sim6Step(sim6, th6, monOn, PSPEEDS[psI]); hist6.push([sim6.v, fbNow ? 1 : 0]); }
  while (hist6.length > 900) hist6.shift();
  let PXS = 60, ox = 40, oy = 118, sx = (x) => ox + x * PXS, sy = (y) => oy + (6.4 - y) * PXS;
  panelBox(ox, oy, 10.4 * PXS, 7 * PXS);
  let pts = []; for (let i = 0; i <= 200; i++) { let p = trackXY((i / 200) * LTOT); pts.push([sx(p[0]), sy(p[1])]); }
  stroke(...LINEC); strokeWeight(26); polyline(pts); stroke(...DIMC, 120); strokeWeight(1); polyline(pts);
  for (let k = 0; k < 2; k++) {           // 横断の区間と人
    let c = CROSS6[k], a = trackXY(c - ZONE6), b = trackXY(c + ZONE6), nrm = k === 0 ? [0, -1] : [0, 1];
    let blocked = Math.abs(sim6.ys[k]) - PERS_R <= VH_EST * (sim6.v / A_BRK + DT6);
    if (blocked) hazardRect(Math.min(sx(a[0]), sx(b[0])), sy(a[1]) - 13, Math.abs(sx(b[0]) - sx(a[0])), 26, AMB, 10);
    else { noFill(); stroke(...GRN); strokeWeight(2); rect(Math.min(sx(a[0]), sx(b[0])), sy(a[1]) - 13, Math.abs(sx(b[0]) - sx(a[0])), 26); }
    let p = trackXY(c), py = [p[0] + nrm[0] * sim6.ys[k], p[1] + nrm[1] * sim6.ys[k]];
    stroke(...LILAC, 90); strokeWeight(1); dashLine(sx(p[0]), sy(p[1] + PY6), sx(p[0]), sy(p[1] - PY6), 4, 4);
    noStroke(); fill(...LILAC); circle(sx(py[0]), sy(py[1]), 20); fill(...BG); textSize(11); textAlign(CENTER, CENTER); text('人', sx(py[0]), sy(py[1]));
  }
  let sEnd = sim6.s + (sim6.v * sim6.v) / (2 * A_BRK), bp = []; for (let i = 0; i <= 20; i++) { let q = trackXY(sim6.s + ((sEnd - sim6.s) * i) / 20); bp.push([sx(q[0]), sy(q[1])]); }
  stroke(...(fbNow ? AMB : GRN)); strokeWeight(5); polyline(bp);
  let rp = trackXY(sim6.s); noStroke(); fill(...(fbNow ? AMB : SKY)); rect(sx(rp[0]) - 12, sy(rp[1]) - 12, 24, 24, 5);
  fill(...BG); textSize(10); textAlign(CENTER, CENTER); text(fbNow ? '安' : '学', sx(rp[0]), sy(rp[1]));
  note('四角 = ロボット（「学」= 学習した制御器、「安」= 安全な制御器）　太い線 = 急ブレーキで止まるまでの道のり', ox, oy + 7 * PXS + 24, INK, 13);
  note('しまの区間 = 人が来うる横断（止まる道のりがかかってはいけない）', ox, oy + 7 * PXS + 44, DIMC, 13);
  // ---- 下：速さのグラフ（安全な制御器の時間を色で）
  let g = { x: ox + 30, y: 640, w: 760, h: 100, x0: 0, x1: 900, y0: 0, y1: 3.5 };
  plotAxes(g, '時間（最後の ' + Math.round(900 / 60) + ' 秒ぶんのコマ）', '速さ（m/s）。黄色の帯 = 安全な制御器が動いていた', [], [0, 1, 2, 3]);
  noStroke(); fill(...AMB, 70); hist6.forEach((h, i) => { if (h[1]) rect(gX(g, i), g.y, g.w / 900 + 0.6, g.h); });
  drawCurve(g, hist6.map((h) => h[0]), SKY, 2);
  // ---- 右：数
  let rx = 700; panelBox(rx, 118, 540, 300);
  note('監視役：' + (monOn ? 'あり' : 'なし（学習した制御器だけ）'), rx + 16, 160, monOn ? GRN : AMB, 17);
  note('今の制御器：' + (fbNow ? '安全な制御器（急ブレーキ）' : '学習した制御器'), rx + 16, 190, fbNow ? AMB : SKY, 15);
  note('切りかえた回数：' + sim6.switches, rx + 16, 220, INK, 15);
  note('安全な制御器の時間：' + fmtN((100 * sim6.fbTime) / Math.max(sim6.t, 1e-9), 1) + '%', rx + 16, 246, INK, 15);
  let lastLap = sim6.laps.length ? fmtN(sim6.laps[sim6.laps.length - 1], 1) + ' 秒' : '—';
  note('1 周の時間（最後）：' + lastLap + '　周回 ' + sim6.laps.length, rx + 16, 272, INK, 15);
  note('人とぶつかった回数：' + sim6.hits, rx + 16, 302, sim6.hits ? CORAL : GRN, 16);
  note('本当の人の速さ ' + PSPEEDS[psI] + ' m/s（見積もり ' + VH_EST + '）' + (PSPEEDS[psI] > VH_EST ? '← 見積もりより速い！' : ''), rx + 16, 334, PSPEEDS[psI] > VH_EST ? AMB : DIMC, 13);
  note('進める速さ ' + spd6 + ' 倍　経過 ' + fmtN(sim6.t, 0) + ' 秒', rx + 16, 360, DIMC, 13);
  note('監視役の判定：急ブレーキで止まるまでの時間 tb に、', rx + 16, 392, DIMC, 13);
  note('人が見積もりの速さで歩いても横断に届かなければ OK', rx + 16, 412, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'm' || key === 'M') monOn = !monOn;
  if (key === RIGHT_ARROW) spd6 = Math.min(4, spd6 * 2);
  if (key === LEFT_ARROW) spd6 = Math.max(1, spd6 / 2);
  if (key === UP_ARROW) psI = Math.min(PSPEEDS.length - 1, psI + 1);
  if (key === DOWN_ARROW) psI = Math.max(0, psI - 1);
  if (key === 'r' || key === 'R') { sim6 = newSim6(); hist6 = []; }
  return false;
}

// やってみよう
// 1. M で監視役を切って、何秒でぶつかるか見よう。監視役ありでは、どこで「安」に切りかわる？
// 2. 安全な制御器の時間の割合と、1 周の時間の関係は？（安全のために何を払っている？）
// 3. ↑↓ で本当の人を 1.2 m/s にすると、見積もり 0.8 m/s の監視役でもぶつかることがある。なぜ？
// 4. ★ A_BRK（急ブレーキ）を 1.5 にすると、切りかえの回数と 1 周の時間はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let d = trainData(), th = ridgeFit(d.F, d.y, 1e-3), gr = ridgeGrad(th, d.F, d.y, 1e-3);
  check('学習した制御器（リッジ回帰）：解での損失の勾配がほぼ 0（1e-8）', Math.max(...gr.map(Math.abs)) < 1e-8);
  let on = newSim6(), off = newSim6();
  for (let k = 0; k < 3600; k++) { sim6Step(on, th, true, 0.8); sim6Step(off, th, false, 0.8); }
  check('いつもの場面を 60 秒：監視役ありは一度もぶつからず、切りかえが 1 回以上ある', on.hits === 0 && on.switches >= 1);
  check('同じ場面で監視役なしはぶつかる。監視役ありの最初の切りかえは、なしの最初の衝突より前', off.hits >= 1 && on.firstSwitchT >= 0 && on.firstSwitchT < off.firstHitT);
  let ok = true; rngPush(66);
  for (let n = 0; n < 300; n++) {         // 監視役が OK と言った状態から急ブレーキ：人がまっすぐコースへ（見積もりの速さで）来てもぶつからない
    let s = rnd() * LTOT, v = rnd() * 3, ys = [rndRange(-PY6, PY6), rndRange(-PY6, PY6)];
    if (!fallbackSafe(s, v, ys)) continue;
    for (let t = 0; t < 120 && v > 0; t++) {
      ys = ys.map((y) => (Math.abs(y) <= VH_EST * DT6 ? 0 : y - Math.sign(y) * VH_EST * DT6));
      let vn = Math.max(0, v - A_BRK * DT6); s += ((v + vn) / 2) * DT6; v = vn;
      for (let k = 0; k < 2; k++) if (zoneHit(s, s, CROSS6[k]) && Math.abs(ys[k]) < PERS_R && v > 0.05) ok = false;
    }
  }
  rngPop();
  check('監視役が「止まれる」と判定した 300 通りの状態：急ブレーキ中に、人が見積もりの速さでまっすぐ来てもぶつからない', ok);
  let e = newSim6(); e.ys = [9, 9]; let lapE = 0, sE = 0.5, vE = 0, tE = 0;
  for (let k = 0; k < 2400 && !lapE; k++) { let a = expertAcc(sE, vE), vn = clampv(vE + a * DT6, 0, VMAX6); sE += ((vE + vn) / 2) * DT6; vE = vn; tE += DT6; if (sE >= LTOT + 0.5) lapE = tE; }
  let lapL = 0, sL = 0.5, vL = 0, tL = 0;
  for (let k = 0; k < 2400 && !lapL; k++) { let a = learnedAcc(th, sL, vL), vn = clampv(vL + a * DT6, 0, VMAX6 + 0.5); sL += ((vL + vn) / 2) * DT6; vL = vn; tL += DT6; if (sL >= LTOT + 0.5) lapL = tL; }
  check('人がいなければ、学習した制御器の 1 周の時間はお手本の ±10% 以内（まねができている）', lapE > 0 && lapL > 0 && Math.abs(lapL - lapE) / lapE < 0.1);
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
// ---- 小さな回帰：ガウス型の山（RBF）を並べた特徴 → リッジ回帰（正規方程式をコレスキー分解で解く）
function rbfFeat(x, centers, w) {       // x と各中心はどちらも数の配列（1 次元なら長さ 1）。先頭は 1（切片）
  let f = [1];
  for (let c of centers) { let d2 = 0; for (let i = 0; i < c.length; i++) d2 += (x[i] - c[i]) ** 2; f.push(Math.exp(-d2 / (2 * w * w))); }
  return f;
}
function cholSolve(A, b) {              // A（対称・正定値）x = b
  let n = b.length, L = A.map((r) => r.map(() => 0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j];
  }
  let y = new Array(n).fill(0), x = new Array(n).fill(0);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; }
  return x;
}
function ridgeFit(F, y, lam) {          // 損失 ½Σ(θ·f − y)² + ½λ|θ|² を最小にする θ：(FᵀF + λI) θ = Fᵀy
  let m = F[0].length, A = [], b = new Array(m).fill(0);
  for (let i = 0; i < m; i++) A.push(new Array(m).fill(0));
  for (let r = 0; r < F.length; r++) for (let i = 0; i < m; i++) { b[i] += F[r][i] * y[r]; for (let j = 0; j < m; j++) A[i][j] += F[r][i] * F[r][j]; }
  for (let i = 0; i < m; i++) A[i][i] += lam;
  return cholSolve(A, b);
}
function ridgeGrad(th, F, y, lam) {     // その損失の勾配（解では 0 になるはず）
  let g = th.map((v) => lam * v);
  for (let r = 0; r < F.length; r++) { let e = dotv(th, F[r]) - y[r]; for (let i = 0; i < th.length; i++) g[i] += e * F[r][i]; }
  return g;
}
function dotv(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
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
