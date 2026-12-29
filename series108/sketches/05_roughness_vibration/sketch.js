// ============================================
// 05 ざらざらは振動になる ─ 溝の並んだ面を指でなでると、指の皮ふは「指の速さ ÷ 溝の間隔」の回数だけゆれる。
//   周波数 f [Hz] = v [mm/s] ÷ λ [mm]
// 指を速く動かすと周波数は上がる。それなのに、「粗さ」の印象は、速さではあまり変わらないとされる。なぜだろう？
// 画面は手ざわりを出せない。見えるのは振動の計算、聞こえるのは同じ周波数の音（低い音は、小さなスピーカーでは聞こえない）。
// ← → 指の速さ　↑↓ 溝の間隔　Z X 溝の角ばり　A 自動　R はじめから　Q 音　S 画像を保存
// （皮ふの受容器は series101、すべりを感じるロボットの指は series78）
// ============================================

const FS05 = 4096;                       // 1 秒 = 4096 点 → 周波数のめもりは 1 Hz ずつ
const LAMS05 = [0.5, 1, 1.5, 2, 3, 4];   // ★ 溝の間隔 [mm]
let li05 = 3, v05 = 80, sh05 = 0.45, clock05 = 0, pos05 = 0, ph05 = 0, spec05 = null, tick05 = -1;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { li05 = 3; v05 = 80; sh05 = 0.45; clock05 = 0; pos05 = 8; ph05 = 0; look05(); }
function freq05(v, lam) { return v / lam; }
function peakHz05(x) { let s = powerSpec(x, FS05), k = argMax(s.p); return { f: s.f[k], s }; }     // 波だけを見て、いちばん強い周波数
function look05() { spec05 = peakHz05(grooveVib(LAMS05[li05], v05, sh05, FS05, FS05)); }
function rough05(v, lam) { return clampv(0.18 + 0.2 * Math.log2(lam / 0.5) + 0.02 * Math.log2(v / 80), 0, 1); }   // ★ 粗さの印象（この教材で決めた模型）：間隔で大きく、速さではわずかに変わる

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000);
  if (autoOn) { clock05 += dt; v05 = 10 * Math.round(8 * Math.pow(2, -1.6 * Math.cos((2 * Math.PI * clock05) / 9) + 0.1)); let k = [3, 1, 4, 2, 5][Math.floor(clock05 / 9) % 5]; li05 = k; }
  if (tick05 !== v05 * 10 + li05) { tick05 = v05 * 10 + li05; look05(); } let lam = LAMS05[li05], f = freq05(v05, lam), W = 60, slow = 10; pos05 = (pos05 + (v05 * dt) / slow) % W; ph05 += (f * dt) / slow;
  if (soundOn) { let ps = []; for (let k = 1; k <= 5; k++) ps.push([f * k, Math.pow(sh05, k - 1)]); setBank(ps, 0.5); } else if (toneBank) setBank([], 0);
  hudTitle('ざらざらは振動になる', '← → 指の速さ ' + v05 + ' mm/s　↑↓ 溝の間隔 ' + lam + ' mm　Z X 溝の角ばり ' + fmtN(sh05, 2) + '　A 自動　R はじめから　Q 音　S 画像を保存');
  // ---- 上：指と溝の断面（10 倍ゆっくり）
  let x0 = 30, y0 = 96, w = width - 60, h = Math.max(190, height * 0.3), px = w / W, base = y0 + h * 0.72, amp = Math.min(26, 9 + lam * 4), gh = (x) => amp * grooveH(x / lam, sh05); panelBox(x0, y0, w, h, 14); let c = drawingContext; push(); c.beginPath(); c.roundRect(x0, y0, w, h, 14); c.clip();
  noStroke(); fill(...SLATE); beginShape(); vertex(x0, y0 + h); for (let i = 0; i <= w; i += 2) vertex(x0 + i, base - gh(i / px)); vertex(x0 + w, y0 + h); endShape(CLOSE); fill(...mixCol(SLATE, INK, 0.5)); rect(x0, base + amp + 14, w, h);
  let fx = x0 + pos05 * px, lift = gh(pos05) * 0.55 + amp * 0.75, fw = 118; noStroke(); fill(222, 166, 140); let fy = base - lift + 6; beginShape(); for (let i = 0; i <= 40; i++) { let a = Math.PI * (i / 40), rx = (fw / 2) * Math.pow(Math.abs(Math.cos(a)), 0.7) * Math.sign(Math.cos(a)), ry = 62 * Math.sin(a); vertex(fx + rx, fy - 62 + ry); } vertex(fx - fw / 2, y0 - 10); vertex(fx + fw / 2, y0 - 10); endShape(CLOSE); fill(240, 206, 188); rect(fx - 26, y0 - 10, 52, Math.max(0, fy - 92 - y0) + 10, 0, 0, 20, 20);
  noFill(); stroke(186, 116, 92, 150); strokeWeight(1.5); for (let k = 0; k < 4; k++) arc(fx, fy - 40 - k * 9, 74 - k * 10, 50, 0.4, Math.PI - 0.4); pop(); stroke(...TERRA); strokeWeight(3); let ax = fx + fw / 2 + 12, al = 20 + v05 * 0.35; if (ax + al < x0 + w) { line(ax, y0 + 36, ax + al, y0 + 36); line(ax + al, y0 + 36, ax + al - 9, y0 + 30); line(ax + al, y0 + 36, ax + al - 9, y0 + 42); }
  let mx = x0 + 24; stroke(255); strokeWeight(2); line(mx, y0 + h - 16, mx + lam * px, y0 + h - 16); for (let q of [0, lam * px]) line(mx + q, y0 + h - 22, mx + q, y0 + h - 10); say('間隔 λ = ' + lam + ' mm', mx + lam * px + 10, y0 + h - 11, [255, 255, 255], 14); say('横はば 60 mm の断面。動きは 10 倍ゆっくり、溝の高さは大げさ', x0 + w - 14, y0 + h - 11, [236, 236, 230], 13, RIGHT);
  // ---- 中：大きな数字と、振動の波、スペクトル
  let y1 = y0 + h + 46, colw = (w - 60) / 3, gh1 = height - y1 - 190; let g1 = { x: x0 + 14, y: y1, w: colw - 14, h: gh1, x0: 0, x1: 0.1, y0: -1.15, y1: 1.15 }; plotAxes(g1, '時間 [秒]', '指先のゆれ（0.1 秒ぶん）', [0, 0.05, 0.1], []); let a = [], xs = []; for (let i = 0; i <= 500; i++) { let t = i / 5000; xs.push(t); a.push(grooveH(ph05 + f * t, sh05)); } drawCurve(g1, a, TERRA, 2.5, xs);
  let g2 = { x: x0 + colw + 44, y: y1, w: colw - 14, h: gh1, x0: 0, x1: 400, y0: 0, y1: 1.1 }; plotAxes(g2, '周波数 [Hz]', 'ゆれの成分（スペクトル）', [0, 100, 200, 300, 400], []); let s = spec05.s, top = Math.sqrt(s.p[argMax(s.p)]); noStroke(); fill(...DEEPG); for (let i = 1; i < 400; i++) { let v = Math.sqrt(s.p[i]) / top; if (v > 0.02) rect(gX(g2, i) - 1.5, gY(g2, v), 3, g2.y + g2.h - gY(g2, v)); } say('いちばん強い所 ' + fmtN(spec05.f, 0) + ' Hz', g2.x + g2.w - 8, g2.y + 20, DEEPG, 15, RIGHT);
  // ---- 右：速さと周波数、間隔ごとの直線
  let g3 = { x: x0 + 2 * colw + 78, y: y1, w: colw - 18, h: gh1, x0: 0, x1: 200, y0: 0, y1: 400 }; plotAxes(g3, '指の速さ [mm/s]', '周波数 [Hz] = 速さ ÷ 間隔', [0, 50, 100, 150, 200], [0, 100, 200, 300, 400]); LAMS05.forEach((l, i) => { let on = i === li05; stroke(...(on ? TERRA : SLATE), on ? 255 : 120); strokeWeight(on ? 3.5 : 1.5); let e = Math.min(200, 400 * l); line(gX(g3, 0), gY(g3, 0), gX(g3, e), gY(g3, e / l)); }); noStroke(); fill(...TERRA); circle(gX(g3, v05), gY(g3, f), 14);
  // ---- 下：周波数と粗さの印象をならべる
  let y3 = y1 + gh1 + 66; say('f = ' + v05 + ' ÷ ' + lam + ' = ' + fmtN(f, 0) + ' Hz', x0, y3 + 8, TERRA, 28); let bx = x0 + 330, bw = w - 330; say('周波数', bx, y3, INK, 15); hbar(bx + 130, y3 - 11, bw - 190, 14, Math.log2(f / 5) / Math.log2(80), TERRA); say(fmtN(f, 0) + ' Hz', bx + bw, y3, INK, 14, RIGHT); say('粗さの印象（模型）', bx, y3 + 30, INK, 14); hbar(bx + 130, y3 + 19, bw - 190, 14, rough05(v05, lam), SLATE); say(fmtN(rough05(v05, lam), 2), bx + bw, y3 + 30, INK, 14, RIGHT);
  say('速さを変えると周波数は大きく動くのに、粗さの印象はほとんど動かない。脳は「自分の指の速さ」を差し引いている？　それとも別の手がかり？（印象の式は、この教材で決めた模型）', x0, y3 + 62, DIMC, 13);
  soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { if (audioCtx) autoOn = !autoOn; firstClick(); return false; }
