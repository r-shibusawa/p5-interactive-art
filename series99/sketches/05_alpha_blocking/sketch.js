// ============================================
// 05 目を開けると α が弱まる ─ 目を閉じて安静にしていると、頭のうしろ（後頭部の電極 O1・O2）に α 波（約 10 Hz）が強く出る。
// 目を開けると α は弱まる（α ブロッキング。消えてしまうわけではない）。ベルガーが脳波を見つけたときに気づいた現象。
// ここでは「目の状態で後頭部の α の量が約 40 µV ↔ 約 10 µV に、時定数 0.5 秒でなめらかに変わる」という模型を動かす。
// 前頭部（Fz）の α はもともと小さく、変わり方も小さい。下のグラフは、約 1 秒ごとの α パワーの時間変化。
// スペース 目を開ける／閉じる　A 自動で 6 秒ごとに切りかえ　↑↓ 表示の感度　R 最初から　S 画像を保存
// ============================================

const A_CLOSED5 = 40, A_OPEN5 = 10;      // ★ 後頭部の α の量 [µV]（目を閉じたとき／開けたとき）
const F_CLOSED5 = 9, F_OPEN5 = 6;        // ★ 前頭部の α の量 [µV]
const TAU5 = 0.5;                        // ★ 切りかわりの時定数 [秒]
const BETA_UV5 = 10, BG5 = 6;            // β の量と背景ノイズ [µV]（目の状態で変えない）
const NWIN5 = 256;                       // α パワーをはかる区間（256 点 = 約 1 秒）
const NAMES5 = ['O1', 'O2', 'Fz'];
let gen5 = null, closed5 = true, auto5 = false, uvpp5 = 2.2, acc5 = 0, tSamp5 = 0;
let bufs5 = [], win5 = [], fill5 = 0, hist5 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() {
  seedRng(505); gen5 = modelNew5(); closed5 = true; tSamp5 = 0; fill5 = 0; hist5 = []; bufs5 = []; win5 = [];
  for (let c = 0; c < 3; c++) { bufs5.push(new Float64Array(2048)); win5.push(new Float64Array(NWIN5)); }
  for (let i = 0; i < 2048; i++) stepSignal5();
}
// ---- 模型：3 つの電極（O1・O2・Fz）。α は「2 回つづけて帯域通過」した鋭いリズム（β の帯域へのもれを小さくするため）
function sharpNew5() {                   // 白色ノイズ → 帯域通過（10 Hz、Q = 6）を 2 回。出力の RMS が 1 になるように g を決める
  let o = { f1: bqMake('bp', 10, 6), f2: bqMake('bp', 10, 6), g: 1 }, a = bqMake('bp', 10, 6), b = bqMake('bp', 10, 6), s = 0;
  for (let n = 0; n < 8000; n++) { let h = bqStep(b, bqStep(a, n === 0 ? 1 : 0)); s += h * h; }
  o.g = 1 / Math.sqrt(s); return o;
}
function sharpStep5(o) { return bqStep(o.f2, bqStep(o.f1, randn())) * o.g; }
function modelNew5() {                   // 乱数を引く順番はいつも同じ：共通の α → 電極ごとの α・β・背景
  let m = { com: sharpNew5(), own: [], bet: [], bg: [], lev: 1 };
  for (let c = 0; c < 3; c++) { m.own.push(sharpNew5()); m.bet.push(bandRhythm(3)); m.bg.push(pinkNew()); }
  return m;
}
function modelStep5(m, closed) {         // 1 点（1/250 秒）進める → [O1, O2, Fz] の電位 [µV]
  m.lev += ((closed ? 1 : 0) - m.lev) * (1 - Math.exp(-1 / (FS * TAU5)));   // 目の状態 0〜1 を、時定数 TAU5 の 1 次おくれでなめらかに
  let aO = A_OPEN5 + (A_CLOSED5 - A_OPEN5) * m.lev, aF = F_OPEN5 + (F_CLOSED5 - F_OPEN5) * m.lev, com = sharpStep5(m.com), out = [];
  for (let c = 0; c < 3; c++) {          // 後頭部の 2 つは、共通の α を多くふくむ（左右でよく似た波になる）
    let al = c < 2 ? aO * (0.8 * com + 0.6 * sharpStep5(m.own[c])) : aF * sharpStep5(m.own[c]);
    out.push(al + BETA_UV5 * rhythmStep(m.bet[c]) + BG5 * pinkStep(m.bg[c]));
  }
  return out;
}
function alphaPower5(x) { let p = segPsd(x, 0, NWIN5, true); return psdBand(p, NWIN5, 8, 13); }   // 1 区間の α パワー [µV²]
function stepSignal5() {
  if (auto5 && tSamp5 > 0 && tSamp5 % (6 * FS) === 0) closed5 = !closed5;
  let v = modelStep5(gen5, closed5);
  for (let c = 0; c < 3; c++) { bufs5[c].copyWithin(0, 1); bufs5[c][2047] = v[c]; win5[c][fill5] = v[c]; }
  fill5++; tSamp5++;
  if (fill5 === NWIN5) { hist5.push({ p: win5.map(alphaPower5), closed: closed5 }); if (hist5.length > 40) hist5.shift(); fill5 = 0; }
}

