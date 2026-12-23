// ============================================
// 13 パルスオキシメータ ─ 指に赤色光（660 nm）と赤外光（940 nm）を通し、血液の酸素飽和度を光だけで求める。
// ランベルト–ベールの法則：通りぬける光 I = I0·exp(−ε·c·d)。ε = 吸光係数、c = 濃度、d = 光が通る長さ。
// 動脈は拍ごとにふくらむので d が少し変わり、光は「脈で変わる成分（AC）」と「変わらない成分（DC）」に分かれる。
// 比の比 R =（赤の AC/DC）÷（赤外の AC/DC）は、皮ふや骨の厚さによらず、酸素のついたヘモグロビンの割合 S だけで決まる。
//   R = (εO赤·S + εH赤·(1 − S)) / (εO外·S + εH外·(1 − S))　→　S について解ける
// 吸光係数は学習用の表（教科書に載る値に近い、おおよその値）。本物の機器は光の散乱があるので、実験で決めた換算の曲線を使う。信号はここで合成した模型
// ← → 酸素飽和度の設定　↑↓ 雑音　M 体の動きを入れる（模型）　スペース 止める　S 画像を保存
// ============================================

// ★ 吸光係数の表 [L/(mmol·cm)]：hbO = 酸素のついたヘモグロビン、hb = ついていないヘモグロビン
const EXT13 = { red: { hbO: 0.08, hb: 0.81 }, ir: { hbO: 0.29, hb: 0.18 } };
const HB13 = 2.3;                        // 血液のヘモグロビン濃度 [mmol/L]（約 15 g/dL）
const DPULSE13 = 0.02;                   // ★ 拍でふえる動脈の厚み [cm]
const TISSUE13 = { red: 2.2, ir: 1.6 };  // 皮ふ・骨・静脈など、変わらない部分の吸収（−ln の値）
const FS13 = 100, HR13 = 66;             // 標本化周波数 [Hz]、心拍数 [/分]
let sat13 = 0.97, noise13 = 0.0003, motion13 = false, tNow13 = 0, paused13 = false;
let recR13 = null, recI13 = null, est13 = null;
const NREC13 = 12 * FS13;                // 12 秒ぶんの記録（くり返し使う）

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- 模型
function absorb(band, s) { return (EXT13[band].hbO * s + EXT13[band].hb * (1 - s)) * HB13; }   // 動脈血 1 cm あたりの吸収 [1/cm]
function ratioOf(s) { return absorb('red', s) / absorb('ir', s); }                               // 飽和度 → 比の比 R
function satFromRatio(r) {               // 比の比 R → 飽和度（上の式を S について解いたもの）
  let e = EXT13; return (e.red.hb - r * e.ir.hb) / ((e.red.hb - e.red.hbO) + r * (e.ir.hbO - e.ir.hb));
}
function pulseVol(ph) {                  // 1 拍の中での動脈のふくらみ（0〜1）。ph = 拍の中の位置 0〜1
  return ph < 0.18 ? Math.sin(Math.PI * ph / 0.36) ** 2 : Math.exp(-(ph - 0.18) / 0.3) * (1 + 0.15 * Math.exp(-(((ph - 0.45) / 0.06) ** 2)));
}
function makeLight(band, s, n, noiseSd, moving, seed) {   // 受光素子に届く光（I0 = 1）。雑音と体の動きは種つき
  rngPush(seed); let out = new Float64Array(n), per = 60 / HR13;
  for (let i = 0; i < n; i++) {
    let t = i / FS13, ph = (t % per) / per, d = DPULSE13 * pulseVol(ph);
    let mv = moving ? 0.03 * Math.sin(2 * Math.PI * 0.9 * t) + 0.02 * Math.sin(2 * Math.PI * 2.3 * t + 1) : 0;   // 動き：2 つの光を同じ割合でゆらす
    out[i] = Math.exp(-TISSUE13[band] - absorb(band, s) * d) * (1 + mv) * (1 + noiseSd * randn());
  }
  rngPop(); return out;
}
function estimate13(red, ir) {           // 記録から R を求める → 飽和度
  // (1) 法則どおり：ln(光) は「−吸収 × 動脈の厚み」なので、ln(赤) と ln(赤外) の変わる成分は比例する。その傾きが R（最小 2 乗法）
  let n = red.length, lr = new Float64Array(n), li = new Float64Array(n), mr = 0, mi = 0, sxy = 0, sxx = 0;
  for (let i = 0; i < n; i++) { lr[i] = Math.log(red[i]); li[i] = Math.log(ir[i]); mr += lr[i] / n; mi += li[i] / n; }
  for (let i = 0; i < n; i++) { sxy += (li[i] - mi) * (lr[i] - mr); sxx += (li[i] - mi) * (li[i] - mi); }
  let r1 = sxy / sxx;
  // (2) よく使う近似：5 点の移動平均でならしてから、拍ごとの（最大 − 最小）÷ 平均 = AC/DC を求め、その比をとる
  let per = Math.round(60 / HR13 * FS13), nb = Math.floor(n / per), sr = movAvg(red, 5), si = movAvg(ir, 5), acR = [], acI = [];
  for (let b = 0; b < nb; b++) {
    let mx = [0, 0], mn = [Infinity, Infinity], sm = [0, 0];
    for (let i = Math.max(5, b * per); i < (b + 1) * per; i++) { let v = [sr[i], si[i]]; for (let k = 0; k < 2; k++) { mx[k] = Math.max(mx[k], v[k]); mn[k] = Math.min(mn[k], v[k]); sm[k] += v[k] / per; } }
    acR.push((mx[0] - mn[0]) / (sm[0] * per / (per - (b === 0 ? 5 : 0)))); acI.push((mx[1] - mn[1]) / (sm[1] * per / (per - (b === 0 ? 5 : 0))));
  }
  let a1 = meanOf(acR), a2 = meanOf(acI), r2 = a1 / a2;
  return { r: r1, sat: satFromRatio(r1), rApprox: r2, satApprox: satFromRatio(r2), acdcRed: a1, acdcIr: a2 };
}
function rebuild13() {
  recR13 = makeLight('red', sat13, NREC13, noise13, motion13, 131); recI13 = makeLight('ir', sat13, NREC13, noise13, motion13, 132);
  est13 = estimate13(recR13, recI13);
}

