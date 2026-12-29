// ============================================
// 02 ゆらゆらとザラザラ ─ 音の大きさのゆれ（振幅変調）が 1 秒に数回なら「ゆらぎ」、数十回なら「ざらつき」に聞こえる。
// 大きさ = 1 + m·cos(2π·速さ·t)。1 秒ぶんの音の大きさを円に巻いて「音の花」にする。花びらの数 = 1 秒のゆれの回数。
// 感じ方の山は、この教材で決めた模型：2 ÷ (f/f₀ + f₀/f)。ゆらぎは f₀ = 4 回/秒、ざらつきは f₀ = 70 回/秒 でいちばん強い。
// ← → ゆれの速さ　↑↓ ゆれの深さ　1〜5 代表の速さ　Z もとの音の高さ　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const FS02 = 16384;                      // 1 秒 = 2^14 点（整数回のゆれなら、つぎ目なしでくり返せる）
const RATES02 = [1, 2, 3, 4, 6, 8, 12, 16, 20, 30, 40, 55, 70, 90, 120, 160, 200, 250];   // 選べるゆれの速さ [回/秒]
const CARR02 = [500, 1000, 2000];        // もとの純音 [Hz]
let ri02 = 3, dep02 = 0.9, ca02 = 1, spin02 = 0, an02 = null, play02 = null, tA02 = 0, shape02 = new Array(720).fill(1);

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); restart02();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { ri02 = 3; dep02 = 0.9; ca02 = 1; tA02 = nowS() + 3.5; renew02(); }
function wave02(fc, fm, m) { let x = new Float64Array(FS02); for (let i = 0; i < FS02; i++) { let t = i / FS02; x[i] = ((1 + m * Math.cos(2 * Math.PI * fm * t)) / (1 + m)) * Math.sin(2 * Math.PI * fc * t); } return x; }
function look02(x) {                     // 波だけを見て、ゆれの速さと深さをはかる
  let env = envHilbert(x), ms = modSpec(env, FS02), k = argMax(ms.m); return { env, ms, rate: ms.f[k], depth: ms.m[k], flu: modFeel(ms, 4), rgh: modFeel(ms, 70) };
}
function renew02() {
  let x = wave02(CARR02[ca02], RATES02[ri02], dep02); an02 = look02(x);
  fadeOut(play02); play02 = playBuf(x, FS02, nowS(), 0.5, true);
}
function draw() {
  hallBg();
  hudTitle('ゆらゆらとザラザラ', '← → ゆれの速さ　↑↓ 深さ　1〜5 代表の速さ　Z もとの音の高さ　A 自動　R はじめから　Q 音　S 画像を保存');
  if (autoOn && nowS() > tA02) { ri02 = (ri02 + 1) % RATES02.length; tA02 = nowS() + 2.2; renew02(); }
  spin02 += (deltaTime / 1000) * 0.08; let col = mixCol(MIST, ROSE, clampv(Math.log(RATES02[ri02] / 4) / Math.log(70 / 4), 0, 1));
  // ---- 左：音の花（角度 = 1 秒の中の時刻、半径 = 音の大きさ）
  let cx = width * 0.3, cy = height * 0.5, R = Math.min(width * 0.25, height * 0.36), pts = [];
  for (let i = 0; i < 720; i++) shape02[i] += (an02.env[Math.floor((i / 720) * FS02)] - shape02[i]) * (1 - Math.exp(-deltaTime / 120));
  noFill(); stroke(...LINEC); strokeWeight(1); for (let q of [0.35, 0.675, 1]) ellipse(cx, cy, 2 * R * q, 2 * R * q);
  for (let L = 0; L < 5; L++) {          // 5 枚の重なり（奥ほど小さく、うすい）
    let c = drawingContext, s = 1 - L * 0.13; c.save(); c.beginPath(); for (let i = 0; i < 720; i++) { let a = (2 * Math.PI * i) / 720 + spin02 * (1 + L * 0.25) - Math.PI / 2, r = R * s * (0.35 + 0.65 * shape02[i]); i ? c.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)) : c.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    c.closePath(); c.fillStyle = `rgba(${col.map(Math.round)},${0.08 + L * 0.05})`; c.strokeStyle = `rgba(${col.map(Math.round)},${L ? 0.3 : 0.95})`; c.lineWidth = L ? 1 : 2; c.fill(); c.stroke(); c.restore();
  }
  noStroke(); fill(...HALL); ellipse(cx, cy, R * 0.6, R * 0.6); say(RATES02[ri02], cx, cy + 6, INK, 44, CENTER); say('回 / 秒', cx, cy + 30, DIMC, 13, CENTER);
  let feel = an02.flu < 0.06 && an02.rgh < 0.06 ? 'ほとんどゆれない' : RATES02[ri02] > 150 ? 'べつの高さの音に分かれはじめる' : an02.flu > an02.rgh ? 'ゆらゆら（ゆらぎ）' : 'ザラザラ（ざらつき）'; say(feel, cx, cy + R + 40, col, 24, CENTER); say('円の 1 周 = 1 秒。花びら 1 枚 = ゆれ 1 回', cx, cy + R + 64, DIMC, 13, CENTER);
  // ---- 右上：波と包絡（0.25 秒ぶんを拡大）
  let gx = width * 0.6, gw = width - gx - 40, g = { x: gx, y: 116, w: gw, h: 130, x0: 0, x1: 0.25, y0: -1.1, y1: 1.1 }; plotAxes(g, '時間 [秒]', '音の波と、その輪かく（0.25 秒）', [0, 0.1, 0.2], []);
  let up = [], dn = []; for (let i = 0; i <= 300; i++) { let v = an02.env[Math.floor((i / 300) * 0.25 * (FS02 - 1))]; up.push([g.x + (gw * i) / 300, gY(g, v)]); dn.push([g.x + (gw * i) / 300, gY(g, -v)]); }
  noStroke(); fill(col[0], col[1], col[2], 90); beginShape(); for (let p of up) vertex(...p); for (let p of dn.reverse()) vertex(...p); endShape(CLOSE); stroke(...BRASS); strokeWeight(2); polyline(up);
  // ---- 右中：ゆれの速さと 2 つの感じ方の山
  let h = { x: gx, y: 330, w: gw, h: 180, x0: 0, x1: Math.log10(300), y0: 0, y1: 1.08 }; plotAxes(h, 'ゆれの速さ [回/秒]（対数めもり）', '感じ方の強さ（この教材で決めた模型）', [], [0, 0.5, 1]);
  let xs = [], a1 = [], a2 = []; for (let q = 0; q <= h.x1; q += 0.02) { let f = Math.pow(10, q); xs.push(q); a1.push(hillAt(f, 4)); a2.push(hillAt(f, 70)); } drawCurve(h, a1, MIST, 2.5, xs); drawCurve(h, a2, ROSE, 2.5, xs);
  for (let f of [1, 4, 20, 70, 200]) say(f, gX(h, Math.log10(f)), h.y + h.h + 17, DIMC, 12, CENTER); let px = gX(h, Math.log10(RATES02[ri02])); stroke(...BRASS); strokeWeight(1.5); line(px, h.y, px, h.y + h.h); glowDot(px, gY(h, an02.flu / Math.max(dep02, 0.01)), 5, MIST); glowDot(px, gY(h, an02.rgh / Math.max(dep02, 0.01)), 5, ROSE);
  say('ゆらぎ', gX(h, Math.log10(1.3)), h.y + 22, MIST, 14); say('ざらつき', gX(h, Math.log10(110)), h.y + 22, ROSE, 14);
  say('波からはかった値：ゆれ ' + fmtN(an02.rate, 0) + ' 回/秒、深さ ' + fmtN(an02.depth, 2), gx, 580, INK, 15); say('ゆらぎ', gx, 612, MIST, 14); hbar(gx + 74, 601, gw - 130, 13, an02.flu, MIST); say(fmtN(an02.flu, 2), gx + gw, 613, INK, 14, RIGHT); say('ざらつき', gx, 642, ROSE, 14); hbar(gx + 74, 631, gw - 130, 13, an02.rgh, ROSE); say(fmtN(an02.rgh, 2), gx + gw, 643, INK, 14, RIGHT);
  sayBox('もとの純音 ' + CARR02[ca02] + ' Hz、設計した深さ m = ' + fmtN(dep02, 2) + '。2 つの感じ方のあいだ（20 回/秒 前後）には、はっきりした境目はない', gx, 678, gw, DIMC, 13);
  soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { let was = soundOn; firstClick(); if (!was && soundOn) renew02(); return false; }