function draw() {
  nightBg();
  hudTitle('目を開けると α が弱まる（α ブロッキングの模型）', 'スペース 目を開ける／閉じる　A 自動で 6 秒ごとに切りかえ（' + (auto5 ? '入' : '切') + '）　↑↓ 表示の感度　R 最初から　S 画像を保存');
  acc5 += (FS * Math.min(deltaTime, 100)) / 1000; while (acc5 >= 1) { stepSignal5(); acc5 -= 1; }
  // ---- 左上：顔（目の状態）
  let fx = 120, fy = 215, lev = gen5.lev;
  noFill(); stroke(...DIMC); strokeWeight(2); ellipse(fx, fy, 130, 150);
  for (let sx of [-28, 28]) {
    let op = 1 - lev;
    stroke(...INK); strokeWeight(2); fill(...NIGHT); ellipse(fx + sx, fy - 12, 30, 3 + 15 * op);
    if (op > 0.4) { noStroke(); fill(...TEAL); ellipse(fx + sx, fy - 12, 9, 9); }
  }
  noFill(); stroke(...DIMC); strokeWeight(2); arc(fx, fy + 30, 36, 14, 0.15 * Math.PI, 0.85 * Math.PI);
  noStroke(); fill(...(closed5 ? LAV : ORANGE)); textSize(18); textAlign(CENTER, BASELINE); text(closed5 ? '目を閉じている' : '目を開けている', fx, fy + 112);
  fill(...DIMC); textSize(12); text('（模型）', fx, fy + 130);
  // ---- 右上：3 つの電極の波形（いちばん新しい 6 秒）
  let tx = 290, tw = width - tx - 60, n = 6 * FS;
  for (let c = 0; c < 3; c++) {
    let y = 150 + c * 78;
    noStroke(); fill(...(c < 2 ? LAV : TEAL)); textSize(17); textAlign(LEFT, CENTER); text(NAMES5[c], tx - 60, y - 6);
    fill(...DIMC); textSize(11); text(c < 2 ? '後頭部' : '前頭部', tx - 60, y + 12);
    stroke(...LINEC); strokeWeight(1); line(tx, y, tx + tw, y);
    traceRow(bufs5[c], tx, y, tw, uvpp5, c < 2 ? LAV : TEAL, 1.4, 2048 - n, n);
  }
  scaleBar(tx + 6, 380, 50, uvpp5, 1, tw / 6);
  note('標本化 ' + FS + ' Hz。横は 6 秒ぶん。後頭部の α の量：いま ' + fmtN(A_OPEN5 + (A_CLOSED5 - A_OPEN5) * lev, 0) + ' µV（目の状態から時定数 ' + TAU5 + ' 秒で変わる）', tx + 200, 380, DIMC, 13);
  // ---- 下：α パワーの時間変化（約 1 秒ごと）
  let g = { x: 80, y: 450, w: Math.min(820, width - 420), h: 250, x0: 0, x1: 40, y0: 0, y1: 2000 };
  let mx = 200; for (let h of hist5) mx = Math.max(mx, h.p[0], h.p[1]);
  g.y1 = Math.ceil(mx / 500) * 500;
  plotAxes(g, '時間（1 目もり = 約 1 秒、右が新しい）', 'α パワー [µV²]（8〜13 Hz、256 点ごと）', [], [0, g.y1 / 2, g.y1]);
  let bw = g.w / 40, off = 40 - hist5.length;
  for (let i = 0; i < hist5.length; i++) { noStroke(); if (hist5[i].closed) fill(178, 160, 255, 28); else fill(255, 160, 88, 34); rect(g.x + (off + i) * bw, g.y + 1, bw, g.h - 2); }
  for (let c = 2; c >= 0; c--) {
    let pts = []; for (let i = 0; i < hist5.length; i++) pts.push([g.x + (off + i + 0.5) * bw, gY(g, hist5[i].p[c])]);
    stroke(...(c === 0 ? LAV : c === 1 ? [226, 214, 255] : TEAL)); strokeWeight(c < 2 ? 2.5 : 1.8); polyline(pts);
  }
  let lx = g.x + g.w + 40;
  legend(lx, g.y + 14, [[LAV, 'O1（後頭部・左）'], [[226, 214, 255], 'O2（後頭部・右）'], [TEAL, 'Fz（前頭部）']]);
  noStroke(); fill(178, 160, 255, 70); rect(lx, g.y + 76, 18, 12); fill(255, 160, 88, 80); rect(lx, g.y + 96, 18, 12);
  note('目を閉じている時間', lx + 26, g.y + 87, INK, 13); note('目を開けている時間', lx + 26, g.y + 107, INK, 13);
  let mc = [], mo = []; for (let h of hist5) (h.closed ? mc : mo).push(h.p[0]);
  note('O1 の α パワーの平均', lx, g.y + 146, INK, 13);
  note('閉じているとき ' + (mc.length ? fmtN(meanOf(mc), 0) + ' µV²' : '―'), lx, g.y + 168, LAV, 14);
  note('開けているとき ' + (mo.length ? fmtN(meanOf(mo), 0) + ' µV²' : '―'), lx, g.y + 190, ORANGE, 14);
  note(mc.length && mo.length ? '比 約 ' + fmtN(meanOf(mc) / Math.max(1e-9, meanOf(mo)), 1) + ' 倍' : '（スペースで切りかえると比が出る）', lx, g.y + 212, INK, 13);
  note('合成した信号の模型です', lx, g.y + 244, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') closed5 = !closed5;
  if (key === 'a' || key === 'A') auto5 = !auto5;
  if (key === UP_ARROW) uvpp5 = Math.max(1, uvpp5 - 0.3);
  if (key === DOWN_ARROW) uvpp5 = Math.min(4, uvpp5 + 0.3);
  if (key === 'r' || key === 'R') { auto5 = false; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('alpha_blocking', 'png');
  return false;
}

// やってみよう
// 1. スペースで目を開けよう。O1・O2 の波形は何秒くらいで変わる？ α パワーのグラフでは何目もりおくれて見える？
// 2. 後頭部（O1・O2）と前頭部（Fz）で、変わり方はどうちがう？
// 3. O1 と O2 の波形はよく似ている。なぜ？（道具の modelStep5 の「共通の α」を見よう）
// 4. ★ TAU5 を 3 にすると？ ★ A_OPEN5 を 30 にすると、切りかえをグラフから読み取れる？

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  rngPush(55);
  let m = modelNew5(), n = 60 * FS, rec = (closed) => { let o = [new Float64Array(n), new Float64Array(n), new Float64Array(n)]; for (let i = 0; i < 3 * FS; i++) modelStep5(m, closed); for (let i = 0; i < n; i++) { let v = modelStep5(m, closed); for (let c = 0; c < 3; c++) o[c][i] = v[c]; } return o; };
  let rc = rec(true), ro = rec(false);
  rngPop();
  let pc = rc.map((x) => welchPsd(x, 512)), po = ro.map((x) => welchPsd(x, 512));
  let ac = psdBand(pc[0], 512, 8, 13), ao = psdBand(po[0], 512, 8, 13);
  check('模型の後頭部の α パワー：目を閉じたとき（' + fmtN(ac, 0) + ' µV²）は、開けたとき（' + fmtN(ao, 0) + ' µV²）の 2 倍より大きい', ac > 2 * ao && ao > 10);
  check('開けても α は 0 にはならない（開けたときの α の山は ' + fmtN(psdPeak(po[0], 512, 4, 30), 1) + ' Hz で、8〜13 Hz の中）', psdPeak(po[0], 512, 4, 30) > 8 && psdPeak(po[0], 512, 4, 30) < 13);
  let bc = psdBand(pc[0], 512, 15, 30), bo = psdBand(po[0], 512, 15, 30);
  check('β のパワー（α のすそを避けて 15〜30 Hz）は目の状態でほとんど変わらない（' + fmtN(bc, 0) + ' と ' + fmtN(bo, 0) + ' µV²、±25 % 以内）', bo > 10 && Math.abs(bc / bo - 1) < 0.25);
  let fc = psdBand(pc[2], 512, 8, 13), fo = psdBand(po[2], 512, 8, 13);
  check('前頭部の α の変わり方（' + fmtN(fc / fo, 1) + ' 倍）は、後頭部（' + fmtN(ac / ao, 1) + ' 倍）より小さい', fc / fo < 0.5 * (ac / ao) && fc / fo > 1);
  check('後頭部の左右（O1 と O2）は共通の α をふくむので似ている（相関 ' + fmtN(corrOf(rc[0], rc[1]), 2) + ' > 0.4）、前頭部とは似ていない（' + fmtN(corrOf(rc[0], rc[2]), 2) + '）', corrOf(rc[0], rc[1]) > 0.4 && Math.abs(corrOf(rc[0], rc[2])) < 0.15);
  rngPush(56); let m2 = modelNew5(), levs = [], mono = true;
  for (let i = 0; i < 3 * FS; i++) { modelStep5(m2, false); levs.push(m2.lev); }
  rngPop();
  for (let i = 1; i < levs.length; i++) if (!(levs[i] < levs[i - 1])) mono = false;
  let at = levs[Math.round(TAU5 * FS) - 1];
  check('切りかえはなめらか：目の状態の量は毎回へり、時定数 ' + TAU5 + ' 秒後に 1/e = 0.368（' + fmtN(at, 3) + '、±0.005）', mono && near(at, Math.exp(-1), 0.005));
  let mk = (seed) => { rngPush(seed); let q = modelNew5(), o = []; for (let i = 0; i < 300; i++) o.push(modelStep5(q, i < 150)[0]); rngPop(); return intHash([o]); };
  check('同じ種なら同じ波形（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(5) === mk(5) && mk(5) !== mk(6));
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
