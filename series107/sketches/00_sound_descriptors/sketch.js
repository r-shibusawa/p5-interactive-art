// ============================================
// 00 音の履歴書 ─ 6 つの合成音を「大きさ・重心・立ち上がり・ざらつき」の 4 つの数にして、形でくらべる。
// 大きさ = 実効値 [dB]、重心 = パワーで重みづけた平均の周波数、立ち上がり = 10 % → 90 % の時間 ÷ 0.8、
// ざらつき = 音の大きさのゆれのうち、1 秒に数十回の部分（140 回/秒 まで）。どれも、計算で作った波そのものからはかる（耳や人の判定ではない）。
// 1〜6 音をえらぶ　← → 前・次　↑↓ 高い倍音の強さ　クリック 鳴らす　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const FS00 = 11025, LEN00 = 16384;       // 標本化周波数 [Hz] と長さ（約 1.5 秒。2 のべき乗）
const SPEC00 = [                         // ★ 6 つの音の設計図：f0 高さ、amps 成分の強さ、ratio 成分の高さの比、atk 立ち上がり [秒]、dec 消える速さ [秒]、mod ゆれ [回/秒, 深さ]
  { nm: 'やわらかい笛', f0: 523, amps: [1, 0.18, 0.05], atk: 0.12, dec: 0, mod: [5, 0.12], lev: 0.5 },
  { nm: '弓でこする音', f0: 220, amps: [1, 0.7, 0.55, 0.42, 0.34, 0.26, 0.2, 0.15, 0.1, 0.08], atk: 0.2, dec: 0, mod: [6, 0.08], lev: 0.6 },
  { nm: 'はじく弦', f0: 196, amps: [1, 0.62, 0.42, 0.24, 0.15, 0.08], atk: 0.004, dec: 0.35, mod: [0, 0], lev: 0.7 },
  { nm: '小さな鐘', f0: 660, amps: [1, 0.6, 0.5, 0.35], ratio: [1, 2, 2.76, 5.4], atk: 0.004, dec: 0.6, mod: [0, 0], lev: 0.45 },
  { nm: 'ブザー', f0: 150, amps: [1, 0.95, 0.9, 0.86, 0.8, 0.76, 0.72, 0.68, 0.64, 0.6, 0.56, 0.52], atk: 0.01, dec: 0, mod: [48, 0.9], lev: 0.8 },
  { nm: 'さざ波', f0: 0, amps: [], atk: 0.4, dec: 0, mod: [0.8, 0.5], lev: 0.3 },
];
const AX00 = ['大きさ', '重心', '立ち上がり', 'ざらつき'];
let sel00 = 0, hi00 = 1, tNext00 = 0, all00 = [], show00 = [0, 0, 0, 0], ghost00 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); restart00();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { sel00 = 0; hi00 = 1; all00 = SPEC00.map((s) => resume00(s, 1)); tNext00 = nowS() + 4; }
function synth00(s, tilt) {              // 設計図 → 波。tilt = 高い成分の強さの倍率（k 番目に tilt^(k−1)）
  let x = new Float64Array(LEN00), am = s.amps.map((a, k) => a * Math.pow(tilt, k)), tot = sumOf(am), lp = 0, c = Math.min(0.9, 0.22 * tilt);
  if (!s.f0) rngPush(77);
  for (let i = 0; i < LEN00; i++) {
    let t = i / FS00, v = 0, e = t < s.atk ? t / s.atk : s.dec ? Math.exp(-(t - s.atk) / s.dec) : 1;
    if (s.f0) { for (let k = 0; k < am.length; k++) v += (am[k] / tot) * Math.sin(2 * Math.PI * s.f0 * (s.ratio ? s.ratio[k] : k + 1) * t); }
    else { lp += c * (randn() * 0.6 - lp); v = lp; }
    if (s.mod[0]) e *= (1 + s.mod[1] * Math.sin(2 * Math.PI * s.mod[0] * t)) / (1 + s.mod[1]);
    x[i] = s.lev * e * v;
  }
  if (!s.f0) rngPop();
  return x;
}
function resume00(s, tilt) {             // 波 → 4 つの数（履歴書）と、レーダー用の 0〜1
  let x = synth00(s, tilt), sp = powerSpec(x, FS00), env = envRms(x, FS00, 0.005, 0.01), h = envHilbert(x).filter((_, i) => i % 8 === 0);
  let half = h.slice(h.length / 4, (h.length * 3) / 4);                      // まん中の半分で「ゆれ」をはかる（立ち上がりをよける）
  let d = { db: 20 * Math.log10(rmsOf(x) + 1e-9), cen: centroidOf(sp), atk: attackOf(env, 0.005), rgh: modFeel(modSpec(half, FS00 / 8), 70, 140) };
  let r = [(d.db + 45) / 38, (barkOf(d.cen) - 1) / 14, Math.log10(Math.max(d.atk, 0.003) / 0.003) / Math.log10(0.5 / 0.003), d.rgh / 0.8].map((v) => clampv(v, 0.04, 1));
  return { x, env, d, r, nm: s.nm };
}
function pick00(i) { ghost00 = all00[sel00].r; sel00 = (i + 6) % 6; let te = nowS(); playBuf(all00[sel00].x, FS00, te, 0.8, false); tNext00 = te + 4; }

