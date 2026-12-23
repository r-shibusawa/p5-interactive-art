// ============================================
// 04 帯域パワー ─ 脳波を短い区間（ここでは 512 点 = 約 2 秒）に切り、区間ごとに「どの速さのゆれがどれだけ強いか」を数字にする。
// 区間にハン窓をかけて FFT → パワースペクトル → δ・θ・α・β・γ の帯域の中を足す。これが帯域パワー [µV²]。
// 0〜125 Hz のすべての周波数の点を、5 つの帯域と「その他」（0.5 Hz 未満と 45 Hz 以上）のどれか 1 つに入れるので、合計 = 全体のパワー。
// 合成の脳波は、リズムの量がゆっくり変わるようにしてある。フィルタやスペクトルそのものの話はシリーズ 96（生体信号をはかる）へ
// 1〜5 リズムを選ぶ　↑↓ 選んだリズムの量　P 棒グラフを「パワー／割合」に切りかえ　スペース 止める　R 最初から　S 画像を保存
// ============================================

const NWIN4 = 512;                       // ★ 1 区間の長さ（2 のべき。512 点 = 2.048 秒 → 周波数の刻み 約 0.49 Hz）
const BASE4 = [14, 9, 22, 8, 3];         // ★ リズムの量のまん中の値 [µV]：δ θ α β γ
const SLOW4 = [47, 31, 23, 37, 29];      // ★ 量がゆっくり変わる周期 [秒]
const BG4 = 6;                           // 背景ノイズ [µV]
const NHIST4 = 30;                       // 棒グラフに並べる区間の数
const NAMES4 = ['δ', 'θ', 'α', 'β', 'γ', '他'];
function col4(b) { return b < 5 ? BAND_COL[b] : [110, 114, 150]; }   // 帯域の色（その他は灰色）
let gens4 = [], pink4 = null, buf4 = null, fill4 = 0, tSamp4 = 0, phase4 = [], gain4 = [1, 1, 1, 1, 1];
let hist4 = [], sel4 = 2, showRel4 = false, running4 = true, acc4 = 0, long4 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() {
  seedRng(404); gens4 = []; phase4 = []; gain4 = [1, 1, 1, 1, 1];
  for (let b = 0; b < 5; b++) { gens4.push(bandRhythm(b)); phase4.push(rndRange(0, 2 * Math.PI)); }
  pink4 = pinkNew(); buf4 = new Float64Array(NWIN4); long4 = new Float64Array(2048); fill4 = 0; tSamp4 = 0; hist4 = [];
  for (let i = 0; i < NWIN4 * 12; i++) stepSignal4();   // はじめから棒が 12 本
}
function ampNow4(b, t) { return BASE4[b] * gain4[b] * (1 + 0.7 * Math.sin((2 * Math.PI * t) / SLOW4[b] + phase4[b])); }   // 時刻 t [秒] のリズム b の量
function stepSignal4() {                 // 1 点進める。区間がいっぱいになったら帯域パワーを計算
  let t = tSamp4 / FS, s = BG4 * pinkStep(pink4);
  for (let b = 0; b < 5; b++) s += ampNow4(b, t) * rhythmStep(gens4[b]);
  long4.copyWithin(0, 1); long4[2047] = s;
  buf4[fill4++] = s; tSamp4++;
  if (fill4 === NWIN4) { hist4.push(bandPowers(buf4)); if (hist4.length > NHIST4) hist4.shift(); fill4 = 0; }
}
function bandOfFreq(f) {                 // 周波数 f [Hz] がどの帯域か：0〜4 = δ〜γ、5 = その他。どの周波数もちょうど 1 つに入る
  if (f < BAND_LO[0] || f >= BAND_HI[4]) return 5;
  for (let b = 0; b < 5; b++) if (f < BAND_HI[b]) return b;
  return 5;
}
function bandPowers(x) {                 // 1 区間（NWIN4 点）→ [δ, θ, α, β, γ, その他] のパワー [µV²]
  let p = segPsd(x, 0, NWIN4, true), df = FS / NWIN4, o = [0, 0, 0, 0, 0, 0];
  for (let k = 0; k < p.length; k++) o[bandOfFreq(k * df)] += p[k] * df;
  return o;
}

