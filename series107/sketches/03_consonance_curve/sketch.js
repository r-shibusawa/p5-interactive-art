// ============================================
// 03 うなりの少ない音程 ─ 2 つの音の倍音どうしが近いと、うなり・ざらつきが出る。全部の組のぶつかりを足して、音程ごとの曲線にする。
// 純音 2 つのぶつかり d = min(a₁, a₂)·(5e^(−3.51x) − 5e^(−5.75x))、x = 0.24·|f₂ − f₁| ÷ (0.0207·min(f₁, f₂) + 18.96)
// （プロンプとレヴェルト 1965 のデータを近似した式）。曲線の谷が、6/5・5/4・4/3・3/2・5/3・2/1 などの純正の音程に重なる。
// ← → 音程を 5 セントずつ　マウス 音程　1〜7 谷へ跳ぶ　↑↓ 倍音の数　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const F003 = 261.6;                      // 下の音の高さ [Hz]
const ROLL03 = 0.88;                     // ★ 倍音の弱まり方（k 番目の強さ = ROLL^(k−1)）
const JUST03 = [[6, 5, '短3度'], [5, 4, '長3度'], [4, 3, '完全4度'], [3, 2, '完全5度'], [5, 3, '長6度'], [7, 4, '自然7度'], [2, 1, 'オクターブ']];
let cent03 = 0, n03 = 6, curve03 = [], val03 = [], t03 = 0, glow03 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); restart03();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { n03 = 6; t03 = 0; cent03 = 0; renew03(); }
function renew03() { curve03 = roughCurve(n03, 2, ROLL03, 1300, 1); val03 = valleysOf(curve03); }   // 1 セントごとに計算
function tones03() { let b = F003 * Math.pow(2, cent03 / 1200); return [partialsOf(F003, n03, 2, ROLL03), partialsOf(b, n03, 2, ROLL03)]; }

function draw() {
  hallBg();
  hudTitle('うなりの少ない音程', '← → 音程　マウスを押す 音程　1〜7 谷へ　↑↓ 倍音の数　A 自動　R はじめから　Q 音　S 画像を保存');
  if (autoOn) {                          // 谷の近くではゆっくり、ほかは少し速く動く
    let nearV = Math.min(...val03.map((v) => Math.abs(v - cent03)), 99); t03 += (deltaTime / 1000) * (nearV < 12 ? 9 : 60); if (t03 > 1300) t03 = 0; cent03 = t03;
  }
  let [ta, tb] = tones03(), cur = roughSum(ta.concat(tb)); setBank(soundOn ? ta.concat(tb) : [], 0.45);
  let g = { x: 60, y: 118, w: width - 100, h: height * 0.42, x0: 0, x1: 1300, y0: 0, y1: Math.max(...curve03) * 1.08 };
  // ---- 曲線の下を、ざらつきの色で塗る（低い所 = 霧の色、高い所 = ばら色）
  let c = drawingContext, gr = c.createLinearGradient(0, g.y, 0, g.y + g.h); gr.addColorStop(0, 'rgba(236,126,152,0.75)'); gr.addColorStop(0.55, 'rgba(150,104,172,0.45)'); gr.addColorStop(1, 'rgba(160,194,214,0.18)');
  c.save(); c.fillStyle = gr; c.beginPath(); c.moveTo(gX(g, 0), g.y + g.h); for (let q = 0; q <= 1300; q += 3) c.lineTo(gX(g, q), gY(g, curve03[q])); c.lineTo(gX(g, 1300), g.y + g.h); c.closePath(); c.fill(); c.restore();
  drawCurve(g, curve03, INK, 2.5); stroke(...LINEC); strokeWeight(1); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h);
  for (let q = 0; q <= 1200; q += 100) say(q, gX(g, q), g.y + g.h + 20, DIMC, 12, CENTER); say('音程 [セント]（100 = 鍵盤の半音 1 つ）', g.x + g.w, g.y + g.h + 40, DIMC, 13, RIGHT); say('ぶつかり（ざらつき）の合計', g.x, g.y - 10, INK, 14);
  JUST03.forEach((j, i) => {             // 純正の音程の位置
    let q = 1200 * Math.log2(j[0] / j[1]), hit = val03.some((v) => Math.abs(v - q) <= 6), x = gX(g, q); stroke(BRASS[0], BRASS[1], BRASS[2], hit ? 170 : 60); strokeWeight(1); line(x, g.y + 26, x, g.y + g.h);
    say(j[0] + '/' + j[1], x, g.y + 6, hit ? BRASS : DIMC, 15, CENTER); say(j[2], x, g.y + 22, DIMC, 11, CENTER);
  });
  for (let v of val03) glowDot(gX(g, v), gY(g, curve03[v]), 5, BRASS);
  let px = gX(g, cent03), py = gY(g, cur); stroke(...ROSE); strokeWeight(2); line(px, g.y + 28, px, g.y + g.h); glowDot(px, py, 8, ROSE, 70);
  // ---- 下：2 つの音の倍音のはしご。近い組ほど、間が赤く光る
  let y1 = height * 0.42 + 200, y2 = y1 + 110, fx = (f) => 60 + (width - 330) * clampv(Math.log2(f / 230) / Math.log2(5600 / 230), 0, 1), mx = 0.25;
  for (let a of ta) for (let b of tb) { let d = pairRough(a[0], b[0], a[1], b[1]); if (d > 0.02) { stroke(...ROSE, 255 * clampv(d / 0.9, 0.06, 1)); strokeWeight(2 + 12 * clampv(d, 0, 1)); line(fx(a[0]), y1 + 8, fx(b[0]), y2 - 8); } }
  for (let a of ta) for (let b of tb) if (Math.abs(1200 * Math.log2(a[0] / b[0])) < 4) { stroke(...BRASS); strokeWeight(3); line(fx(a[0]), y1, fx(b[0]), y2); }
  for (let [t, y, col, nm] of [[ta, y1, MIST, '下の音'], [tb, y2, BRASS, '上の音']]) { stroke(...LINEC); strokeWeight(1); line(60, y, width - 270, y); t.forEach((p, i) => { glowDot(fx(p[0]), y, 3 + 7 * p[1], col, 30); say(i + 1, fx(p[0]), y === y1 ? y - 18 : y + 28, DIMC, 12, CENTER); }); say(nm, width - 258, y + 5, col, 14); }
  say('倍音のはしご：ばら色の帯 = 近すぎてぶつかる組、金色の線 = ぴったり重なる組', 60, y2 + 54, DIMC, 13);
  let bx = width - 190; say(fmtN(cent03, 0) + ' セント', bx, y1 + 22, INK, 24); say('比 ' + fmtN(Math.pow(2, cent03 / 1200), 3), bx, y1 + 46, DIMC, 14); say('ぶつかり ' + fmtN(cur, 2), bx, y1 + 70, ROSE, 15); say('倍音 ' + n03 + ' 本ずつ', bx, y1 + 94, DIMC, 14);
  soundBadge(); autoBadge(); drawSelfTest();
}
function setCent03() { if (mouseY > 100 && mouseY < 118 + height * 0.42 + 10) { autoOn = false; cent03 = clampv(((mouseX - 60) / (width - 100)) * 1300, 0, 1300); } }
function mousePressed() { firstClick(); setCent03(); return false; }
function mouseDragged() { setCent03(); return false; }
function keyPressed() {
  if (commonKey('consonance_curve', restart03)) { t03 = cent03; return false; }
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { autoOn = false; cent03 = clampv(5 * Math.round((cent03 + (key === RIGHT_ARROW ? 5 : -5)) / 5), 0, 1300); }
  if (key >= '1' && key <= '7' && val03.length) { autoOn = false; let q = 1200 * Math.log2(JUST03[+key - 1][0] / JUST03[+key - 1][1]); cent03 = val03.reduce((a, b) => (Math.abs(b - q) < Math.abs(a - q) ? b : a)); }
  if (key === UP_ARROW || key === DOWN_ARROW) { n03 = clampv(n03 + (key === UP_ARROW ? 1 : -1), 1, 8); renew03(); }
  return false;
}

