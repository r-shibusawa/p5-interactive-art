// ============================================
// 07 リズムの模型 ─ 拍の間隔の「くずれ方」を 4 つの模型で作り、心電図・RR 間隔の列・RR 間隔のヒストグラムで見くらべる。
// 1 規則正しい拍　2 早く出る拍（期外収縮の模型：短い間隔のあとに長い間隔。2 つを足すと、ふつうの 2 拍ぶん）
// 3 ばらばらの間隔（心房細動の模型：前の間隔と関係なく決まり、P 波がなく、基線が細かくゆれる）
// 4 ときどき抜ける拍（P 波は出るのに QRS が出ない。間隔がちょうど 2 倍になる）
// どれも規則を単純にした模型で、ここで合成した波形。本物の記録ではなく、診断には使えない
// 1〜4 模型をえらぶ　N 種を変える　スペース 止める／動かす　S 画像を保存
// ============================================

const BASE7 = 0.85;                      // ★ もとの RR 間隔 [s]
const EARLY7 = 0.6;                      // ★ 早く出る拍：もとの何倍の間隔で出るか（次の間隔は 2 − EARLY7 倍）
const PROB7 = 0.15;                      // ★ 早く出る拍・抜ける拍が起きる確率（1 拍ごと）
const IRR7 = { med: 0.72, spread: 0.26, lo: 0.35, hi: 1.6 };   // ★ ばらばらの間隔：中央の値 [s]、広がり、下と上の限界 [s]
const FS7 = 250, NSHOW7 = 200, SPAN7 = 8;
const NAMES7 = ['規則正しい拍', '早く出る拍（期外収縮の模型）', 'ばらばらの間隔（心房細動の模型）', 'ときどき抜ける拍（模型）'];
let WV_EARLY7 = null, WV_NOP7 = null, WV_PONLY7 = null;   // 拍の形（setup で作る。道具の ECG_WAVES を写して一部を変える）
function initWaves7() {
  WV_EARLY7 = wavesWith({ P: { a: 0 }, Q: { a: 0 }, R: { h: 0.05, a: 1.3, ax: 75 }, S: { c: 0.07, h: 0.05, a: 0.6 }, T: { c: 0.30, a: 0.4, ax: -120 } });   // ★ 早く出る拍：P がなく、幅の広い QRS、逆向きの T
  WV_NOP7 = wavesWith({ P: { a: 0 } });                                             // P 波なし
  WV_PONLY7 = wavesWith({ Q: { a: 0 }, R: { a: 0 }, S: { a: 0 }, T: { a: 0 } });    // P 波だけ（QRS が抜けた拍）
}
let kind7 = 1, seed7 = 7, paused7 = false, tNow7 = SPAN7, cur7 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  initWaves7();
  selfTest();
  rebuild7();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// 模型 kind（1〜4）で n 個の RR 間隔を作る → { rr: 間隔 [s], tag: 間隔の種類（0 ふつう、1 短い、2 長い・抜けた）, ev: 心電図に描く拍 }