function draw() {
  nightBg();
  hudTitle('帯域パワー：約 2 秒ごとに、リズムの強さを数字にする', '1〜5 リズムを選ぶ　↑↓ 選んだリズムの量　P 棒グラフを「パワー／割合」に切りかえ　スペース 止める　R 最初から　S 画像を保存');
  if (running4) { acc4 += (FS * Math.min(deltaTime, 100)) / 1000; while (acc4 >= 1) { stepSignal4(); acc4 -= 1; } }
  // ---- 上：いまの脳波（約 8 秒）。右はしの明るい部分が、いま集めている区間
  let tx = 70, tw = width - tx - 50, ty = 172, up = 2.2, wpx = (tw * fill4) / 2048;
  noStroke(); fill(40, 44, 82); rect(tx + tw - wpx, ty - 62, wpx, 124);
  stroke(...LINEC); strokeWeight(1); line(tx, ty, tx + tw, ty);
  for (let k = 1; k < 4; k++) { let xx = tx + tw - wpx - (k - 1) * (tw * NWIN4) / 2048; if (xx > tx) line(xx, ty - 62, xx, ty + 62); }
  traceRow(long4, tx, ty, tw, up, INK, 1.5);
  scaleBar(tx + 6, ty + 84, 50, up, 1, tw / (2048 / FS));
  note('合成の脳波（標本化 ' + FS + ' Hz）。たての線が区間の切れ目。いま集めている区間：' + fill4 + ' / ' + NWIN4 + ' 点' + (running4 ? '' : '　― 止めています'), tx + 190, ty + 84, DIMC, 13);
  // ---- 左下：区間ごとの帯域パワー（積み上げ棒。左が古い、右が新しい）
  let g = { x: 70, y: 320, w: 720, h: 350, x0: 0, x1: NHIST4, y0: 0, y1: 1 }, mx = 1;
  for (let h of hist4) mx = Math.max(mx, sumOf(h));
  g.y1 = showRel4 ? 100 : Math.ceil(mx / 200) * 200;
  plotAxes(g, '区間（1 本 = ' + fmtN(NWIN4 / FS, 2) + ' 秒）', showRel4 ? '帯域パワーの割合 [%]' : '帯域パワー [µV²]（下から δ・θ・α・β・γ・その他）', [], [0, g.y1 / 2, g.y1]);
  let bw = g.w / NHIST4;
  for (let i = 0; i < hist4.length; i++) {
    let h = hist4[i], tot = Math.max(1e-9, sumOf(h)), yy = g.y + g.h, xx = g.x + (NHIST4 - hist4.length + i) * bw;
    for (let b = 0; b < 6; b++) {
      let hh = ((showRel4 ? (100 * h[b]) / tot : h[b]) / g.y1) * g.h;
      let c = col4(b); noStroke(); fill(c[0], c[1], c[2], b === sel4 ? 255 : 150); rect(xx + 1, yy - hh, bw - 2, hh); yy -= hh;
    }
  }
  // ---- 右下：いちばん新しい区間
  let rx = 850, ry = 326, last = hist4.length ? hist4[hist4.length - 1] : [0, 0, 0, 0, 0, 0], tot = Math.max(1e-9, sumOf(last)), bl = Math.max(120, width - rx - 230);
  note('いちばん新しい区間の帯域パワー', rx, ry, INK, 14);
  for (let b = 0; b < 6; b++) {
    let yy = ry + 22 + b * 40, on = b === sel4;
    if (on) { noStroke(); fill(40, 44, 82); rect(rx - 8, yy - 6, width - rx - 30, 36, 6); }
    noStroke(); fill(...col4(b)); textSize(20); textAlign(LEFT, CENTER); text(NAMES4[b], rx, yy + 10);
    fill(...DIMC); textSize(11); text(b < 5 ? BAND_LO[b] + '〜' + BAND_HI[b] + ' Hz' : '残り', rx + 28, yy + 24);
    fill(...LINEC); rect(rx + 28, yy + 3, bl, 11, 3); fill(...col4(b)); rect(rx + 28, yy + 3, (bl * last[b]) / tot, 11, 3);
    fill(...INK); textSize(13); text(fmtN(last[b], 0) + ' µV²　' + fmtN((100 * last[b]) / tot, 0) + ' %', rx + 40 + bl, yy + 9);
  }
  let by = ry + 22 + 6 * 40 + 22;
  note('合計 ' + fmtN(tot, 0) + ' µV²（= この区間の 2 乗平均。パーセバルの等式）', rx, by, INK, 13);
  note('選んだリズム ' + NAMES4[sel4] + ' の量：まん中の値の ' + fmtN(gain4[Math.min(sel4, 4)], 1) + ' 倍（↑↓）', rx, by + 22, DIMC, 13);
  note('リズムの量は、それぞれ ' + Math.min(...SLOW4) + '〜' + Math.max(...SLOW4) + ' 秒の周期でゆっくり変えてある', rx, by + 42, DIMC, 13);
  note('合成した信号です（本物の脳波の記録ではありません）', rx, by + 62, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '5') sel4 = +key - 1;
  if (key === UP_ARROW) gain4[Math.min(sel4, 4)] = Math.min(3, +(gain4[Math.min(sel4, 4)] + 0.2).toFixed(1));
  if (key === DOWN_ARROW) gain4[Math.min(sel4, 4)] = Math.max(0, +(gain4[Math.min(sel4, 4)] - 0.2).toFixed(1));
  if (key === 'p' || key === 'P') showRel4 = !showRel4;
  if (key === ' ') running4 = !running4;
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('band_power', 'png');
  return false;
}

