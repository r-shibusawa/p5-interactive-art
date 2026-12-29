// ============================================
// 15 まわりの音の印象 ─ マイクの音の「大きさ・重心・ゆらぎ」だけをはかり、快さ × 出来事の多さ の平面の点にする。
// 録音はしない。ことばの内容も、だれの声かも扱わない。数に直したあとの波は、すぐに捨てる。マイクがないときは、計算で作った音の風景で動く。
// 出来事 = 0.95·大きさ + 0.7·ゆらぎ − 0.6、快さ = 1.1 − 1.6·大きさ − 0.6·|明るさ − 0.55|（この教材で決めた模型。−1〜1 に収める）
// M マイク 入／切　← → 合成の風景　A 自動　スペース 絵を止める　R はじめから（マイクも切る）　S 画像を保存
// ============================================

const NW15 = 1024, FS15 = 16000, KEEP15 = 150;       // ★ 1 回にはかる点の数、合成の音の標本化周波数、輪をおぼえておく数
const VIEW15 = [['川辺', [0.8, 0.3, 0.2, 0, 0]], ['公園', [0.3, 0.3, 0.9, 0.05, 0.2]], ['広場', [0.1, 0.1, 0.2, 0.2, 1]], ['道ばた', [0, 0.1, 0, 1, 0.3]]];
let parts15 = [], view15 = 0, mix15 = [], clock15 = 0, hist15 = [], lv15 = [], rings15 = [], now15 = null, frz15 = false, tNext15 = 0, autoV15 = true, acc15 = 0;
let audioCtx = null, micNode15 = null, micStream15 = null, micReady = false, micMsg15 = '合成の音の風景', micBuf15 = null, micAsk15 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); parts15 = parts15.length ? parts15 : [0, 1, 2, 3, 4].map((k) => ambWave(k, FS15, FS15 * 3, 5)); restart15();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { stopMic15(); view15 = 0; mix15 = VIEW15[0][1].slice(); clock15 = 0; acc15 = 0; hist15 = []; rings15 = []; lv15 = []; frz15 = false; autoV15 = true; tNext15 = nowT15() + 7; now15 = null; }
function nowT15() { return performance.now() / 1000; }
function fake15(parts, mix, t) {         // 合成の風景：時刻 t の 1024 点（種つきの波を混ぜるだけなので、いつも同じ）
  let x = new Float64Array(NW15), n = parts[0].length, i0 = Math.floor(t * FS15); for (let k = 0; k < 5; k++) if (mix[k] > 0.001) for (let i = 0; i < NW15; i++) x[i] += 0.16 * mix[k] * parts[k][(i0 + i) % n]; return x;
}
function feat15(x, fs) {                 // 波 → 大きさ 0〜1、明るさ 0〜1、輪に使う 24 本の帯。波そのものは残さない
  let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; let db = 10 * Math.log10(s / x.length + 1e-9), sp = powerSpec(x, fs), cen = centroidOf(sp); return { loud: clampv((db + 60) / 50, 0, 1), db, cen, brt: clampv((barkOf(cen) - 2) / 16, 0, 1), nb: barkBands(sp.f, sp.p) };
}
function sway15(l) { if (l.length < 4) return 0; let m = meanOf(l), s = 0; for (let v of l) s += (v - m) * (v - m); return clampv(Math.sqrt(s / l.length) / 0.16, 0, 1); }   // ゆらぎ：この 3 秒ほどの、大きさのばらつき
function map15(loud, brt, sway) { return [clampv(1.1 - 1.6 * loud - 0.6 * Math.abs(brt - 0.55), -1, 1), clampv(0.95 * loud + 0.7 * sway - 0.6, -1, 1)]; }
function getMicLevel() { return now15 ? now15.loud : 0; }
async function startMic15() {
  let my = ++micAsk15; micMsg15 = 'マイクの許可を待っています…';
  try {
    let st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (my !== micAsk15) { st.getTracks().forEach((t) => t.stop()); return; }
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); micStream15 = st; let src = audioCtx.createMediaStreamSource(st); micNode15 = audioCtx.createAnalyser(); micNode15.fftSize = 2048; src.connect(micNode15); micBuf15 = new Float32Array(2048); micReady = true; micMsg15 = 'マイク（録音はしていない）'; hist15 = []; lv15 = [];
  } catch (e) { if (my === micAsk15) micMsg15 = 'マイクが使えないので、合成の音の風景'; }
}
function stopMic15() { micAsk15++; if (micStream15) micStream15.getTracks().forEach((t) => t.stop()); micStream15 = null; micNode15 = null; micReady = false; micMsg15 = '合成の音の風景'; }

