// ============================================
// 03 地紋の数 ─ 布や石の模様を、2 つの道具で数にする。
//   自己相関：模様を (dx, dy) だけずらして自分と重ね、どれだけ合うか（−1〜1）。しまなら、間隔ぶんずらすとまた合う
//   となり合う画素の表：左の画素の濃さ i と、右の画素の濃さ j の組が、どれだけ多いか（8 × 8 マス。全部足すと 1）
// 植えた「細かさ・方向・規則正しさ」を、模様だけから読みとれるかをくらべる。
// 1〜3 模様の種類　← → 細かさ　↑↓ 方向　Z X 規則正しさ　N 別の乱れ　A 自動　R はじめから　S 画像を保存
// （画像の特徴のつづきは series86、ノイズは series82）
// ============================================

const N03 = 128, KN03 = ['しま', '格子の織り', '石目'];
const DEMO03 = [[0, 8, 0, 0.95], [0, 6, 4, 0.9], [0, 6, 4, 0.55], [1, 7, 3, 0.95], [1, 9, 0, 0.7], [2, 7, 4, 0], [0, 3, 12, 0.85]];   // ★ 自動で見せる [種類, 横の回数, たての回数, 規則正しさ]
let kind03 = 0, per03 = 0, dir03 = 0, reg03 = 0, seed03 = 5, demo03 = 0, clock03 = 0, an03, tex03, map03;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); tex03 = makeBuf(N03, N03); map03 = makeBuf(97, 97); restart03();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { demo03 = 0; clock03 = 0; seed03 = 5; useDemo03(); }
function useDemo03() { let d = DEMO03[demo03]; kind03 = d[0]; per03 = Math.hypot(d[1], d[2]); dir03 = Math.atan2(d[2], d[1]); reg03 = d[3]; renew03(); }
function waveNo03() { return [Math.round(per03 * Math.cos(dir03)), Math.round(per03 * Math.sin(dir03))]; }   // 板の中でちょうど整数回くり返す波の数（はしがつながる）
function pattern03(kind, kx, ky, reg, seed) {  // 模様（0〜1）。規則正しさが低いほど、波がゆれて、ざらつきがまざる
  let n = N03, g = new Float64Array(n * n), w = kind === 2 ? bumpWaves(seed, 40, Math.hypot(kx, ky) * 0.35, Math.hypot(kx, ky) * 1.5, 1) : bumpWaves(seed, 10, 1, 5, 1), q = 1 - reg, tot = Math.sqrt(sumOf(w.map((v) => v[3] * v[3])) / 2); rngPush(seed + 1);
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) {
    let f = 0; for (let v of w) f += v[3] * Math.cos((2 * Math.PI * (v[0] * i + v[1] * j)) / n + v[2]); f /= tot; let v;
    if (kind === 2) v = 0.5 + 0.22 * f; else { let a = (2 * Math.PI * (kx * i + ky * j)) / n + 2.2 * q * f, b = (2 * Math.PI * (-ky * i + kx * j)) / n + 2.2 * q * f; v = kind === 0 ? 0.5 + 0.38 * Math.cos(a) : 0.5 + 0.22 * Math.cos(a) + 0.22 * Math.cos(b); }
    g[o] = clampv(v + 0.12 * (kind === 2 ? 0.3 : q) * randn(), 0, 1);
  } rngPop(); return g;
}
function autoCorr03(g) {                 // 自己相関：フーリエ変換 → 大きさの 2 乗 → もどす（はしはつながっているとみなす）
  let n = N03, m = meanOf(g), re = g.map((v) => v - m), im = new Float64Array(n * n), two = () => { for (let j = 0; j < n; j++) fftRun(re.subarray(j * n, j * n + n), im.subarray(j * n, j * n + n)); let a = new Float64Array(n), b = new Float64Array(n); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { a[j] = re[j * n + i]; b[j] = im[j * n + i]; } fftRun(a, b); for (let j = 0; j < n; j++) { re[j * n + i] = a[j]; im[j * n + i] = b[j]; } } };
  two(); for (let o = 0; o < n * n; o++) { re[o] = re[o] * re[o] + im[o] * im[o]; im[o] = 0; } two(); let z = re[0] || 1; return re.map((v) => v / z);
}
function acAt03(c, x, y) { let n = N03, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, A = (a, b) => c[(((b % n) + n) % n) * n + (((a % n) + n) % n)]; return (1 - v) * ((1 - u) * A(i, j) + u * A(i + 1, j)) + v * ((1 - u) * A(i, j + 1) + u * A(i + 1, j + 1)); }
function findPeriod03(c) {               // しまの走る方向（ずらしても合いつづける向き）→ それと直角の向きで、最初に「また合う」距離
  let best = -9, along = 0; for (let d = 0; d < 180; d++) { let a = (d * Math.PI) / 180, s = 0; for (let r = 2; r <= 30; r++) s += acAt03(c, r * Math.cos(a), r * Math.sin(a)); if (s > best + 1e-9) { best = s; along = d; } }
  let t = ((along + 90) * Math.PI) / 180, v = []; for (let r = 0; r <= 60; r += 0.25) v.push(acAt03(c, r * Math.cos(t), r * Math.sin(t))); let i = 1; while (i < v.length - 2 && v[i + 1] < v[i]) i++; let low = v[i]; while (i < v.length - 2 && !(v[i] >= v[i - 1] && v[i] > v[i + 1] && v[i] > low + 0.1)) i++;
  return { along, across: (along + 90) % 180, period: i * 0.25, peak: i < v.length - 2 ? v[i] : 0, line: v };
}
function pairTable03(g, dx, dy) {        // となり合う画素の表（8 段階の濃さ）。割合なので、全部足すと 1
  let n = N03, P = new Float64Array(64), q = g.map((v) => Math.min(7, Math.floor(v * 8))); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P[8 * q[j * n + i] + q[((j + dy) % n) * n + ((i + dx) % n)]] += 1 / (n * n); return P;
}
function tableNums03(P) { let c = 0, h = 0, e = 0; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { let p = P[8 * i + j]; c += p * (i - j) * (i - j); h += p / (1 + (i - j) * (i - j)); e += p * p; } return { diff: c, same: h, few: e }; }   // 差の大きさ・なめらかさ・かたより
function renew03() { let [a, b] = waveNo03(), g = pattern03(kind03, a, b, reg03, seed03), c = autoCorr03(g), P = pairTable03(g, 2, 0); an03 = { g, c, f: findPeriod03(c), P, t: tableNums03(P), kx: a, ky: b }; }

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); if (autoOn) { clock03 += dt; if (clock03 > 3.2) { clock03 = 0; demo03 = (demo03 + 1) % DEMO03.length; useDemo03(); } }
  hudTitle('地紋の数：細かさ・方向・規則正しさ', '1〜3 模様（' + KN03[kind03] + '）　← → 細かさ　↑↓ 方向　Z X 規則正しさ ' + fmtN(reg03, 2) + '　N 別の乱れ　A 自動　R はじめから　S 画像を保存');
  let sz = Math.min(height - 260, width * 0.42), x0 = 30, y0 = 100, A = [[0.09, 0.13, 0.18], [0.36, 0.1, 0.05], [0.2, 0.2, 0.2]][kind03], B = [[0.8, 0.86, 0.86], [0.85, 0.6, 0.4], [0.8, 0.76, 0.68]][kind03]; for (let o = 0; o < N03 * N03; o++) { let v = an03.g[o], s = 0.82 + 0.18 * ((o ^ (o >> 7)) & 1); setPix(tex03, o, mixv(A[0], B[0], v) * s, mixv(A[1], B[1], v) * s, mixv(A[2], B[2], v) * s); } showBuf(tex03, x0, y0, sz, sz, false, 14);
  let pl = N03 / Math.hypot(an03.kx, an03.ky), pd = ((((Math.atan2(an03.ky, an03.kx) * 180) / Math.PI) % 180) + 180) % 180, clear = an03.f.peak > 0.2, two = [['', '植えた値', '読みとった値'], ['間隔', kind03 === 2 ? 'なし' : fmtN(pl, 1) + ' 画素', clear ? fmtN(an03.f.period, 1) + ' 画素' : 'はっきりしない'], ['くり返す方向', kind03 === 2 ? 'なし' : fmtN(pd, 0) + '°' + (kind03 ? ' と直角' : ''), clear ? an03.f.across + '°' : '—'], ['規則正しさ', kind03 === 2 ? '—' : fmtN(reg03, 2), '山の高さ ' + fmtN(an03.f.peak, 2)]];
  two.forEach((r, k) => r.forEach((s, c) => say(s, x0 + [0, 130, 270][c], y0 + sz + 34 + k * 25, k === 0 ? DIMC : c === 2 ? TERRA : INK, k === 0 ? 13 : 15)));
  // ---- 中：自己相関の地図（まん中 = ずらさない）
  let mx = x0 + sz + 48, rest = width - mx - 36, ms = Math.min((rest - 50) / 2, height * 0.36); for (let j = 0; j < 97; j++) for (let i = 0; i < 97; i++) { let v = acAt03(an03.c, i - 48, j - 48), k = v > 0 ? mixCol([0.86, 0.82, 0.74], [0.5, 0.1, 0.04], v) : mixCol([0.86, 0.82, 0.74], [0.03, 0.2, 0.28], -v); setPix(map03, j * 97 + i, ...k); }
  say('自己相関の地図（赤：合う　青：逆になる）', mx, y0 + 6, INK, 14); showBuf(map03, mx, y0 + 18, ms, ms, false, 8); let cx = mx + ms / 2, cy = y0 + 18 + ms / 2, u = ms / 97; if (clear) { let t = (an03.f.across * Math.PI) / 180, r = an03.f.period * u; stroke(255); strokeWeight(3); line(cx, cy, cx + r * Math.cos(t), cy + r * Math.sin(t)); noStroke(); fill(255); circle(cx, cy, 7); fill(...DEEPG); stroke(255); strokeWeight(2); circle(cx + r * Math.cos(t), cy + r * Math.sin(t), 13); }
  say('まん中からの向きと長さ = ずらし方', mx, y0 + ms + 38, DIMC, 13);
  // ---- 右：となり合う画素の表
  let gx = mx + ms + 50, c = ms / 8, top = Math.max(...an03.P); say('となり合う画素の表（2 画素 右と）', gx, y0 + 6, INK, 14); noStroke(); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { fill(...mixCol(PANEL, TERRA, Math.sqrt(an03.P[8 * i + j] / top))); rect(gx + j * c, y0 + 18 + i * c, c - 1.5, c - 1.5, 3); } say('たて：左の画素の濃さ　よこ：右の画素', gx, y0 + ms + 38, DIMC, 13);
  // ---- 右下：読みとった方向の自己相関と 3 つの数
  let g2 = { x: mx + 24, y: y0 + ms + 88, w: rest - 24, h: height - y0 - ms - 280, x0: 0, x1: 60, y0: -1, y1: 1.45 }; plotAxes(g2, 'ずらした長さ [画素]', '読みとった方向にずらしたときの自己相関', [0, 15, 30, 45, 60], [-1, 0, 1]); stroke(...LINEC); line(g2.x, gY(g2, 0), g2.x + g2.w, gY(g2, 0)); drawCurve(g2, an03.f.line, TERRA, 3, an03.f.line.map((v, i) => i * 0.25)); if (clear) { noStroke(); fill(...DEEPG); circle(gX(g2, an03.f.period), gY(g2, an03.f.peak), 13); say('ここでまた合う', gX(g2, an03.f.period) + 12, gY(g2, an03.f.peak) - 4, DEEPG, 13); }
  let y3 = g2.y + g2.h + 64, t3 = [['となりとの差', an03.t.diff / 8], ['なめらかさ', an03.t.same], ['少ない組へのかたより', an03.t.few * 4]], vt = [an03.t.diff, an03.t.same, an03.t.few]; t3.forEach(([n, v], i) => { say(n, mx, y3 + i * 25, INK, 14); hbar(mx + 160, y3 + i * 25 - 11, rest - 240, 12, v, SLATE); say(fmtN(vt[i], 2), mx + rest, y3 + i * 25, INK, 14, RIGHT); });
  autoBadge(); drawSelfTest();
}
function mousePressed() { autoOn = false; kind03 = (kind03 + 1) % 3; renew03(); return false; }
function keyPressed() {
  if (commonKey('texture_statistics', restart03)) return false; let k = key.length === 1 ? key.toLowerCase() : key;
  if (k >= '1' && k <= '3') kind03 = +k - 1; else if (k === LEFT_ARROW) per03 = Math.max(3, per03 - 1); else if (k === RIGHT_ARROW) per03 = Math.min(18, per03 + 1); else if (k === UP_ARROW) dir03 -= Math.PI / 12; else if (k === DOWN_ARROW) dir03 += Math.PI / 12;
  else if (k === 'z') reg03 = Math.max(0, reg03 - 0.1); else if (k === 'x') reg03 = Math.min(1, reg03 + 0.1); else if (k === 'n') seed03 = (seed03 % 99) + 1; else return false;
  autoOn = false; renew03(); return false;
}