// やってみよう
// 1. 3（α）を選んで ↑ を何回か押そう。棒グラフのどの色が、何区間あとから増える？
// 2. P で「割合」に切りかえよう。α の量だけを増やしたのに、ほかの帯域の割合が減るのはなぜ？
// 3. 波形を見ただけで「いま α が強い」と当てられる？ 棒グラフと見くらべよう
// 4. ★ NWIN4 を 128 にすると（約 0.5 秒）、棒の動きと δ の棒はどう変わる？（短い区間では、おそい波をはかれない）

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  rngPush(41);
  let r = [0, 1, 2, 3, 4].map((b) => bandRhythm(b)), pk = pinkNew(), x = new Float64Array(NWIN4);
  for (let i = 0; i < 2000; i++) { pinkStep(pk); for (let b = 0; b < 5; b++) rhythmStep(r[b]); }
  for (let i = 0; i < NWIN4; i++) { let s = BG4 * pinkStep(pk); for (let b = 0; b < 5; b++) s += BASE4[b] * rhythmStep(r[b]); x[i] = s; }
  rngPop();
  let df = FS / NWIN4, p = segPsd(x, 0, NWIN4, false), tot = 0, ms = 0;
  for (let k = 0; k < p.length; k++) tot += p[k] * df;
  for (let i = 0; i < NWIN4; i++) ms += (x[i] * x[i]) / NWIN4;
  check('パーセバルの等式：スペクトルの面積 = 波形の 2 乗平均（' + fmtN(ms, 1) + ' µV²、相対誤差 1e-9 以内、窓なし）', ms > 1 && Math.abs(tot - ms) < 1e-9 * ms);
  let bp = bandPowers(x), ph = segPsd(x, 0, NWIN4, true), toth = 0; for (let k = 0; k < ph.length; k++) toth += ph[k] * df;
  check('5 つの帯域 +「その他」のパワーの合計 = 全体のパワー（' + fmtN(toth, 1) + ' µV²、相対誤差 1e-6 以内）', toth > 1 && Math.abs(sumOf(bp) - toth) < 1e-6 * toth && bp.every((v) => v >= 0));
  let cnt = [0, 0, 0, 0, 0, 0], okb = true;
  for (let k = 0; k <= NWIN4 / 2; k++) { let b = bandOfFreq(k * df); if (!(b >= 0 && b <= 5)) okb = false; else cnt[b]++; }
  check('0〜125 Hz の ' + (NWIN4 / 2 + 1) + ' 個の周波数の点は、どれもちょうど 1 つの帯域に入る（' + cnt.join('・') + ' 個）', okb && sumOf(cnt) === NWIN4 / 2 + 1 && cnt.every((v) => v > 0));
  let sn = new Float64Array(NWIN4); for (let i = 0; i < NWIN4; i++) sn[i] = 20 * Math.sin((2 * Math.PI * 10 * i) / FS + 0.4);
  let bs = bandPowers(sn);
  check('振幅 20 µV・10 Hz の正弦波の α パワー = 振幅² / 2 = 200 µV²（' + fmtN(bs[2], 1) + '、±2 %）で、ほかの帯域はほぼ 0', Math.abs(bs[2] - 200) < 4 && sumOf(bs) - bs[2] < 2);
  let rel = bp.map((v) => v / sumOf(bp));
  check('割合の合計は 1（誤差 1e-12 以内）で、量のいちばん多い α の割合がいちばん大きい（' + fmtN(100 * rel[2], 0) + ' %）', near(sumOf(rel), 1, 1e-12) && argMax(rel) === 2);
  let sn2 = new Float64Array(NWIN4); for (let i = 0; i < NWIN4; i++) sn2[i] = 2 * sn[i];
  check('振幅を 2 倍にすると、パワーは 4 倍', near(bandPowers(sn2)[2], 4 * bs[2], 1e-9 * bs[2]));
  let mk = (seed) => { rngPush(seed); let g = bandRhythm(2), o = new Float64Array(NWIN4); for (let i = 0; i < NWIN4; i++) o[i] = 20 * rhythmStep(g); rngPop(); return intHash([bandPowers(o)]); };
  check('同じ種なら同じ帯域パワー（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(3) === mk(3) && mk(3) !== mk(4));
  reportSelfTest();
}

