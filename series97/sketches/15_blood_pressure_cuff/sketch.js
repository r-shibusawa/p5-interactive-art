// ============================================
// 15 血圧計のしくみ ─ 腕に巻いたカフ（空気袋）の圧をゆっくり下げていくと、カフの圧に拍ごとの小さな振動がのる。
// 振動は、だんだん大きくなって、また小さくなる（オシロメトリック法）。家庭用の自動血圧計はこの振動の大きさの変化から血圧を決める。
// 模型：動脈の太さ V は「内と外の圧の差 Ptm = 動脈の圧 − カフの圧」で決まる。Ptm < 0 ではつぶれ（V = e^(a·Ptm)）、Ptm > 0 では広がる（V = 1 + (a/b)(1 − e^(−b·Ptm))）。
// 動脈は Ptm = 0 のあたりでいちばん太さが変わりやすい。1 拍のあいだに Ptm が 0 をまたぐとき、振動が大きくなる。
// この模型では、振動が最大になるカフ圧 = 拡張期圧 + 脈圧 × b/(a + b)。平均血圧（1 拍の時間平均）に近いが、同じではない。
// 最高・最低血圧は「最大の何割になったところ」という経験的な比で決める（比は機器ごとにちがう。ここの値は目安）。信号はすべて合成した模型
// ↑↓ 最高血圧（収縮期）　← → 最低血圧（拡張期）　Z X 動脈のかたさ b　R 測り直す　スペース 止める　S 画像を保存
// ============================================

const CA15 = 0.09;                       // ★ つぶれる側の係数 a [1/mmHg]
const FS15 = 100, HR15 = 72;             // 標本化周波数 [Hz]、心拍数 [/分]
const P_START15 = 165, P_END15 = 45, RATE15 = 3;   // ★ カフ圧の始まり・終わり [mmHg]、下げる速さ [mmHg/s]
const GAIN15 = 1.2;                      // 動脈の太さの変化が、カフ圧をどれだけ変えるか [mmHg]
const RATIO_SYS15 = 0.5, RATIO_DIA15 = 0.75;   // ★ 最高・最低血圧を決める比（最大の何割か。経験的な値）
const SPEED15 = 4;                       // 画面で進む速さ（4 = 4 倍速）
let sys15 = 120, dia15 = 80, stiff15 = 0.04;   // ★ 設定する最高・最低血圧 [mmHg]、広がる側の係数 b [1/mmHg]
let rec15 = null, ana15 = null, tNow15 = 0, paused15 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  remeasure15();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- 模型
const SHAPE_MIN15 = Math.exp(-0.86 / 0.34);   // 拍の終わりの値（形の最小）。次の拍はここから立ち上がる
function beatShape(ph) {                 // 動脈の圧の 1 拍の形（最小 SHAPE_MIN15 〜 1）。ph = 拍の中の位置 0〜1
  return ph < 0.14 ? SHAPE_MIN15 + (1 - SHAPE_MIN15) * Math.sin(Math.PI * ph / 0.28) ** 2 : Math.exp(-(ph - 0.14) / 0.34) * (1 + 0.1 * Math.exp(-(((ph - 0.4) / 0.05) ** 2)));
}
function arteryP(t, ps, pd) { let per = 60 / HR15, ph = (t % per) / per; return pd + (ps - pd) * (beatShape(ph) - SHAPE_MIN15) / (1 - SHAPE_MIN15); }   // 動脈の圧 [mmHg]
function meanArteryP(ps, pd) { let s = 0, n = 2000; for (let i = 0; i < n; i++) s += arteryP((i + 0.5) / n * 60 / HR15, ps, pd); return s / n; }   // 平均血圧（時間平均）
function arteryVol(ptm, b) { return ptm < 0 ? Math.exp(CA15 * ptm) : 1 + (CA15 / b) * (1 - Math.exp(-b * ptm)); }   // 動脈の太さ（Ptm = 0 で 1）
function rampP(t) { return Math.max(P_END15, P_START15 - RATE15 * t); }
function cuffRecord(ps, pd, b) {         // カフの圧の記録 [mmHg]：ゆっくり下がる圧 + 動脈の太さの変化による小さな振動
  let n = Math.round((P_START15 - P_END15) / RATE15 * FS15), out = new Float64Array(n);
  for (let i = 0; i < n; i++) { let t = i / FS15, pc = rampP(t); out[i] = pc + GAIN15 * arteryVol(arteryP(t, ps, pd) - pc, b); }
  return out;
}
// 記録から血圧を求める：(1) 1 拍ぶんの移動平均を引いて振動だけにする　(2) 1 拍ごとの振動の大きさ　(3) 最大と、決めた比のところをさがす
function analyseCuff(rec) {
  let per = Math.round(60 / HR15 * FS15), n = rec.length, half = Math.floor(per / 2), base = new Float64Array(n), osc = new Float64Array(n), s = 0;
  for (let i = 0; i < n; i++) { s += rec[i]; if (i >= per) s -= rec[i - per]; if (i >= per - 1) base[i - half] = s / per; }
  for (let i = half; i < n - half; i++) osc[i] = rec[i] - base[i];
  let amps = [];
  for (let b0 = half; b0 + per <= n - half; b0 += per) {
    let lo = Infinity, hi = -Infinity, pm = 0;
    for (let i = b0; i < b0 + per; i++) { lo = Math.min(lo, osc[i]); hi = Math.max(hi, osc[i]); pm += base[i] / per; }
    amps.push({ p: pm, a: hi - lo, t: (b0 + per / 2) / FS15 });
  }
  let k = 0; for (let i = 1; i < amps.length; i++) if (amps[i].a > amps[k].a) k = i;
  let pMax = amps[k].p, aMax = amps[k].a;
  if (k > 0 && k < amps.length - 1) {    // 頂点のまわり 3 点を放物線でつないで、頂点の位置を細かく求める
    let y0 = amps[k - 1].a, y1 = amps[k].a, y2 = amps[k + 1].a, d = 0.5 * (y0 - y2) / (y0 - 2 * y1 + y2);
    pMax = amps[k].p + d * (amps[k + 1].p - amps[k].p); aMax = y1 - 0.25 * (y0 - y2) * d;
  }
  let cross = (from, dir, lev) => {      // 頂点から dir の向きへ進み、振動が lev を下回るところのカフ圧（直線で補間）
    for (let i = from; i + dir >= 0 && i + dir < amps.length; i += dir) if (amps[i].a >= lev && amps[i + dir].a < lev) return amps[i].p + (amps[i].a - lev) / (amps[i].a - amps[i + dir].a) * (amps[i + dir].p - amps[i].p);
    return NaN;
  };
  return { osc, base, amps, kMax: k, pMax, aMax, sysEst: cross(k, -1, RATIO_SYS15 * aMax), diaEst: cross(k, 1, RATIO_DIA15 * aMax) };
}
function peakFormula(ps, pd, b) { return pd + (ps - pd) * b / (CA15 + b); }   // この模型で、振動が最大になるカフ圧
function remeasure15() { rec15 = cuffRecord(sys15, dia15, stiff15); ana15 = analyseCuff(rec15); tNow15 = 0; }

