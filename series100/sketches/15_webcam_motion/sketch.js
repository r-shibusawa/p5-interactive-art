// ============================================
// 15 カメラで動きをはかる ─ 前のコマとの差をとると、動いたところだけが残る。その重心を追えば、体に何も付けずに動きの軌跡がはかれる。
// 手順：160 × 120 の白黒画像 → |いま − 前| がしきい値を超えた点 → その重心 → 30 Hz にそろえて少しならす → 速さ・躍度
// なめらかさの目安 = √(躍度の RMS ÷ 速さの RMS) ÷ 2π [Hz]。1 つの正弦波で動くなら、その周波数そのもの。小刻みにゆれるほど大きい
// カメラが使えないときは、動く合成映像（模型）に自動で切りかわる。学習用・医療用ではありません
// 📷 カメラを使います（アドレスバーで許可。画像はブラウザの中だけで使い、どこにも送らない）
// C カメラ ／ 合成映像　T 合成映像にふるえ（模型）を足す　↑ ↓ しきい値　0 軌跡を消す　S 画像を保存
// ============================================

const PW15 = 160, PH15 = 120, FPS15 = 30;   // 解析する画像の大きさ、1 秒のコマ数
const MINPIX15 = 12;                     // これより動いた点が少なければ「動きなし」
const TREM15 = [2.5, 6];                 // ★ 合成映像のふるえの模型：大きさ [ピクセル]、周波数 [Hz]
let cap15 = null, gfx15 = null, useCam15 = true, thr15 = 28, shake15 = false, noCam15 = 0, prev15 = null, cur15 = null, img15 = null, track15 = [], cen15 = null, kf15 = 0, acc15 = 0, lastC15 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gfx15 = createGraphics(PW15, PH15); gfx15.pixelDensity(1); img15 = createImage(PW15, PH15);
  camOpen();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function path15(t, sh) { let a = sh ? TREM15[0] : 0, w = 2 * Math.PI * TREM15[1] * t; return [80 + 48 * Math.sin(2 * Math.PI * 0.30 * t) + a * Math.sin(w), 60 + 30 * Math.sin(2 * Math.PI * 0.45 * t + 0.6) + a * Math.cos(w)]; }   // 合成映像の中の「手」の中心
function synth15(k, sh) {                // k コマめの合成映像（明るさ 0〜255）：動かない背景の模様 + 明るい円 + 雑音（コマごとの種）
  let p = path15(k / FPS15, sh), a = new Float32Array(PW15 * PH15); rngPush(90000 + k);
  for (let y = 0; y < PH15; y++) for (let x = 0; x < PW15; x++) { let d = Math.hypot(x - p[0], y - p[1]), b = 62 + 16 * Math.sin(x * 0.21) * Math.cos(y * 0.17) + (y > 92 ? 18 : 0), q = clampv(11.5 - d, 0, 1); a[y * PW15 + x] = b * (1 - q) + 205 * q + 8 * (rnd() - 0.5); }
  rngPop(); return a;
}
function motionCentroid(a, b, thr) {     // 2 枚の差がしきい値を超えた点の重心（差の大きさで重みをつける）
  let sx = 0, sy = 0, sw = 0, n = 0; for (let i = 0; i < a.length; i++) { let d = Math.abs(a[i] - b[i]); if (d > thr) { let x = i % PW15; sx += d * x; sy += d * ((i - x) / PW15); sw += d; n++; } }
  return n >= MINPIX15 ? { x: sx / sw, y: sy / sw, n } : null;
}
function kinem15(pts) {                  // 30 Hz の点の列 [[x, y], …] → 速さの列、なめらかさの目安 [Hz]
  let n = pts.length; if (n < 12) return null; let w = [1, 4, 6, 4, 1];
  let sm = (c) => pts.map((p, i) => { let s = 0; for (let k = -2; k <= 2; k++) s += w[k + 2] * pts[clampv(i + k, 0, n - 1)][c]; return s / 16; }), dif = (a) => { let o = []; for (let i = 1; i < a.length; i++) o.push((a[i] - a[i - 1]) * FPS15); return o; };
  let vx = dif(sm(0).slice(2, n - 2)), vy = dif(sm(1).slice(2, n - 2)), jx = dif(dif(vx)), jy = dif(dif(vy)), sp = vx.map((v, i) => Math.hypot(v, vy[i])), vr = Math.sqrt(meanOf(sp.map((v) => v * v))), jr = Math.sqrt(meanOf(jx.map((v, i) => v * v + jy[i] * jy[i])));
  return { sp, rms: vr, hz: vr > 0.5 ? Math.sqrt(jr / vr) / (2 * Math.PI) : 0 };
}
function grabCam15() {                   // カメラ → 160 × 120 の白黒。まだなら null
  if (!cap15 || !(cap15.width > 0)) return null; let el = cap15.elt; if (!el || !(el.readyState >= 2) || !(el.videoWidth > 0)) return null;
  gfx15.image(cap15, 0, 0, PW15, PH15); gfx15.loadPixels(); let q = gfx15.pixels, a = new Float32Array(PW15 * PH15); if (!q || q.length < 4 * a.length) return null;
  for (let i = 0; i < a.length; i++) a[i] = 0.3 * q[4 * i] + 0.59 * q[4 * i + 1] + 0.11 * q[4 * i + 2]; return a;
}
function clear15() { track15 = []; prev15 = null; cen15 = null; }

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(320, 240); cap15.hide(); } catch (e) { cap15 = null; useCam15 = false; } }
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camSync(on) {                  // 使う・使わないが変わったときだけ、開くか止める
  if (on === camNow) return;
  camNow = on; if (on) camOpen(); else if (cap15) camHalt(cap15.elt);
}

