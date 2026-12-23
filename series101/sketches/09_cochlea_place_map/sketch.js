// ============================================
// 09 蝸牛は周波数の物差し 🔊 ─ 内耳の「蝸牛」の中には、長さ約 35 mm の基底膜がのびている。
// 入口（基部）は高い音で、奥（頂部）は低い音でよくゆれる。場所と周波数の対応（ヒトの近似式）：
//   f = 165.4 · (10^(2.1x) − 0.88) Hz　（x = 奥のはしからの距離 ÷ 全長、0〜1）
// モデル：場所ごとに、その周波数で共振するフィルタ（2 次の帯域通過を 4 段）を置く。ゆれは約 1/数百 のスローモーションで表示。
// マウスの左右 音の高さ　2 もう 1 つの音　← → もう 1 つの音の高さ　W 自動で上げ下げ　クリック 音を出す　Q 消音
// （本物の基底膜の応答は、低い音の側へ長くすそを引く非対称な形で、小さい音ほどするどい。ここは対称に近い簡単な模型）
// ============================================

const FS9 = 96000;                       // フィルタの標本化周波数 [Hz]（20 kHz まで正しく扱えるように高くする）
const BM_LEN = 35;                       // 基底膜の長さ [mm]（おおよそ）
const NPL9 = 160;                        // ★ 場所の数
const Q9 = 2.5;                          // ★ 1 段の鋭さ（4 段つなぐと、全体の Q は約 5.7）
let toneA = 1000, toneB = 4000, two9 = false, sweep9 = false, muted9 = false, phs9 = 0, bank9 = null, oscs9 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  bank9 = []; for (let i = 0; i < NPL9; i++) bank9.push(placeFilter(i / (NPL9 - 1)));
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function greenHz(x) { return 165.4 * (Math.pow(10, 2.1 * x) - 0.88); }     // 場所 x（0 = 奥、1 = 入口）→ よくゆれる周波数 [Hz]
function greenX(f) { return Math.log10(f / 165.4 + 0.88) / 2.1; }         // 周波数 → 場所（上の逆）
function placeFilter(x) { let f = greenHz(x); return { x, f, bq: bqMake('bp', f, Q9, FS9) }; }
function placeResp(p, f) { let r = bqResp(p.bq, f); return [Math.pow(r[0], 4), 4 * r[1]]; }   // 同じフィルタを 4 段：利得は 4 乗、位相は 4 倍