function makeRhythm(kind, n, seed) {
  rngPush(seed); let rr = [], tag = [], ev = [], t = 1.0;
  let addBeat = (wv) => ev.push({ t: t, wv: wv });
  addBeat(kind === 3 ? WV_NOP7 : undefined);
  while (rr.length < n) {
    if (kind === 1) { let v = BASE7 + 0.012 * randn(); rr.push(v); tag.push(0); t += v; addBeat(); }
    else if (kind === 2) {
      if (rnd() < PROB7 && rr.length + 2 <= n) {
        rr.push(EARLY7 * BASE7); tag.push(1); t += EARLY7 * BASE7; addBeat(WV_EARLY7);       // 早く出る
        rr.push((2 - EARLY7) * BASE7); tag.push(2); t += (2 - EARLY7) * BASE7; addBeat();    // そのあとの長い休み
      } else { rr.push(BASE7); tag.push(0); t += BASE7; addBeat(); }
    } else if (kind === 3) { let v = clampv(IRR7.med * Math.exp(IRR7.spread * randn()), IRR7.lo, IRR7.hi); rr.push(v); tag.push(0); t += v; addBeat(WV_NOP7); }
    else {
      if (rnd() < PROB7) { ev.push({ t: t + BASE7, wv: WV_PONLY7 }); rr.push(2 * BASE7); tag.push(2); t += 2 * BASE7; addBeat(); }   // P だけ出て QRS が抜ける
      else { rr.push(BASE7); tag.push(0); t += BASE7; addBeat(); }
    }
  }
  rngPop(); return { rr, tag, ev };
}
function ripple7(n, fs, seed) {          // 心房細動の模型の、基線の細かいゆれ [mV]（4〜8 Hz の波 3 つ、種つき）
  rngPush(seed); let out = new Float64Array(n), fr = [], ph = [];
  for (let k = 0; k < 3; k++) { fr.push(4 + 4 * rnd()); ph.push(2 * Math.PI * rnd()); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) out[i] += 0.02 * Math.sin(2 * Math.PI * fr[k] * i / fs + ph[k]);
  rngPop(); return out;
}
function rrStats7(rr) {                  // 平均・標準偏差 [s]、変動係数 CV = 標準偏差 ÷ 平均、となりとの相関
  let m = meanOf(rr), sd = sdOf(rr), a = 0, b = 0;
  for (let i = 0; i + 1 < rr.length; i++) a += (rr[i] - m) * (rr[i + 1] - m);
  for (let v of rr) b += (v - m) * (v - m);
  return { mean: m, sd, cv: sd / m, r1: b > 0 ? a / b : 0, lo: Math.min(...rr), hi: Math.max(...rr) };
}
function histogram7(rr, lo, hi, nb) { let h = new Array(nb).fill(0); for (let v of rr) h[Math.min(nb - 1, Math.max(0, Math.floor((v - lo) / (hi - lo) * nb)))]++; return h; }
function rebuild7() {
  let m = makeRhythm(kind7, NSHOW7, seed7), dur = m.ev[m.ev.length - 1].t + 1.5;
  let x = ecgRecord(m.ev, FS7, dur, 1);
  if (kind7 === 3) { let rp = ripple7(x.length, FS7, seed7 + 50); for (let i = 0; i < x.length; i++) x[i] += rp[i]; }
  cur7 = { m, x, dur, st: rrStats7(m.rr), hist: histogram7(m.rr.map((v) => v * 1000), 300, 1900, 40) };
  tNow7 = SPAN7; let t = 1.0;                                    // 最初の「ふつうでない間隔」が画面のまん中あたりに来るところから始める
  for (let i = 0; i < m.rr.length; i++) { if (m.tag[i] !== 0 && t > 5) { tNow7 = t + 5; break; } t += m.rr[i]; }
}