function draw() {
  monitorBg();
  hudTitle('パルスオキシメータ：赤と赤外、2 色の光の「脈の大きさの比」から酸素飽和度を求める', '← → 酸素飽和度の設定　↑↓ 雑音　M 体の動きを入れる（模型）　スペース 止める／動かす　S 画像を保存');
  if (!paused13) tNow13 += Math.min(deltaTime, 50) / 1000;
  // ---- 左上：2 つの光の記録（平均を 1 として、変わる成分を見る）
  let mR = meanOf(recR13), mI = meanOf(recI13), span = motion13 ? 0.08 : 0.03;
  let ga = { x: 70, y: 150, w: 560, h: 150, x0: 0, x1: 5, y0: 1 - span, y1: 1 + span * 0.4 }, gb = { x: 70, y: 350, w: 560, h: 150, x0: 0, x1: 5, y0: 1 - span, y1: 1 + span * 0.4 };
  plotAxes(ga, '', '赤色光 660 nm：届いた光 ÷ 平均', [], [1 - span, 1]);
  drawStrip(ga, recR13.map((v) => v / mR), FS13, tNow13, REDC, 2);
  plotAxes(gb, '時間（5 秒ぶんが流れる）', '赤外光 940 nm：届いた光 ÷ 平均', [], [1 - span, 1]);
  drawStrip(gb, recI13.map((v) => v / mI), FS13, tNow13, VIOC, 2);
  note('AC/DC = ' + fmtN(est13.acdcRed * 100, 2) + ' %', ga.x + ga.w - 130, ga.y + 20, REDC, 14);
  note('AC/DC = ' + fmtN(est13.acdcIr * 100, 2) + ' %', gb.x + gb.w - 130, gb.y + 20, VIOC, 14);
  note('拍で動脈がふくらむ → 光が通る血液がふえる → 届く光がへる', 70, 560, INK, 13);
  note('DC（平均）は赤 ' + fmtN(mR, 3) + '、赤外 ' + fmtN(mI, 3) + '（出した光を 1 として）', 70, 580, DIMC, 13);
  // ---- 左下：吸光係数の表
  let x0 = 70, y0 = 624;
  panelBox(x0, y0 - 22, 560, 138);
  note('吸光係数の表 [L/(mmol·cm)]（学習用）', x0 + 14, y0, DIMC, 13);
  noteR('赤 660 nm', x0 + 360, y0 + 24, REDC, 13); noteR('赤外 940 nm', x0 + 500, y0 + 24, VIOC, 13);
  note('酸素がついている（HbO2）', x0 + 14, y0 + 48, INK, 14); noteR(fmtN(EXT13.red.hbO, 2), x0 + 360, y0 + 48, INK, 15); noteR(fmtN(EXT13.ir.hbO, 2), x0 + 500, y0 + 48, INK, 15);
  note('酸素がついていない（Hb）', x0 + 14, y0 + 72, INK, 14); noteR(fmtN(EXT13.red.hb, 2), x0 + 360, y0 + 72, INK, 15); noteR(fmtN(EXT13.ir.hb, 2), x0 + 500, y0 + 72, INK, 15);
  note('酸素がへると、赤い光がよく吸われる（血が暗い色に見える）', x0 + 14, y0 + 100, AMBC, 12);
  // ---- 右上：R と飽和度の関係
  let gc = { x: 720, y: 150, w: 500, h: 300, x0: 0.3, x1: 3.5, y0: 0, y1: 100 };
  plotAxes(gc, '比の比 R =（赤の AC/DC）÷（赤外の AC/DC）', '酸素飽和度 [%]', [0.5, 1, 1.5, 2, 2.5, 3, 3.5], [0, 25, 50, 75, 100]);
  drawFn(gc, (r) => 100 * satFromRatio(r), CYANC, 2.5, 200);
  let xr = gX(gc, est13.r), ys = gY(gc, 100 * est13.sat);
  stroke(...DIMC); strokeWeight(1); line(xr, gc.y + gc.h, xr, ys); line(gc.x, ys, xr, ys);
  noStroke(); fill(...INK); circle(xr, ys, 11);
  stroke(...AMBC); strokeWeight(1); let ya = gY(gc, 100 * sat13); line(gc.x, ya, gc.x + 14, ya); note('設定', gc.x + 44, ya + 16, AMBC, 12);
  note('R = 1 のとき ' + fmtN(100 * satFromRatio(1), 0) + ' %（この表での値）', gc.x + 190, gc.y + 30, DIMC, 13);
  // ---- 右下：数値
  let px0 = 720, py = 530;
  panelBox(px0, py - 24, 500, 190);
  note('設定した酸素飽和度', px0 + 16, py + 2, DIMC, 13); note(fmtN(sat13 * 100, 0) + ' %', px0 + 16, py + 36, AMBC, 28);
  note('光から求めた値（模型）', px0 + 190, py + 2, DIMC, 13); note(fmtN(est13.sat * 100, 1) + ' %', px0 + 190, py + 36, CYANC, 28);
  note('R = ' + fmtN(est13.r, 3), px0 + 370, py + 34, INK, 20);
  note('AC/DC の比（近似）で計算すると：R = ' + fmtN(est13.rApprox, 3) + ' → ' + fmtN(est13.satApprox * 100, 1) + ' %', px0 + 16, py + 76, DIMC, 13);
  note('雑音 ' + fmtN(noise13 * 100, 2) + ' %（光の強さに対して）　体の動き：' + (motion13 ? 'あり（模型）' : 'なし'), px0 + 16, py + 102, motion13 ? REDC : DIMC, 13);
  note(motion13 ? '動きは 2 色を同じ割合でゆらす → R が 1 に近づき、値がずれる' : '12 秒の記録で、ln(赤) と ln(赤外) の変わる成分の傾きから R を求める', px0 + 16, py + 128, motion13 ? REDC : DIMC, 13);
  note('学習用の模型・医療用ではありません', px0 + 16, py + 154, DIMC, 12);
  toyNote(); drawSelfTest();
}

