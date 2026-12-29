// ============================================
// 11 ブーバとキキ ─ 丸い形ととがった形。「ブーバ」と「キキ」という名前をつけるなら、どちらがどちら？
// 形と音の「とがり」を、同じ考え方の数ではかる：変化が一か所に集まっているほど 1 に近い。
//   とがり = 1 − (∫|変化| )² ÷ (長さ × ∫変化²)　　形なら、変化 = 輪かくの曲がり。音なら、変化 = 音の大きさの動き
// 音のほうは、高い成分の多さ（スペクトルの重心）と半分ずつ平均する（この教材で決めた模型）。
// 多くの言語の話者で、とがった形と「キキ」が結びつくと報告されている。ただし、起こりにくい例の報告もある。
// ← → 形のとがり　↑↓ 音のとがり　M 音を形に合わせる　1 2 両はし　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const FS11 = 16384, NS11 = 8192, NP11 = 720;   // 音の細かさ [点/秒]、音の長さ（0.5 秒）、輪かくの点の数
const GRP11 = [['グループ A（対応あり）', 0.88], ['グループ B（対応が弱い）', 0.56]];   // ★ 「合う組」をえらぶ割合（合成の評価者に植えた値）
let sp11 = 0, sq11 = 0, vis11 = 0, tab11 = null, au11 = null, clock11 = 0, panel11 = null, beat11 = 0, last11 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); panel11 = GRP11.map((g, i) => people11(g[1], 120, 40 + i)); restart11();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { sp11 = 0.1; vis11 = 0.1; clock11 = 0; beat11 = 0; sq11 = matchSound11(shapeIdx11(outline11(sp11))); hear11(); }
function outline11(s) {                  // 輪かく：丸いこぶの形と、とがった星の形をまぜる（s = 0〜1）
  let P = []; for (let i = 0; i < NP11; i++) { let t = (2 * Math.PI * i) / NP11, blob = 0.8 + 0.13 * Math.cos(5 * t + 0.4) + 0.05 * Math.cos(3 * t), q = (((9 * t) / (2 * Math.PI)) % 1 + 1) % 1, tip = 1 - 2 * Math.min(q, 1 - q), star = 0.42 + (0.5 + 0.1 * Math.cos(2 * t + 1)) * Math.pow(tip, 1.25), r = mixv(blob, star, s); P.push([r * Math.cos(t), r * Math.sin(t)]); } return P;
}
function crowd11(c, len) { let a = 0, b = 0; for (let v of c) { a += Math.abs(v[0]); if (v[1] > 0) b += (v[0] * v[0]) / v[1]; } return b > 0 ? 1 - (a * a) / (len * b) : 0; }   // [変化の量, 区間の長さ] の列から「集まりぐあい」
function shapeIdx11(P) {                 // 輪かくの曲がりの集まりぐあい（円なら 0）
  let n = P.length, c = [], L = 0; for (let i = 0; i < n; i++) { let a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n], u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - b[0], d[1] - b[1]], l1 = Math.hypot(...u), l2 = Math.hypot(...v), t = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]); c.push([t, (l1 + l2) / 2]); L += l2; } return crowd11(c, L);
}
function voice11(q) {                    // 2 つの音節の声のような音（q = 0 ブーバ風、1 キキ風）
  let x = new Float64Array(NS11), f0 = mixv(150, 260, q), form = 420 * Math.pow(2, 2.7 * q), at = 0.11 * Math.pow(0.04, q), dk = mixv(0.12, 0.045, q), am = []; for (let k = 1; k * f0 < 6500; k++) am.push([k, Math.exp(-0.5 * (Math.log2((k * f0) / form) / 0.55) ** 2) + 0.25 / (k * k) * (1 - q)]); let tot = sumOf(am.map((v) => v[1])); rngPush(9);
  for (let i = 0; i < NS11; i++) { let t = i / FS11, u = t % 0.25, e = u < at ? Math.sin((Math.PI / 2) * (u / at)) ** 2 : Math.exp(-(((u - at) / dk) ** 2)), s = 0, nz = 2 * rnd() - 1; if (e > 1e-4) for (let [k, a] of am) s += a * Math.sin(2 * Math.PI * k * f0 * t); x[i] = e * ((0.9 * s) / tot * 2.2 + 0.35 * q * nz * Math.exp(-u / 0.012)); } rngPop(); return x;
}
function soundIdx11(x) {
  let c = centroidOf(powerSpec(x, FS11)), hi = clampv(Math.log2(c / 250) / Math.log2(4000 / 250), 0, 1), hop = 48, env = [], w = 144; for (let i = 0; i + w <= x.length; i += hop) { let s = 0; for (let k = 0; k < w; k++) s += x[i + k] * x[i + k]; env.push(Math.sqrt(s / w)); }
  let d = []; for (let i = 1; i < env.length; i++) d.push([env[i] - env[i - 1], 1]); let sud = crowd11(d, d.length); return { c, hi, sud, env, all: 0.5 * hi + 0.5 * sud };
}
function matchSound11(v) { let T = tab11, i = 0; if (v <= T[0]) return 0; if (v >= T[20]) return 1; while (T[i + 1] < v) i++; return (i + (v - T[i]) / (T[i + 1] - T[i])) / 20; }   // 表から、とがりが v の音をさがす
function people11(p, n, seed) { rngPush(seed); let a = []; for (let i = 0; i < n; i++) a.push(rnd() < p ? 1 : 0); rngPop(); return a; }
function hear11() { let x = voice11(sq11); au11 = { x, i: soundIdx11(x) }; if (soundOn) playBuf(x, FS11, nowS(), 0.6); }

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); clock11 += dt; if (autoOn) { let k = Math.floor(clock11 / 3.5); if (k !== last11) { last11 = k; if (k % 7 === 6) { sp11 = 0.95; sq11 = 0.02; } else { sp11 = [0.02, 0.95, 0.3, 0.7, 0, 1][k % 7]; sq11 = matchSound11(shapeIdx11(outline11(sp11))); } hear11(); } } vis11 = mixv(vis11, sp11, 1 - Math.exp(-dt * 5)); let O = outline11(vis11), si = shapeIdx11(O), ai = au11.i, col = mixCol(DEEPG, TERRA, vis11);
  hudTitle('ブーバとキキ：形のとがりと、音のとがり', '← → 形のとがり　↑↓ 音のとがり　M 音を形に合わせる　1 2 両はし　A 自動　R はじめから　Q 音　S 画像を保存');
  // ---- 左：形
  let R = Math.min(width * 0.17, height * 0.225), cx = 40 + R * 1.1, cy = 116 + R; noStroke(); for (let k = 4; k >= 0; k--) { fill(...mixCol(col, LINEN, k * 0.2)); beginShape(); for (let p of O) vertex(cx + p[0] * R * (0.62 + 0.11 * k), cy + p[1] * R * (0.62 + 0.11 * k)); endShape(CLOSE); }
  say('形のとがり ' + fmtN(si, 2), cx, cy + R + 44, col, 20, CENTER);
  // ---- 中：音（1 音節目と 2 音節目の波を、輪かくのように上下に描く）
  let mx = cx + R + 60, mw = width * 0.3, my = cy; let ac = mixCol(DEEPG, TERRA, sq11); panelBox(mx, 104, mw, 2 * R + 16, 14); noStroke(); fill(...ac); let E = ai.env, top = Math.max(...E); beginShape(); E.forEach((v, i) => vertex(mx + 16 + ((mw - 32) * i) / (E.length - 1), my - (v / top) * R * 0.72)); for (let i = E.length - 1; i >= 0; i--) vertex(mx + 16 + ((mw - 32) * i) / (E.length - 1), my + (E[i] / top) * R * 0.72); endShape(CLOSE); say('音の大きさの形（0.5 秒、2 つの音節）', mx + 16, 128, DIMC, 13); say('重心 ' + fmtN(ai.c, 0) + ' Hz（高い成分 ' + fmtN(ai.hi, 2) + '）　急な変化 ' + fmtN(ai.sud, 2), mx + 16, 104 + 2 * R + 4, DIMC, 13); say('音のとがり ' + fmtN(ai.all, 2), mx + mw / 2, cy + R + 44, ac, 20, CENTER);
  // ---- 右：形と音の地図
  let gx = mx + mw + 70, g = { x: gx, y: 122, w: width - gx - 36, h: 2 * R - 30, x0: 0, x1: 1, y0: 0, y1: 1 }; plotAxes(g, '形のとがり', '音のとがり（帯の上 = 合う）', [0, 0.5, 1], [0, 0.5, 1]); noStroke(); for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { let a = (i + 0.5) / 20, b = (j + 0.5) / 20; fill(...mixCol(PANEL, OCHRE, Math.exp(-((a - b) ** 2) / 0.02) * 0.5)); rect(gX(g, i / 20), gY(g, (j + 1) / 20), g.w / 20 + 0.5, g.h / 20 + 0.5); }
  let far = Math.abs(si - ai.all); fill(...(far < 0.12 ? OKC : BADC)); circle(gX(g, si), gY(g, ai.all), 20); say(far < 0.12 ? '合っている' : 'ずれている（差 ' + fmtN(far, 2) + '）', gX(g, si) + (si > 0.6 ? -16 : 16), gY(g, ai.all) + 5, far < 0.12 ? OKC : BADC, 15, si > 0.6 ? RIGHT : LEFT);
  // ---- 下：合成の評価者の答え
  let y1 = cy + R + 84; say('合成の評価者 120 人ずつ：丸い形に「ブーバ風の音」、とがった形に「キキ風の音」を合わせた人（こい色）', 30, y1, INK, 15); panel11.forEach((P, k) => { let x0 = 30 + k * (width / 2 - 10), w = width / 2 - 50, n = 30, u = Math.min(w / n, (height - y1 - 150) / 4), y = y1 + 50, yes = sumOf(P); say(GRP11[k][0] + '　' + yes + ' / 120 人（' + fmtN((100 * yes) / 120, 0) + ' %）', x0, y1 + 32, INK, 15); P.forEach((v, i) => { noStroke(); fill(...(v ? [TERRA, DEEPG][k] : LINEC)); circle(x0 + ((i % n) + 0.5) * (w / n), y + (Math.floor(i / n) + 0.5) * u, u * 0.72); }); });
  let y2 = y1 + 50 + 4 * Math.min((width / 2 - 50) / 30, (height - y1 - 150) / 4) + 24; say('五分五分（60 人）に近いほど「対応なし」。グループの割合は植えた値。本物の研究でも、言語や文字、聞く音によって結果はちがう', 30, y2, DIMC, 13);
  soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { let was = soundOn; firstClick(); if (was) autoOn = false; hear11(); return false; }