function draw() {
  tankBg();
  hudTitle('蝸牛は周波数の物差し：入口は高い音、奥は低い音', 'マウスの左右 音の高さ　2 もう 1 つの音（' + (two9 ? 'あり' : 'なし') + '）　← → もう 1 つの音の高さ　W 自動で上げ下げ（' + (sweep9 ? '入' : '切') + '）　クリック 音を出す　Q 消音' + (muted9 ? '（消音中）' : ''));
  let x0 = 70, w = width - 140, X = (x) => x0 + (1 - x) * w;              // 左が入口（x = 1）、右が奥（x = 0）
  if (sweep9) toneA = greenHz(0.5 - 0.42 * Math.cos(millis() / 4000));
  else if (mouseX > 0 || mouseY > 0) toneA = greenHz(clampv(1 - (mouseX - x0) / w, 0.03, 0.97));
  let tones = two9 ? [[toneA, GOLD], [toneB, VIOL]] : [[toneA, GOLD]];
  phs9 += (2 * Math.PI * 0.9 * Math.min(deltaTime, 60)) / 1000;          // スローモーション：いちばん低い音が 1 秒に約 0.9 回ゆれて見える速さ
  let fmin = Math.min(...tones.map((t) => t[0]));
  // ---- 基底膜のゆれ（全部の音のぶんを足す）
  let ym = 250, disp = [], env = [], lit = [];
  for (let p of bank9) {
    let s = 0, e = 0, m = 0;
    for (let [f] of tones) { let r = placeResp(p, f), sp = clampv(f / fmin, 1, 3); s += r[0] * Math.cos(phs9 * sp + r[1]); e += r[0]; m = Math.max(m, r[0]); }
    disp.push([X(p.x), ym - s * 62]); env.push([X(p.x), ym - e * 62, ym + e * 62]); lit.push(m);
  }
  noStroke(); fill(20, 50, 57); beginShape(); vertex(x0, ym - 72); vertex(x0 + w, ym - 104); vertex(x0 + w, ym + 104); vertex(x0, ym + 72); endShape(CLOSE);
  stroke(...LINEC); strokeWeight(1.5); polyline(env.map((p) => [p[0], p[1]])); polyline(env.map((p) => [p[0], p[2]]));
  stroke(...CORAL); strokeWeight(3); polyline(disp);
  note('基底膜のゆれ（引きのばした図、たては大きく誇張。約 1/' + fmtN(fmin / 0.9, 0) + ' のスローモーション' + (two9 ? '、2 つの速さの比は 3 倍までに縮めた' : '') + '）', x0, ym - 116, INK, 14);
  note('入口（基部）：高い音。膜はせまくて、かたい', x0 + 6, ym + 122, INK, 13); textAlign(RIGHT, BASELINE); noStroke(); fill(...INK); text('膜は広くて、やわらかい。奥（頂部）：低い音', x0 + w, ym + 122);
  for (let [f, col] of tones) { let px = X(greenX(f)); stroke(...col); strokeWeight(1.5); line(px, ym - 100, px, 640); }
  // ---- 場所ごとの興奮（どの神経が働くか）
  noStroke(); for (let i = 0; i < NPL9; i++) { fill(...signColor(lit[i])); let px = X(bank9[i].x); rect(px - w / NPL9 / 2, 392, w / NPL9 + 1, 20); }
  note('各場所の神経の興奮（明るいほど強い）→ 脳は「どの場所が強いか」から音の高さを知る（位相を使う方法は 10）', x0, 432, DIMC, 13);
  // ---- 場所と周波数の対応（たては対数）
  let g = { x: x0, y: 470, w, h: Math.max(110, height - 470 - 100), x0: 0, x1: BM_LEN, y0: Math.log10(20), y1: Math.log10(21000) };
  plotAxes(g, '入口からの距離 [mm]', 'よくゆれる周波数 [Hz]（たては対数めもり）', [0, 5, 10, 15, 20, 25, 30, 35], []);
  for (let f of [100, 1000, 10000]) { let py = gY(g, Math.log10(f)); stroke(...LINEC); strokeWeight(1); line(g.x, py, g.x + g.w, py); noStroke(); fill(...DIMC); textSize(12); textAlign(RIGHT, CENTER); text(f >= 1000 ? f / 1000 + 'k' : f, g.x - 5, py); }
  let xs = [], ys = []; for (let x = 0; x <= 1.0001; x += 0.01) { xs.push((1 - x) * BM_LEN); ys.push(Math.log10(greenHz(x))); }
  drawCurve(g, ys, TEAL, 2.5, xs);
  tones.forEach(([f, col], i) => {
    let mm = (1 - greenX(f)) * BM_LEN; noStroke(); fill(...col); ellipse(gX(g, mm), gY(g, Math.log10(f)), 13, 13);
    note((i ? 'もう 1 つの音 ' : '音 ') + fmtN(f, 0) + ' Hz → 入口から ' + fmtN(mm, 1) + ' mm', g.x + g.w * 0.62, g.y + 24 + i * 24, col, 15);
  });
  note('対応の式 f = 165.4·(10^(2.1x) − 0.88)：1 kHz より上では、1 オクターブがほぼ同じ長さ（約 ' + fmtN((Math.log10(2) / 2.1) * BM_LEN, 1) + ' mm）。学習用の模型で、聞こえの検査には使えません', x0, height - 28, DIMC, 13);
  updateSound9(tones);
  if (!(audioCtx && audioCtx.state === 'running')) note('クリックで音（小さめの音量から）', width - 330, 100, GOLD, 13);
  drawSelfTest();
}
function updateSound9(tones) {            // 2 つのサイン波。高い音・低い音は人によって聞こえ方がちがうので、音量は上げない
  if (!audioCtx || audioCtx.state !== 'running') return;
  while (oscs9.length < 2) { let o = audioCtx.createOscillator(), gn = audioCtx.createGain(); gn.gain.value = 0; o.connect(gn); gn.connect(masterOut); o.start(); oscs9.push([o, gn]); }
  let now = audioCtx.currentTime;
  oscs9.forEach(([o, gn], i) => { let on = i < tones.length && !muted9; if (i < tones.length) o.frequency.setTargetAtTime(clampv(tones[i][0], 40, 16000), now, 0.03); gn.gain.setTargetAtTime(on ? (tones[i][0] > 2000 ? 0.25 : 0.5) : 0, now, 0.03); });
}
function mousePressed() { startAudio(); }
function keyPressed() {
  if (key === '2') two9 = !two9;
  if (key === RIGHT_ARROW) toneB = greenHz(clampv(greenX(toneB) - 0.02, 0.05, 0.95));
  if (key === LEFT_ARROW) toneB = greenHz(clampv(greenX(toneB) + 0.02, 0.05, 0.95));
  if (key === 'w' || key === 'W') sweep9 = !sweep9;
  if (key === 'q' || key === 'Q') muted9 = !muted9;
  return false;
}