function draw() {
  camSync(useCam15);
  boardBg();
  acc15 += Math.min(deltaTime, 100) / 1000;
  if (acc15 >= 1 / FPS15) {              // 30 Hz で 1 コマ進める
    acc15 = Math.min(acc15 - 1 / FPS15, 1 / FPS15); let f = null;
    if (useCam15) { f = grabCam15(); if (!f) { noCam15++; if (noCam15 > 120) { useCam15 = false; clear15(); } } else noCam15 = 0; }   // 4 秒待っても来なければ合成映像へ
    if (!useCam15) f = synth15(kf15++, shake15);
    if (f) { cur15 = f; if (prev15) { let c = motionCentroid(f, prev15, thr15); lastC15 = c ? c.n : 0; if (c) cen15 = [c.x, c.y]; if (cen15) { track15.push(cen15.slice()); if (track15.length > 150) track15.shift(); } paint15(f, prev15); } prev15 = f; }
  }
  hudTitle('カメラで動きをはかる：コマの差 → 動いた点の重心 → 軌跡・速さ・なめらかさ', 'C カメラ ／ 合成映像（今：' + (useCam15 ? 'カメラ' : '合成映像') + '）　T 合成映像のふるえ（模型）' + (shake15 ? 'ON' : 'OFF') + '　↑↓ しきい値 ' + thr15 + '　0 軌跡を消す　S 画像を保存　📷 画像はブラウザの中だけ');
  let vx = 60, vy = 140, sc = 3.6; panelBox(vx - 1, vy - 1, PW15 * sc + 2, PH15 * sc + 2);
  if (cur15) { drawingContext.imageSmoothingEnabled = false; image(img15, vx, vy, PW15 * sc, PH15 * sc); drawingContext.imageSmoothingEnabled = true; } else note('カメラを待っています…（許可が必要です。来なければ合成映像に切りかわる）', vx + 20, vy + 40, YELC, 14);
  let P = (p) => [vx + (p[0] + 0.5) * sc, vy + (p[1] + 0.5) * sc]; stroke(...YELC); strokeWeight(2.5); polyline(track15.slice(-90).map(P)); if (cen15) { let c = P(cen15); noFill(); stroke(...SKYC); strokeWeight(3); circle(c[0], c[1], 26); line(c[0] - 20, c[1], c[0] + 20, c[1]); line(c[0], c[1] - 20, c[0], c[1] + 20); }
  note('オレンジ = 前のコマからしきい値より大きく変わった点　空色 = その重心　黄色 = 3 秒ぶんの軌跡', vx, vy + PH15 * sc + 24, DIMC, 13);
  note('学習用・医療用ではありません', vx, vy + PH15 * sc + 50, REDC, 15);
  // ---- 右
  let k = kinem15(track15), x = 710; let g = { x: 720, y: 150, w: 510, h: 130, x0: -5, x1: 0, y0: 0, y1: 160 }, g2 = { x: 720, y: 340, w: 510, h: 150, x0: -5, x1: 0, y0: 0, y1: 250 };
  plotAxes(g, '', '重心の位置 [ピクセル]（空色 = 横、オレンジ = 縦）', [-5, -4, -3, -2, -1, 0], [0, 80, 160]); for (let c = 0; c < 2; c++) { stroke(...(c ? ORGC : SKYC)); strokeWeight(2); polyline(track15.map((p, i) => [gX(g, (i - track15.length + 1) / FPS15), gY(g, p[c])])); }
  plotAxes(g2, '時間 [s]（右が今）', '速さ [ピクセル/s]', [-5, -4, -3, -2, -1, 0], [0, 100, 200]);
  if (k) {
    stroke(...GRNC); strokeWeight(2); polyline(k.sp.map((v, i) => [gX(g2, (i - k.sp.length - 1) / FPS15), gY(g2, v)]));
    note('速さの RMS ' + fmtN(k.rms, 0) + ' ピクセル/s（画面の幅は 160）', x, 560, INK, 15); note('なめらかさの目安 ' + fmtN(k.hz, 2) + ' Hz（小さいほどなめらか）', x, 588, YELC, 18);
    if (!useCam15) { let q = path15((kf15 - 1.5) / FPS15, shake15); note('合成映像の本当の位置との差 ' + (cen15 ? fmtN(Math.hypot(q[0] - cen15[0], q[1] - cen15[1]), 1) : '—') + ' ピクセル', x, 616, SKYC, 14); }
  } else note('動きを待っています…', x, 560, DIMC, 15);
  note('動いた点 ' + lastC15 + ' 個。差の重心は「前の位置と今の位置のまん中」に来るので、半コマ遅れる', x, 646, DIMC, 13); note('躍度は位置を 3 回微分するので、雑音も大きくなる。だから先に少しならしている', x, 666, DIMC, 13);
  toyNote(); drawSelfTest();
}
function paint15(f, p) { img15.loadPixels(); for (let i = 0; i < f.length; i++) { let d = Math.abs(f[i] - p[i]) > thr15, v = f[i] * 0.7; img15.pixels[4 * i] = d ? 255 : v * 0.9; img15.pixels[4 * i + 1] = d ? 150 : v; img15.pixels[4 * i + 2] = d ? 60 : v * 0.97; img15.pixels[4 * i + 3] = 255; } img15.updatePixels(); }