// やってみよう
// 1. Z で規則正しさを下げていこう。目で方向がわからなくなるのと、地図の山が消えるのは、どちらが先？
// 2. 3 の石目では、間隔が読みとれない。それでも変わる数はどれ？　（← → で細かさを変えてみる）
// 3. 「きちんとした布」「素朴な布」に見えるのは、規則正しさがいくつのとき？　となりの人とくらべよう
// 4. ★ DEMO03 に自分の模様を足そう。[種類, 横の回数, たての回数, 規則正しさ]

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let okP = true, okD = true, n = 0; for (let [kx, ky] of [[8, 0], [6, 4], [3, 12], [0, 9], [-7, 5]]) { let f = findPeriod03(autoCorr03(pattern03(0, kx, ky, 0.9, 5))), p = N03 / Math.hypot(kx, ky), d = ((((Math.atan2(ky, kx) * 180) / Math.PI) % 180) + 180) % 180, e = Math.abs(f.across - d); e = Math.min(e, 180 - e); if (!near(f.period, p, 1)) okP = false; if (!(e <= 5)) okD = false; n++; }
  check('植えた間隔が、自己相関から読める（5 つのしま、±1 画素）', okP && n === 5); check('植えた方向も読める（±5°、180° まわしても同じ向き）', okD);
  let g = pattern03(1, 6, 3, 0.8, 5), c = autoCorr03(g), m = meanOf(g), dir = 0, v0 = 0; for (let j = 0; j < N03; j++) for (let i = 0; i < N03; i++) { let a = g[j * N03 + i] - m; dir += a * (g[((j + 3) % N03) * N03 + ((i + 5) % N03)] - m); v0 += a * a; } check('フーリエ変換で求めた自己相関 = 1 つずつ掛けて足した値', near(c[3 * N03 + 5], dir / v0, 1e-9) && near(c[0], 1, 1e-12) && c.every((v) => Math.abs(v) <= 1 + 1e-9));
  let P = pairTable03(g, 2, 0), Q = pairTable03(g, N03 - 2, 0), tr = true; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (!near(P[8 * i + j], Q[8 * j + i], 1e-12)) tr = false; check('となり合う画素の表は、足すと 1。左どなりの表は、たてと横を入れかえたもの', near(sumOf(P), 1, 1e-9) && tr && P.filter((v) => v > 0).length > 8);
  let pk = [0.95, 0.6, 0.3].map((r) => acAt03(autoCorr03(pattern03(0, 8, 0, r, 5)), 16, 0)); check('規則正しさを下げるほど、1 間隔ずらしたときの相関が下がる', pk[0] > pk[1] + 0.1 && pk[1] > pk[2] + 0.1);
  let d1 = tableNums03(pairTable03(pattern03(0, 4, 0, 0.95, 5), 2, 0)), d2 = tableNums03(pairTable03(pattern03(0, 12, 0, 0.95, 5), 2, 0)); check('細かいしまほど、となりとの差が大きく、なめらかさは小さい', d2.diff > 2 * d1.diff && d2.same < d1.same);
  check('石目には、はっきりした間隔がない（山が低い）', [5, 6, 7].every((s) => findPeriod03(autoCorr03(pattern03(2, 7, 4, 0, s))).peak < 0.4) && findPeriod03(autoCorr03(pattern03(0, 7, 4, 0.95, 5))).peak > 0.8);
  reportSelfTest();
}

