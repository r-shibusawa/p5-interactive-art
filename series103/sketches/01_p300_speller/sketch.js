// ============================================
// 01 P300 スペラー ─ 文字の表の行と列が、でたらめな順に 1 本ずつ光る。ねらった文字をふくむ行・列が光ったときだけ、約 300 ms あとに
// 小さな山（P300 の模型）が出る。12 本（6 行 + 6 列）を 1 周として何周もくり返し、点数を足して、いちばん大きい行と列の交点を選ぶ。
// くり返すほど正答率は上がるが、1 文字に時間がかかる。P300 が「信号として」どう見えるかは series99 の 06 へ
// 配慮：画面の行・列は本当の速さでは光らせない（1.2 秒に 1 本、うすく・なめらかに明るくなるだけ。計算の中の順番は下の図に出す）
// 文字をクリック ねらう文字　↑↓ くり返しの回数　← → 早送り　A 自動で打つ　C 消す　R 最初から　S 画像を保存
// ============================================

const TABLE1 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';   // 6 × 6 の表
const SOA1 = 44;                         // 光と光の間隔 [点]（44 点 = 176 ms。12 本で 1 周 約 2.1 秒）
const P3_UV1 = 7;                      // ★ P300 の模型の高さ [µV]
const BG_A1 = 6, BG_P1 = 7;              // 背景の脳波：α の量と 1/f ノイズの量 [µV]
const NEP1 = 200, MAXREP1 = 12;          // 切り出す長さ（200 点 = 800 ms）、くり返しの上限
const AUTO1 = 'BRAIN2ART';               // ★ 自動で打つ言葉（表にある文字だけ）
let want1 = 1, reps1 = 5, speed1 = 4, auto1 = true, autoPos1 = 0, run1 = null, acc1 = 0, typed1 = '', nOk1 = 0, nAll1 = 0, lastMsg1 = '', accCurve1 = [], tpl1 = null, snap1 = null, bar1 = new Array(12).fill(0);

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); accCurve1 = accuracyByRep1(11, P3_UV1, 60); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { seedRng(1031); reps1 = 5; speed1 = 4; auto1 = true; clearText1(); }
function clearText1() { typed1 = ''; nOk1 = nAll1 = 0; autoPos1 = 0; lastMsg1 = ''; snap1 = null; if (auto1) want1 = TABLE1.indexOf(AUTO1[0]); run1 = letterNew1(want1); }
// ---- 模型：背景の脳波は止めずに作りつづけ、ねらった行・列が光るたびに、300 ms あとの山を足す（山どうしは重なってもよい）
function p3Shape1(i) { let ms = (i * 1000) / FS; return Math.exp(-0.5 * ((ms - 300) / 50) ** 2); }
function template1() { let o = new Float64Array(NEP1); for (let i = 0; i < NEP1; i++) o[i] = p3Shape1(i); let m = meanOf(o); for (let i = 0; i < NEP1; i++) o[i] -= m; return o; }   // 平均 0 にした山の形
function shuffle12() { let a = []; for (let i = 0; i < 12; i++) a.push(i); for (let i = 11; i > 0; i--) { let j = rndInt(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function letterNew1(want) {              // 1 文字ぶんの記録の入れもの。線の番号 0〜5 = 行、6〜11 = 列
  let r = { want, al: rhythmNew(10, 6), pk: pinkNew(), t: 0, sig: [], order: [], done: 0, sum: new Array(12).fill(0), avg: [new Float64Array(NEP1), new Float64Array(NEP1)], cnt: [0, 0] };
  for (let i = 0; i < 300; i++) { rhythmStep(r.al); pinkStep(r.pk); }
  return r;
}
function isHit1(r, ln) { return ln < 6 ? ln === Math.floor(r.want / 6) : ln - 6 === r.want % 6; }
function letterStep1(r, amp) {           // 1 点進める。12 本ごとに新しい順番をくじ引きする。800 ms たまった光から点数を足す
  if (r.t % (SOA1 * 12) === 0) r.order.push(...shuffle12());
  let v = BG_A1 * rhythmStep(r.al) + BG_P1 * pinkStep(r.pk), f = Math.floor(r.t / SOA1);
  for (let k = Math.max(0, f - 4); k <= f; k++) if (isHit1(r, r.order[k])) v += amp * p3Shape1(r.t - k * SOA1);
  r.sig.push(v); r.t++;
  while (r.done < r.order.length && r.t >= r.done * SOA1 + NEP1) {
    let s0 = r.done * SOA1, ln = r.order[r.done], h = isHit1(r, ln) ? 1 : 0, sc = 0, m = 0;
    for (let i = 0; i < NEP1; i++) m += r.sig[s0 + i] / NEP1;
    for (let i = 0; i < NEP1; i++) { sc += tpl1[i] * r.sig[s0 + i]; r.avg[h][i] += r.sig[s0 + i] - m; }
    r.sum[ln] += sc; r.cnt[h]++; r.done++;
  }
}
function choose1(sum) {                  // 36 個のマスの点数 = 行の点 + 列の点。いちばん大きいマス
  let b = 0, bs = -Infinity; for (let c = 0; c < 36; c++) { let s = sum[Math.floor(c / 6)] + sum[6 + (c % 6)]; if (s > bs) { bs = s; b = c; } } return b;
}
function accuracyByRep1(seed, amp, nLetter) {   // 種つきで nLetter 文字を打ち、1 周・2 周・… で決めたときの正答率
  if (!tpl1) tpl1 = template1(); rngPush(seed); let ok = new Array(MAXREP1).fill(0);
  for (let k = 0; k < nLetter; k++) { let r = letterNew1(rndInt(36)); for (let q = 1; q <= MAXREP1; q++) { while (r.done < 12 * q) letterStep1(r, amp); if (choose1(r.sum) === r.want) ok[q - 1]++; } }
  rngPop(); return ok.map((v) => v / nLetter);
}
function letterSec1(rep) { return ((rep * 12 - 1) * SOA1 + NEP1) / FS; }   // rep 周で 1 文字を決めるのにかかる時間 [秒]

function draw() {
  dawnBg();
  hudTitle('P300 スペラー：行と列を光らせて、ねらった文字を当てる（模型）', '文字をクリック ねらう文字　↑↓ くり返し（' + reps1 + ' 周）　← → 早送り（× ' + speed1 + '）　A 自動で打つ（' + (auto1 ? '入' : '切') + '）　C 消す　R 最初から　S 画像を保存');
  acc1 += (FS * speed1 * Math.min(deltaTime, 50)) / 1000;
  while (acc1 >= 1) {
    acc1 -= 1; if (run1.t < ((reps1 * 12 - 1) * SOA1 + NEP1)) letterStep1(run1, P3_UV1);
    if (run1.done >= reps1 * 12) {       // 決まった回数がたまったら 1 文字を決める
      let got = choose1(run1.sum), ok = got === run1.want; typed1 = (typed1 + TABLE1[got]).slice(-24); nAll1++; if (ok) nOk1++; lastMsg1 = 'ねらい ' + TABLE1[run1.want] + ' → 判定 ' + TABLE1[got] + (ok ? '（正解）' : '（まちがい）');
      if (auto1) { autoPos1 = (autoPos1 + 1) % AUTO1.length; want1 = TABLE1.indexOf(AUTO1[autoPos1]); }
      run1 = letterNew1(want1);
    }
  }
  // ---- 左：文字の表。明るくなる行・列は「絵」で、1.2 秒に 1 本・うすく
  let sz = 58, x0 = 90, y0 = 130, q = millis() / 1200, line0 = [3, 8, 0, 10, 5, 7, 1, 11, 4, 6, 2, 9][Math.floor(q) % 12], glow = Math.sin(Math.PI * (q % 1)) ** 2, best = choose1(run1.sum);
  for (let c = 0; c < 36; c++) {
    let r = Math.floor(c / 6), k = c % 6, x = x0 + k * sz, y = y0 + r * sz, on = line0 < 6 ? r === line0 : k === line0 - 6, e = on ? glow : 0;
    stroke(...(c === run1.want ? MAGE : LINEC)); strokeWeight(c === run1.want ? 3 : 1); fill(20 + 16 * e, 30 + 20 * e, 46 + 22 * e); rect(x + 2, y + 2, sz - 4, sz - 4, 6);
    noStroke(); fill(...(c === run1.want ? MAGE : INK)); textSize(24); textAlign(CENTER, CENTER); text(TABLE1[c], x + sz / 2, y + sz / 2);
    if (c === best && run1.done >= 12) { fill(...MINT); circle(x + sz - 11, y + 11, 8); }
  }
  let mx = Math.max(...run1.sum), mn = Math.min(...run1.sum), nz = (i) => (bar1[i] += 0.08 * ((mx > mn ? (run1.sum[i] - mn) / (mx - mn) : 0) - bar1[i]));   // 棒はなめらかに動かす
  for (let i = 0; i < 6; i++) { hbar(x0 + 6 * sz + 8, y0 + i * sz + 22, 60, 14, nz(i), SKYC); noStroke(); fill(...LINEC); rect(x0 + i * sz + 22, y0 + 6 * sz + 8, 14, 44, 3); fill(...SKYC); let hh = 44 * nz(6 + i); rect(x0 + i * sz + 22, y0 + 6 * sz + 52 - hh, 14, hh, 3); }
  textAlign(LEFT, BASELINE);
  note('マゼンタ：ねらう文字　緑の点：いまの 1 位　青い棒：行と列の点数', x0, 560, DIMC, 13);
  note('画面は本当の速さでは光らせていません（1.2 秒に 1 本、うすく）。本当の順番は右下の図', x0, 580, DIMC, 12);
  note('打った文字', x0, 622, DIMC, 13); note(typed1 || '―', x0 + 80, 626, MINT, 26);
  note(lastMsg1 || '1 文字めを計測中…', x0, 658, INK, 14);
  note('成績 ' + nOk1 + ' / ' + nAll1 + (nAll1 ? '（' + fmtN((100 * nOk1) / nAll1, 0) + ' %）' : '') + '　でたらめなら 1/36 = 2.8 %', x0, 682, INK, 14);
  let pA = accCurve1[reps1 - 1], secL = letterSec1(reps1);
  note('1 文字 ' + fmtN(secL, 1) + ' 秒 × 正答率 ' + fmtN(100 * pA, 0) + ' % → ' + fmtN(itrPerMin(36, pA, secL), 1) + ' ビット/分', x0, 710, MINT, 16);
  // 右の図は、等倍ならそのまま、早送りのときは 2.5 秒に 1 回だけ描きかえる（ちらつかせないため）
  let span = SOA1 * 12, cyc = Math.floor(run1.t / span) - (speed1 > 1 ? 1 : 0), late = !snap1 || millis() - snap1.ms > 2500;
  if (speed1 === 1 || (late && cyc >= 0)) { let c = Math.min(reps1 - 1, Math.max(0, cyc)); snap1 = { ms: millis(), c, want: run1.want, t: run1.t, order: run1.order.slice(12 * c, 12 * c + 12), sig: run1.sig.slice(c * span, (c + 1) * span), avg: run1.avg.map((a, h) => Array.from(a, (v) => v / Math.max(1, run1.cnt[h]))), cnt: run1.cnt.slice() }; }
  let sn = snap1 || { c: 0, want: run1.want, t: 0, order: [], sig: [], avg: [[], []], cnt: [0, 0] };
  // ---- 右上：平均した波形
  let g = { x: 640, y: 135, w: 260, h: 190, x0: 0, x1: 800, y0: -12, y1: 12 };
  plotAxes(g, '光ってからの時間 [ms]', '平均した波形 [µV]', [0, 300, 800], [-12, 0, 12]);
  let xs = []; for (let i = 0; i < NEP1; i++) xs.push((i * 1000) / FS);
  for (let h = 0; h < 2; h++) if (sn.cnt[h]) drawCurve(g, sn.avg[h], h ? MAGE : DIMC, h ? 2.5 : 1.5, xs);
  note('マゼンタ：ねらいの行・列（' + sn.cnt[1] + ' 回）　灰：ほか（' + sn.cnt[0] + ' 回）', 640, 378, DIMC, 12);
  // ---- 右上 2：くり返しと正答率・速さ
  let rpm = accCurve1.map((p, i) => itrPerMin(36, p, letterSec1(i + 1))), top = Math.max(1, ...rpm) * 1.15, g2 = { x: 980, y: 135, w: Math.max(180, width - 1030), h: 190, x0: 0, x1: MAXREP1, y0: 0, y1: 1 }, rs = rpm.map((v, i) => i + 1);
  plotAxes(g2, 'くり返しの回数', '正答率（青）とビット/分（緑）', [0, 3, 6, 9, 12], [0, 0.5, 1]);
  drawCurve(g2, accCurve1, SKYC, 2.5, rs); drawCurve(g2, rpm.map((v) => v / top), MINT, 2.5, rs);
  stroke(...AMBR); strokeWeight(1); line(gX(g2, reps1), g2.y, gX(g2, reps1), g2.y + g2.h);
  note('60 文字の試し打ち（種つき）。緑の上端 = ' + fmtN(top, 0) + ' ビット/分', 960, 378, DIMC, 12);
  // ---- 右下：計算の中の光の順番と脳波
  let px = 640, pw = width - 690, py = 430;
  note('計算の中の光の順番（1 周 = 12 本、' + fmtN(span / FS, 1) + ' 秒ぶん）：' + (sn.c + 1) + ' 周め' + (speed1 > 1 ? '　早送り中は 2.5 秒ごとに描きかえ' : ''), px, py - 12, INK, 14);
  panelBox(px, py, pw, 132);
  for (let j = 0; j < sn.order.length; j++) { if ((sn.c * 12 + j) * SOA1 > sn.t) break; let ln = sn.order[j], h = isHit1(sn, ln); noStroke(); fill(...(h ? MAGE : SKYC)); rect(px + (j / 12) * pw + 2, py + 4 + ln * 10.4, pw / 12 - 4, 8, 2); }
  note('行', px - 22, py + 34, DIMC, 12); note('列', px - 22, py + 98, DIMC, 12);
  let seg = sn.sig.slice(); while (seg.length < span) seg.push(NaN);
  traceRow(seg, px, 630, pw, 0.6, INK, 1.2); scaleBar(px + 6, 700, 20, 0.6, 0.2, (pw / span) * FS);
  note('背景の脳波（約 ' + fmtN(Math.hypot(BG_A1, BG_P1), 0) + ' µV）の中に、' + P3_UV1 + ' µV の山がかくれている。1 回では見えない', px + 90, 700, DIMC, 13);
  note('順番は毎周くじ引き：次にどれが光るか予測できないほうが、ねらいの光は「めずらしい出来事」になる', px, 736, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let k = Math.floor((mouseX - 90) / 58), r = Math.floor((mouseY - 130) / 58);
  if (k >= 0 && k < 6 && r >= 0 && r < 6) { auto1 = false; want1 = r * 6 + k; run1 = letterNew1(want1); }
}
function keyPressed() {
  if (key === UP_ARROW) { reps1 = Math.min(MAXREP1, reps1 + 1); clearText1(); }
  if (key === DOWN_ARROW) { reps1 = Math.max(1, reps1 - 1); clearText1(); }
  if (key === RIGHT_ARROW) speed1 = Math.min(8, speed1 * 2);
  if (key === LEFT_ARROW) speed1 = Math.max(1, speed1 / 2);
  if (key === 'a' || key === 'A') { auto1 = !auto1; clearText1(); }
  if (key === 'c' || key === 'C') clearText1();
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('p300_speller', 'png');
  return false;
}

// やってみよう
// 1. ↓ でくり返しを 1 周にすると、打った文字はどれくらい合っている？ ↑ で 10 周にすると？
// 2. 右上のグラフで、正答率がいちばん高い回数と、ビット/分がいちばん高い回数をくらべよう
// 3. まちがえた文字は、表のどこにある？ ねらいと同じ行や列に多くないか、見てみよう
// 4. ★ P3_UV1（山の高さ）を 2 にすると、何周いる？ ★ AUTO1 を自分の名前（ローマ字）に変えてみよう

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = []; tpl1 = template1();
  let a = accuracyByRep1(21, P3_UV1, 40);
  check('10 周の正答率（' + fmtN(100 * a[9], 0) + ' %）は 1 周（' + fmtN(100 * a[0], 0) + ' %）より 30 % 以上高い', a[9] > a[0] + 0.3 && a[9] >= 0.8);
  let z = accuracyByRep1(22, 0, 40);
  check('山がない（0 µV）なら、10 周しても当たらない（' + fmtN(100 * z[9], 0) + ' % < 20 %）', z[9] < 0.2);
  rngPush(23); let r = letterNew1(14); while (r.done < 24) letterStep1(r, P3_UV1); rngPop();
  let cell = choose1(r.sum), rr = argMax(r.sum.slice(0, 6)), cc = argMax(r.sum.slice(6));
  check('選ばれるマスは「行の点 + 列の点」が最大のマス = いちばんの行といちばんの列の交点', cell === rr * 6 + cc && r.sum.some((v) => v !== 0));
  let perm = [0, 1].every((k) => r.order.slice(12 * k, 12 * k + 12).slice().sort((x, y) => x - y).every((v, i) => v === i));
  check('1 周ごとに、6 行と 6 列がちょうど 1 回ずつ光る', perm && r.order.length >= 24);
  check('どの文字も、光るのは 12 本のうち 2 本（行と列）だけ', Array.from(TABLE1).every((q, w) => { let c = 0; for (let l = 0; l < 12; l++) if (isHit1({ want: w }, l)) c++; return c === 2; }) && TABLE1.length === 36 && new Set(TABLE1).size === 36);
  check('点数の型（テンプレート）の平均は 0：一定のずれ（基線）には反応しない', near(sumOf(tpl1), 0, 1e-9) && vecDot(tpl1, tpl1) > 1);
  check('自動で打つ言葉は、すべて表にある文字', AUTO1.length > 0 && Array.from(AUTO1).every((c) => TABLE1.includes(c)));
  let mk = (s) => { rngPush(s); let q = letterNew1(3); while (q.done < 6) letterStep1(q, P3_UV1); rngPop(); return intHash([q.sig, q.order]); };
  check('同じ種なら同じ記録（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(5) === mk(5) && mk(5) !== mk(6));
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
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。標本化周波数は、書かなければ FS = 250 Hz
const FS = 250;                        // 脳波計の標本化周波数 [Hz]（1 秒に 250 点）
function bqMake(type, f0, q, fs) {       // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過／'notch' f0 だけ消す
  let w0 = (2 * Math.PI * f0) / (fs || FS), c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'lp') { b1 = 1 - c; b0 = b2 = (1 - c) / 2; }
  else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; }
  else { b0 = 1; b1 = -2 * c; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
}
function bqStep(f, x) {                // 1 点入れて 1 点出す：y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
  let y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
  f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y; return y;
}
function bqReset(f) { f.x1 = f.x2 = f.y1 = f.y2 = 0; }
function bqRun(f, arr) { bqReset(f); let o = new Float64Array(arr.length); for (let i = 0; i < arr.length; i++) o[i] = bqStep(f, arr[i]); bqReset(f); return o; }
function bqGain(f, freq, fs) {           // 周波数 freq [Hz] での利得 |H|
  let w = (2 * Math.PI * freq) / (fs || FS), c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = f.b0 + f.b1 * c1 + f.b2 * c2, ni = -(f.b1 * s1 + f.b2 * s2), dr = 1 + f.a1 * c1 + f.a2 * c2, di = -(f.a1 * s1 + f.a2 * s2);
  return Math.hypot(nr, ni) / Math.hypot(dr, di);
}
function bqNoiseGain(f) {              // 白色ノイズ（RMS 1）を通したときの出力の RMS = √(Σ h[n]²)（h はインパルス応答）
  let g = { b0: f.b0, b1: f.b1, b2: f.b2, a1: f.a1, a2: f.a2, x1: 0, x2: 0, y1: 0, y2: 0 }, s = 0;
  for (let n = 0; n < 6000; n++) { let h = bqStep(g, n === 0 ? 1 : 0); s += h * h; }
  return Math.sqrt(s);
}
// ---- 合成の脳波：リズム = 白色ノイズを共振するバイカッド（帯域通過）に通したもの。背景 = 1/f に近いノイズ
// （本物の記録は使わない。振幅の単位は µV）
function rhythmNew(f0, q) { let f = bqMake('bp', f0, q); return { f, g: 1 / bqNoiseGain(f) }; }
function rhythmStep(r) { return bqStep(r.f, randn()) * r.g; }        // RMS がほぼ 1 のリズムを 1 点
let pinkGain = 0;
function pinkNew() {                   // 1/f に近いノイズ（1 次の低域通過 3 つの和）+ 0.5 Hz の高域通過（アンプの時定数のかわり）
  let p = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 };
  if (!pinkGain) {                       // 雑音利得は 1 回だけ計算して使いまわす
    let q = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 }, s = 0;
    for (let n = 0; n < 20000; n++) { let h = pinkRaw(q, n === 0 ? 1 : 0); s += h * h; }
    pinkGain = 1 / Math.sqrt(s);
  }
  p.g = pinkGain; return p;
}
function pinkRaw(p, w) {
  p.s0 = 0.99765 * p.s0 + w * 0.099046; p.s1 = 0.963 * p.s1 + w * 0.2965164; p.s2 = 0.57 * p.s2 + w * 1.0526913;
  return bqStep(p.hp, p.s0 + p.s1 + p.s2 + w * 0.1848);
}
function pinkStep(p) { return pinkRaw(p, randn()) * p.g; }           // RMS がほぼ 1
// ---- 小さな線形代数（行列は「行の配列」）
function matMul(a, b) { let n = a.length, m = b[0].length, k = b.length, o = []; for (let i = 0; i < n; i++) { let r = new Array(m).fill(0); for (let t = 0; t < k; t++) { let v = a[i][t]; if (v !== 0) for (let j = 0; j < m; j++) r[j] += v * b[t][j]; } o.push(r); } return o; }
function matT(a) { let o = []; for (let j = 0; j < a[0].length; j++) { let r = []; for (let i = 0; i < a.length; i++) r.push(a[i][j]); o.push(r); } return o; }
function matVec(a, x) { let o = []; for (let i = 0; i < a.length; i++) { let s = 0; for (let j = 0; j < x.length; j++) s += a[i][j] * x[j]; o.push(s); } return o; }
function vecDot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function vecNorm(a) { return Math.sqrt(vecDot(a, a)); }
function solveLin(a0, b0) {            // a·x = b を解く（ガウスの消去法、部分ピボット選択）。解けないときは null
  let n = a0.length, a = a0.map((r, i) => r.concat([b0[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (!(Math.abs(a[p][c]) > 1e-300)) return null;
    let t = a[c]; a[c] = a[p]; a[p] = t;
    for (let r = c + 1; r < n; r++) { let f = a[r][c] / a[c][c]; if (f !== 0) for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k]; }
  }
  let x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = a[r][n]; for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k]; x[r] = s / a[r][r]; }
  return x;
}
function symEig(a0) {                  // 対称行列の固有値と固有ベクトル（ヤコビ法）。vec[k] が k 番目の固有ベクトル、固有値は大きい順
  let n = a0.length, a = a0.map((r) => r.slice()), v = []; for (let i = 0; i < n; i++) { v.push(new Array(n).fill(0)); v[i][i] = 1; }
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-26) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let idx = []; for (let i = 0; i < n; i++) idx.push(i);
  idx.sort((i, j) => a[j][j] - a[i][i]);
  return { val: idx.map((i) => a[i][i]), vec: idx.map((i) => v.map((r) => r[i])) };
}
function matInv(a) {                    // 逆行列（1 列ずつ連立方程式を解く）
  let n = a.length, cols = []; for (let j = 0; j < n; j++) { let e = new Array(n).fill(0); e[j] = 1; cols.push(solveLin(a, e) || new Array(n).fill(0)); }
  return matT(cols);
}
function matAdd(a, b, s) { return a.map((r, i) => r.map((v, j) => v + (s === undefined ? 1 : s) * b[i][j])); }   // a + s·b
// ---- 情報転送率（ウォルポーの式）：N 個から 1 つを選ぶとき、正答率 P の 1 回の選択が運ぶ情報 [ビット]
// B = log2 N + P·log2 P + (1 − P)·log2((1 − P)/(N − 1))　（どの選択肢も同じ確率で選ばれ、まちがいも残りに均等、という仮定）
function itrBits(n, p) {
  if (!(n >= 2) || !(p > 1 / n)) return 0;                 // でたらめ（P = 1/N）以下は 0 とみなす（式そのものは、P が 1/N より下がるとまた増える）
  if (p >= 1) return Math.log2(n);                         // 0·log 0 = 0 とみなす
  return Math.log2(n) + p * Math.log2(p) + (1 - p) * Math.log2((1 - p) / (n - 1));
}
function itrPerMin(n, p, sec) { return sec > 0 ? (itrBits(n, p) * 60) / sec : 0; }   // 1 回に sec 秒かかるときの [ビット/分]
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
