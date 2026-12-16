// ============================================
// 15 テータの風景 ─ 【古典】 θ(τ) = 1 + 2·Σ e^(πi n² τ) の項を n = 1, 2, 3, … の順に 1 本ずつつないだ道（部分和の軌跡）を描く作品。
// τ = x + iy の y が大きいと道はすぐ止まり、y が 0 に近づくと長いらせんになる（13 のガウス和の道の、なめらかな親せき）。
// x が分数に近いところでは、らせんが規則正しい渦に分かれる。道の終点が 07 で色にした θ(τ) の値。
// マウス τ を動かす（横 = x、縦 = y）　クリック 音（n² に比例する高さの音を小さく重ねる）　A 自動で動かす　C 消す　S 画像を保存
// ============================================

const F0_15 = 55;                        // ★ 音の基本の高さ（Hz）。n 番目の音は F0_15 × n²
const NTONE15 = 8;                       // ★ 重ねる音の数（8 番目は 55 × 64 = 3520 Hz）
const SEED15 = 93;                       // ★ 自動で動かすときの種
let layer15 = null, auto15 = true, tAuto15 = 0, ph15 = [0, 0, 0, 0], tau15 = [0.5, 0.05], zoom15 = 60;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  seedRng(SEED15); ph15 = [rnd() * 6.283, rnd() * 6.283, rnd() * 6.283, rnd() * 6.283];
  layer15 = createGraphics(width, height); layer15.pixelDensity(1); layer15.background(...NIGHT);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); layer15 = createGraphics(width, height); layer15.pixelDensity(1); layer15.background(...NIGHT); }
function tauFromMouse(mx, my, w, h) { return [2 * clampv(mx / w, 0, 1), 0.0015 * Math.pow(400, clampv(1 - my / h, 0, 1))]; }   // 横 0〜2、縦は対数めもりで 0.0015〜0.6
function autoTau(t, ph) { return [1 + 0.98 * Math.sin(0.11 * t + ph[0]) * Math.cos(0.037 * t + ph[1]), 0.0015 * Math.pow(400, 0.33 + 0.3 * Math.sin(0.23 * t + ph[2]) + 0.03 * Math.sin(1.7 * t + ph[3]))]; }
function partialPath(x, y, nmax) {       // 部分和の列 [1, 1 + 2e^(πiτ), …]。項が 1e-4 より小さくなったら終わり
  let pts = [[1, 0]], re = 1, im = 0;
  for (let n = 1; n <= nmax; n++) {
    let e = 2 * Math.exp(-Math.PI * n * n * y); if (e < 1e-4) break;
    let ph = Math.PI * ((n * n * x) % 2); re += e * Math.cos(ph); im += e * Math.sin(ph); pts.push([re, im]);
  }
  return pts;
}
function toneList(y) {                   // 鳴らす音：[高さ, 音量]。音量は項の大きさ e^(−π n² y) に比例させ、合計を 1 以下に
  let out = [], tot = 0;
  for (let n = 1; n <= NTONE15; n++) { let a = Math.exp(-Math.PI * n * n * Math.min(y, 0.05) * 0.4) / n; out.push([Math.min(4000, F0_15 * n * n), a]); tot += a; }
  return out.map(([f, a]) => [f, a / Math.max(1, tot)]);
}
function playChord(y) { startAudio(); toneList(y).forEach(([f, a], i) => playTone(f, a, 1.6, 'sine', i * 0.07)); }