// やってみよう
// 1. 4（完全5度）に跳んでから、← → で少しずらそう。金色の線はどうなる？ 音はどう変わる？
// 2. 鍵盤の長3度は 400 セント、5/4 は約 386 セント。ぶつかりはどれだけちがう？
// 3. ↓ で倍音を 1 本（純音）にすると、谷はいくつ残る？ 「協和」には何が必要だった？
// 4. 谷が浅い 7/4 は、どの倍音とどの倍音が重なっている？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let c = roughCurve(6, 2, 0.88, 1300, 1), v = valleysOf(c), want = [6 / 5, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 7 / 4, 2].map((r) => 1200 * Math.log2(r));
  check('倍音 6 本の曲線の谷は 7 つで、6/5・5/4・4/3・3/2・5/3・7/4・2/1 から ±6 セント以内（' + v.join('、') + '）', v.length === 7 && v.every((q, i) => Math.abs(q - want[i]) <= 6));
  check('いちばん深い谷はオクターブ（同じ音どうしをのぞく）', v.length > 1 && v.reduce((a, b) => (c[b] < c[a] ? b : a)) === 1200);
  check('オクターブの次に深い谷は完全5度（3/2）', v.filter((q) => q < 1100).reduce((a, b) => (c[b] < c[a] ? b : a)) === 702);
  let bx = 0, bv = 0; for (let x = 0; x < 3; x += 0.0005) { let d = 5 * (Math.exp(-3.51 * x) - Math.exp(-5.75 * x)); if (d > bv) { bv = d; bx = x; } }
  check('純音どうしのぶつかりは、x = ln(5.75/3.51) ÷ (5.75 − 3.51) ≒ 0.22 で最大', near(bx, Math.log(5.75 / 3.51) / 2.24, 0.001) && pairRough(500, 500, 1, 1) === 0);
  check('ぶつかりは 2 つの音を入れかえても同じで、遠くはなれると消える', near(pairRough(300, 330, 1, 0.5), pairRough(330, 300, 0.5, 1), 1e-12) && pairRough(300, 330, 1, 0.5) > 0.1 && pairRough(300, 900, 1, 1) < 0.01);
  check('純音 2 つ（倍音 1 本）の曲線には、谷が 1 つもない', valleysOf(roughCurve(1, 2, 0.88, 1300, 1)).length === 0);
  let s1 = roughSum(partialsOf(261.6, 6, 2, 0.88)), dbl = roughSum(partialsOf(261.6, 6, 2, 0.88).map((p) => [p[0], 2 * p[1]])); check('全部の成分を 2 倍の強さにすると、ぶつかりの合計も 2 倍', s1 > 0.01 && near(dbl, 2 * s1, 1e-9));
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
