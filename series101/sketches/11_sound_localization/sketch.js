// ============================================
// 11 左右の耳で方向を知る 🔊 ─ 右から来る音は、右の耳に先に（時間差 ITD）、少し大きく（大きさの差 ILD）届く。
// 簡単なモデル：ITD = d·sin θ / c（d = 耳の間隔、c = 音速）。脳のモデルは「遅延線と同時検出」：
// 片方の耳の信号を少しずつおくらせて、もう片方といちばんよく一致するおくれをさがす。そのおくれ → 方向。
// ILD は頭の影のせいで、高い音ほど大きい（ここでは学習用の近似の式）。低い音は時間差、高い音は大きさの差が手がかりになる。
// マウス 音源の方向　A 自動で動かす　1 雑音　2 低い音 500 Hz　3 高い音 3000 Hz　クリック 音を出す（ヘッドホン推奨）　Q 消音
// ============================================

const EAR_D = 0.2;                       // ★ 左右の耳の間隔 [m]（頭を回りこむ分もふくめたおおよその値）
const SOUND_C = 343;                     // 音速 [m/秒]（20 ℃ くらいの空気）
const FS11 = 48000;                      // 標本化周波数 [Hz] → 遅延線の 1 目もり = 20.8 µs
const NTAP = 32;                         // 遅延線は −32〜+32 目もり
const NAME11 = ['雑音（200〜1500 Hz）', '低い音 500 Hz', '高い音 3000 Hz'];
let src11 = 30, auto11 = true, kind11 = 0, muted11 = false, parts11 = null, node11 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  parts11 = [0, 1, 2].map(partials11);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function itdOf(deg) { return (EAR_D * Math.sin((deg * Math.PI) / 180)) / SOUND_C; }          // 時間差 [秒]（+ = 右の耳が先）
function ildMax(f) { return (20 * f * f) / (f * f + 2500 * 2500); }                          // 真横のときの大きさの差 [dB]（学習用の近似）
function ildOf(deg, f) { return ildMax(f) * Math.sin((deg * Math.PI) / 180); }
function centerF(kind) { return kind === 0 ? 850 : kind === 1 ? 500 : 3000; }
function partials11(kind) {              // 音 = サイン波の足し算 [周波数, 振幅, 位相]。雑音は 26 本（種つき、整数の周波数）
  if (kind === 1) return [[500, 1, 0]]; if (kind === 2) return [[3000, 1, 0]];
  rngPush(111); let o = []; for (let i = 0; i < 26; i++) o.push([Math.round(200 + 50 * i + 50 * rnd()), 0.28, 2 * Math.PI * rnd()]); rngPop(); return o;
}
function soundAt(ps, t) { let s = 0; for (let p of ps) s += p[1] * Math.cos(2 * Math.PI * p[0] * t + p[2]); return s; }
function earSignals(ps, deg, n, f) {     // 左右の耳の信号：左 = ITD だけおくれる。ILD は左右に半分ずつ分ける
  let d = itdOf(deg), gl = Math.pow(10, -ildOf(deg, f) / 40), gr = 1 / gl, L = new Float64Array(n), R = new Float64Array(n);
  for (let i = 0; i < n; i++) { let t = i / FS11; L[i] = gl * soundAt(ps, t - d); R[i] = gr * soundAt(ps, t); }
  return [L, R];
}
function coincidence(L, R) {             // 遅延線と同時検出：右の信号を k 目もりおくらせて左とかけ算し、足す（神経のように、負の部分は 0 にしてから）
  let o = [], n = L.length;
  for (let k = -NTAP; k <= NTAP; k++) { let s = 0; for (let i = NTAP; i < n - NTAP; i++) { let a = L[i], b = R[i - k]; if (a > 0 && b > 0) s += a * b; } o.push(s); }
  let m = Math.max(...o); return m > 0 ? o.map((v) => v / m) : o;
}
function delayToDeg(sec) { return (Math.asin(clampv((sec * SOUND_C) / EAR_D, -1, 1)) * 180) / Math.PI; }
function levelDb(a) { return 20 * Math.log10(Math.max(1e-9, Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length))); }
function countTops(c) { let n = 0; for (let i = 1; i < c.length - 1; i++) if (c[i] > 0.9 && c[i] > c[i - 1] && c[i] >= c[i + 1]) n++; return n; }