function draw() {
  hallBg();
  hudTitle('まわりの音の印象', 'M マイク 入／切　← → 合成の風景　A 自動　スペース 絵を止める　R はじめから　S 画像を保存　（録音しない・ことばは扱わない）');
  let dt = Math.min(deltaTime, 100) / 1000; clock15 += dt; acc15 += dt; if (autoV15 && !micReady && nowT15() > tNext15) { view15 = (view15 + 1) % 4; tNext15 = nowT15() + 7; } mix15.forEach((v, i) => (mix15[i] += (VIEW15[view15][1][i] - v) * (1 - Math.exp(-dt / 0.8))));
  if (!frz15 && acc15 >= 0.05) {         // 1 秒に 20 回はかる
    acc15 = 0; let f; if (micReady && micNode15) { micNode15.getFloatTimeDomainData(micBuf15); f = feat15(micBuf15, audioCtx.sampleRate); } else f = feat15(fake15(parts15, mix15, clock15), FS15); lv15.push(f.loud); if (lv15.length > 60) lv15.shift();
    if (!now15) now15 = { loud: f.loud, brt: f.brt, cen: f.cen, db: f.db, sway: 0, nb: f.nb.slice(), p: [0, 0] }; for (let k of ['loud', 'brt', 'cen', 'db']) now15[k] += (f[k] - now15[k]) * 0.25; now15.sway += (sway15(lv15) - now15.sway) * 0.2; now15.nb = now15.nb.map((v, i) => v + (f.nb[i] / Math.max(...f.nb, 1e-9) - v) * 0.3); now15.p = map15(now15.loud, now15.brt, now15.sway); hist15.push(now15.p.slice()); if (hist15.length > 200) hist15.shift();
    rings15.push({ nb: now15.nb.slice(), loud: now15.loud, c: colOf15(now15) }); if (rings15.length > KEEP15) rings15.shift();
  }
  if (!now15) return;
  // ---- 左：音の年輪。まん中がいま、外がわが過去。形 = 24 本の帯、色 = 明るさ、広がり = 大きさ
  let cx = width * 0.31, cy = height * 0.51, R = Math.min(width * 0.26, height * 0.38), c = drawingContext, n = rings15.length;
  for (let q = 0; q < n; q += 3) { let g = rings15[q], age = (n - 1 - q) / KEEP15, r = R * (0.12 + 0.88 * Math.pow(age, 0.85)), al = 0.75 * (1 - age) + 0.06; c.strokeStyle = `rgba(${g.c.map(Math.round)},${al})`; c.lineWidth = 1 + 2.6 * g.loud * (1 - age * 0.5); c.beginPath(); for (let i = 0; i <= 96; i++) { let a = (2 * Math.PI * i) / 96, z = Math.abs(((i / 96) * 2 + 1) % 2 - 1) * 23, j = Math.floor(z), f = z - j, v = g.nb[j] + ((g.nb[Math.min(23, j + 1)] || 0) - g.nb[j]) * f, s = r * (1 + 0.42 * (v - 0.4) * (0.35 + g.loud)); let px = cx + s * Math.sin(a), py = cy + s * Math.cos(a); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
  glowDot(cx, cy, 7 + 16 * now15.loud, colOf15(now15), 70); say('上 = 低い音、下 = 高い音。まん中がいま、外がわへ約 7 秒ぶんの過去', cx, height - 44, DIMC, 13, CENTER);
  // ---- 右：平面と、4 つの数
  let x0 = width * 0.62, w = width - x0 - 40, S = Math.min(w, height * 0.42), gx = x0 + (w - S) / 2, gy = 104, P = (p) => [gx + ((p[0] + 1) / 2) * S, gy + ((1 - p[1]) / 2) * S]; panelBox(gx, gy, S, S); stroke(...LINEC); line(gx, gy + S / 2, gx + S, gy + S / 2); line(gx + S / 2, gy, gx + S / 2, gy + S);
  say('快い →', gx + S - 10, gy + S / 2 - 8, DIMC, 13, RIGHT); say('← わずらわしい', gx + 10, gy + S / 2 - 8, DIMC, 13); say('↑ 出来事が多い', gx + S / 2 + 8, gy + 22, DIMC, 13); say('↓ 少ない', gx + S / 2 + 8, gy + S - 12, DIMC, 13); hist15.forEach((p, i) => { let q = P(p); noStroke(); fill(...ROSE, 120 * (i / hist15.length)); ellipse(q[0], q[1], 7, 7); }); let q = P(now15.p); glowDot(q[0], q[1], 10, INK, 90);
  let y = gy + S + 40; [['大きさ', now15.loud, fmtN(now15.db, 0) + ' dB（波の最大を 0 とする）', ROSE], ['明るさ', now15.brt, '重心 ' + fmtN(now15.cen, 0) + ' Hz', BRASS], ['ゆらぎ', now15.sway, fmtN(now15.sway), MIST]].forEach(([nm, v, s, cc], i) => { let yy = y + i * 42; say(nm, x0, yy, INK, 14); say(s, x0 + w, yy, DIMC, 13, RIGHT); hbar(x0, yy + 8, w, 11, v, cc); });
  say('いまの音：' + micMsg15 + (micReady ? '' : '「' + VIEW15[view15][0] + '」'), x0, y + 140, micReady ? OKC : BRASS, 15); say('快さ ' + fmtN(now15.p[0]) + '　出来事の多さ ' + fmtN(now15.p[1]) + (frz15 ? '　（止めている）' : ''), x0, y + 166, INK, 14);
  sayBox('音の性質から決めた模型の点で、だれかの気持ちではない。同じ大きさの音でも、祭りの声と工事の音では印象がちがう。それは、この 3 つの数には入っていない。', x0, y + 192, w, DIMC, 13); drawSelfTest();
}
function colOf15(f) { return mixCol(mixCol(PLUM, MIST, clampv(f.brt * 2, 0, 1)), mixCol(BRASS, ROSE, f.sway || 0), clampv(f.loud * 1.1, 0, 1)); }
function mousePressed() { return false; }
function keyPressed() {
  if (key === 's' || key === 'S') saveCanvas('mic_impression', 'png'); else if (key === 'm' || key === 'M') { if (micReady || micMsg15.indexOf('待って') >= 0) stopMic15(); else startMic15(); } else if (key === 'r' || key === 'R') restart15(); else if (key === 'a' || key === 'A') { autoV15 = !autoV15; tNext15 = nowT15() + 7; } else if (key === ' ') frz15 = !frz15;
  else if (key === LEFT_ARROW || key === RIGHT_ARROW) { autoV15 = false; view15 = (view15 + (key === RIGHT_ARROW ? 1 : 3)) % 4; } return false;
}

// やってみよう
// 1. M でマイクを入れて、紙をこする・机をたたく・だまる、をくらべよう。年輪の形と太さはどう変わる？
// 2. 「静かなのに、わずらわしい音」はある？ その音の点は、この模型ではどこに来る？
// 3. ★ map15 の式を書きかえて、自分の感じ方に近い地図にしよう。友だちの式とくらべてみよう
// 4. 録音せずに、数だけを使う設計には、どんな良さと限界がある？

// ---- 自己テスト（合成の信号だけを使う。マイクは使わない）
function selfTest() {
  selfTestResults = []; let tone = (f, a) => { let x = new Float64Array(NW15); for (let i = 0; i < NW15; i++) x[i] = a * Math.sin((2 * Math.PI * f * i) / FS15); return x; }, a = feat15(tone(1000, 0.2), FS15), b = feat15(tone(1000, 0.4), FS15), h = feat15(tone(4000, 0.2), FS15);
  check('純音 1000 Hz の重心は 1000 Hz（±5 Hz）、振幅 0.2 の大きさは −17.0 dB', near(a.cen, 1000, 5) && near(a.db, 10 * Math.log10(0.02), 0.05)); check('振幅を 2 倍にすると +6.02 dB で、重心は同じ', near(b.db - a.db, 20 * Math.log10(2), 0.001) && near(a.cen, b.cen, 1e-6)); check('高い音ほど「明るさ」が大きい', h.brt > a.brt + 0.2 && a.brt > 0.2);
  let ok = true; for (let l = 0; l <= 1; l += 0.1) for (let r = 0; r <= 1; r += 0.1) for (let s = 0; s <= 1; s += 0.25) { let p = map15(l, r, s); if (Math.abs(p[0]) > 1 || Math.abs(p[1]) > 1) ok = false; } check('平面の点は、いつも −1〜1 の中。大きい音ほど、快さは下がり出来事は増える（この模型）', ok && map15(0.9, 0.4, 0.3)[0] < map15(0.2, 0.4, 0.3)[0] - 0.4 && map15(0.9, 0.4, 0.3)[1] > map15(0.2, 0.4, 0.3)[1] + 0.4);
  check('大きさが一定ならゆらぎ 0、大きく変わればゆらぎが出る', sway15(new Array(40).fill(0.5)) === 0 && sway15([...Array(40).keys()].map((i) => (i % 8 < 4 ? 0.3 : 0.7))) > 0.8);
  parts15 = [0, 1, 2, 3, 4].map((k) => ambWave(k, FS15, FS15 * 3, 5)); let run = () => [0, 1, 2, 3].map((v) => { let l = [], o = null; for (let i = 0; i < 24; i++) { o = feat15(fake15(parts15, VIEW15[v][1], i * 0.12), FS15); l.push(o.loud); } return [meanOf(l), o.cen, sway15(l)]; }), r1 = run(), r2 = run();
  check('合成の風景は、何度はかっても同じ値（1e-9）で、4 つともちがう', r1.every((v, i) => v.every((q, k) => near(q, r2[i][k], 1e-9))) && new Set(r1.map((v) => fmtN(v[0], 3) + fmtN(v[1], 0))).size === 4 && r1.every((v) => v[0] > 0.1)); check('マイクは、はじめは使っていない', micReady === false && micStream15 === null);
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
// ---- まわりの音を計算で作る：0 水 1 風 2 鳥 3 車 4 人の声（ことばのない、声のような音）。くり返してもつぎ目が目立たない n 点の波
const AMB_N = ['水', '風', '鳥', '車', '人の声'];
function ambWave(kind, fs, n, seed) {
  let f = Math.floor(n / 8), m = n + f, x = new Float64Array(m), a = 0, b = 0, c = 0; rngPush(9000 + 31 * kind + (seed || 0)); let T = (2 * Math.PI) / n, ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  if (kind === 2) for (let q = 0; q < 7; q++) {               // さえずり：短く上がり下がりする純音
    let t0 = Math.floor(rnd() * n * 0.85), L = Math.floor(fs * (0.06 + 0.08 * rnd())), f0 = 2400 + 1600 * rnd(), rep = 1 + rndInt(3), p = 0; for (let r = 0; r < rep; r++) for (let i = 0; i < L; i++) { let k = t0 + Math.floor(r * L * 1.35) + i; p += (2 * Math.PI * (f0 + 900 * Math.sin((Math.PI * i) / L))) / fs; if (k < m) x[k] += 0.7 * Math.sin(p) * Math.pow(Math.sin((Math.PI * i) / L), 2); }
  } else if (kind === 4) {                                    // 声のような音：揺れる倍音に、2 つの共鳴の山をかけ、音節ごとに区切る
    for (let w = 0; w < 3; w++) { let f0 = 110 + 60 * w + 20 * rnd(), p = 0, syl = 0, amp = 0, F1 = 500, F2 = 1500, next = 0; for (let i = 0; i < m; i++) { if (i >= next) { next = i + Math.floor(fs * (0.14 + 0.16 * rnd())); syl = rnd() < 0.72 ? 1 : 0; F1 = 300 + 500 * rnd(); F2 = 900 + 1400 * rnd(); f0 *= 0.97 + 0.06 * rnd(); } amp += (syl - amp) * 0.004; p += (2 * Math.PI * f0) / fs; if (amp > 0.01) { let v = 0; for (let h = 1; h <= 14; h++) { let q = h * f0; v += (Math.exp(-Math.pow((q - F1) / 170, 2)) + 0.6 * Math.exp(-Math.pow((q - F2) / 260, 2)) + 0.05) * Math.sin(h * p) / Math.sqrt(h); } x[i] += 0.28 * amp * v; } } }
  } else for (let i = 0; i < m; i++) {
    let w = 2 * rnd() - 1;
    if (kind === 0) { a += 0.55 * (w - a); b += 0.06 * (w - b); x[i] = (a - b) * (0.42 + 0.12 * Math.sin(5 * T * i + ph[0]) + 0.1 * Math.sin(13 * T * i + ph[1]) + 0.08 * Math.sin(29 * T * i + ph[2])); }
    if (kind === 1) { let g = 0.55 + 0.45 * Math.sin(T * i + ph[0]) * Math.sin(2 * T * i + ph[1]); a += (0.02 + 0.05 * g) * (w - a); x[i] = 1.9 * a * g; }
    if (kind === 3) { a += 0.03 * (w - a); b += 0.03 * (a - b); c += 0.25 * (w - c); let g = Math.exp(-Math.pow(((i % n) / n - 0.5) / 0.22, 2)); x[i] = 5.5 * b * (0.5 + 0.7 * g) + 0.16 * c * g + 0.09 * Math.sin((2 * Math.PI * 62 * i) / fs); }
  }
  rngPop(); let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = i < f ? x[i] * (i / f) + x[n + i] * (1 - i / f) : x[i]; return o;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