function kite00(cx, cy, R, r, col, big) { // 4 つの数を、上・右・下・左にのばした凧の形に
  let c = drawingContext, p = r.map((v, i) => [cx + R * v * [0, 1, 0, -1][i], cy - R * v * [1, 0, -1, 0][i]]), g = c.createRadialGradient(cx, cy, 2, cx, cy, R);
  g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0.75)`); g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0.25)`);
  stroke(...LINEC); strokeWeight(1); noFill(); for (let q of [0.5, 1]) quad(cx, cy - R * q, cx + R * q, cy, cx, cy + R * q, cx - R * q, cy); line(cx - R, cy, cx + R, cy); line(cx, cy - R, cx, cy + R);
  c.save(); c.fillStyle = g; c.strokeStyle = `rgb(${col[0]},${col[1]},${col[2]})`; c.lineWidth = big ? 3 : 2; c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill(); c.stroke(); c.restore();
}
function ribbon00(o, x, y, w, h, col) {  // 音の大きさの輪かくを、上下対称のリボンに
  let n = o.env.length, mx = 0.5; noStroke(); fill(col[0], col[1], col[2], 190); beginShape();
  for (let i = 0; i < n; i += 2) vertex(x + (w * i) / n, y - (o.env[i] / mx) * h * 0.5 - 0.7); for (let i = n - 1; i >= 0; i -= 2) vertex(x + (w * i) / n, y + (o.env[i] / mx) * h * 0.5 + 0.7); endShape(CLOSE);
}
const COL00 = [[160, 194, 214], [224, 180, 100], [236, 126, 152], [214, 206, 150], [226, 104, 92], [130, 184, 190]];   // 6 つの音の色

