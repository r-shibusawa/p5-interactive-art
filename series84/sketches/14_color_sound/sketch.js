// ============================================
// 14 色を聞く 🔊 ─ 配色の 5 色を、和音にして鳴らす。色相（0〜360°）を 30° ずつ 12 に分けて音の高さ（ド〜シ）に、
// 明るさ L をオクターブ（暗い = 低い、明るい = 高い）に、鮮やかさ C を音量にする。灰色（C = 0）は鳴らない。
// 配色を変えると和音が変わる。補色の配色は半音 6 つはなれた音、類似色はとなりの音どうしになる。音量は小さめ
// スペース・クリック 鳴らす / 1 補色 / 2 三色 / 3 類似色 / ← → 色相を回す（移調）/ ↑↓ 全体を明るく・暗く / N 新しい配色 / M 音 オン ⇔ オフ
// ============================================

const NOTES14 = ['ド', 'ド♯', 'レ', 'レ♯', 'ミ', 'ファ', 'ファ♯', 'ソ', 'ソ♯', 'ラ', 'ラ♯', 'シ'];
const LS14 = [0.35, 0.5, 0.62, 0.75, 0.88];    // ★ 5 色の明るさ
const VMAX14 = 0.3;                            // ★ 1 つの音のいちばん大きな音量（全体の MASTER がさらに小さくする）
const OFFS14 = { 1: [0, 180], 2: [0, 120, 240], 3: [-30, 0, 30] };
let mode14 = 1, baseH14 = 20, seed14 = 3, cols14 = [], mute14 = false, lit14 = [], litT14 = -99, shiftL14 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  remake14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function semitoneOf(h) { return ((Math.round((((h % 360) + 360) % 360) / 30) % 12) + 12) % 12; }   // 色相 → 0〜11（ド〜シ）
function octaveOf(L) { return 3 + Math.floor(clampv(L, 0, 0.999) * 3); }                             // 明るさ → 3〜5
function freqOf(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }                               // ラ（69 番）= 440 Hz
function midiOf(lch) { return 12 * (octaveOf(lch[0]) + 1) + semitoneOf(lch[2]); }
function volOf(C) { return VMAX14 * clampv(C / 0.2, 0, 1); }
function remake14() {
  let hs = OFFS14[mode14].map((o) => (((baseH14 + o) % 360) + 360) % 360); rngPush(seed14 * 17 + mode14); cols14 = [];
  for (let k = 0; k < 5; k++) { let L = clampv(LS14[k] + shiftL14, 0.05, 0.97), lch = clipChroma([L, rndRange(0.05, 0.18), hs[(k + rndInt(hs.length)) % hs.length]]); cols14.push({ lch, rgb: lchToRgb(lch) }); }
  rngPop();
}
function playChord() {
  startAudio(); lit14 = cols14.map((c) => midiOf(c.lch)); litT14 = millis();
  if (mute14) return;
  cols14.forEach((c, k) => { let v = volOf(c.lch[1]); if (v > 0.005) playTone(freqOf(midiOf(c.lch)), v, 1.6, 'triangle', 0.07 * k); });
}