function keyPressed() {
  if (key === 'c' || key === 'C') { useCam15 = !useCam15 && !!cap15; noCam15 = 0; clear15(); }
  if (key === 't' || key === 'T') { shake15 = !shake15; if (!useCam15) clear15(); }
  if (key === UP_ARROW) thr15 = Math.min(90, thr15 + 4);
  if (key === DOWN_ARROW) thr15 = Math.max(4, thr15 - 4);
  if (key === '0') track15 = [];
  if (key === 's' || key === 'S') saveCanvas('webcam_motion', 'png');
  return false;
}

// やってみよう
// 1. C で合成映像にして、T でふるえ（模型）を足そう。軌跡、速さ、なめらかさの目安はどう変わる？
// 2. ↓ でしきい値を 4 にすると、画面じゅうが「動いた点」になる。なぜ？ ↑ で 90 にすると？
// 3. カメラの前で手をゆっくり大きく動かそう。頭もいっしょに動くと、重心はどこへ行く？（この方法の弱点）
// 4. 11 のように「すっと動かす」のと「少しずつ動かす」のとで、なめらかさの目安をくらべよう

// ---- 自己テスト（合成映像だけを使う）
function selfTest() {
  selfTestResults = [];
  let worst = 0, n = 0, pts = [], prev = synth15(0, false); for (let k = 1; k <= 75; k++) { let f = synth15(k, false), c = motionCentroid(f, prev, 28), q = path15((k - 0.5) / FPS15, false); prev = f; if (c) { n++; worst = Math.max(worst, Math.hypot(c.x - q[0], c.y - q[1])); pts.push([c.x, c.y]); } }
  check('合成映像：追った重心は、決めた道すじから 5 ピクセル以内（最大 ' + fmtN(worst, 1) + '、' + n + ' コマ）', n >= 70 && worst < 5);
  let a = synth15(5, false); check('動いていない 2 枚の差では「動きなし」（雑音はしきい値より小さい）', motionCentroid(a, a, 28) === null && motionCentroid(a.map((v, i) => v + (i % 2 ? 8 : -8)), a, 28) === null);
  let b = new Float32Array(PW15 * PH15), c = new Float32Array(PW15 * PH15); for (let y = 40; y < 50; y++) for (let x = 100; x < 120; x++) c[y * PW15 + x] = 200; let m = motionCentroid(b, c, 28); check('四角が現れたら、その中心 (109.5, 44.5) が重心で、点の数は 200', near(m.x, 109.5, 1e-6) && near(m.y, 44.5, 1e-6) && m.n === 200);
  let mk = (f, amp) => { let o = []; for (let i = 0; i < 300; i++) o.push([80 + amp * Math.sin(2 * Math.PI * f * i / FPS15), 60 + amp * Math.cos(2 * Math.PI * f * i / FPS15)]); return kinem15(o); }, k1 = mk(0.5, 30), k2 = mk(2, 10);
  check('なめらかさの目安：0.5 Hz の円運動 → ' + fmtN(k1.hz, 3) + '、2 Hz → ' + fmtN(k2.hz, 2) + ' Hz（3 % 以内）', Math.abs(k1.hz / 0.5 - 1) < 0.03 && Math.abs(k2.hz / 2 - 1) < 0.03);
  check('速さ：半径 30・0.5 Hz の円運動 → 2π·0.5·30 = 94 ピクセル/s（2 % 以内）', Math.abs(k1.rms / (Math.PI * 30) - 1) < 0.02);
  let tr = (sh) => { let o = []; for (let i = 0; i < 150; i++) o.push(path15(i / FPS15, sh)); return kinem15(o).hz; }; check('ふるえ（模型）を足すと、目安が大きくなる（' + fmtN(tr(false), 2) + ' → ' + fmtN(tr(true), 2) + ' Hz）', tr(true) > 1.8 * tr(false) && tr(false) > 0.2);
  check('同じコマは同じ画像、ちがうコマはちがう画像', valHash(Array.from(synth15(9, false)).slice(0, 2000)) === valHash(Array.from(synth15(9, false)).slice(0, 2000)) && valHash(Array.from(synth15(9, false)).slice(0, 2000)) !== valHash(Array.from(synth15(10, false)).slice(0, 2000)));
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
