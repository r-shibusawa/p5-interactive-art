// ============================================
// 07 筋疲労と筋電図 ─ 同じ力を出しつづけると、筋電図は 2 つの向きに変わる。
// ①筋線維を波が伝わる速さが落ちる → MUAP の幅が広がる → スペクトルが低い方へ寄る（中央周波数が下がる）。
// ②1 回の単収縮が弱くなる → 同じ力を保つために、もっと多くの単位を、もっと速く働かせる → 振幅（RMS）が増える。
// 120 秒の保持の模型。伝わる速さ 4.5 → 3.0 m/s、単収縮の力 100 → 65 %（どちらも直線で変わるとした）。力が同じになる指令は二分法で求める
// ← → 保つ力　1 伝わる速さの低下 ON/OFF　2 力の低下 ON/OFF　スペース 止める／動かす　R はじめから　S 画像を保存
// ============================================

const HOLD07 = 120, NSEG07 = 25;         // ★ 保つ時間 [s]、筋電図を調べる回数（5 秒ごと）
const CV0_07 = 4.5, CV1_07 = 3.0;        // ★ 波の伝わる速さ [m/s]：はじめ、終わり
const PW1_07 = 0.65;                     // ★ 終わりの単収縮の力（はじめを 1）
const LEN07 = 3000;                      // 1 回に調べる長さ（標本、3 秒ぶん）
let target07 = 0.4, slowOn07 = true, weakOn07 = true, paused07 = false, segs07 = [], t07 = 0, pool07 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  pool07 = makePool(60, 41); restart07();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { segs07 = []; t07 = 0; }

function tired07(t, slowOn, weakOn) { let q = clampv(t / HOLD07, 0, 1); return { cv: slowOn ? CV0_07 + (CV1_07 - CV0_07) * q : CV0_07, pw: weakOn ? 1 - (1 - PW1_07) * q : 1 }; }
function meanForce07(pool, e, pw) { let s = 0; for (let u of pool) s += rateOf(u, e) * u.tw * pw * Math.E * u.tc; return s; }   // 平均の力 [mN]
function driveFor(pool, F, pw) { let a = 0, b = 1; for (let k = 0; k < 50; k++) { let m = (a + b) / 2; if (meanForce07(pool, m, pw) < F) a = m; else b = m; } return b; }   // 力 F になる指令（二分法）
function segment07(pool, t, frac, slowOn, weakOn, nSamp) {   // 時刻 t の筋電図 → 中央周波数と RMS
  let c = tired07(t, slowOn, weakOn), F = frac * meanForce07(pool, 1, 1), e = driveFor(pool, F, c.pw), y = new Float64Array(nSamp), ws = CV0_07 / c.cv;
  rngPush(77);                           // いつも同じ種（変わるのは疲れだけ）
  for (let u of pool) { let w = trainWave(Object.assign({}, u, { wid: u.wid * ws }), spikeTrain(u, () => e, nSamp), nSamp); for (let i = 0; i < nSamp; i++) y[i] += w[i]; }
  rngPop(); let sp = powerSpec(y, FS);
  return { t, y, sp, e, cv: c.cv, pw: c.pw, mdf: medianFreq(sp), rms: rmsOf(y), on: pool.filter((u) => rateOf(u, e) > 0).length, F: meanForce07(pool, e, c.pw) };
}