function draw() {
  paperBoard();
  hudTitle('色を聞く 🔊：色相 → 音の高さ、明るさ → オクターブ、鮮やかさ → 音量', 'スペース・クリック 鳴らす　1 補色　2 三色　3 類似色　← → 色相を回す（移調）　↑↓ 全体を明るく・暗く　N 新しい配色　M 音 オン ⇔ オフ（音量は小さめ）');
  // ---- 上：5 色と、その音
  for (let k = 0; k < 5; k++) {
    let c = cols14[k], x = 30 + k * 150, y = 110, m = midiOf(c.lch), on = millis() - litT14 < 1600;
    noStroke(); fill(...to255(c.rgb)); rect(x, y, 136, 136, 6);
    if (on) { noFill(); stroke(...INK); strokeWeight(3); rect(x - 4, y - 4, 144, 144, 8); }
    note(NOTES14[semitoneOf(c.lch[2])] + '（' + octaveOf(c.lch[0]) + '）', x, y + 164, INK, 18);
    note(freqOf(m).toFixed(1) + ' Hz　音量 ' + volOf(c.lch[1]).toFixed(2), x, y + 186, DIMC, 12);
    note('h ' + Math.round(c.lch[2]) + '°  L ' + c.lch[0].toFixed(2) + '  C ' + c.lch[1].toFixed(2), x, y + 204, DIMC, 11);
  }
  // ---- 右上：色相の輪と 12 の音
  let cx = 1060, cy = 240, R = 120;
  for (let s = 0; s < 12; s++) {
    let a0 = ((s * 30 - 15) * Math.PI) / 180, a1 = ((s * 30 + 15) * Math.PI) / 180;
    noStroke(); fill(...to255(lchToRgb([0.75, 0.1, s * 30]))); arc(cx, cy, 2 * R, 2 * R, a0, a1, PIE);
    fill(...INK); textSize(12); textAlign(CENTER, CENTER); text(NOTES14[s], cx + (R + 18) * Math.cos((s * 30 * Math.PI) / 180), cy + (R + 18) * Math.sin((s * 30 * Math.PI) / 180));
  }
  noStroke(); fill(...PAPER); circle(cx, cy, R);
  for (let c of cols14) { let a = (c.lch[2] * Math.PI) / 180, r = R * (0.55 + 0.4 * c.lch[0]); stroke(...INK); strokeWeight(1.5); fill(...to255(c.rgb)); circle(cx + r * Math.cos(a), cy + r * Math.sin(a), 18); }
  note('色相 30° ごとに半音 1 つ', cx - 80, cy + R + 50, DIMC, 12);
  // ---- 下：けん盤（オクターブ 3〜5）
  let kx = 30, ky = 470, ww = 28, wh = 150, whites = [0, 2, 4, 5, 7, 9, 11], on = millis() - litT14 < 1600;
  for (let o = 3; o <= 5; o++) whites.forEach((s, i) => {
    let x = kx + ((o - 3) * 7 + i) * ww, m = 12 * (o + 1) + s, hit = cols14.findIndex((c) => midiOf(c.lch) === m);
    stroke(...LINEC); strokeWeight(1); fill(...(hit >= 0 ? to255(cols14[hit].rgb) : [255, 255, 255])); rect(x, ky, ww - 1, wh, 0, 0, 4, 4);
    if (s === 0) { noStroke(); fill(...DIMC); textSize(11); textAlign(CENTER, TOP); text('ド' + o, x + ww / 2, ky + wh + 4); }
  });
  for (let o = 3; o <= 5; o++) [1, 3, 6, 8, 10].forEach((s) => {
    let pos = { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 }[s], x = kx + ((o - 3) * 7 + pos) * ww - 9, m = 12 * (o + 1) + s, hit = cols14.findIndex((c) => midiOf(c.lch) === m);
    noStroke(); fill(...(hit >= 0 ? to255(cols14[hit].rgb) : INK)); rect(x, ky, 18, 92, 0, 0, 3, 3);
    if (hit >= 0) { stroke(...PAPER); strokeWeight(2); noFill(); rect(x + 2, ky + 2, 14, 88); }
  });
  if (on) note('♪ 鳴っている', kx, ky - 12, MAG, 14);
  let rx = 660; panelBox(rx, 430, 580, 230);
  note(['', '補色：半音 6 つはなれた 2 つの音（ぶつかり合う響き）', '三色：半音 4 つずつ（明るい・あいまいな響き）', '類似色：となりの音どうし（濁った・やわらかい響き）'][mode14], rx + 16, 460, INK, 15);
  note('音の高さ = 440 × 2^((番号 − 69) / 12) Hz', rx + 16, 492, INK, 14);
  note('番号 = 12 × (オクターブ + 1) + 半音（ド = 0 … シ = 11）', rx + 16, 516, DIMC, 13);
  note('オクターブ = 3 + ⌊L × 3⌋（L は 0〜1）', rx + 16, 538, DIMC, 13);
  note('音量 = ' + VMAX14 + ' × min(1, C / 0.2)　全体の音量 ' + MASTER + '（0.1 以下）', rx + 16, 560, DIMC, 13);
  note('音：' + (mute14 ? 'オフ' : audioCtx && audioCtx.state === 'running' ? 'オン（小さめ）' : 'クリックかスペースで開始'), rx + 16, 596, mute14 ? RUST : TEAL, 14);
  note('種 ' + seed14 + '　基準の色相 ' + Math.round(baseH14) + '°　明るさのずらし ' + shiftL14.toFixed(1), rx + 16, 622, DIMC, 13);
  note('色と音の対応は「決め方の 1 つ」。正解はない。自分の対応を作ってみよう', 30, 700, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { playChord(); }
function keyPressed() {
  startAudio();
  if (key === ' ') playChord();
  if (key >= '1' && key <= '3') { mode14 = +key; remake14(); playChord(); }
  if (key === RIGHT_ARROW) { baseH14 = (baseH14 + 30) % 360; remake14(); playChord(); }
  if (key === LEFT_ARROW) { baseH14 = (baseH14 + 330) % 360; remake14(); playChord(); }
  if (key === UP_ARROW) { shiftL14 = Math.min(0.3, shiftL14 + 0.1); remake14(); playChord(); }
  if (key === DOWN_ARROW) { shiftL14 = Math.max(-0.3, shiftL14 - 0.1); remake14(); playChord(); }
  if (key === 'n' || key === 'N') { seed14++; remake14(); playChord(); }
  if (key === 'm' || key === 'M') mute14 = !mute14;
  return false;
}

// やってみよう
// 1. 1・2・3 を切りかえて、配色の印象と和音の印象が似ているか聞きくらべよう
// 2. ← → で色相を回すと、和音の形はそのまま高さだけ変わる（移調）。なぜ？
// 3. ↑↓ で全体を明るくすると、音はどうなる？
// 4. ★ semitoneOf を「色相 60° で全音（半音 2 つ）」に変えて、ちがう対応を作ろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('色相 0° と 360° は同じ音、30° 進むと半音 1 つ上（12 で一周）', semitoneOf(0) === semitoneOf(360) && semitoneOf(-30) === 11 && Array.from({ length: 24 }, (_, k) => k * 30).every((h) => semitoneOf(h + 30) === (semitoneOf(h) + 1) % 12));
  let mono = true, prev = 0; for (let i = 0; i <= 1000; i++) { let o = octaveOf(i / 1000); if (o < prev || o < 3 || o > 5) mono = false; prev = o; }
  check('明るいほどオクターブは高い（下がらない）、範囲は 3〜5', mono && octaveOf(0) === 3 && octaveOf(1) === 5);
  check('ラ（番号 69）= 440 Hz、12 上がると 2 倍、ド 4（番号 60）≈ 261.63 Hz', near(freqOf(69), 440, 1e-12) && near(freqOf(81), 880, 1e-9) && near(freqOf(60), 261.6255653005986, 1e-9));
  let fr = true; for (let L = 0; L <= 1; L += 0.05) for (let h = 0; h < 360; h += 7) { let f = freqOf(midiOf([L, 0.1, h])); if (f < 60 || f > 4000) fr = false; }
  check('どの色でも音の高さは 60〜4000 Hz の中', fr);
  check('灰色（C = 0）の音量は 0、どの色でも音量 ≤ ' + VMAX14 + '、全体の MASTER ≤ 0.1', volOf(0) === 0 && [0.05, 0.1, 0.2, 0.37].every((c) => volOf(c) <= VMAX14 + 1e-12 && volOf(c) > 0) && MASTER <= 0.1);
  let a = semitoneOf(37), b = semitoneOf(217);
  check('補色（+180°）の音は、いつも半音 6 つはなれる', (b - a + 12) % 12 === 6 && Array.from({ length: 36 }, (_, k) => k * 10).every((h) => (semitoneOf(h + 180) - semitoneOf(h) + 12) % 12 === 6));
  reportSelfTest();
}

// ==================================================
// ここから下は「画材の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（画材店：生成りの紙に墨の文字。差し色は OKLCH で同じ明るさ L = 0.52 にそろえた青緑と赤紫）
const PAPER = [249, 245, 236];           // 背景（生成りの紙）
const INK = [27, 26, 31];                // 文字（墨）
const TEAL = [17, 120, 120], MAG = [171, 50, 118];        // 差し色（どちらも OKLab の L = 0.52）
const OCHRE = [227, 173, 75], RUST = [185, 72, 52], LEAF = [65, 134, 70];
const DIMC = [104, 97, 87], PANEL = [255, 252, 246], LINEC = [214, 206, 190];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function paperBoard() { background(...PAPER); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 色の計算。sRGB の値は 0〜1。sRGB の「ガンマ」をはずす → 線形の光の量 → OKLab（人の目の感じ方にそろえた色空間）→ OKLCH（明るさ・鮮やかさ・色相）
function srgbToLin(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }   // sRGB の決まった式
function linToSrgb(c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
// オットソンの式（OKLab、2020）。上の 2 つは公開された行列そのまま。下の 2 つ（逆向き）は上の行列の逆行列を倍精度で計算した値
const OKM1 = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]];
const OKM2 = [[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]];
const OKM2I = [[0.9999999984505196, 0.39633779217376774, 0.2158037580607588], [1.0000000088817607, -0.10556134232365633, -0.0638541747717059], [1.0000000546724108, -0.08948418209496574, -1.2914855378640917]];
const OKM1I = [[4.076741661347994, -3.3077115904081933, 0.23096992872942793], [-1.2684380040921763, 2.6097574006633715, -0.3413193963102196], [-0.004196086541837079, -0.7034186144594495, 1.7076147009309446]];
function mul3(M, v) { return [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]]; }
function linToOklab(c) { let q = mul3(OKM1, c); return mul3(OKM2, [Math.cbrt(q[0]), Math.cbrt(q[1]), Math.cbrt(q[2])]); }
function oklabToLin(c) { let q = mul3(OKM2I, c); return mul3(OKM1I, [q[0] * q[0] * q[0], q[1] * q[1] * q[1], q[2] * q[2] * q[2]]); }
function rgbToOklab(c) { return linToOklab([srgbToLin(c[0]), srgbToLin(c[1]), srgbToLin(c[2])]); }
function oklabToRgb(c) { let q = oklabToLin(c); return [linToSrgb(q[0]), linToSrgb(q[1]), linToSrgb(q[2])]; }   // はみ出しはそのまま（0 未満・1 超もありうる）
function labToLch(c) { let h = (Math.atan2(c[2], c[1]) * 180) / Math.PI; return [c[0], Math.hypot(c[1], c[2]), h < 0 ? h + 360 : h]; }
function lchToLab(c) { let r = (c[2] * Math.PI) / 180; return [c[0], c[1] * Math.cos(r), c[1] * Math.sin(r)]; }
function inGamut(rgb, e) { e = e === undefined ? 1e-9 : e; return rgb.every((v) => v >= -e && v <= 1 + e); }
function clipChroma(lch) {             // 表示できない色は、明るさ L と色相 h を保ったまま鮮やかさ C だけを減らす（二分法）
  let L = clampv(lch[0], 0, 1), h = lch[2];
  if (inGamut(oklabToRgb(lchToLab([L, lch[1], h])))) return [L, lch[1], h];
  let lo = 0, hi = lch[1];
  for (let k = 0; k < 40; k++) { let m = (lo + hi) / 2; if (inGamut(oklabToRgb(lchToLab([L, m, h])))) lo = m; else hi = m; }
  return [L, lo, h];
}
function lchToRgb(lch) { return oklabToRgb(lchToLab(clipChroma(lch))).map((v) => clampv(v, 0, 1)); }
function to255(rgb) { return rgb.map((v) => Math.round(clampv(v, 0, 1) * 255)); }
function hexOf(rgb) { return '#' + to255(rgb).map((v) => v.toString(16).padStart(2, '0')).join(''); }
function relLum(rgb) { return 0.2126 * srgbToLin(rgb[0]) + 0.7152 * srgbToLin(rgb[1]) + 0.0722 * srgbToLin(rgb[2]); }   // 相対輝度（線形の光の量の重みつき和）
function contrastRatio(c1, c2) { let a = relLum(c1), b = relLum(c2); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }   // 1〜21
function cosPal(t, A, B, Cv, Dv) {      // コサイン・パレット：色 = A + B·cos(2π(C·t + D))（各成分ごと、0〜1 に切る）
  let out = [];
  for (let k = 0; k < 3; k++) out.push(clampv(A[k] + B[k] * Math.cos(2 * Math.PI * (Cv[k] * t + Dv[k])), 0, 1));
  return out;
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
function playTone(freq, vol, dur, wave, delay) {   // 1 つの音：やわらかく立ち上がって消える
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime + (delay || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.04); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'sine'; o.frequency.setValueAtTime(clampv(freq, 60, 4000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