function keyPressed() {
  if (commonKey('bouba_kiki', restart11)) return false; let k = key.length === 1 ? key.toLowerCase() : key; if (k === 'q') { toggleSound(); if (soundOn) hear11(); return false; }
  if (k === LEFT_ARROW) sp11 = Math.max(0, sp11 - 0.05); else if (k === RIGHT_ARROW) sp11 = Math.min(1, sp11 + 0.05); else if (k === UP_ARROW) { sq11 = Math.min(1, sq11 + 0.05); hear11(); } else if (k === DOWN_ARROW) { sq11 = Math.max(0, sq11 - 0.05); hear11(); } else if (k === 'm') { sq11 = matchSound11(shapeIdx11(outline11(sp11))); hear11(); } else if (k === '1' || k === '2') { sp11 = sq11 = +k - 1; hear11(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 と 2 を見て（聞いて）、名前をつけよう。となりの人と同じになった？
// 2. とがった形に、わざと丸い音を合わせよう。変な感じがする？　しない人もいる？
// 3. ロゴやキャラクターの名前で、形と音が合っている例・合っていない例をさがそう
// 4. ★ 星の角の数 9 を 5 や 20 に変えると、とがりの数はどう変わる？　見た目の感じと合う？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let circle0 = Array.from({ length: NP11 }, (v, i) => [Math.cos((2 * Math.PI * i) / NP11), Math.sin((2 * Math.PI * i) / NP11)]), v = [0, 0.25, 0.5, 0.75, 1].map((s) => shapeIdx11(outline11(s))); check('円のとがりは 0', near(shapeIdx11(circle0), 0, 1e-6)); check('形のとがりは、星に近づくほど大きい（0〜1 の中）', v.every((q, i) => q >= 0 && q <= 1 && (i === 0 || q > v[i - 1])) && v[4] - v[0] > 0.35);
  let big = outline11(0.5).map((p) => [3 * p[0] * 0.6 - 3 * p[1] * 0.8 + 5, 3 * p[0] * 0.8 + 3 * p[1] * 0.6 - 2]); check('大きさ・向き・場所を変えても、形のとがりは同じ', near(shapeIdx11(big), v[2], 1e-6));
  let a = [0, 0.25, 0.5, 0.75, 1].map((q) => soundIdx11(voice11(q))); check('音のとがりも、キキ風に近づくほど大きい', a.every((q, i) => i === 0 || q.all > a[i - 1].all) && a[4].all - a[0].all > 0.35); check('重心も急な変化も、キキ風のほうが大きい', a[4].c > 3 * a[0].c && a[4].sud > a[0].sud + 0.15);
  let qu = voice11(0.6); check('音を小さくしても、音のとがりは同じ', near(soundIdx11(qu).all, soundIdx11(qu.map((z) => z * 0.2)).all, 1e-6)); tab11 = Array.from({ length: 21 }, (z, i) => soundIdx11(voice11(i / 20)).all); let mono = tab11.every((z, i) => i === 0 || z > tab11[i - 1]), t = 0.5 * (tab11[0] + tab11[20]); check('まん中のとがりに合わせた音は、とがりの差が 0.03 以内', mono && near(soundIdx11(voice11(matchSound11(t))).all, t, 0.03));
  let pa = sumOf(people11(0.88, 4000, 3)) / 4000, pb = sumOf(people11(0.56, 4000, 3)) / 4000; check('合成の評価者の割合は、植えた値に近い（4000 人、±0.03）', near(pa, 0.88, 0.03) && near(pb, 0.56, 0.03)); reportSelfTest();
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
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? DEEPG : DIMC, 13); }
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
