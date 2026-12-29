// ============================================
// 04 音色が変われば協和も変わる ─ 倍音を引きのばすと、ぶつかりの谷も動く。「協和は音程だけでは決まらない」。
// 倍音 k の高さ = f₀·s^(log₂k)。s = 2 ならふつうの倍音（k·f₀）、s = 2.1 なら引きのばした倍音。谷は 1200·log₂s セントへ動く。
// 上の地図は、たて = 引きのばし s、よこ = 音程、色 = ぶつかりの合計（03 と同じ式）。下の曲線は、いまの s の切り口。
// ← → 引きのばし s　1 s = 2.0　2 s = 2.1　3 s = 1.9　Z 鳴らす音程（1200 セント／引きのばしたオクターブ）　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const N04 = 6, ROLL04 = 0.88, SLO = 1.9, SHI = 2.2;      // ★ 倍音の本数と弱まり方、s の範囲
const CX04 = 5, NX04 = 281, NY04 = 61;   // 地図の細かさ：よこ 5 セントごと（0〜1400）、たて 61 段
let oct04 = 2, wide04 = false, map04 = null, row04 = 0, img04 = null, cur04 = [], ref04 = null, t04 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); ref04 = roughCurve(N04, 2, ROLL04, 1400, CX04); img04 = createImage(NX04, NY04); restart04();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { oct04 = 2; wide04 = false; t04 = 0; cur04 = roughCurve(N04, oct04, ROLL04, 1400, CX04); }
function shade04(v) { let t = clampv(v / 3.2, 0, 1); return t < 0.3 ? mixCol([240, 214, 160], [96, 70, 120], t / 0.3) : t < 0.7 ? mixCol([96, 70, 120], [170, 74, 118], (t - 0.3) / 0.4) : mixCol([170, 74, 118], [246, 142, 150], (t - 0.7) / 0.3); }   // 低い = 明るい金色の谷
function buildRows04(n) {                // 地図は 1 コマに n 段ずつ作る（重くしない）
  if (row04 >= NY04) return; img04.loadPixels();
  for (let k = 0; k < n && row04 < NY04; k++, row04++) { let c = roughCurve(N04, SLO + ((SHI - SLO) * row04) / (NY04 - 1), ROLL04, 1400, CX04), y = NY04 - 1 - row04; for (let x = 0; x < NX04; x++) { let q = shade04(c[x]), i = 4 * (y * NX04 + x); img04.pixels[i] = q[0]; img04.pixels[i + 1] = q[1]; img04.pixels[i + 2] = q[2]; img04.pixels[i + 3] = 255; } }
  img04.updatePixels();
}
function targetC04() { return wide04 ? 1200 * Math.log2(oct04) : 1200; }