function keyPressed() {
  if (commonKey('roughness_vibration', restart05)) return false; let k = key.length === 1 ? key.toLowerCase() : key; if (k === 'q') { toggleSound(); return false; }
  if (k === LEFT_ARROW) v05 = Math.max(20, v05 - 10); else if (k === RIGHT_ARROW) v05 = Math.min(200, v05 + 10); else if (k === UP_ARROW) li05 = Math.min(LAMS05.length - 1, li05 + 1); else if (k === DOWN_ARROW) li05 = Math.max(0, li05 - 1);
  else if (k === 'z') sh05 = Math.max(0, sh05 - 0.05); else if (k === 'x') sh05 = Math.min(0.8, sh05 + 0.05); else return false;
  autoOn = false; look05(); return false;
}

// やってみよう
// 1. 間隔 2 mm を 100 mm/s でなでるのと、間隔 1 mm を 50 mm/s でなでるのは、同じ周波数。手ざわりも同じだと思う？
// 2. 洋服の生地やコームの歯を、ゆっくり・速くなでてみよう。「粗さ」は変わる？　音は変わる？
// 3. Z で角ばりを 0 にすると、スペクトルの棒は何本になる？
// 4. ★ rough05 の 0.02 を 0.2 にすると、「速さで粗さが変わる人」の模型になる。どちらが自分に近い？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ok = true, n = 0; for (let lam of LAMS05) for (let v of [20, 90, 200]) { let r = peakHz05(grooveVib(lam, v, 0.45, FS05, FS05)); if (!near(r.f, v / lam, 1)) ok = false; n++; } check('作った振動のいちばん強い周波数 = 速さ ÷ 間隔（18 通り、±1 Hz）', ok && n === 18);
  let a = peakHz05(grooveVib(2, 60, 0.45, FS05, FS05)).f, b = peakHz05(grooveVib(2, 120, 0.45, FS05, FS05)).f, c = peakHz05(grooveVib(1, 60, 0.45, FS05, FS05)).f; check('速さを 2 倍にしても、間隔を半分にしても、周波数は 2 倍', near(b / a, 2, 0.05) && near(c / a, 2, 0.05));
  let s = peakHz05(grooveVib(2, 100, 0.45, FS05, FS05)).s, h = [1, 2, 3].map((k) => Math.sqrt(s.p[50 * k])), z = Math.sqrt(s.p[75]); check('角ばった溝には、2 倍・3 倍の周波数の成分もある（比は 0.45 ずつ）', near(h[1] / h[0], 0.45, 0.01) && near(h[2] / h[1], 0.45, 0.01) && z < 0.01 * h[0]);
  let q = peakHz05(grooveVib(2, 100, 0, FS05, FS05)).s; check('角ばり 0（正弦波の形）なら、成分は 1 つだけ', Math.sqrt(q.p[100]) < 1e-6 * Math.sqrt(q.p[50]));
  let dv = rough05(200, 2) - rough05(20, 2), dl = rough05(80, 4) - rough05(80, 0.5); check('粗さの模型：速さ 10 倍の変化より、間隔 8 倍の変化のほうがずっと大きい', dv > 0 && dl > 5 * dv);
  let mx = 0; for (let u = 0; u < 1; u += 0.01) mx = Math.max(mx, Math.abs(grooveH(u, 0.6))); check('溝の形は 1 間隔でくり返し、高さは ±1 の中', near(grooveH(0.3, 0.6), grooveH(5.3, 0.6), 1e-9) && mx <= 1 + 1e-9 && near(grooveH(0, 0.6), 1, 1e-12));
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
// ---- 溝の並んだ面を指でなでたときの振動。間隔 lam [mm]、速さ v [mm/s] → 周波数 v/lam [Hz]
function grooveH(u, sharp) { let s = 0, a = 1, n = 0; for (let k = 1; k <= 5; k++) { s += a * Math.cos(2 * Math.PI * k * u); n += a; a *= sharp; } return s / n; }   // 溝の形（1 周期 = 1、山が 1）
function grooveVib(lam, v, sharp, fs, n) { let x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = grooveH(((i / fs) * v) / lam, sharp); return x; }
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