function draw() {
  tankBg();
  hudTitle('左右の耳で方向を知る：時間差（ITD）と大きさの差（ILD）', 'マウス 音源の方向　A 自動で動かす（' + (auto11 ? '入' : '切') + '）　1 雑音　2 低い音　3 高い音　クリック 音を出す（ヘッドホン推奨）　Q 消音' + (muted11 ? '（消音中）' : ''));
  let cx = 230, cy = 390, R = 170;
  if (auto11) src11 = 75 * Math.sin(millis() / 3000); else if (mouseX > 0 || mouseY > 0) src11 = clampv((Math.atan2(mouseX - cx, Math.max(1, cy - mouseY)) * 180) / Math.PI, -90, 90);
  let f = centerF(kind11), [L, Rr] = earSignals(parts11[kind11], src11, 1920, f), co = coincidence(L, Rr), best = argMax(co) - NTAP, dl = best / FS11, estT = delayToDeg(dl);
  let ild = ildOf(src11, f), estL = (Math.asin(clampv(ild / ildMax(f), -1, 1)) * 180) / Math.PI, itd = itdOf(src11);
  // （大きさの差は、長い時間の平均の値を式で出す。短い区間ではかると、雑音の強弱の分だけふらつく）
  // ---- 左：上から見た頭と音源
  let sx = cx + R * Math.sin((src11 * Math.PI) / 180), sy = cy - R * Math.cos((src11 * Math.PI) / 180), er = 46;
  noFill(); stroke(...LINEC); strokeWeight(1); arc(cx, cy, 2 * R, 2 * R, Math.PI, 2 * Math.PI);
  drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(30, 140, 430, 340); drawingContext.clip();
  let ph = (millis() / 14) % 40; for (let q = 0; q < 6; q++) { let rr = ph + q * 40; stroke(GOLD[0], GOLD[1], GOLD[2], Math.max(0, 120 - rr * 0.5)); ellipse(sx, sy, 2 * rr, 2 * rr); }
  drawingContext.restore();
  stroke(...DIMC); strokeWeight(2.5); fill(...PANEL); ellipse(cx, cy, 2 * er, 2.3 * er); line(cx - 8, cy - 1.13 * er, cx, cy - 1.32 * er); line(cx + 8, cy - 1.13 * er, cx, cy - 1.32 * er);
  noStroke(); fill(...TEAL); ellipse(cx - er, cy, 14, 24); fill(...CORAL); ellipse(cx + er, cy, 14, 24);
  stroke(TEAL[0], TEAL[1], TEAL[2], 150); strokeWeight(1.5); line(sx, sy, cx - er, cy); stroke(CORAL[0], CORAL[1], CORAL[2], 150); line(sx, sy, cx + er, cy);
  noStroke(); fill(...GOLD); ellipse(sx, sy, 22, 22);
  note('音源 ' + fmtN(src11, 0) + '°（0° = 正面、+ = 右）', 70, 130, GOLD, 15); note('左耳', cx - er - 46, cy + 34, TEAL, 13); note('右耳', cx + er + 18, cy + 34, CORAL, 13);
  note('音：' + NAME11[kind11], 70, 500, INK, 15);
  note('時間差 ITD = d·sin θ / c = ' + fmtN(itd * 1e6, 0) + ' µs', 70, 530, INK, 15); note('（d = ' + EAR_D * 100 + ' cm、c = ' + SOUND_C + ' m/秒。真横で ' + fmtN(itdOf(90) * 1e6, 0) + ' µs）', 70, 551, DIMC, 13);
  note('大きさの差 ILD = ' + fmtN(ild, 1) + ' dB（右 − 左）', 70, 580, INK, 15); note('（真横で ' + fmtN(ildMax(f), 1) + ' dB。学習用の近似）', 70, 601, DIMC, 13);
  // ---- 右上：両耳の波形
  let x0 = 500, w = width - x0 - 50, n = 240, off = 100, sc = 17, wave = (a, y, col) => { let p = []; for (let i = 0; i < n; i++) p.push([x0 + (i / n) * w, y - clampv(a[off + i], -3, 3) * sc]); stroke(...col); strokeWeight(2); polyline(p); };
  note('左耳にとどく波', x0, 112, TEAL, 13); wave(L, 170, TEAL); note('右耳にとどく波（横は ' + fmtN((n / FS11) * 1000, 0) + ' ms）', x0, 236, CORAL, 13); wave(Rr, 294, CORAL);
  // ---- 右下：同時検出の細胞の列
  let g = { x: x0, y: 372, w, h: 190, x0: -NTAP - 0.5, x1: NTAP + 0.5, y0: 0, y1: 1.08 };
  plotAxes(g, '右の信号をおくらせる量 [目もり]（1 目もり = ' + fmtN(1e6 / FS11, 1) + ' µs）', '同時検出の細胞の列の活動（1 本 = 1 つの細胞）', [-32, -16, 0, 16, 32], [0, 1]);
  let bw = g.w / (2 * NTAP + 1); co.forEach((v, i) => { noStroke(); fill(...(i - NTAP === best ? GOLD : [60 + 120 * v, 84 + 30 * v, 88 + 14 * v])); rect(g.x + i * bw + 1, g.y + g.h * (1 - v / 1.08), bw - 2, (g.h * v) / 1.08); });
  let tx = gX(g, itd * FS11); stroke(...INK); strokeWeight(1.5); drawingContext.setLineDash([5, 5]); line(tx, g.y, tx, g.y + g.h); drawingContext.setLineDash([]);
  let tops = countTops(co), y2 = g.y + g.h + 66;
  note('時間差から：いちばん活動した細胞 = ' + best + ' 目もり（' + fmtN(dl * 1e6, 0) + ' µs）→ ' + fmtN(estT, 0) + '°', x0, y2, tops > 1 ? CORAL : OKC, 16);
  note(tops > 1 ? '山が ' + tops + ' つある：周期（' + fmtN(1000 / 3, 0) + ' µs）ごとに同じ一致がくり返すので、どの山が本物か決められない' : '山は 1 つ：時間差だけで方向がわかる（点線 = 本当の時間差）', x0, y2 + 24, DIMC, 13);
  note('大きさの差から：' + fmtN(ild, 1) + ' dB → ' + fmtN(estL, 0) + '°' + (ildMax(f) < 4 ? '（差が小さいので、本物の耳では頼りにしにくい）' : '（高い音では、差が大きくわかりやすい）'), x0, y2 + 54, ildMax(f) < 4 ? CORAL : OKC, 15);
  note('このモデルでは前と後ろの区別はつかない（同じ時間差になる）。本物は、耳たぶでの音色の変化や頭の動きも使う', x0, y2 + 82, DIMC, 13);
  note('学習用の模型です。聞こえの検査には使えません', x0, y2 + 104, DIMC, 13);
  if (!(audioCtx && audioCtx.state === 'running')) note('クリックで音（小さめの音量から）', 70, 632, GOLD, 13);
  updateSound11(); drawSelfTest();
}
function updateSound11() {               // 1 秒ぶんの音をくり返し、左右別々の遅延と音量をかけて出す
  if (!audioCtx || audioCtx.state !== 'running') return;
  if (!node11) {
    let mg = audioCtx.createChannelMerger(2), side = [0, 1].map((ch) => { let d = audioCtx.createDelay(0.01), gn = audioCtx.createGain(); gn.gain.value = 0; d.connect(gn); gn.connect(mg, 0, ch); return [d, gn]; });
    mg.connect(masterOut); node11 = { side, srcs: null, kind: -1 };
  }
  if (node11.kind !== kind11) {
    if (node11.srcs) { try { node11.srcs.stop(); } catch (e) {} }
    let sr = audioCtx.sampleRate, buf = audioCtx.createBuffer(1, sr, sr), d = buf.getChannelData(0); for (let i = 0; i < sr; i++) d[i] = 0.5 * soundAt(parts11[kind11], i / sr);
    let s = audioCtx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(node11.side[0][0]); s.connect(node11.side[1][0]); s.start(); node11.srcs = s; node11.kind = kind11;
  }
  let now = audioCtx.currentTime, d = itdOf(src11), q = ildOf(src11, centerF(kind11)), base = muted11 ? 0 : kind11 === 2 ? 0.25 : 0.6;
  [[d / 2, -q], [-d / 2, q]].forEach(([dt, db], ch) => { node11.side[ch][0].delayTime.setTargetAtTime(0.002 + dt, now, 0.03); node11.side[ch][1].gain.setTargetAtTime(base * Math.min(1, Math.pow(10, (db - Math.abs(q)) / 40)), now, 0.03); });
}
function mousePressed() { startAudio(); }
function keyPressed() {
  if (key === 'a' || key === 'A') auto11 = !auto11;
  if (key >= '1' && key <= '3') kind11 = +key - 1;
  if (key === 'q' || key === 'Q') muted11 = !muted11;
  return false;
}