function draw() {
  hallBg(); buildRows04(2);
  hudTitle('音色が変われば協和も変わる', '← → 引きのばし s　1 ふつう 2.0　2 引きのばす 2.1　3 ちぢめる 1.9　Z 鳴らす音程　A 自動　R はじめから　Q 音　S 画像を保存');
  if (autoOn) { t04 += deltaTime / 1000; let p = t04 % 16; oct04 = 2 + 0.1 * (p < 3 ? 0 : p < 7 ? (p - 3) / 4 : p < 12 ? 1 : 1 - (p - 12) / 4); wide04 = p > 9 && p < 12; }
  cur04 = roughCurve(N04, oct04, ROLL04, 1400, CX04);
  let ta = partialsOf(261.6, N04, oct04, ROLL04), tc = targetC04(), tb = partialsOf(261.6 * Math.pow(2, tc / 1200), N04, oct04, ROLL04), all = ta.concat(tb), now = roughSum(all); setBank(soundOn ? all : [], 0.45);
  let x0 = 70, w = width * 0.64, y0 = 112, h = height * 0.43, X = (c) => x0 + (w * c) / 1400, Y = (s) => y0 + h * (1 - (s - SLO) / (SHI - SLO));
  // ---- 地図
  drawingContext.save(); drawingContext.beginPath(); drawingContext.roundRect(x0, y0, w, h, 10); drawingContext.clip(); drawingContext.imageSmoothingEnabled = true; image(img04, x0, y0, w, h); drawingContext.restore();
  let ov = []; for (let s = SLO; s <= SHI + 1e-9; s += 0.01) ov.push([X(1200 * Math.log2(s)), Y(s)]); stroke(...HALL); strokeWeight(1.5); drawingContext.setLineDash([3, 6]); polyline(ov); line(X(1200), y0, X(1200), y0 + h); drawingContext.setLineDash([]);
  stroke(...INK); strokeWeight(2); line(x0, Y(oct04), x0 + w, Y(oct04)); glowDot(X(tc), Y(oct04), 7, INK, 70);
  for (let s of [1.9, 2, 2.1, 2.2]) say(fmtN(s, 1), x0 - 8, Y(s) + 4, DIMC, 13, RIGHT); say('s', x0 - 34, y0 + h / 2, INK, 16); say('明るい金色 = ぶつかりの少ない谷。谷のすじは、s といっしょに右へ流れる', x0, y0 - 10, DIMC, 13);
  // ---- いまの s の切り口（よこ軸は地図と共通）
  let g = { x: x0, y: y0 + h + 44, w, h: height * 0.24, x0: 0, x1: 1400, y0: 0, y1: Math.max(...ref04, ...cur04) * 1.06 }; panelBox(g.x, g.y, g.w, g.h, 10); let xs = ref04.map((_, i) => i * CX04);
  drawCurve(g, ref04, [...DIMC, 130], 1.5, xs); let c = drawingContext; c.save(); c.fillStyle = 'rgba(224,180,100,0.16)'; c.beginPath(); c.moveTo(X(0), g.y + g.h); cur04.forEach((v, i) => c.lineTo(X(i * CX04), gY(g, v))); c.lineTo(X(1400), g.y + g.h); c.closePath(); c.fill(); c.restore(); drawCurve(g, cur04, BRASS, 2.5, xs);
  stroke(...ROSE); strokeWeight(2); line(X(tc), g.y, X(tc), g.y + g.h); glowDot(X(tc), gY(g, now), 7, ROSE, 70); for (let q = 0; q <= 1400; q += 200) say(q, X(q), g.y + g.h + 18, DIMC, 12, CENTER); say('音程 [セント]', X(1400), g.y + g.h + 36, DIMC, 13, RIGHT);
  say('金色 = いまの音色、灰色 = ふつうの倍音（s = 2）', g.x + 12, g.y - 10, DIMC, 13);
  // ---- 右：倍音の並び（たて = 高さ）と、ぶつかりの強さ
  let rx = x0 + w + 40, rw = width - rx - 34, ry = 112, rh = height * 0.43; panelBox(rx, ry, rw, rh); let fy = (f) => ry + rh - 26 - (rh - 60) * clampv(Math.log2(f / 230) / Math.log2(4400 / 230), 0, 1);
  for (let a of ta) for (let b of tb) { let d = pairRough(a[0], b[0], a[1], b[1]); if (d > 0.02) { stroke(...ROSE, 255 * clampv(d, 0.1, 1)); strokeWeight(1 + 8 * clampv(d, 0, 1)); line(rx + rw * 0.36, fy(a[0]), rx + rw * 0.64, fy(b[0])); } }
  ta.forEach((p) => { stroke(...MIST); strokeWeight(2 + 4 * p[1]); line(rx + rw * 0.16, fy(p[0]), rx + rw * 0.36, fy(p[0])); }); tb.forEach((p) => { stroke(...BRASS); strokeWeight(2 + 4 * p[1]); line(rx + rw * 0.64, fy(p[0]), rx + rw * 0.84, fy(p[0])); });
  say('下の音', rx + rw * 0.26, ry + 26, MIST, 14, CENTER); say('上の音', rx + rw * 0.74, ry + 26, BRASS, 14, CENTER);
  say('s = ' + fmtN(oct04, 3), rx, g.y + 14, INK, 26); say('鳴らす音程 ' + fmtN(tc, 0) + ' セント', rx, g.y + 44, ROSE, 16); say(wide04 ? '（引きのばしたオクターブ 1200·log₂s）' : '（ふつうのオクターブ）', rx, g.y + 66, DIMC, 13);
  say('ぶつかり ' + fmtN(now, 2), rx, g.y + 98, INK, 16); hbar(rx, g.y + 110, rw, 14, now / 2.4, now < 0.6 ? BRASS : ROSE);
  sayBox(now < 0.6 ? '倍音がそろって、うなりが少ない。' : '同じ「オクターブ」でも、倍音がずれて、ぶつかり合う。', rx, g.y + 152, rw, INK, 14);
  soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { firstClick(); return false; }
function keyPressed() {
  if (commonKey('timbre_and_tuning', restart04)) return false;
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { autoOn = false; oct04 = clampv(Math.round(oct04 * 200 + (key === RIGHT_ARROW ? 1 : -1)) / 200, SLO, SHI); }
  if (key === '1' || key === '2' || key === '3') { autoOn = false; oct04 = [2, 2.1, 1.9][+key - 1]; }
  if (key === 'z' || key === 'Z') { autoOn = false; wide04 = !wide04; }
  return false;
}

// やってみよう
// 1. 2（s = 2.1）にして、Z で 2 つの音程を聞きくらべよう。「ふつうのオクターブ」がにごって聞こえるのはなぜ？
// 2. 地図の谷のすじは、オクターブのほかに何本見える？ それぞれ s = 2 のとき何セント？
// 3. ★ N04 を 3 にすると、すじは減る？ ROLL04 を 0.6 にすると？
// 4. 鐘や木琴のように倍音がそろわない楽器には、どんな音階が合うだろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let deep = (s) => { let c = roughCurve(N04, s, ROLL04, 1400, 1), v = valleysOf(c).filter((q) => q > 1000); return v.length ? v.reduce((a, b) => (c[b] < c[a] ? b : a)) : -1; };
  let d = [1.95, 2, 2.05, 2.1].map(deep), e = [1.95, 2, 2.05, 2.1].map((s) => 1200 * Math.log2(s));
  check('オクターブの谷は、引きのばした比 1200·log₂s へ動く（' + d.join('・') + ' セント、±2）', d.every((v, i) => Math.abs(v - e[i]) <= 2) && d[3] - d[1] > 80);
  let c21 = roughCurve(N04, 2.1, ROLL04, 1400, 1), c20 = roughCurve(N04, 2, ROLL04, 1400, 1);
  check('s = 2.1 の音色では、1200 セントはもう谷ではなく、ぶつかりは 10 倍以上（' + fmtN(c20[1200]) + ' → ' + fmtN(c21[1200]) + '）', c21[1200] > 10 * c20[1200] && !valleysOf(c21).some((v) => Math.abs(v - 1200) < 30));
  check('引きのばした音色でも、引きのばしたオクターブならぶつかりは小さい', c21[1284] < 0.15 && c21[1284] < 0.1 * c21[1200]);
  let p = partialsOf(200, 6, 2, 0.88), q = partialsOf(200, 6, 2.1, 0.88); check('s = 2 は整数倍の倍音。s = 2.1 では 2 番目が 2.1 倍、4 番目が 2.1² 倍', p.every((v, i) => near(v[0], 200 * (i + 1), 1e-9)) && near(q[1][0], 420, 1e-9) && near(q[3][0], 882, 1e-9));
  let up = partialsOf(200 * 2.1, 6, 2.1, 0.88); check('比 s だけ上の音の 1・2・3 番目は、下の音の 2・4・6 番目にぴったり重なる', [0, 1, 2].every((i) => near(up[i][0], q[2 * i + 1][0], 1e-9)));
  let f20 = valleysOf(c20).filter((v) => v > 600 && v < 800)[0], f21 = valleysOf(c21).filter((v) => v > 600 && v < 800)[0]; check('完全5度の谷も同じ向きに動く（' + f20 + ' → ' + f21 + '。log₂3 − 1 倍のところ）', near(f21, 1200 * Math.log2(2.1) * (Math.log2(3) - 1), 3) && f21 - f20 > 30);
  reportSelfTest();
}