function draw() {
  monitorBg();
  hudTitle('血圧計のしくみ：カフの圧を下げていくと、振動が大きくなって、小さくなる', '↑↓ 最高血圧　← → 最低血圧　Z X 動脈のかたさ　R 測り直す　スペース 止める／動かす　S 画像を保存');
  let dur = rec15.length / FS15;
  if (!paused15) { tNow15 += SPEED15 * Math.min(deltaTime, 50) / 1000; if (tNow15 > dur + 12) tNow15 = 0; }
  let tc = Math.min(tNow15, dur - 0.01), iNow = Math.floor(tc * FS15), map = meanArteryP(sys15, dia15), done = tNow15 >= dur;
  let ts = []; for (let i = 0; i < rec15.length; i++) ts.push(i / FS15);
  // ---- 左上：カフの圧と動脈の圧
  let ga = { x: 70, y: 150, w: 620, h: 190, x0: 0, x1: dur, y0: 40, y1: 170 };
  plotAxes(ga, '', '圧 [mmHg]　白 = カフの圧、赤 = 動脈の圧（腕の中。模型では分かっている）', [0, 10, 20, 30, 40], [40, 80, 120, 160]);
  let art = []; for (let i = 0; i <= iNow; i++) art.push(arteryP(i / FS15, sys15, dia15));
  drawCurve(ga, art, [REDC[0] * 0.6, REDC[1] * 0.6, REDC[2] * 0.6], 1, ts);
  drawCurve(ga, rec15.subarray(0, iNow + 1), INK, 2, ts);
  // ---- 左下：振動だけ
  let gb = { x: 70, y: 390, w: 620, h: 150, x0: 0, x1: dur, y0: -2, y1: 2 };
  plotAxes(gb, '時間 [s]（' + SPEED15 + ' 倍速で進む）', 'カフ圧の振動 [mmHg]（ゆっくりした下がりを引いたもの）', [0, 10, 20, 30, 40], [-2, 0, 2]);
  drawCurve(gb, ana15.osc.subarray(0, iNow + 1), CYANC, 1.5, ts);
  // ---- 右上：振動の大きさとカフ圧
  let gc = { x: 770, y: 150, w: 460, h: 190, x0: P_START15, x1: P_END15, y0: 0, y1: 3.2 };
  plotAxes(gc, 'カフの圧 [mmHg]（右へ行くほど低い）', '1 拍ごとの振動の大きさ [mmHg]', [160, 140, 120, 100, 80, 60], [0, 1, 2, 3]);
  let shown = ana15.amps.filter((q) => q.t <= tc);
  for (let q of shown) { stroke(...CYANC); strokeWeight(3); line(gX(gc, q.p), gY(gc, 0), gX(gc, q.p), gY(gc, q.a)); }
  let mark = (p, col, name, dy) => { let xv = gX(gc, p); stroke(...col); strokeWeight(1.5); line(xv, gc.y + 26 + dy, xv, gc.y + gc.h); noteC(name, xv, gc.y + 20 + dy, col, 12); };
  mark(sys15, REDC, '最高', 0); mark(dia15, REDC, '最低', 0); mark(map, AMBC, '平均', 16);
  if (done) { noStroke(); fill(...INK); circle(gX(gc, ana15.pMax), gY(gc, ana15.aMax), 10); }
  // ---- 右中：動脈の太さの曲線と、いまの 1 拍で動く範囲
  let gd = { x: 770, y: 400, w: 460, h: 140, x0: -80, x1: 80, y0: 0, y1: 1 + CA15 / stiff15 };
  plotAxes(gd, '内と外の圧の差 Ptm = 動脈の圧 − カフの圧 [mmHg]', '動脈の太さ V（Ptm = 0 で 1）', [-80, -40, 0, 40, 80], [0, 1, 2, 3].filter((v) => v <= gd.y1));
  drawFn(gd, (p) => arteryVol(p, stiff15), DIMC, 2, 230);
  let pc = rampP(tc), lo = dia15 - pc, hi = sys15 - pc;
  if (!done) { stroke(...CYANC); strokeWeight(5); let pts = []; for (let p = Math.max(lo, -80); p <= Math.min(hi, 80); p += 1) pts.push([gX(gd, p), gY(gd, arteryVol(p, stiff15))]); polyline(pts); }
  note(done ? '測り終わり' : 'いまのカフ圧 ' + fmtN(pc, 0) + ' mmHg：1 拍で水色の範囲を動く', gd.x + 10, gd.y + 18, done ? DIMC : CYANC, 12);
  // ---- 下：数値
  let y0 = 610;
  panelBox(70, y0 - 24, 1160, 138);
  note('設定（模型の中の本当の値）', 90, y0, DIMC, 13);
  note('最高 ' + sys15 + ' ／ 最低 ' + dia15 + ' mmHg', 90, y0 + 30, REDC, 21); note('平均血圧（時間平均）' + fmtN(map, 1) + ' mmHg', 90, y0 + 58, AMBC, 15);
  note('動脈の係数 a = ' + CA15 + '、b = ' + fmtN(stiff15, 3) + ' /mmHg', 90, y0 + 84, DIMC, 13);
  note('振動から求めた値' + (done ? '' : '（測っている途中 …）'), 430, y0, DIMC, 13);
  if (done) {
    note('振動が最大のカフ圧 ' + fmtN(ana15.pMax, 1) + ' mmHg', 430, y0 + 30, INK, 21);
    note('模型の式 最低 + 脈圧 × b/(a + b) = ' + fmtN(peakFormula(sys15, dia15, stiff15), 1) + ' mmHg　　平均血圧との差 ' + fmtN(ana15.pMax - map, 1) + ' mmHg', 430, y0 + 58, DIMC, 13);
    note('比で決めた最高 ' + fmtN(ana15.sysEst, 0) + ' ／ 最低 ' + fmtN(ana15.diaEst, 0) + ' mmHg（最大の ' + RATIO_SYS15 + ' 倍・' + RATIO_DIA15 + ' 倍になるところ。比は経験的な値で、目安）', 430, y0 + 84, CYANC, 13);
  } else note('カフ圧 ' + fmtN(pc, 0) + ' mmHg', 430, y0 + 30, INK, 21);
  note('学習用の模型・医療用ではありません', 430, y0 + 106, DIMC, 12);
  toyNote(); drawSelfTest();
}