function draw() {
  monitorBg();
  hudTitle('リズムの模型：拍の間隔のくずれ方を、4 つの模型で見くらべる', '1〜4 模型をえらぶ（今 ' + kind7 + '：' + NAMES7[kind7 - 1] + '）　N 種を変える　スペース 止める／動かす　S 画像を保存');
  if (!paused7) tNow7 += Math.min(deltaTime, 50) / 1000;
  let c = cur7, s = c.st, tagCol = [CYANC, AMBC, REDC];
  // ---- 上：心電図
  let g1 = { x: 70, y: 150, w: 1150, h: 150, x0: 0, x1: SPAN7, y0: -0.8, y1: 1.5 };
  plotAxes(g1, '時間 [s]（右はしが今）', '合成した心電図（II 誘導）[mV]', [0, 1, 2, 3, 4, 5, 6, 7, 8], [0, 1]);
  drawStrip(g1, c.x, FS7, tNow7, GRNC, 1.6);
  noStroke(); fill(...AMBC); textSize(16); textAlign(RIGHT, BASELINE); text('模型です。診断ではありません', g1.x + g1.w, g1.y - 9); textAlign(LEFT, BASELINE);
  // ---- 左下：RR 間隔の列
  let g2 = { x: 70, y: 392, w: 640, h: 200, x0: 0, x1: NSHOW7, y0: 300, y1: 1900 };
  plotAxes(g2, '拍の番号 n', 'RR 間隔 [ms]（' + NSHOW7 + ' 拍ぶん）', [0, 50, 100, 150, 200], [500, 1000, 1500]);
  stroke(...LINEC); strokeWeight(1); let pts = c.m.rr.map((v, i) => [gX(g2, i), gY(g2, v * 1000)]); polyline(pts);
  noStroke(); for (let i = 0; i < pts.length; i++) { fill(...tagCol[c.m.tag[i]]); circle(pts[i][0], pts[i][1], 5); }
  // ---- 右下：ヒストグラム
  let top = Math.max(...c.hist), g3 = { x: 800, y: 392, w: 420, h: 200, x0: 300, x1: 1900, y0: 0, y1: top * 1.1 };
  plotAxes(g3, 'RR 間隔 [ms]', 'RR 間隔のヒストグラム [個]（幅 40 ms）', [500, 1000, 1500], [0, top]);
  noStroke(); fill(...CYANC);
  for (let k = 0; k < c.hist.length; k++) if (c.hist[k] > 0) { let xa = gX(g3, 300 + k * 40), xb = gX(g3, 340 + k * 40), yy = gY(g3, c.hist[k]); rect(xa + 1, yy, xb - xa - 1, g3.y + g3.h - yy); }
  // ---- 下：数値と説明
  let y0 = 664;
  note('平均 ' + fmtN(s.mean * 1000, 0) + ' ms　標準偏差 ' + fmtN(s.sd * 1000, 0) + ' ms　変動係数 CV = ' + fmtN(s.cv, 3) + '　最小 ' + fmtN(s.lo * 1000, 0) + ' ms　最大 ' + fmtN(s.hi * 1000, 0) + ' ms　となりの間隔との相関 ' + fmtN(s.r1, 2), 70, y0, INK, 15);
  let desc = ['どの間隔もほぼ同じ。ヒストグラムは 1 本の細い山。P 波 → QRS → T 波が同じ順でくり返す',
    '短い間隔（黄）のすぐあとに長い間隔（赤）。2 つを足すと、ちょうどふつうの 2 拍ぶん（' + fmtN(2000 * BASE7, 0) + ' ms）。早い拍は P 波がなく、幅が広い形に描いている',
    '間隔は、前の間隔と関係なく 1 回ごとに決まる（となりとの相関がほぼ 0）。ヒストグラムは広い山。P 波がなく、基線が細かくゆれる',
    'P 波は時間どおりに出るが、ときどき QRS が抜ける。間隔はもとの値か、そのちょうど 2 倍（赤）。ヒストグラムは 2 本の山'];
  note(desc[kind7 - 1], 70, y0 + 28, DIMC, 13);
  note('色：水色 = ふつうの間隔、黄 = 短い間隔、赤 = 長い間隔。どの模型も、規則を単純にして合成したもの', 70, y0 + 52, DIMC, 13);
  toyNote(); drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4') { kind7 = +key; rebuild7(); }
  if (key === 'n' || key === 'N') { seed7++; rebuild7(); }
  if (key === ' ') paused7 = !paused7;
  if (key === 's' || key === 'S') saveCanvas('rhythm_models', 'png');
  return false;
}