function draw() {
  if (auto15) { tAuto15 += 0.016; tau15 = autoTau(tAuto15, ph15); } else tau15 = tauFromMouse(mouseX, mouseY, width, height);
  let pts = partialPath(tau15[0], tau15[1], 400), big = 1; for (let p of pts) big = Math.max(big, Math.hypot(p[0], p[1]));
  zoom15 += 0.04 * (Math.min(width, height) * 0.36 / Math.max(2.2, big) - zoom15);   // 道の大きさに合わせて、ゆっくり拡大・縮小する
  let u = zoom15, cx = width / 2, cy = height / 2 + 10, g = layer15;
  g.noStroke(); g.fill(NIGHT[0], NIGHT[1], NIGHT[2], 9); g.rect(0, 0, g.width, g.height);   // 前の絵を少しずつ夜に沈める
  g.noFill(); g.strokeWeight(1.6);
  for (let i = 1; i < pts.length; i++) { let c = phaseRGB(Math.PI * i * i * tau15[0], 1); g.stroke(c[0], c[1], c[2], 120); g.line(cx + pts[i - 1][0] * u, cy - pts[i - 1][1] * u, cx + pts[i][0] * u, cy - pts[i][1] * u); }
  image(layer15, 0, 0);
  let end = pts[pts.length - 1];
  noStroke(); fill(...GOLD); circle(cx + end[0] * u, cy - end[1] * u, 9); fill(...INK); circle(cx + u, cy, 5);
  hudTitle('テータの風景：部分和のらせん', 'マウス τ を動かす（横 = x、縦 = y）　クリック 音　A 自動で動かす（今：' + (auto15 ? '自動' : 'マウス') + '）　C 消す　S 画像を保存');
  note('τ = ' + fmtN(tau15[0], 4) + ' + ' + fmtN(tau15[1], 4) + ' i　　つないだ項 ' + (pts.length - 1) + ' 本　　終点（金）= θ(τ) ≈ ' + cStr(end, 3), 30, height - 40, INK, 14);
  note('白い点 = 出発点 1。音量は小さめ（全体の音量 ' + MASTER + '）', 30, height - 18, DIMC, 12);
  drawSelfTest();
}
function mousePressed() { playChord(tau15[1]); }
function keyPressed() {
  if (key === 'a' || key === 'A') auto15 = !auto15;
  else if (key === 'c' || key === 'C') layer15.background(...NIGHT);
  else if (key === 's' || key === 'S') saveCanvas('theta_landscape', 'png');
  return false;
}

// やってみよう
// 1. A でマウスに切りかえ、マウスを画面の下のほう（y が小さい）でゆっくり横に動かそう。x = 1 の近くと x = 0, 2 の近くで、形はどう違う？
// 2. x = 2/3 や 1/2 のあたりでは、渦がいくつかの束に分かれる。13 のガウス和（N = 3 や 4）の道と見くらべよう
// 3. クリックすると、高さが 1 : 4 : 9 : 16 : … の音が重なる。ふつうの楽器の倍音（1 : 2 : 3 : …）とくらべて、どんな響き？
// 4. ★ F0_15 を 40 や 80 に変えると響きが変わる（4000 Hz より高い音は 4000 Hz に止めてある）。気に入った形で C → 少し待つ → S で保存

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let w = 0; for (let [x, y] of [[0.3, 0.2], [1.1, 0.05], [1.9, 0.01], [0.6667, 0.004]]) { let p = partialPath(x, y, 400), e = p[p.length - 1]; w = Math.max(w, cDist(e, thetaTau(x, y))); }
  check('道の終点 = θ(τ)（4 点、差 < 1e-2：1e-4 より小さい項は描かないぶんだけずれる）', w < 1e-2);
  let p0 = partialPath(0, 0.02, 400), p2 = partialPath(2, 0.02, 400), p1 = partialPath(0.37, 0.02, 400);
  check('x = 0 では道はまっすぐ右へ（虚部 0）。x = 2 でも同じ道（θ(τ + 2) = θ(τ)）', p0.every((p) => p[1] === 0) && p0.length === p2.length && p0.every((p, i) => cDist(p, p2[i]) < 1e-9) && p0.length > 10);
  let okLen = true; for (let i = 2; i < p1.length; i++) if (!(cDist(p1[i], p1[i - 1]) < cDist(p1[i - 1], p1[i - 2]))) okLen = false;
  check('項の長さ 2e^(−π n² y) は n とともに短くなる（道は内へ巻いていく）。y が小さいほど道は長い', okLen && partialPath(0.37, 0.004, 400).length > partialPath(0.37, 0.04, 400).length);
  let tl = toneList(0.01), tot = 0; for (let t of tl) tot += t[1];
  check('音：高さは ' + F0_15 + ' × n²（' + tl.map((t) => t[0]).join(', ') + ' Hz）で 4000 Hz 以下、音量の合計 ≤ 1、全体の音量 ≤ 0.1', tl.length === NTONE15 && tl.every((t, i) => t[0] === Math.min(4000, F0_15 * (i + 1) * (i + 1)) && t[0] <= 4000 && t[1] > 0) && tot <= 1 + 1e-12 && MASTER <= 0.1);
  seedRng(SEED15); let a = [rnd(), rnd(), rnd(), rnd()]; seedRng(SEED15); let b = [rnd(), rnd(), rnd(), rnd()];
  let okA = true; for (let t = 0; t < 200; t += 0.37) { let q = autoTau(t, a.map((v) => v * 6.283)); if (!(q[0] >= 0 && q[0] <= 2 && q[1] >= 0.0015 && q[1] <= 0.6)) okA = false; }
  check('自動の動き：同じ種なら同じ動き、τ はいつも 0 ≤ x ≤ 2、0.0015 ≤ y ≤ 0.6 の中', okA && a.join() === b.join());
  let m1 = tauFromMouse(0, 0, 1280, 800), m2 = tauFromMouse(1280, 800, 1280, 800), m3 = tauFromMouse(-50, 9999, 1280, 800);
  check('マウス → τ：左上 (0, 0.6)、右下 (2, 0.0015)、画面の外でも範囲の中', near(m1[0], 0) && near(m1[1], 0.6, 1e-9) && near(m2[0], 2) && near(m2[1], 0.0015, 1e-12) && m3[0] === 0 && near(m3[1], 0.0015, 1e-12));
  reportSelfTest();
}