function keyPressed() {
  if (key === UP_ARROW) sys15 = clampv(sys15 + 5, dia15 + 20, 155);
  if (key === DOWN_ARROW) sys15 = clampv(sys15 - 5, dia15 + 20, 155);
  if (key === LEFT_ARROW) dia15 = clampv(dia15 - 5, 55, sys15 - 20);
  if (key === RIGHT_ARROW) dia15 = clampv(dia15 + 5, 55, sys15 - 20);
  if (key === 'z' || key === 'Z') stiff15 = clampv(+(stiff15 - 0.01).toFixed(2), 0.02, 0.12);
  if (key === 'x' || key === 'X') stiff15 = clampv(+(stiff15 + 0.01).toFixed(2), 0.02, 0.12);
  if (key === ' ') { paused15 = !paused15; return false; }
  if (key === 's' || key === 'S') { saveCanvas('blood_pressure_cuff', 'png'); return false; }
  remeasure15();
  return false;
}

// やってみよう
// 1. 振動がいちばん大きい拍のとき、右下の水色の範囲は曲線のどこにある？ なぜそこで振動が大きくなる？
// 2. X で動脈をかたく（b を大きく）しよう。平均血圧は変わらないのに、振動が最大のカフ圧はどちらへ動く？
// 3. ↑ で最高血圧だけを上げると、「比で決めた最高」はついてくる？ どれくらいずれる？
// 4. ★ RATIO_SYS15・RATIO_DIA15 を変えて、設定にいちばん近くなる比をさがそう。その比は、b を変えても使える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let b0 = 0.04, slope = (p) => (arteryVol(p + 0.01, b0) - arteryVol(p - 0.01, b0)) / 0.02, mono = true;
  for (let p = -80; p < 80; p += 1) if (!(arteryVol(p + 1, b0) > arteryVol(p, b0))) mono = false;
  check('動脈の太さは圧の差とともに増え、Ptm = 0 でつながり（V = 1）、そこでいちばん変わりやすい', mono && near(arteryVol(-1e-9, b0), 1, 1e-6) && near(arteryVol(1e-9, b0), 1, 1e-6) && slope(-0.5) > slope(-10) && slope(0.5) > slope(10) && near(slope(-0.02), CA15, 1e-3));
  let m0 = meanArteryP(120, 80);
  check('動脈の圧は 80〜120 mmHg を動き、平均血圧（時間平均 ' + fmtN(m0, 1) + '）は 最低 + 脈圧 × 0.3〜0.45', near(arteryP(0, 120, 80), 80, 0.01) && near(arteryP(0.14 * 60 / HR15, 120, 80), 120, 0.01) && m0 > 92 && m0 < 98);
  let okPk = true, worst = 0;
  for (let [ps, pd, b] of [[120, 80, 0.04], [150, 95, 0.04], [100, 60, 0.04], [120, 80, 0.09]]) { let d = Math.abs(analyseCuff(cuffRecord(ps, pd, b)).pMax - peakFormula(ps, pd, b)); worst = Math.max(worst, d); if (!(d < 3)) okPk = false; }
  check('振動が最大のカフ圧 = 最低 + 脈圧 × b/(a + b)（4 通りで 3 mmHg 以内。最大のずれ ' + fmtN(worst, 1) + '）', okPk);
  let a0 = analyseCuff(cuffRecord(120, 80, 0.04));
  check('はじめの設定では、振動が最大のカフ圧（' + fmtN(a0.pMax, 1) + '）は最低と最高のあいだにあり、平均血圧から 6 mmHg 以内', a0.pMax > 80 && a0.pMax < 120 && Math.abs(a0.pMax - m0) < 6);
  let soft = analyseCuff(cuffRecord(120, 80, 0.02)).pMax, hard = analyseCuff(cuffRecord(120, 80, 0.09)).pMax;
  check('動脈をかたくすると、平均血圧は同じなのに最大の位置が上がる（b = 0.02 → ' + fmtN(soft, 0) + '、0.09 → ' + fmtN(hard, 0) + ' mmHg）。「平均血圧に近い」は近似', hard > soft + 8);
  check('比で決めた値：最低 < 最大の位置 < 最高 の順で、設定（80・120）から 10 mmHg 以内（' + fmtN(a0.diaEst, 0) + '・' + fmtN(a0.sysEst, 0) + '）', a0.diaEst < a0.pMax && a0.pMax < a0.sysEst && Math.abs(a0.sysEst - 120) < 10 && Math.abs(a0.diaEst - 80) < 10);
  let first = a0.amps[0], mid = Math.floor(a0.osc.length / 2), sm = 0; for (let i = mid; i < mid + 5 * Math.round(60 / HR15 * FS15); i++) sm += a0.osc[i];
  check('カフ圧が最高血圧よりずっと高いとき（' + fmtN(first.p, 0) + ' mmHg）の振動は最大の 15% 未満。振動の平均はほぼ 0', first.p > 150 && first.a < 0.15 * a0.aMax && Math.abs(sm / (5 * Math.round(60 / HR15 * FS15))) < 0.02);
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