// やってみよう
// 1. マウスを左右に動かそう。低い音と高い音で、ゆれる場所はどう動く？
// 2. 2 を押して音を 2 つにし、← → で近づけよう。山が 1 つにつながるのはどのくらい近いとき？
// 3. 100 → 200 Hz と 4000 → 8000 Hz で、場所の動く長さをくらべよう。同じ 1 オクターブでも、低い音ではどうなる？
// 4. ★ Q9 を 6 にすると、近い 2 つの音は見分けやすくなる？ ゆれが落ち着くまでの時間はどうなる？（series103 の人工内耳へつづく）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('奥のはし（x = 0）は 165.4 × 0.12 = 19.8 Hz、入口（x = 1）は約 20.7 kHz', near(greenHz(0), 19.848, 1e-9) && near(greenHz(1), 20677.07, 0.01));
  let mono = true, inv = true; for (let x = 0; x < 1; x += 0.01) { if (!(greenHz(x + 0.01) > greenHz(x))) mono = false; if (!near(greenX(greenHz(x)), x, 1e-9)) inv = false; }
  check('周波数は奥から入口へずっと上がり、逆の式で場所にもどる', mono && inv);
  let oct = (f) => greenX(2 * f) - greenX(f), okO = near(oct(4000), Math.log10(2) / 2.1, 0.005) && oct(100) < 0.75 * oct(4000);
  check('高い音では 1 オクターブがほぼ同じ長さ、低い音では短くなる', okO);
  let pf = []; for (let i = 0; i < 200; i++) pf.push(placeFilter(i / 199));
  let okp = [100, 440, 1000, 4000, 12000].every((f) => { let e = pf.map((p) => placeResp(p, f)[0]); return Math.abs(pf[argMax(e)].x - greenX(f)) < 0.006 && Math.max(...e) > 0.9; });
  check('音を入れると、いちばんゆれる場所は式の場所と一致（5 つの音で確認）', okp);
  let p = placeFilter(greenX(1000)), run = (f) => { let c = []; for (let k = 0; k < 4; k++) c.push(bqMake('bp', p.f, Q9, FS9)); let m = 0; for (let n = 0; n < 4800; n++) { let v = Math.sin((2 * Math.PI * f * n) / FS9); for (let b of c) v = bqStep(b, v); if (n > 3800) m = Math.max(m, Math.abs(v)); } return m; };
  check('実際に 4 段のフィルタへサイン波を通した大きさが、計算した利得と一致（1000 と 1300 Hz、±1 %）', near(run(1000), placeResp(p, 1000)[0], 0.01) && near(run(1300) / placeResp(p, 1300)[0], 1, 0.01));
  let lo = 0, hi = 0; for (let f = 1000; f < 2000; f += 0.5) if (placeResp(p, f)[0] >= Math.SQRT1_2) hi = f; for (let f = 1000; f > 500; f -= 0.5) if (placeResp(p, f)[0] >= Math.SQRT1_2) lo = f;
  check('1 kHz の場所の鋭さ Q = 中心 ÷ 幅 = ' + fmtN(1000 / (hi - lo), 1) + '（4 段の式 Q / √(2^(1/4) − 1) = ' + fmtN(Q9 / Math.sqrt(Math.pow(2, 0.25) - 1), 1) + '）', near(1000 / (hi - lo), Q9 / Math.sqrt(Math.pow(2, 0.25) - 1), 0.15));
  reportSelfTest();
}