function draw() {
  boardBg();
  if (segs07.length < NSEG07) segs07.push(segment07(pool07, segs07.length * HOLD07 / (NSEG07 - 1), target07, slowOn07, weakOn07, LEN07));   // 1 フレームに 1 回ぶんだけ計算
  if (!paused07) { t07 += Math.min(deltaTime, 50) / 1000 * 10; if (t07 > HOLD07 + 15) t07 = 0; }
  let tt = Math.min(HOLD07, t07), i = Math.min(segs07.length - 1, Math.round(tt / HOLD07 * (NSEG07 - 1))), s = segs07[i], a = segs07[0];
  hudTitle('筋疲労と筋電図：同じ力を保つと、ゆっくりした波が増え、振幅が大きくなる', '← → 保つ力 ' + fmtN(target07 * 100, 0) + ' %　1 伝わる速さの低下 ' + (slowOn07 ? 'ON' : 'OFF') + '　2 力の低下 ' + (weakOn07 ? 'ON' : 'OFF') + '　スペース 止める／動かす　R はじめから　S 画像を保存　（10 倍速）');
  // ---- 左上：波形
  let top = Math.max(1, Math.ceil(3.6 * Math.max(...segs07.map((q) => q.rms)))), g0 = { x: 80, y: 150, w: 520, h: 110, x0: 0, x1: 0.5, y0: -top, y1: top }, g1 = Object.assign({}, g0, { y: 310 });
  let wave = (g, q, col) => { let p = []; for (let k = 0; k < 500; k++) p.push([gX(g, k / FS), gY(g, q.y[1000 + k])]); stroke(...col); strokeWeight(1.5); polyline(p); };
  plotAxes(g0, '', 'はじめ（0 秒）の筋電図 [mV]', [0, 0.1, 0.2, 0.3, 0.4, 0.5], [-top, 0, top]); wave(g0, a, DIMC);
  plotAxes(g1, '時間 [s]', 'いま（' + fmtN(s.t, 0) + ' 秒）の筋電図 [mV]', [0, 0.1, 0.2, 0.3, 0.4, 0.5], [-top, 0, top]); wave(g1, s, ORGC);
  // ---- 左下：スペクトル
  let g2 = { x: 80, y: 500, w: 520, h: 170, x0: 0, x1: 300, y0: 0, y1: 1.05 }, pm = 1e-30; for (let q of segs07) for (let v of q.sp.p) pm = Math.max(pm, v);
  plotAxes(g2, '周波数 [Hz]', 'パワースペクトル（灰色 = はじめ、オレンジ = いま）', [0, 50, 100, 150, 200, 250, 300], []);
  for (let [q, c] of [[a, DIMC], [s, ORGC]]) { drawCurve(g2, Array.from(q.sp.p, (v) => v / pm), c, 2, Array.from(q.sp.p, (v, k) => k * q.sp.df)); stroke(...c); strokeWeight(1.5); line(gX(g2, q.mdf), g2.y + 4, gX(g2, q.mdf), g2.y + g2.h); }
  note('縦線 = 中央周波数（パワーを左右半分に分ける）', 80, 722, DIMC, 13);
  // ---- 右：3 つの時間変化
  let gs = [{ y: 150, y0: 40, y1: 110, nm: '中央周波数 [Hz]', f: (q) => q.mdf, c: SKYC, yt: [40, 60, 80, 100] }, { y: 310, y0: 0, y1: Math.max(0.6, Math.ceil(5 * Math.max(...segs07.map((q) => q.rms))) / 5), nm: '振幅 RMS [mV]', f: (q) => q.rms, c: ORGC, yt: [0, 0.2, 0.4, 0.6, 0.8] }, { y: 470, y0: 0, y1: 100, nm: '指令の強さ [%]（黄）と、出している力 [%]（緑）', f: (q) => q.e * 100, c: YELC, yt: [0, 50, 100] }], fm = meanForce07(pool07, 1, 1);
  gs.forEach((q, k) => {
    let g = { x: 700, y: q.y, w: 330, h: 105, x0: 0, x1: HOLD07, y0: q.y0, y1: q.y1 }; plotAxes(g, k === 2 ? '保ちはじめてからの時間 [s]' : '', q.nm, [0, 30, 60, 90, 120], q.yt.filter((v) => v <= q.y1));
    if (k === 2) drawCurve(g, segs07.map((z) => z.F / fm * 100), GRNC, 2.5, segs07.map((z) => z.t));
    drawCurve(g, segs07.map(q.f), q.c, 2.5, segs07.map((z) => z.t)); noStroke(); fill(...INK); circle(gX(g, s.t), gY(g, q.f(s)), 10);
  });
  let x = 1060; note('いま ' + fmtN(s.t, 0) + ' 秒', x, 170, YELC, 18);
  note('中央周波数', x, 200, DIMC, 13); note(fmtN(a.mdf, 0) + ' → ' + fmtN(s.mdf, 0) + ' Hz', x, 222, SKYC, 17);
  note('伝わる速さ', x, 250, DIMC, 13); note(fmtN(a.cv, 1) + ' → ' + fmtN(s.cv, 1) + ' m/s', x, 272, INK, 17);
  note('RMS', x, 330, DIMC, 13); note(fmtN(a.rms, 2) + ' → ' + fmtN(s.rms, 2) + ' mV', x, 352, ORGC, 17);
  note('単収縮の力', x, 490, DIMC, 13); note('100 → ' + fmtN(s.pw * 100, 0) + ' %', x, 512, INK, 17);
  note('働く単位の数', x, 540, DIMC, 13); note(a.on + ' → ' + s.on + ' / 60 個', x, 562, INK, 17);
  note('1 を OFF にすると、周波数はほとんど動かない。2 を OFF にすると、指令は増えない。', 700, 650, DIMC, 13); note('2 つの変化は、別々のしくみから来ている（本物の筋では原因はもっと多い）', 700, 670, DIMC, 13);
  if (s.e > 0.999) note('もう限界：指令を 100 % にしても、この力を保てない', 700, 700, REDC, 15);
  toyNote(); drawSelfTest();
}