// やってみよう
// 1. 1〜4 を順に押して、ヒストグラムの形をくらべよう。山が 1 本・2 本・3 本・広い山になるのはどれ？
// 2. 模型 2 で、黄色の点と、その次の赤い点の値を足してみよう。いつも同じになる？
// 3. 模型 3 と模型 1 を、心電図だけで見分けるには、どこを見ればよい？（間隔のほかに 2 つ）
// 4. ★ PROB7 を 0.15 から 0.5 にすると、模型 2 と 4 の RR 間隔の列はどうなる？ 平均の間隔は変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let n = 2400, m1 = makeRhythm(1, n, 7), m2 = makeRhythm(2, n, 7), m3 = makeRhythm(3, n, 7), m4 = makeRhythm(4, n, 7);
  let s1 = rrStats7(m1.rr), s2 = rrStats7(m2.rr), s3 = rrStats7(m3.rr), s4 = rrStats7(m4.rr);
  check('模型 1（規則正しい）：変動係数 CV < 0.03（' + fmtN(s1.cv, 3) + '）、平均はもとの間隔の 1% 以内', m1.rr.length === n && s1.cv < 0.03 && s1.cv > 0 && Math.abs(s1.mean - BASE7) < 0.01 * BASE7);
  let pairs = 0, okPair = true;
  for (let i = 0; i < n; i++) if (m2.tag[i] === 1) { pairs++; if (!(m2.tag[i + 1] === 2 && near(m2.rr[i] + m2.rr[i + 1], 2 * BASE7, 1e-9) && m2.rr[i] < BASE7)) okPair = false; }
  check('模型 2（早く出る拍）：短い間隔 + 次の長い間隔 = ふつうの 2 拍ぶん（' + pairs + ' 組すべて、差 < 1e-9 s）。平均の間隔は変わらない', pairs > 100 && okPair && near(s2.mean, BASE7, 1e-9));
  check('模型 3（ばらばら）：CV > 0.18（' + fmtN(s3.cv, 2) + '）、となりの間隔との相関はほぼ 0（|r| < 0.08：' + fmtN(s3.r1, 3) + '）、間隔は 0.35〜1.6 s の中', s3.cv > 0.18 && Math.abs(s3.r1) < 0.08 && s3.lo >= IRR7.lo && s3.hi <= IRR7.hi);
  let nd = 0, okD = true; for (let i = 0; i < n; i++) { if (m4.tag[i] === 2) { nd++; if (!near(m4.rr[i], 2 * BASE7, 1e-9)) okD = false; } else if (!near(m4.rr[i], BASE7, 1e-9)) okD = false; }
  check('模型 4（抜ける拍）：間隔はもとの値か、ちょうど 2 倍だけ（2 倍が ' + nd + ' 個、割合は設定 ' + PROB7 + ' の ± 0.04）', okD && nd > 100 && Math.abs(nd / n - PROB7) < 0.04);
  check('模型 2 で早く出る組の割合も設定どおり（1 回の判定ごとに ' + PROB7 + '、± 0.04）', Math.abs(pairs / (n - pairs) - PROB7) < 0.04);
  let hs = [m1, m2, m3, m4].map((m) => valHash(m.rr)), hs2 = [1, 2, 3, 4].map((k) => valHash(makeRhythm(k, n, 7).rr)), hs3 = [1, 2, 3, 4].map((k) => valHash(makeRhythm(k, n, 8).rr));
  check('4 つの模型とも種つき：同じ種なら同じ列（ハッシュが一致）、ちがう種ならちがう', hs.every((h, i) => h === hs2[i] && h !== hs3[i]));
  let pN = ecgBeat(-0.16, 1), pA = ecgBeat(-0.16, 1, WV_NOP7), rA = ecgBeat(0, 1, WV_NOP7), rP = ecgBeat(0, 1, WV_PONLY7), pP = ecgBeat(-0.16, 1, WV_PONLY7);
  check('波形：ふつうの拍には P 波がある（> 0.1 mV）。模型 3 の拍は P 波が 0 で R 波は同じ。抜けた拍は P 波だけで R 波が 0', pN > 0.1 && pA === 0 && near(rA, ecgBeat(0, 1), 1e-12) && rP === 0 && near(pP, pN, 1e-12));
  let h = histogram7(m3.rr.map((v) => v * 1000), 300, 1900, 40);
  check('ヒストグラムの個数を全部足すと、間隔の数（' + n + '）になる', sumOf(h) === n);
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
// ---- 心電図を合成する道具（心臓ベクトルの模型）
// 心臓の電気を、正面から見た平面の 1 本の矢印 H(t) で表す。H は P・Q・R・S・T の「なめらかな山」の和。
// 山 = 0.5·(1 + cos(π·(t − c)/h))（|t − c| < h のときだけ。c = 山の中心の時刻、h = 半分の幅）
// 時刻 t は R 波の頂点を 0 とする秒。a = 大きさ [mV]、ax = 向き [度]（右向きが 0°、下向きが +90°）
const ECG_WAVES = [
  { name: 'P', c: -0.160, h: 0.045, a: 0.15, ax: 50 },
  { name: 'Q', c: -0.030, h: 0.014, a: 0.12, ax: -130 },
  { name: 'R', c: 0.000, h: 0.022, a: 1.10, ax: 60 },
  { name: 'S', c: 0.030, h: 0.016, a: 0.25, ax: -110 },
  { name: 'T', c: 0.260, h: 0.090, a: 0.32, ax: 45 },
];
const LEAD_NAMES = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'];
function hannBump(t, c, h) { let d = (t - c) / h; return d <= -1 || d >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * d)); }
function heartVec(t, wv, turnDeg) {    // 時刻 t の心臓ベクトル [mV]。turnDeg で全体を回す（電気軸を変える）
  let hx = 0, hy = 0;
  for (let w of wv || ECG_WAVES) {
    let b = hannBump(t, w.c, w.h); if (b === 0) continue;
    let th = (w.ax + (turnDeg || 0)) * Math.PI / 180;
    hx += w.a * b * Math.cos(th); hy += w.a * b * Math.sin(th);
  }
  return [hx, hy];
}
// アイントホーフェンの三角形：右手 RA・左手 LA・左足 LL を正三角形の頂点に置く。
// 電極の電位は「心臓ベクトル · 電極の方向」に比例。誘導は電位の差なので、I + III = II は作り方から必ず成り立つ
const LIMB_K = 1 / Math.sqrt(3);         // 誘導ベクトルの長さを 1 にする係数
const LIMB_DIR = [[-Math.sqrt(3) / 2, -0.5], [Math.sqrt(3) / 2, -0.5], [0, 1]];   // RA, LA, LL の方向（y は下向きが正）
function limbPot(hx, hy) { return LIMB_DIR.map((u) => LIMB_K * (hx * u[0] + hy * u[1])); }   // [ΦRA, ΦLA, ΦLL]
function leadsOf(hx, hy) {             // → [I, II, III, aVR, aVL, aVF]（mV）
  let [ra, la, ll] = limbPot(hx, hy);
  return [la - ra, ll - ra, ll - la, ra - (la + ll) / 2, la - (ra + ll) / 2, ll - (ra + la) / 2];
}
function ecgBeat(t, li, wv, turnDeg) { let h = heartVec(t, wv, turnDeg); return leadsOf(h[0], h[1])[li === undefined ? 1 : li]; }   // 1 拍ぶん（t は R からの秒）
function ecgRecord(beatList, fs, dur, li, turnDeg) {   // 拍のリスト [{ t: R の時刻, wv: 波の組（省略可） }] → 長さ dur 秒の記録（mV、fs Hz）
  let n = Math.round(dur * fs), out = new Float64Array(n);
  for (let b of beatList) {
    let i0 = Math.max(0, Math.ceil((b.t - 0.45) * fs)), i1 = Math.min(n - 1, Math.floor((b.t + 0.75) * fs));
    for (let i = i0; i <= i1; i++) out[i] += ecgBeat(i / fs - b.t, li, b.wv, turnDeg);
  }
  return out;
}
function wavesWith(changes) {          // もとの波の組を写して、一部だけ変える：wavesWith({ P: { a: 0 }, T: { c: 0.3 } })
  return ECG_WAVES.map((w) => Object.assign({}, w, changes[w.name] || {}));
}
function beatTimes(rr, t0) { let out = [], t = t0 || 0; for (let v of rr) { out.push(t); t += v; } return out; }   // RR 間隔の列 → R の時刻の列
// ---- RR 間隔（拍と拍の間の時間）を作る模型：平均 + 呼吸のゆらぎ + 遅いゆらぎ + ゆっくりした変化 + 種つきの雑音
// p = { mean [s], resp（呼吸のゆらぎの大きさ [s]）, fResp [Hz], lf（約 0.1 Hz のゆらぎ [s]）, fLf [Hz], drift [s], sd（雑音 [s]） }
function makeRR(n, p, seed) {
  rngPush(seed); let out = [], t = 0, ph = 2 * Math.PI * rnd();
  for (let i = 0; i < n; i++) {
    let v = p.mean + (p.resp || 0) * Math.sin(2 * Math.PI * (p.fResp || 0.25) * t) + (p.lf || 0) * Math.sin(2 * Math.PI * (p.fLf || 0.1) * t + ph)
      + (p.drift || 0) * Math.sin(2 * Math.PI * t / 300) + (p.sd || 0) * randn();
    v = clampv(v, 0.3, 2.5); out.push(v); t += v;
  }
  rngPop(); return out;
}
function sdOf(a) { if (a.length < 2) return 0; let m = meanOf(a), s = 0; for (let v of a) s += (v - m) * (v - m); return Math.sqrt(s / (a.length - 1)); }   // 標準偏差（n − 1 で割る）
function rmssdOf(a) { if (a.length < 2) return 0; let s = 0; for (let i = 1; i < a.length; i++) s += (a[i] - a[i - 1]) ** 2; return Math.sqrt(s / (a.length - 1)); }   // となり合う差の 2 乗平均の平方根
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