// ==================================================
// ここから下は「感覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本と光：深い青緑の暗がり、サンゴ色の信号、淡い金色の刺激）
const TANK = [8, 26, 31];                // 背景（深い青緑の暗がり）
const INK = [240, 234, 220];             // 文字（オフホワイト）
const CORAL = [255, 127, 107], GOLD = [240, 206, 130], TEAL = [96, 200, 194], VIOL = [178, 158, 240], OKC = [122, 214, 150], BADC = [255, 92, 92];
const DIMC = [146, 174, 176], PANEL = [14, 40, 47], LINEC = [48, 86, 92];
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
function tankBg() { background(...TANK); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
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
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。fs は標本化周波数 [Hz]
function bqMake(type, f0, q, fs) {       // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過
  let w0 = (2 * Math.PI * f0) / fs, c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'lp') { b1 = 1 - c; b0 = b2 = (1 - c) / 2; }
  else { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0, fs };
}
function bqStep(f, x) {                  // 1 点入れて 1 点出す
  let y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
  f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y; return y;
}
function bqReset(f) { f.x1 = f.x2 = f.y1 = f.y2 = 0; }
function bqResp(f, freq) {               // 周波数 freq [Hz] での [利得, 位相]
  let w = (2 * Math.PI * freq) / f.fs, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = f.b0 + f.b1 * c1 + f.b2 * c2, ni = -(f.b1 * s1 + f.b2 * s2), dr = 1 + f.a1 * c1 + f.a2 * c2, di = -(f.a1 * s1 + f.a2 * s2);
  return [Math.hypot(nr, ni) / Math.hypot(dr, di), Math.atan2(ni, nr) - Math.atan2(di, dr)];
}
// ---- 画像の道具：img = { w, h, d }（d は明るさの配列）。ガウスのぼかしは横 → たての 2 回のたたみこみ
function gaussK(sig) {                   // 合計が 1 のガウスの重み（中心から 4σ まで）
  let r = Math.max(1, Math.ceil(4 * sig)), k = new Float64Array(2 * r + 1), s = 0;
  for (let i = -r; i <= r; i++) { k[i + r] = Math.exp((-i * i) / (2 * sig * sig)); s += k[i + r]; }
  for (let i = 0; i < k.length; i++) k[i] /= s;
  return k;
}
function blurImg(im, sig) {              // はしの外は、はしの値がつづいているとみなす
  let k = gaussK(sig), r = (k.length - 1) / 2, w = im.w, h = im.h, t = new Float64Array(w * h), o = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) { let q = x + i; q = q < 0 ? 0 : q >= w ? w - 1 : q; s += k[i + r] * im.d[y * w + q]; } t[y * w + x] = s; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) { let q = y + i; q = q < 0 ? 0 : q >= h ? h - 1 : q; s += k[i + r] * t[q * w + x]; } o[y * w + x] = s; }
  return { w, h, d: o };
}
function paintInto(pim, im, f) {         // 明るさの配列 → p5 の画像（f(値) が [r, g, b] を返す）
  pim.loadPixels();
  for (let i = 0; i < im.d.length; i++) { let c = f(im.d[i]); pim.pixels[4 * i] = c[0]; pim.pixels[4 * i + 1] = c[1]; pim.pixels[4 * i + 2] = c[2]; pim.pixels[4 * i + 3] = 255; }
  pim.updatePixels();
}
function grayOf(v) { let g = 255 * clampv(v, 0, 1); return [g, g, g]; }
function signColor(t) {                  // −1〜+1 → 青緑（−）・暗い色（0）・サンゴ色（+）
  t = clampv(t, -1, 1); let a = Math.abs(t), c = t >= 0 ? [255, 140, 110] : [70, 190, 215], z = [14, 34, 40];
  return [z[0] + (c[0] - z[0]) * a, z[1] + (c[1] - z[1]) * a, z[2] + (c[2] - z[2]) * a];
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）
const MASTER = 0.05;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.1, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