// ==================================================
// ここから下は「テータ関数の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の格子：深い藍の地、やわらかい白の文字、金と水色のしるし）
const NIGHT = [17, 19, 46];              // 背景（夜の藍）
const INK = [234, 236, 247];             // 文字（やわらかい白）
const GOLD = [244, 200, 92], AQUA = [96, 216, 208], ROSE = [246, 138, 156], OKC = [130, 224, 154], BADC = [255, 120, 110];
const DIMC = [160, 165, 202], PANEL = [27, 30, 66], LINEC = [64, 69, 122];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function fmtE(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (v === 0) return '0'; return v.toExponential(d === undefined ? 1 : d).replace('e-', ' × 10^−').replace('e+', ' × 10^'); }
function nightBg() { background(...NIGHT); }
function hudTitle(t, sub, tier) {       // 左上の見出し・確かさの段階（【古典】）・操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  let tw = textWidth(t); fill(...GOLD); textSize(15); text(tier || '【古典】', 30 + tw + 14, 37);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// ---- 複素数の道具（[実部, 虚部] の配列）
function cAdd(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
function cSub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
function cMul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
function cDiv(a, b) { let d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }
function cAbs(a) { return Math.hypot(a[0], a[1]); }
function cArg(a) { return Math.atan2(a[1], a[0]); }
function cExp(a) { let e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; }
function cSqrt(a) { let r = Math.sqrt(cAbs(a)), t = cArg(a) / 2; return [r * Math.cos(t), r * Math.sin(t)]; }   // 実部が 0 以上の方の平方根
function cPowR(x, s) { let l = Math.log(x); return cExp([s[0] * l, s[1] * l]); }   // 正の実数 x の複素数乗 x^s
function cDist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
function cStr(a, d) { return fmtN(a[0], d) + (a[1] < -0.5 * Math.pow(10, -(d === undefined ? 2 : d)) ? ' − ' : ' + ') + fmtN(Math.abs(a[1]), d) + ' i'; }
// ---- テータ関数の値（級数を、項が 1e-17 より小さくなるまで足す）
function thetaDirect(t) {              // ϑ(t) = Σ e^(−π n² t)（n は全部の整数）。t > 0。返すのは { v: 値, terms: 足した n の数 }
  let v = 1, n = 1;
  for (; n < 5000; n++) { let e = Math.exp(-Math.PI * n * n * t); v += 2 * e; if (e < 1e-17) break; }
  return { v, terms: n };
}
function thetaFast(t) { return t >= 1 ? thetaDirect(t).v : thetaDirect(1 / t).v / Math.sqrt(t); }   // 反転公式で、いつも速い側を使う
function thetaTau(x, y) {              // θ(τ) = Σ e^(πi n² τ)、τ = x + iy（y > 0）
  let re = 1, im = 0;
  for (let n = 1; n < 400; n++) {
    let e = Math.exp(-Math.PI * n * n * y); if (e < 1e-17) break;
    let ph = Math.PI * ((n * n * x) % 2); re += 2 * e * Math.cos(ph); im += 2 * e * Math.sin(ph);
  }
  return [re, im];
}
function phaseRGB(ang, v) {            // 偏角 → 色あい、v（0〜1）→ 明るさ
  let h = ((ang / (2 * Math.PI)) % 1 + 1) % 1 * 6, k = Math.floor(h), f = h - k, s = 0.72, p = v * (1 - s), q = v * (1 - s * f), u = v * (1 - s * (1 - f));
  let c = k === 0 ? [v, u, p] : k === 1 ? [q, v, p] : k === 2 ? [p, v, u] : k === 3 ? [p, q, v] : k === 4 ? [u, p, v] : [v, p, q];
  return [255 * c[0], 255 * c[1], 255 * c[2]];
}
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）
const MASTER = 0.06;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.1, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playTone(freq, vol, dur, wave, delay) {   // 1 つの短い音：やわらかく立ち上がって消える
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime + (delay || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.02); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'sine'; o.frequency.setValueAtTime(clampv(freq, 60, 4000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