// ==================================================
// ここから下は「質感の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（布と石：生成りの麻、石板のねずみ色、素焼きの赤茶、うす青の釉薬）
const LINEN = [233, 226, 212];           // 背景（生成りの麻）
const INK = [46, 54, 64];                // 文字（石板の濃いねずみ色）
const TERRA = [178, 88, 56], GLAZE = [132, 176, 190], DEEPG = [40, 108, 128], SLATE = [98, 112, 126], OCHRE = [192, 144, 70], OKC = [46, 112, 92], BADC = [186, 40, 40];
const DIMC = [104, 99, 92], PANEL = [248, 244, 236], LINEC = [208, 198, 181];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [mixv(a[0], b[0], t), mixv(a[1], b[1], t), mixv(a[2], b[2], t)]; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
let linenTile = null;
function linenBg() {                     // 織り目のうっすら見える麻の地
  if (!linenTile) {
    let c = document.createElement('canvas'); c.width = c.height = 8; let k = c.getContext('2d'); k.fillStyle = `rgb(${LINEN})`; k.fillRect(0, 0, 8, 8);
    k.fillStyle = 'rgba(255,252,244,0.45)'; k.fillRect(0, 0, 4, 1); k.fillRect(4, 4, 4, 1); k.fillStyle = 'rgba(120,100,70,0.07)'; k.fillRect(4, 0, 1, 4); k.fillRect(0, 4, 1, 4);
    linenTile = drawingContext.createPattern(c, 'repeat');
  }
  background(...LINEN); drawingContext.save(); drawingContext.fillStyle = linenTile; drawingContext.fillRect(0, 0, width, height); drawingContext.restore();
}
function hudTitle(t, sub) {              // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 10 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function knobRow(x, y, w, name, frac, valText, on, col) {   // つまみ 1 本：名前、棒、値
  say(name, x, y, on ? INK : DIMC, 15); let c = on ? col || TERRA : SLATE; noStroke(); fill(...LINEC); rect(x + 92, y - 8, w - 160, 6, 3); fill(...c); rect(x + 92, y - 8, (w - 160) * clampv(frac, 0, 1), 6, 3); circle(x + 92 + (w - 160) * clampv(frac, 0, 1), y - 5, on ? 18 : 12); say(valText, x + w, y, on ? INK : DIMC, 14, RIGHT);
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
// ---- 小さな画素の板（w × h）。計算した色を入れて、画面には引きのばして描く
function makeBuf(w, h) { let c = document.createElement('canvas'); c.width = w; c.height = h; let k = c.getContext('2d'), im = k.createImageData(w, h); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; return { c, k, im, w, h }; }
function setPix(b, i, r, g, bl) { let d = b.im.data; i *= 4; d[i] = toByte(r); d[i + 1] = toByte(g); d[i + 2] = toByte(bl); }     // 光の量（0〜1）を画面の値へ
const GAMTAB = new Uint8Array(4097); for (let i = 0; i <= 4096; i++) GAMTAB[i] = Math.round(255 * Math.pow(i / 4096, 1 / 2.2));
function toByte(v) { return GAMTAB[v <= 0 || v !== v ? 0 : v >= 1 ? 4096 : (v * 4096) | 0]; }
function showBuf(b, x, y, w, h, crisp, r) {
  b.k.putImageData(b.im, 0, 0); let c = drawingContext; c.save(); if (r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); } c.imageSmoothingEnabled = !crisp; c.imageSmoothingQuality = 'high'; c.drawImage(b.c, x, y, w, h); c.restore();
}
// ---- でこぼこの面と光。面の高さは、向きのちがう波の足し算（はしとはしがつながる）
function bumpWaves(seed, n, kLo, kHi, asp) {   // 波の [横の回数, たての回数, ずれ, 高さ]
  rngPush(seed); let w = []; while (w.length < n) { let a = 2 * Math.PI * rnd(), k = rndRange(kLo, kHi), kx = Math.round(k * Math.cos(a) * asp), ky = Math.round(k * Math.sin(a)), ph = 2 * Math.PI * rnd(); if (kx || ky) w.push([kx, ky, ph, 1 / Math.hypot(kx / asp, ky)]); } rngPop(); return w;
}
function bumpNormals(waves, W, H, amp, asp) {  // 面の傾き → 上向きの法線（長さ 1）を 3 つずつ。amp = 傾きの大きさ
  let N = new Float32Array(3 * W * H), gx = new Float64Array(W * H), gy = new Float64Array(W * H), sc = (amp * Math.SQRT2) / Math.sqrt(waves.length);
  for (let w of waves) {
    let cx = new Float64Array(W), sx = new Float64Array(W); for (let i = 0; i < W; i++) { let p = (2 * Math.PI * w[0] * i) / W; cx[i] = Math.cos(p); sx[i] = Math.sin(p); }
    let ax = (w[3] * w[0]) / asp, ay = w[3] * w[1];
    for (let j = 0; j < H; j++) { let q = (2 * Math.PI * w[1] * j) / H + w[2], c = Math.cos(q), s = Math.sin(q); for (let i = 0, o = j * W; i < W; i++, o++) { let v = cx[i] * c - sx[i] * s; gx[o] += ax * v; gy[o] += ay * v; } }
  }
  for (let o = 0; o < W * H; o++) { let a = -gx[o] * sc, b = -gy[o] * sc, n = 1 / Math.sqrt(a * a + b * b + 1); N[3 * o] = a * n; N[3 * o + 1] = b * n; N[3 * o + 2] = n; } return N;
}
function unit3(v) { let n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; }
function halfVec(L) { return unit3([L[0], L[1], L[2] + 1]); }             // 光の向き L と目の向き (0, 0, 1) のまん中
function lightAt(az, el) { return [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)]; }   // 方位 az、高さ el [ラジアン]
function diffPart(nx, ny, nz, L) { let v = nx * L[0] + ny * L[1] + nz * L[2]; return v > 0 ? v : 0; }           // 拡散：どこから見ても同じ明るさ（ランバート）
function specPart(nx, ny, nz, Hv, p) { let v = nx * Hv[0] + ny * Hv[1] + nz * Hv[2]; return v > 0 ? Math.pow(v, p) : 0; }   // 鏡面：鏡の向きの近くだけ光る（p が大きいほど鋭い）
function rimPart(nz) { let v = 1 - Math.max(0, Math.min(1, nz)); return v * v * v; }                              // ふち：横を向いた面ほど明るい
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TERRA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