function draw() {
  hallBg();
  hudTitle('音の履歴書', '1〜6 音をえらぶ　← → 前・次　↑↓ 高い倍音の強さ　クリック 鳴らす　A 自動　R はじめから　Q 音　S 画像を保存');
  if (autoOn && nowS() > tNext00) pick00(sel00 + 1);
  let o = all00[sel00], col = COL00[sel00], w1 = width * 0.42, h1 = height - 142, cx = 30 + w1 / 2, cy = 96 + h1 * 0.43, R = Math.min(w1 * 0.33, h1 * 0.29);
  show00 = show00.map((v, i) => v + (o.r[i] - v) * (1 - Math.exp(-deltaTime / 160)));
  panelBox(30, 92, w1, h1);
  say(o.nm, 54, 130, col, 26); say('高い倍音の強さ × ' + fmtN(hi00, 2), 30 + w1 - 22, 128, DIMC, 13, RIGHT);
  if (ghost00) { stroke(...DIMC, 110); strokeWeight(1.2); noFill(); quad(cx, cy - R * ghost00[0], cx + R * ghost00[1], cy, cx, cy + R * ghost00[2], cx - R * ghost00[3], cy); }
  kite00(cx, cy, R, show00, col, true);
  say('大きさ ' + fmtN(o.d.db, 1) + ' dB', cx, cy - R - 12, INK, 15, CENTER); say('立ち上がり ' + fmtN(o.d.atk * 1000, 0) + ' ms', cx, cy + R + 24, INK, 15, CENTER);
  say('重心', cx + R + 10, cy - 4, INK, 15); say(fmtN(o.d.cen, 0) + ' Hz', cx + R + 10, cy + 16, INK, 15); say('ざらつき', cx - R - 10, cy - 4, INK, 15, RIGHT); say(fmtN(o.d.rgh, 2), cx - R - 10, cy + 16, INK, 15, RIGHT);
  ribbon00(o, 56, 92 + h1 - 84, w1 - 52, 84, col); let ph = clampv((nowS() - (tNext00 - 4)) / (LEN00 / FS00), 0, 1); stroke(...INK); strokeWeight(1.5); line(56 + ph * (w1 - 52), 92 + h1 - 126, 56 + ph * (w1 - 52), 92 + h1 - 42);
  say('音の大きさの輪かく（1.5 秒）。細い線の凧は、1 つ前の音', 56, 92 + h1 - 18, DIMC, 13);
  let gx = 30 + w1 + 22, gw = (width - gx - 30 - 2 * 14) / 3, gh = (h1 - 14) / 2;
  all00.forEach((q, i) => {
    let x = gx + (i % 3) * (gw + 14), y = 92 + Math.floor(i / 3) * (gh + 14), on = i === sel00; panelBox(x, y, gw, gh);
    if (on) { noFill(); stroke(...COL00[i]); strokeWeight(2.5); rect(x, y, gw, gh, 14); }
    say((i + 1) + '  ' + q.nm, x + 16, y + 28, on ? INK : DIMC, 15); let r = Math.min(gw * 0.36, gh * 0.29); kite00(x + gw / 2, y + gh * 0.44, r, q.r, COL00[i], false);
    ribbon00(q, x + 16, y + gh - 38, gw - 32, 44, COL00[i]);
  });
  soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() {
  firstClick(); let w1 = width * 0.42, gx = 30 + w1 + 22, gw = (width - gx - 30 - 28) / 3, gh = (height - 156) / 2, i = Math.floor((mouseX - gx) / (gw + 14)), j = Math.floor((mouseY - 92) / (gh + 14));
  if (i >= 0 && i < 3 && j >= 0 && j < 2) { autoOn = false; pick00(j * 3 + i); } else pick00(sel00);
  return false;
}
function keyPressed() {
  if (commonKey('sound_descriptors', restart00)) return false;
  if (key >= '1' && key <= '6') { autoOn = false; pick00(+key - 1); }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { autoOn = false; pick00(sel00 + (key === RIGHT_ARROW ? 1 : -1)); }
  if (key === UP_ARROW || key === DOWN_ARROW) { autoOn = false; hi00 = clampv(hi00 * (key === UP_ARROW ? 1.15 : 1 / 1.15), 0.4, 1.4); all00[sel00] = resume00(SPEC00[sel00], hi00); pick00(sel00); }
  return false;
}

// やってみよう
// 1. 凧がいちばん「左」にのびるのはどれ？ それは 1 秒に何回くらいゆれている？（SPEC00 の mod を見る）
// 2. ↑↓ で高い倍音を変えると、4 つの数のうちどれが動く？ 動かないのは？
// 3. ★ SPEC00 の 3 番の atk を 0.004 から 0.2 にすると、「はじく弦」は何に聞こえる？
// 4. この 4 つの数では区別できない 2 つの音を考えてみよう（ヒント：高さは入っていない）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let mk = (o) => Object.assign({ f0: 440, amps: [1], atk: 0.05, dec: 0, mod: [0, 0], lev: 0.5 }, o), okC = true;
  for (let f of [200, 1000.5, 3333]) if (!near(centroidOf(powerSpec(synth00(mk({ f0: f }), 1), FS00)), f, f * 0.005)) okC = false;
  check('純音の重心は、その音の周波数（200・1000.5・3333 Hz、±0.5 %）', okC);
  let okA = [0.03, 0.08, 0.2, 0.4].every((a) => near(attackOf(envRms(synth00(mk({ atk: a }), 1), FS00, 0.005, 0.01), 0.005), a, 0.005));
  check('はかった立ち上がりは、設計した時間と 1 目もり（5 ms）以内で一致', okA);
  let a = resume00(mk({ amps: [1, 0.5, 0.3, 0.2] }), 1), b = resume00(mk({ amps: [1, 0.5, 0.3, 0.2], lev: 1 }), 1), c = resume00(mk({ amps: [1, 0.5, 0.3, 0.2] }), 1.3);
  check('2 倍の振幅で大きさは +6.02 dB、重心と立ち上がりは変わらない', near(b.d.db - a.d.db, 20 * Math.log10(2), 1e-6) && near(a.d.cen, b.d.cen, 1e-6) && near(a.d.atk, b.d.atk, 1e-9));
  check('高い倍音を強くすると、重心が上がる（' + fmtN(a.d.cen, 0) + ' → ' + fmtN(c.d.cen, 0) + ' Hz）', c.d.cen > a.d.cen * 1.05);
  let m = (r, q) => resume00(mk({ f0: 1000, mod: [r, q] }), 1).d.rgh;
  check('ざらつきは、1 秒 70 回のゆれ > 4 回のゆれ > ゆれなし', m(70, 0.8) > 3 * m(4, 0.8) && m(4, 0.8) > m(0, 0) + 0.01);
  let al = SPEC00.map((s) => resume00(s, 1));
  check('6 つの音で、ざらつきがいちばん大きいのはブザー、立ち上がりが速い 2 つは弦と鐘', argMax(al.map((q) => q.d.rgh)) === 4 && al.every((q, i) => (i === 2 || i === 3 ? q.d.atk < 0.02 : q.d.atk > 0.005)) );
  check('同じ設計図からは、いつも同じ波（雑音も種つき）', intHash([synth00(SPEC00[5], 1)]) === intHash([synth00(SPEC00[5], 1)]) && rmsOf(synth00(SPEC00[5], 1)) > 0.01);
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
// ---- 信号の道具：高速フーリエ変換（長さは 2 のべき乗）、スペクトル、包絡（音の大きさの輪かく）
const fftTab = {};                       // 回転の表（長さごとに 1 回だけ作る）
function fftRun(re, im) {
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  if (!fftTab[n]) { let c = new Float64Array(n / 2), d = new Float64Array(n / 2); for (let k = 0; k < n / 2; k++) { c[k] = Math.cos((2 * Math.PI * k) / n); d[k] = -Math.sin((2 * Math.PI * k) / n); } fftTab[n] = [c, d]; }
  let [wr, wi] = fftTab[n];
  for (let len = 2; len <= n; len <<= 1) {
    let h = len >> 1, sk = n / len;
    for (let i = 0; i < n; i += len) for (let k = 0, q = 0; k < h; k++, q += sk) {
      let a = i + k, b = a + h, xr = re[b] * wr[q] - im[b] * wi[q], xi = re[b] * wi[q] + im[b] * wr[q];
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}
function powTwo(n) { let m = 1; while (m < n) m <<= 1; return m; }
function powerSpec(x, fs) {              // ハン窓をかけたパワースペクトル → { f: 周波数, p: パワー }
  let n = powTwo(x.length), re = new Float64Array(n), im = new Float64Array(n), L = x.length;
  for (let i = 0; i < L; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / L));
  fftRun(re, im); let f = new Float64Array(n / 2), p = new Float64Array(n / 2);
  for (let i = 1; i < n / 2; i++) { f[i] = (i * fs) / n; p[i] = re[i] * re[i] + im[i] * im[i]; }
  return { f, p };
}
function centroidOf(sp) { let a = 0, b = 0; for (let i = 0; i < sp.f.length; i++) { a += sp.f[i] * sp.p[i]; b += sp.p[i]; } return b > 0 ? a / b : 0; }   // 重心 [Hz]（パワーで重みづけた平均の周波数）
function envRms(x, fs, hop, win) {       // hop 秒ごとの、長さ win 秒の窓の実効値
  let h = Math.round(hop * fs), w = Math.round(win * fs), out = [];
  for (let c = 0; c < x.length; c += h) { let s = 0, m = 0, e = Math.min(x.length, c + (w >> 1)); for (let i = Math.max(0, e - w); i < e; i++) { s += x[i] * x[i]; m++; } out.push(Math.sqrt(s / Math.max(1, m))); }
  return out;
}
function attackOf(env, hop) {            // 立ち上がり [秒]：最大の 10 % → 90 % の時間 ÷ 0.8（まっすぐな立ち上がりなら全体の時間）
  let mx = Math.max(...env), at = (q) => { for (let i = 0; i < env.length; i++) if (env[i] >= q * mx) { if (!i) return 0; return (i - 1 + (q * mx - env[i - 1]) / (env[i] - env[i - 1])) * hop; } return 0; };
  return mx > 0 ? (at(0.9) - at(0.1)) / 0.8 : 0;
}
function envHilbert(x) {                 // 包絡：負の周波数を消した信号の大きさ（長さは 2 のべき乗）
  let n = x.length, re = Float64Array.from(x), im = new Float64Array(n); fftRun(re, im);
  for (let i = 1; i < n / 2; i++) { re[i] *= 2; im[i] *= 2; } for (let i = n / 2 + 1; i < n; i++) re[i] = im[i] = 0;
  for (let i = 0; i < n; i++) im[i] = -im[i]; fftRun(re, im);
  return re.map((v, i) => Math.hypot(v, im[i]) / n);
}
function modSpec(env, fs) {              // 包絡のゆれ：ゆれの速さ f [回/秒] ごとの深さ m（1 = 完全に消えるまでゆれる）
  let n = env.length, a = meanOf(env), re = new Float64Array(n), im = new Float64Array(n); if (!(a > 0)) return { f: [0], m: [0] };
  for (let i = 0; i < n; i++) re[i] = (env[i] / a - 1) * (1 - Math.cos((2 * Math.PI * i) / n));
  fftRun(re, im); let k = Math.min(n / 2, Math.ceil((300 * n) / fs)), f = [], m = [];
  for (let i = 0; i < k; i++) { f.push((i * fs) / n); m.push(i < 2 ? 0 : (2 * Math.hypot(re[i], im[i])) / n); }
  return { f, m };
}
function hillAt(f, f0) { return f > 0 ? 2 / (f / f0 + f0 / f) : 0; }     // f = f0 で 1 になる山（この教材で決めた形）
function modFeel(ms, f0, fMax) { let s = 0; for (let i = 0; i < ms.f.length; i++) if (!fMax || ms.f[i] <= fMax) s += Math.pow(ms.m[i] * hillAt(ms.f[i], f0), 2) / 1.5; return Math.sqrt(s); }   // f0 = 4 → ゆらぎ、70 → ざらつき（1.5 はハン窓のぶん）
// ---- 耳の物差し（バーク）と、とても簡略化した大きさの模型（規格の測定器ではない）
function barkOf(f) { return 13 * Math.atan(0.00076 * f) + 3.5 * Math.atan(Math.pow(f / 7500, 2)); }   // 周波数 [Hz] → バーク（よく使われる近似式）
function sharpG(z) { return z <= 15.8 ? 1 : 0.15 * Math.exp(0.42 * (z - 15.8)) + 0.85; }              // 高い所にかける重み g(z)
function barkBands(fr, pw) {             // 成分（周波数、パワー）→ 1 バークごと 24 本の「感じる大きさ」N' = パワー^0.23
  let e = new Float64Array(24); for (let i = 0; i < fr.length; i++) { let z = Math.floor(barkOf(fr[i])); if (z >= 0 && z < 24) e[z] += pw[i]; }
  let mx = Math.max(...e); return Array.from(e, (v) => (v > mx * 1e-6 ? Math.pow(v, 0.23) : 0));       // いちばん強い帯より 60 dB 以上弱い帯は 0 とみなす
}
function sharpRaw(nb) { let a = 0, b = 0; for (let i = 0; i < 24; i++) { a += nb[i] * sharpG(i + 0.5) * (i + 0.5); b += nb[i]; } return b > 0 ? a / b : 0; }
const SHARP_K = 1 / 8.5;                 // 1 kHz の帯（920〜1080 Hz ≒ 8〜9 バーク）の雑音がちょうど 1 になる係数
function sharpnessOf(nb) { return SHARP_K * sharpRaw(nb); }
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