function keyPressed() {
  if (commonKey('roughness_fluctuation', restart02)) { if (key === 'q' || key === 'Q') { if (soundOn) renew02(); else { fadeOut(play02); play02 = null; } } return false; }
  if (key === LEFT_ARROW) ri02 = Math.max(0, ri02 - 1); else if (key === RIGHT_ARROW) ri02 = Math.min(RATES02.length - 1, ri02 + 1);
  else if (key === UP_ARROW) dep02 = Math.min(1, dep02 + 0.1); else if (key === DOWN_ARROW) dep02 = Math.max(0, dep02 - 0.1);
  else if (key >= '1' && key <= '5') ri02 = RATES02.indexOf([1, 4, 20, 70, 200][+key - 1]); else if (key === 'z' || key === 'Z') ca02 = (ca02 + 1) % 3; else return false;
  autoOn = false; renew02(); return false;
}

// やってみよう
// 1. 4 回/秒 から → で速くしていこう。「数えられるゆれ」が「手ざわり」に変わるのは、どのあたり？
// 2. ↓ で深さを 0 にすると、花はどんな形になる？ ざらつきの棒は？
// 3. 200 回/秒 では、3 つの高さの音が聞こえてくるかもしれない。1000 Hz なら、何 Hz と何 Hz？（かけ算の公式で）
// 4. 虫の羽音、エンジン、遠くの太鼓。「ゆらぎ」と「ざらつき」のどちらが大きそう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okR = true, okD = true; for (let fm of [2, 4, 20, 70, 160]) { let a = look02(wave02(1000, fm, 0.6)); if (!near(a.rate, fm, 1)) okR = false; if (!near(a.depth, 0.6, 0.03)) okD = false; }
  check('波の輪かくから、設計したゆれの速さが読める（2〜160 回/秒 の 5 つ、±1）', okR);
  check('ゆれの深さも読める（0.6、±0.03）', okD);
  let L = (f) => look02(wave02(1000, f, 0.8));
  check('4 回/秒 では ゆらぎ > ざらつき、70 回/秒 では逆', L(4).flu > 4 * L(4).rgh && L(70).rgh > 4 * L(70).flu);
  let v = [20, 40, 70, 120, 200].map((f) => L(f).rgh); check('5 つの速さで、ざらつきは 70 回/秒 がいちばん強い（模型の山）', argMax(v) === 2 && argMax([1, 2, 4, 8, 16].map((f) => (f < 2 ? hillAt(f, 4) : L(f).flu))) === 2);
  let z = look02(wave02(1000, 20, 0)); check('深さ 0 なら、ゆらぎもざらつきもほぼ 0', z.flu < 0.02 && z.rgh < 0.02);
  let a = look02(wave02(1000, 40, 0.8)), x2 = wave02(1000, 40, 0.8).map((q) => q * 0.1), b = look02(x2); check('音を小さくしても、ゆれの深さは同じ（平均で割るから）', near(a.depth, b.depth, 1e-6) && a.depth > 0.5);
  let e = look02(wave02(1000, 8, 0.5)).env, pk = 0; for (let i = 1; i < e.length - 1; i++) if (e[i] > e[i - 1] && e[i] >= e[i + 1] && e[i] > 0.9) pk++; check('花びらの数 = 1 秒のゆれの回数（8 回。はしの 1 枚はつぎ目）', pk >= 7 && pk <= 9);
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