// ==================================================
// ここから下は「脳をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の記録室：藍色の部屋、ラベンダーの波形、オレンジの合図）
const NIGHT = [20, 22, 43];              // 背景（夜の藍色）
const INK = [236, 232, 224];             // 文字（オフホワイト）
const LAV = [178, 160, 255], ORANGE = [255, 160, 88], TEAL = [104, 204, 222], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [156, 159, 194], PANEL = [30, 33, 62], LINEC = [70, 74, 116];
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
function nightBg() { background(...NIGHT); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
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
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。標本化周波数 FS = 250 Hz
const FS = 250;                        // 脳波計の標本化周波数 [Hz]（1 秒に 250 点）
function bqMake(type, f0, q) {         // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過／'notch' f0 だけ消す
  let w0 = (2 * Math.PI * f0) / FS, c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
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
function bqGain(f, freq) {             // 周波数 freq [Hz] での利得 |H|
  let w = (2 * Math.PI * freq) / FS, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = f.b0 + f.b1 * c1 + f.b2 * c2, ni = -(f.b1 * s1 + f.b2 * s2), dr = 1 + f.a1 * c1 + f.a2 * c2, di = -(f.a1 * s1 + f.a2 * s2);
  return Math.hypot(nr, ni) / Math.hypot(dr, di);
}
function bqNoiseGain(f) {              // 白色ノイズ（RMS 1）を通したときの出力の RMS = √(Σ h[n]²)（h はインパルス応答）
  let g = { b0: f.b0, b1: f.b1, b2: f.b2, a1: f.a1, a2: f.a2, x1: 0, x2: 0, y1: 0, y2: 0 }, s = 0;
  for (let n = 0; n < 6000; n++) { let h = bqStep(g, n === 0 ? 1 : 0); s += h * h; }
  return Math.sqrt(s);
}
// ---- 高速フーリエ変換（基数 2）と、パワースペクトル（ウェルチ法：ハン窓、半分ずつ重ねて平均）
function fftInPlace(re, im) {          // 長さは 2 のべき。その場で書きかえる
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        let a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function segPsd(x, start, nseg, useHann) {   // 1 区間の片側パワースペクトル密度 [単位²/Hz]。全部の周波数で足して df をかけると、区間の 2 乗平均（窓の重みつき）
  let re = new Float64Array(nseg), im = new Float64Array(nseg), ws = 0;
  for (let i = 0; i < nseg; i++) { let w = useHann ? 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / nseg) : 1; re[i] = x[start + i] * w; ws += w * w; }
  fftInPlace(re, im);
  let p = new Float64Array(nseg / 2 + 1);
  for (let k = 0; k <= nseg / 2; k++) p[k] = ((k === 0 || k === nseg / 2 ? 1 : 2) * (re[k] * re[k] + im[k] * im[k])) / (ws * FS);
  return p;
}
function welchPsd(x, nseg) {           // 長い記録を nseg 点の区間（半分ずつ重ねる）に分け、スペクトルを平均する。p[k] は周波数 k·FS/nseg
  let p = new Float64Array(nseg / 2 + 1), cnt = 0;
  for (let s = 0; s + nseg <= x.length; s += nseg / 2) { let q = segPsd(x, s, nseg, true); for (let k = 0; k < p.length; k++) p[k] += q[k]; cnt++; }
  if (cnt) for (let k = 0; k < p.length; k++) p[k] /= cnt;
  return p;
}
function psdBand(p, nseg, f1, f2) {    // f1 ≤ f < f2 の帯域のパワー [単位²]（密度 × 周波数の刻み df の和）
  let df = FS / nseg, s = 0;
  for (let k = 0; k < p.length; k++) { let f = k * df; if (f >= f1 && f < f2) s += p[k] * df; }
  return s;
}
function psdPeak(p, nseg, f1, f2) {    // f1〜f2 でいちばん強い周波数 [Hz]
  let df = FS / nseg, bk = -1;
  for (let k = 0; k < p.length; k++) { let f = k * df; if (f >= f1 && f <= f2 && (bk < 0 || p[k] > p[bk])) bk = k; }
  return bk * df;
}
// ---- 合成の脳波：リズム = 白色ノイズを共振するバイカッド（帯域通過）に通したもの。背景 = 1/f に近いノイズ
// （本物の記録は使わない。振幅の単位は µV）
const BAND_NAMES = ['δ', 'θ', 'α', 'β', 'γ'];
const BAND_LO = [0.5, 4, 8, 13, 30], BAND_HI = [4, 8, 13, 30, 45];   // 帯域の境目 [Hz]（教科書によって少しちがう）
const BAND_F0 = [2, 6, 10, 20, 38], BAND_Q = [1.5, 4, 6, 4, 6];      // 各リズムの中心の周波数と鋭さ Q
const BAND_COL = [[122, 150, 255], [104, 204, 222], [178, 160, 255], [255, 160, 88], [255, 118, 160]];
function rhythmNew(f0, q) { let f = bqMake('bp', f0, q); return { f, g: 1 / bqNoiseGain(f) }; }
function rhythmStep(r) { return bqStep(r.f, randn()) * r.g; }        // RMS がほぼ 1 のリズムを 1 点
function bandRhythm(b) { return rhythmNew(BAND_F0[b], BAND_Q[b]); }
function pinkNew() {                   // 1/f に近いノイズ（1 次の低域通過 3 つの和）+ 0.5 Hz の高域通過（アンプの時定数のかわり）
  let p = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 };
  let q = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 }, s = 0;
  for (let n = 0; n < 20000; n++) { let h = pinkRaw(q, n === 0 ? 1 : 0); s += h * h; }
  p.g = 1 / Math.sqrt(s); return p;
}
function pinkRaw(p, w) {
  p.s0 = 0.99765 * p.s0 + w * 0.099046; p.s1 = 0.963 * p.s1 + w * 0.2965164; p.s2 = 0.57 * p.s2 + w * 1.0526913;
  return bqStep(p.hp, p.s0 + p.s1 + p.s2 + w * 0.1848);
}
function pinkStep(p) { return pinkRaw(p, randn()) * p.g; }           // RMS がほぼ 1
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