// やってみよう
// 1. ヘッドホンで 1（雑音）を聞きながら、音源の動きを目で追おう。目を閉じても方向がわかる？
// 2. 2（低い音）と 3（高い音）で、同時検出の細胞の山の数はどうちがう？
// 3. 正面の近くと真横の近くで、同じ 10° 動いたときの時間差の変化をくらべよう。どちらの方向が細かくわかる？
// 4. ★ EAR_D を 0.05（小さな動物）にすると、時間差はどのくらい小さくなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('ITD = d·sin θ / c：正面で 0、真横で 0.2 / 343 = 583 µs、左右で符号が逆', near(itdOf(0), 0) && near(itdOf(90) * 1e6, 583.09, 0.01) && near(itdOf(-40), -itdOf(40), 1e-15));
  let ps = partials11(0), okd = true, worst = 0;
  for (let deg of [-80, -45, -10, 0, 20, 50, 85]) { let [L, R] = earSignals(ps, deg, 1000, 850), b = argMax(coincidence(L, R)) - NTAP, e = Math.abs(b - itdOf(deg) * FS11); worst = Math.max(worst, e); if (e > 1) okd = false; }
  check('雑音：いちばん活動する細胞のおくれが、本当の時間差と 1 目もり以内（最大のずれ ' + fmtN(worst, 2) + ' 目もり）', okd);
  let dg = [-50, -20, 0, 35, 60].every((deg) => { let [L, R] = earSignals(ps, deg, 1000, 850); return Math.abs(delayToDeg((argMax(coincidence(L, R)) - NTAP) / FS11) - deg) < 6; });
  check('−50°〜60° の 5 つの方向を、6° 以内で当てる', dg);
  let t = (k) => { let [L, R] = earSignals(partials11(k), 40, 1000, centerF(k)); return countTops(coincidence(L, R)); }, n1 = t(1), n2 = t(2);
  check('500 Hz では山は 1 つ、3000 Hz では周期が短いので山が ' + n2 + ' つでき、方向が決まらない', n1 === 1 && n2 >= 3);
  let mono = true; for (let f = 200; f < 8000; f += 200) if (!(ildMax(f + 200) > ildMax(f))) mono = false;
  check('ILD は高い音ほど大きく（500 Hz で ' + fmtN(ildMax(500), 1) + '、6000 Hz で ' + fmtN(ildMax(6000), 0) + ' dB）、いつも 20 dB 未満', mono && ildMax(500) < 1 && ildMax(6000) > 15 && ildMax(1e6) < 20);
  let [L, R] = earSignals(partials11(2), 30, 960, 3000); check('両耳の信号の大きさの差が、式の ILD と 0.1 dB 以内で一致', near(levelDb(R) - levelDb(L), ildOf(30, 3000), 0.1));
  check('全体の音量は 0.1 以下', MASTER <= 0.1);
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