// ==================================================
// ここから下は「音の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜のホール：なすび色の暗がり、真ちゅう、ばら色、うすい霧の色）
const HALL = [22, 13, 27];               // 背景（なすび色の暗がり）
const INK = [246, 237, 226];             // 文字（オフホワイト）
const BRASS = [224, 180, 100], ROSE = [236, 126, 152], MIST = [160, 194, 214], PLUM = [150, 104, 172], OKC = [150, 212, 172], BADC = [255, 96, 96];
const DIMC = [180, 164, 184], PANEL = [36, 23, 43], LINEC = [84, 62, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hallBg() {                      // 舞台のあかりのような、まるくやわらかい背景
  background(...HALL);
  let c = drawingContext, g = c.createRadialGradient(width * 0.5, height * 1.05, 40, width * 0.5, height * 1.05, Math.max(width, height) * 0.85);
  g.addColorStop(0, 'rgba(112,52,86,0.42)'); g.addColorStop(0.5, 'rgba(62,32,66,0.25)'); g.addColorStop(1, 'rgba(22,13,27,0)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(PANEL[0], PANEL[1], PANEL[2], 215); rect(x, y, w, h, r === undefined ? 14 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function glowDot(x, y, r, col, a) {      // ぼんやり光る点
  noStroke(); for (let k = 3; k >= 1; k--) { fill(col[0], col[1], col[2], (a === undefined ? 40 : a) / k); ellipse(x, y, r * (2 + k * 1.1), r * (2 + k * 1.1)); }
  fill(...col); ellipse(x, y, r * 2, r * 2);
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
// ---- 2 つの純音のぶつかり（プロンプとレヴェルトのデータを、式で近似したもの）
function pairRough(f1, f2, a1, a2) { let x = (0.24 * Math.abs(f2 - f1)) / (0.0207 * Math.min(f1, f2) + 18.96); return Math.min(a1, a2) * 5 * (Math.exp(-3.51 * x) - Math.exp(-5.75 * x)); }
function partialsOf(f0, n, oct, roll) {  // 倍音 k = 1..n。oct = 2 なら k·f0（ふつうの倍音）、2.1 なら引きのばした倍音。強さは roll^(k−1)
  let o = []; for (let k = 1; k <= n; k++) o.push([f0 * Math.pow(oct, Math.log2(k)), Math.pow(roll, k - 1)]); return o;
}
function roughSum(ps) { let s = 0; for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) s += pairRough(ps[i][0], ps[j][0], ps[i][1], ps[j][1]); return s; }
function roughCurve(n, oct, roll, hi, stepC) {   // 音程 0〜hi セントの、ぶつかりの合計
  let c = [], a = partialsOf(261.6, n, oct, roll); for (let q = 0; q <= hi; q += stepC) c.push(roughSum(a.concat(partialsOf(261.6 * Math.pow(2, q / 1200), n, oct, roll)))); return c;
}
function valleysOf(c) { let m = []; for (let i = 1; i < c.length - 1; i++) if (c[i] < c[i - 1] && c[i] <= c[i + 1]) m.push(i); return m; }   // 谷（両どなりより低い所）の番号
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function nowS() { return performance.now() / 1000; }
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
function whenAt(te) { return audioCtx.currentTime + Math.max(0, te - nowS()) + 0.03; }   // 画面の時刻 te [秒] → 音の時刻
function playTone(ps, te, dur, atk, vol) {   // ps = [[周波数, 強さ], …] を時刻 te から dur 秒。atk 秒で立ち上がり、最後は 0 へ
  if (!soundOn || !ps.length) return; let t = whenAt(te), g = audioCtx.createGain(), tot = 0; for (let p of ps) tot += p[1];
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.6, vol), t + atk); g.gain.setTargetAtTime(Math.min(0.6, vol) * 0.5, t + atk, dur * 0.3); g.gain.setTargetAtTime(0, t + Math.max(atk, dur * 0.8), dur * 0.06 + 0.01); g.connect(masterOut.inlet);
  for (let p of ps) { if (p[0] > 9000) continue; let o = audioCtx.createOscillator(), a = audioCtx.createGain(); o.frequency.value = p[0]; a.gain.value = p[1] / tot; o.connect(a); a.connect(g); o.start(t); o.stop(t + dur * 1.4 + 0.1); }
}
function playBuf(x, fs, te, vol, looped) {   // 計算した波 x をそのまま鳴らす → 止めるための { src, g }
  if (!soundOn) return null; let b = audioCtx.createBuffer(1, x.length, fs), d = b.getChannelData(0), t = whenAt(te); for (let i = 0; i < x.length; i++) d[i] = x[i];
  let src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = b; src.loop = !!looped; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.8, vol), t + (looped ? 0.08 : 0.002)); src.connect(g); g.connect(masterOut.inlet); src.start(t); return { src, g };
}
function fadeOut(h) { if (!h) return; let t = audioCtx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, 0.04); h.src.stop(t + 0.35); }
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? BRASS : DIMC, 13); }
// ---- 共通のキー：A 自動　R はじめから　Q 音　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'q' || key === 'Q') { toggleSound(); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ROSE : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