function keyPressed() {
  let old = [target07, slowOn07, weakOn07].join();
  if (key === RIGHT_ARROW) target07 = Math.min(0.8, +(target07 + 0.1).toFixed(1));
  if (key === LEFT_ARROW) target07 = Math.max(0.1, +(target07 - 0.1).toFixed(1));
  if (key === '1') slowOn07 = !slowOn07;
  if (key === '2') weakOn07 = !weakOn07;
  if (old !== [target07, slowOn07, weakOn07].join() || key === 'r' || key === 'R') restart07();
  if (key === ' ') paused07 = !paused07;
  if (key === 's' || key === 'S') saveCanvas('fatigue', 'png');
  return false;
}

// やってみよう
// 1. 1 と 2 を片方ずつ OFF にして、どちらが「周波数」を、どちらが「振幅」をおもに変えているか確かめよう
// 2. → で保つ力を 80 % にすると、何秒で限界がくる？（指令が 100 % に張りつくところ）
// 3. 振幅が増えたのを見て「力が増えた」と読むとまちがい。何をいっしょに見ればいい？
// 4. ★ CV1_07 を 2.25（はじめの半分）にすると、中央周波数はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let p = makePool(60, 41), ss = [0, 40, 80, 120].map((t) => segment07(p, t, 0.4, true, true, 6000));
  let dn = true, up = true; for (let k = 1; k < 4; k++) { if (!(ss[k].mdf < ss[k - 1].mdf)) dn = false; if (!(ss[k].rms > ss[k - 1].rms)) up = false; }
  check('中央周波数は下がりつづける（' + ss.map((s) => fmtN(s.mdf, 0)).join(' > ') + ' Hz）', dn);
  check('振幅 RMS は増えつづける（' + ss.map((s) => fmtN(s.rms, 2)).join(' < ') + ' mV）', up);
  check('中央周波数の比 ' + fmtN(ss[3].mdf / ss[0].mdf, 2) + ' ≒ 伝わる速さの比 ' + fmtN(CV1_07 / CV0_07, 2) + '（10 % 以内）', Math.abs(ss[3].mdf / ss[0].mdf / (CV1_07 / CV0_07) - 1) < 0.1);
  check('出している力は変わらない（1e-6 以内）。指令は増え、働く単位も増える', ss.every((s) => Math.abs(s.F / ss[0].F - 1) < 1e-6) && ss[3].e > ss[0].e + 0.03 && ss[3].on > ss[0].on);
  let f0 = segment07(p, 0, 0.4, false, true, LEN07), f1 = segment07(p, 120, 0.4, false, true, LEN07);
  check('伝わる速さが落ちなければ、中央周波数の変化は 8 % 以内', Math.abs(f1.mdf / f0.mdf - 1) < 0.08 && f1.rms > f0.rms);
  let g1 = segment07(p, 120, 0.4, true, false, LEN07); check('力が落ちなければ、指令は変わらない', near(g1.e, ss[0].e, 1e-9) && g1.mdf < 0.8 * ss[0].mdf);
  let sn = new Float64Array(2048); for (let i = 0; i < 2048; i++) sn[i] = Math.sin(2 * Math.PI * 90 * i / FS); check('中央周波数の計算：90 Hz の正弦波 → ' + fmtN(medianFreq(powerSpec(sn, FS)), 1) + ' Hz（± 2）', near(medianFreq(powerSpec(sn, FS)), 90, 2));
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
// ---- FFT（基数 2）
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
// ---- 運動単位の道具（模型）：番号 i = 0（小さい）〜 n − 1（大きい）。指令の強さ e は 0〜1
// 参加するしきい値、単収縮の大きさ、MUAP の大きさは、番号とともに指数関数で大きくなる。大きい単位ほど数が少ない、を表す決まった形
const FS = 1000;                         // 標本化周波数 [Hz]
const THR_LO = 0.02, THR_HI = 0.60;      // ★ いちばん小さい／大きい単位が参加する指令の強さ
const RATE_MIN = 8, RATE_MAX = 35, RATE_GAIN = 45;   // ★ 参加した直後の発火 [回/s]、上限、指令 1 あたりの増え方
const ISI_CV = 0.15;                     // ★ 発火の間隔のばらつき（標準偏差 ÷ 平均）
function makePool(n, seed) {             // n 個の運動単位の表
  rngPush(seed); let out = [];
  for (let i = 0; i < n; i++) {
    let q = n > 1 ? i / (n - 1) : 0;
    out.push({
      thr: THR_LO * Math.pow(THR_HI / THR_LO, q),              // 参加する指令の強さ
      tw: 5 * Math.pow(40, q),                                 // 単収縮の山の力 [mN]（5〜200）
      tc: 0.090 * Math.pow(1 / 3, q),                          // 山までの時間 [s]（小さい単位は遅い 90 ms、大きい単位は速い 30 ms）
      amp: 0.03 * Math.pow(12, q) * (0.8 + 0.4 * rnd()),       // MUAP の高さ [mV]（電極までの距離のちがいで ± 20 %）
      wid: 0.0016 + 0.0010 * rnd(),                            // MUAP の幅 [s]（山と谷が ± wid の位置）
      sgn: rnd() < 0.5 ? 1 : -1,                               // 山が先か、谷が先か
    });
  }
  rngPop(); return out;
}
function rateOf(u, e) { return e < u.thr ? 0 : Math.min(RATE_MAX, RATE_MIN + RATE_GAIN * (e - u.thr)); }   // 指令 e での発火 [回/s]
function muap(u, t) {                    // MUAP の形 [mV]：山と谷が 1 つずつの二相性の波（ガウス関数の微分）。面積は 0
  let z = t / u.wid; return -u.sgn * u.amp * z * Math.exp(0.5 - 0.5 * z * z);
}
function muapTable(u) { let m = Math.ceil(5 * u.wid * FS), a = []; for (let k = -m; k <= m; k++) a.push(muap(u, k / FS)); return a; }   // まん中が t = 0
function spikeTrain(u, driveFn, nSamp) { // 発火した標本の番号の列。「発火の速さ」を足していき、1（± ばらつき）に届いたら発火
  let out = [], ph = rnd(), nxt = 1;
  for (let i = 0; i < nSamp; i++) {
    let r = rateOf(u, driveFn(i / FS)); ph += r / FS;
    if (ph >= nxt) { out.push(i); ph -= nxt; nxt = 1 + ISI_CV * clampv(randn(), -3, 3); }
  }
  return out;
}
function trainWave(u, spikes, nSamp) {   // 1 つの単位の MUAP の列 [mV]
  let y = new Float64Array(nSamp), tb = muapTable(u), m = (tb.length - 1) / 2;
  for (let s of spikes) for (let k = 0; k < tb.length; k++) { let i = s + k - m; if (i >= 0 && i < nSamp) y[i] += tb[k]; }
  return y;
}
function rmsOf(a, i0, i1) { i0 = i0 || 0; i1 = i1 === undefined ? a.length : i1; let s = 0; for (let i = i0; i < i1; i++) s += a[i] * a[i]; return i1 > i0 ? Math.sqrt(s / (i1 - i0)) : 0; }
// ---- パワースペクトル（ハン窓、256 点、半分ずつ重ねて平均）と、中央周波数（パワーを左右半分ずつに分ける周波数）
function powerSpec(x, fs) {
  let nw = 256, p = new Float64Array(nw / 2 + 1), cnt = 0;
  for (let i0 = 0; i0 + nw <= x.length; i0 += nw / 2) {
    let re = new Float64Array(nw), im = new Float64Array(nw);
    for (let i = 0; i < nw; i++) re[i] = x[i0 + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / nw));
    fftRadix2(re, im); for (let k = 0; k <= nw / 2; k++) p[k] += re[k] * re[k] + im[k] * im[k]; cnt++;
  }
  for (let k = 0; k < p.length; k++) p[k] /= Math.max(1, cnt);
  return { p, df: fs / nw };
}
function medianFreq(sp) {
  let tot = sumOf(sp.p), c = 0; if (!(tot > 0)) return 0;
  for (let k = 0; k < sp.p.length; k++) { if (c + sp.p[k] >= tot / 2) return (k - 0.5 + (tot / 2 - c) / sp.p[k]) * sp.df; c += sp.p[k]; }
  return 0;
}