function keyPressed() {
  if (key === LEFT_ARROW) sat13 = clampv(+(sat13 - 0.01).toFixed(2), 0.6, 1);
  if (key === RIGHT_ARROW) sat13 = clampv(+(sat13 + 0.01).toFixed(2), 0.6, 1);
  if (key === UP_ARROW) noise13 = clampv(+(noise13 + 0.0003).toFixed(4), 0, 0.006);
  if (key === DOWN_ARROW) noise13 = clampv(+(noise13 - 0.0003).toFixed(4), 0, 0.006);
  if (key === 'm' || key === 'M') motion13 = !motion13;
  if (key === ' ') paused13 = !paused13;
  if (key === 's' || key === 'S') { saveCanvas('pulse_oximeter', 'png'); return false; }
  rebuild13();
  return false;
}

// やってみよう
// 1. ← で設定を 97 % から 80 % に下げよう。赤と赤外の AC/DC は、どちらがどう変わる？ R は？
// 2. ↑ で雑音をふやすと、求めた値はどれくらいずれる？ 脈の成分（AC/DC）が 1 % ほどしかないことと関係づけよう
// 3. M で体の動きを入れよう。求めた値はどちらへずれる？ R = 1 のときの値とくらべよう
// 4. ★ TISSUE13 の赤を 2.2 から 3.5（厚い指）にすると、DC と求めた値はどうなる？ なぜ「比の比」を使うのだろう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okInv = true; for (let s = 0.5; s <= 1.0001; s += 0.05) if (!near(satFromRatio(ratioOf(s)), s, 1e-12)) okInv = false;
  check('飽和度 → R → 飽和度 でもとに戻る（50〜100 %、ずれ < 1e-12）', okInv);
  check('R = 1 のときの飽和度 = (0.81 − 0.18)/((0.81 − 0.08) + (0.29 − 0.18)) = 0.75（手計算）', near(satFromRatio(1), 0.75, 1e-12));
  let dec = true; for (let s = 0.5; s < 1; s += 0.02) if (!(ratioOf(s + 0.02) < ratioOf(s))) dec = false;
  check('酸素がふえるほど R は小さくなる（50〜100 % で単調）', dec && ratioOf(1) < 0.3 && ratioOf(0.5) > 1.5);
  let okS = true, okA = true, worstA = 0;
  for (let s of [0.7, 0.85, 0.95, 1.0]) {
    let e = estimate13(makeLight('red', s, 1200, 0, false, 1), makeLight('ir', s, 1200, 0, false, 2));
    if (!near(e.sat, s, 1e-6)) okS = false;
    worstA = Math.max(worstA, Math.abs(e.satApprox - s)); if (!near(e.satApprox, s, 0.01)) okA = false;
  }
  check('合成した赤・赤外の光から求めた飽和度 = 設定（70・85・95・100 %、雑音なしでずれ < 1e-6）', okS);
  check('近似の式（AC/DC の比）でも 1 % 以内（最大のずれ ' + (worstA * 100).toFixed(2) + ' %）', okA && worstA > 0);
  let thick = Object.assign({}, TISSUE13), keep = TISSUE13.red; TISSUE13.red = 3.5;
  let e2 = estimate13(makeLight('red', 0.9, 1200, 0, false, 1), makeLight('ir', 0.9, 1200, 0, false, 2)), dc2 = meanOf(makeLight('red', 0.9, 600, 0, false, 1)); TISSUE13.red = keep;
  let dc1 = meanOf(makeLight('red', 0.9, 600, 0, false, 1));
  check('指を厚くすると届く光（DC）はへるが、求めた飽和度は変わらない（比の比の利点）', dc2 < 0.5 * dc1 && near(e2.sat, 0.9, 1e-6) && TISSUE13.red === thick.red);
  let en = estimate13(makeLight('red', 0.97, 1200, 0.0003, false, 131), makeLight('ir', 0.97, 1200, 0.0003, false, 132));
  let em = estimate13(makeLight('red', 0.97, 1200, 0, true, 131), makeLight('ir', 0.97, 1200, 0, true, 132));
  check('はじめの雑音（0.03 %）では 1.5 % 以内。体の動き（模型）を入れると R は 1 に近づく', near(en.sat, 0.97, 0.015) && Math.abs(em.r - 1) < Math.abs(ratioOf(0.97) - 1) && em.sat < 0.95);
  let h1 = valHash(makeLight('red', 0.97, 300, 0.001, false, 5)), h2 = valHash(makeLight('red', 0.97, 300, 0.001, false, 5)), h3 = valHash(makeLight('red', 0.97, 300, 0.001, false, 6));
  check('同じ種なら同じ記録、ちがう種ならちがう記録', h1 === h2 && h1 !== h3);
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
// ---- 信号処理の道具：2 次の IIR フィルタ（RBJ の式）、移動平均、FFT（基数 2）
function biquadCoef(kind, f0, fs, q) {  // kind = 'lp' | 'hp' | 'bp' | 'notch'
  let w0 = 2 * Math.PI * f0 / fs, cs = Math.cos(w0), al = Math.sin(w0) / (2 * (q || Math.SQRT1_2)), b0, b1, b2;
  if (kind === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; }
  else if (kind === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; }
  else if (kind === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1; b1 = -2 * cs; b2 = 1; }
  let a0 = 1 + al;
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: -2 * cs / a0, a2: (1 - al) / a0 };
}
function biquadRun(c, x) {             // y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
  let y = new Float64Array(x.length), x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { let v = c.b0 * x[i] + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
function biquadGain(c, f, fs) {        // 周波数 f での |H|
  let w = 2 * Math.PI * f / fs, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = c.b0 + c.b1 * c1 + c.b2 * c2, ni = -(c.b1 * s1 + c.b2 * s2), dr = 1 + c.a1 * c1 + c.a2 * c2, di = -(c.a1 * s1 + c.a2 * s2);
  return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
}
function movAvg(x, m) {                // 後ろ m 点の平均（最初は 0 が入っているとして）
  let y = new Float64Array(x.length), s = 0;
  for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= m) s -= x[i - m]; y[i] = s / m; }
  return y;
}
function fftRadix2(re, im) {           // その場で書きかえる FFT。長さは 2 のべき
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = -2 * Math.PI / len;
    for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
      let wr = Math.cos(ang * k), wi = Math.sin(ang * k), a = i + k, b = a + len / 2;
      let xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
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
