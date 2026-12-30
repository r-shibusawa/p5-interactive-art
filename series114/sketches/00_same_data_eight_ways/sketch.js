// ============================================
// 00 同じ数を 8 通りに ─ 5 つの棚の本の数を、位置・長さ・角度・面積・体積・濃さで見せる。どれも数を正しく図に直しているのに、読み取りやすさはちがう。
// 合成の読み手 が「小さいほうは大きいほうの何 % か」を答える。まちがいの大きさ（ばらつき）は、この教材で決めた模型。
// 並べる順だけは、位置 → 長さ・角度 → 面積 …という研究の順に合わせた（位置・長さ・角度より細かい差は、この教材で決めた）。
// 1〜8 えらぶ（クリックでも）　N 新しい数　右のものさしをクリック：自分でも答える　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const NAMES00 = ['点の位置', '棒（下がそろう）', 'ずれた枠の位置', '長さ（下がずれる）', '角度', '円の面積', '箱の体積', '色の濃さ'];
const NOISE00 = [0.06, 0.06, 0.10, 0.15, 0.17, 0.25, 0.34, 0.42];   // ★ 合成の読み手のばらつき（この教材で決めた模型）
const GROUP00 = [0, 0, 1, 2, 2, 3, 4, 5];                            // 研究の順の「段」。同じ数は、同じ段
const SHELF00 = ['物語', '図鑑', '詩', '地図', '料理'];
const TINT00 = [ENJI, LEAF, AIZOME, BRASS, FUJI];
let val00 = [], pair00 = [0, 1], sel00 = 0, seed00 = 1, clock00 = 0, stat00 = [], mine00 = null, scale00 = null, box00 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { seed00 = 1; sel00 = 0; clock00 = 0; newData00(); }
function newData00() {                   // 新しい 5 つの数と、くらべる 2 つ
  seedRng(100 + seed00); val00 = rangeN(5).map(() => 15 + rndInt(81)); let i = rndInt(5), j = (i + 1 + rndInt(4)) % 5; pair00 = [i, j];
  stat00 = NOISE00.map(() => ({ n: 0, s: 0, q: 0 })); mine00 = null;
}

// ---- 数 → しるし → 数（tot = 5 つの合計。角度だけが使う）
function encode00(k, v, tot) { return k === 4 ? (v / tot) * 2 * Math.PI : k === 5 ? Math.sqrt(v / 100) : k === 6 ? Math.cbrt(v / 100) : v / 100; }   // 面積は半径 = √、体積は 1 辺 = 3 乗根
function decode00(k, m, tot) { return k === 4 ? (m / (2 * Math.PI)) * tot : k === 5 ? m * m * 100 : k === 6 ? m * m * m * 100 : m * 100; }

// ---- 合成の読み手：割合を、ばらつき NOISE00[k] でかけ算のまちがいをしながら答える
function truth00(a, b) { return (100 * Math.min(a, b)) / Math.max(a, b); }
function answer00(k, a, b, noise) { return clampv(truth00(a, b) * Math.exp((noise === undefined ? NOISE00[k] : noise) * randn()), 0, 100); }
function trials00(k, n, noise) {         // n 回の、答えのずれ（% ポイント）の平均
  let s = 0; for (let i = 0; i < n; i++) { let a = 15 + rnd() * 80, b = 15 + rnd() * 80; s += Math.abs(answer00(k, a, b, noise) - truth00(a, b)); } return s / n;
}

function draw() {
  let dt = frameSec(); if (autoOn) { clock00 += dt; sel00 = Math.floor(clock00 / 2.2) % 8; }
  for (let k = 0; k < 8; k++) { let q = stat00[k]; if (q.n < 600) for (let t = 0; t < 3; t++) { let a = 15 + rnd() * 80, b = 15 + rnd() * 80, e = Math.abs(answer00(k, a, b) - truth00(a, b)); q.n++; q.s += e; q.q += e * e; } }
  yoruBg(); hudTitle('同じ数を 8 通りに', '1〜8 えらぶ　N 新しい数　右のものさしをクリックして自分でも答える　A 自動　R はじめから　S 画像を保存');
  let w = (width * 0.66 - 30) / 4, h = (height - 130) / 2, tot = sumOf(val00); box00 = [];
  for (let k = 0; k < 8; k++) {
    let x = 30 + (k % 4) * w, y = 84 + Math.floor(k / 4) * h, on = k === sel00; box00.push([x, y, w - 12, h - 12]); sheet(x, y, w - 12, h - 12, (k + 1) + ' ' + NAMES00[k]);
    if (on) { noFill(); stroke(...BRASS); strokeWeight(4); rect(x, y, w - 12, h - 12, 8); } drawWay00(k, x + 14, y + 40, w - 40, h - 86, tot);
  }
  drawPanel00(width * 0.66 + 12, 84, width * 0.34 - 42, height - 130); autoBadge(); drawSelfTest();
  say('▼ くらべる 2 つ　　読み手・まちがいの大きさは、どれも合成', 30, height - 14, DIMY, 13);
}
function drawWay00(k, x, y, w, h, tot) { // 1 つの見せ方の絵
  let sw = w / 5, base = y + h, c = drawingContext, start = -Math.PI / 2, up = 0;
  for (let i = 0; i < 5; i++) {
    let m = encode00(k, val00[i], tot), cx = x + sw * (i + 0.5), col = TINT00[i], hh = h - 14, mx = cx, my = base; noStroke(); fill(...col);
    if (k < 2) { if (i === 0) { stroke(...LINEC); strokeWeight(1); for (let q = 0; q <= 4; q++) line(x, base - (hh * q) / 4, x + w, base - (hh * q) / 4); noStroke(); fill(...col); } if (k === 0) ellipse(cx, base - m * hh, 14, 14); else rect(cx - sw * 0.33, base - m * hh, sw * 0.66, m * hh, 2, 2, 0, 0); }
    if (k === 2) { let fh = hh * 0.62, fy = base - ((i * 2) % 5) * hh * 0.09; stroke(...LINEC); strokeWeight(1); fill(252, 247, 234); rect(cx - sw * 0.4, fy - fh, sw * 0.8, fh, 2); noStroke(); fill(...col); ellipse(cx, fy - m * fh, 13, 13); }
    if (k === 3) { let fy = base - ((i * 3) % 5) * hh * 0.07, fh = hh * 0.7; rect(cx - sw * 0.33, fy - m * fh, sw * 0.66, m * fh, 2); }
    if (k === 4) { let r = Math.min(w, h - 10) * 0.46, px = x + w / 2, py = y + h / 2; c.fillStyle = css(col); c.beginPath(); c.moveTo(px, py); c.arc(px, py, r, start, start + m); c.fill(); mx = px + Math.cos(start + m / 2) * r * 0.66; my = py + Math.sin(start + m / 2) * r * 0.66; start += m; }
    if (k === 5) { let r = m * sw * 0.98, py = y + h * (i % 2 ? 0.27 : 0.72); ellipse(cx, py, 2 * r, 2 * r); my = py; }
    if (k === 6) { let a = m * sw * 1.1, py = y + h * (i % 2 ? 0.44 : 0.9), o = a * 0.35; rect(cx - a * 0.6, py - a, a, a); fill(...mixCol(col, [255, 250, 230], 0.4)); quad(cx - a * 0.6, py - a, cx - a * 0.6 + o, py - a - o, cx + a * 0.4 + o, py - a - o, cx + a * 0.4, py - a); fill(...mixCol(col, INK, 0.35)); quad(cx + a * 0.4, py - a, cx + a * 0.4 + o, py - a - o, cx + a * 0.4 + o, py - o, cx + a * 0.4, py); my = py; }
    if (k === 7) { fill(...mixCol(KAMI, [44, 70, 60], m)); stroke(...LINEC); strokeWeight(1); rect(cx - sw * 0.44, y + h * 0.2, sw * 0.88, h * 0.62, 3); my = base; }
    if (pair00.includes(i)) say('▼', mx, k === 4 ? my + 5 : base + 15, k === 4 ? HOSHI : INK, 13, CENTER); up = i;
  }
  if (k !== 4) for (let i = 0; i <= up; i++) say(SHELF00[i], x + sw * (i + 0.5), y + h + 29, DIMC, 12, CENTER); else SHELF00.forEach((s, i) => say(s, x + sw * (i + 0.5), y + h + 29, TINT00[i], 12, CENTER));
}
function drawPanel00(x, y, w, h) {       // 右：合成の読み手の成績と、自分の答え
  sheet(x, y, w, h, '合成の読み手の、答えのずれ（% ポイント）'); let rh = Math.min(40, (h - 260) / 8), full = 26, bx = x + 150, bw = w - 200;
  for (let k = 0; k < 8; k++) { let q = stat00[k], m = q.n ? q.s / q.n : 0, se = q.n > 2 ? Math.sqrt(Math.max(0, q.q / q.n - m * m) / q.n) : 0, yy = y + 44 + k * rh, X = (v) => bx + (bw * clampv(v, 0, full)) / full; say(NAMES00[k], bx - 8, yy + 13, k === sel00 ? ENJI : INK, 13, RIGHT); hbar(bx, yy + 3, bw, 12, m / full, k === sel00 ? BRASS : AIZOME); stroke(...INK); strokeWeight(2); line(X(m - 1.96 * se), yy + 9, X(m + 1.96 * se), yy + 9); say(fmtN(m, 1), x + w - 12, yy + 14, INK, 13, RIGHT); }
  let yy = y + 54 + 8 * rh; sayBox('小さいほど正しく読めている。まちがいの大きさは、この教材で決めた模型。順番は、位置がいちばん、次に長さ・角度、という研究の結果に合わせた。', x + 16, yy + 8, w - 32, DIMC, 13);
  let by = y + h - 92, [i, j] = pair00, p = truth00(val00[i], val00[j]); stroke(...LINEC); strokeWeight(1); line(x + 16, by - 58, x + w - 16, by - 58);
  say('「' + NAMES00[sel00] + '」の ' + SHELF00[i] + ' と ' + SHELF00[j] + '（▼）：', x + 16, by - 34, INK, 14); say('小さいほうは、大きいほうの何 %？', x + 16, by - 12, INK, 14); scale00 = [x + 24, by, w - 48, 34];
  stroke(...DIMC); strokeWeight(2); line(x + 24, by + 18, x + w - 24, by + 18); for (let q = 0; q <= 10; q++) { let X = x + 24 + ((w - 48) * q) / 10; stroke(...DIMC); strokeWeight(1); line(X, by + 11, X, by + 25); if (q % 2 === 0) say(q * 10, X, by + 42, DIMC, 12, CENTER); }
  let P = (v) => x + 24 + ((w - 48) * v) / 100; if (inBox(mouseX, mouseY, scale00)) { stroke(...BRASS); strokeWeight(3); line(mouseX, by + 4, mouseX, by + 32); }
  if (mine00 !== null) { noStroke(); fill(...ENJI); ellipse(P(mine00), by + 18, 13, 13); fill(...LEAF); ellipse(P(p), by + 18, 13, 13); say('あなたの記録 ' + fmtN(mine00, 0) + ' %　本当 ' + fmtN(p, 0) + ' %　（N で次の問題）', x + 16, by + 70, INK, 14); } else say('クリックで答える。答えは保存しない', x + 16, by + 70, DIMC, 13);
}
function mousePressed() {
  let k = box00.findIndex((b) => inBox(mouseX, mouseY, b)); if (k >= 0) { if (k !== sel00) mine00 = null; sel00 = k; autoOn = false; }
  if (scale00 && inBox(mouseX, mouseY, scale00)) { mine00 = clampv(((mouseX - scale00[0]) / scale00[2]) * 100, 0, 100); autoOn = false; } return false;
}
function keyPressed() {
  if (commonKey('eight-ways', restart00)) return false;
  if (key >= '1' && key <= '8') { sel00 = +key - 1; mine00 = null; autoOn = false; } else if (key === 'n' || key === 'N') { seed00++; newData00(); } return false;
}

// やってみよう
// 1. 1 と 8 で、同じ 2 つをくらべよう。自分のずれは、どちらが大きい？
// 2. ★ NOISE00 を全部 0.1 にすると、右の棒はどうなる？
// 3. 6 の円で、半径を数に比例させると（√ をはずすと）、図は何倍に見える？ → 03 へ
// 4. 自分の身近な数を val00 に入れて、いちばん伝わる見せ方を選ぼう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let vs = [3, 17, 42.5, 66, 100], tot = sumOf(vs);
  check('どの見せ方も、数 → しるし → 数 で元にもどる', rangeN(8).every((k) => vs.every((v) => near(decode00(k, encode00(k, v, tot), tot), v, 1e-9))));
  check('円：数が 4 倍なら半径は 2 倍（√）、箱：数が 8 倍なら 1 辺は 2 倍', near(encode00(5, 80, 1) / encode00(5, 20, 1), 2, 1e-9) && near(encode00(6, 80, 1) / encode00(6, 10, 1), 2, 1e-9));
  check('角度の合計は 1 まわり', near(sumOf(vs.map((v) => encode00(4, v, tot))), 2 * Math.PI, 1e-9));
  seedRng(7); let e = rangeN(8).map((k) => trials00(k, 4000)), up = true; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (GROUP00[i] < GROUP00[j] && !(e[i] < e[j])) up = false;
  check('合成の読み手のずれの順は、植えつけた段の順にもどる', up); check('同じばらつきの 2 つ（1 と 2）は、ほぼ同じ成績', Math.abs(e[0] - e[1]) < 0.08 * e[0] + 0.05);
  check('ばらつきを 0 にすると、ずれは 0', near(trials00(7, 200, 0), 0, 1e-9)); seedRng(3); let a = answer00(3, 40, 80); seedRng(3); check('同じ種なら、同じ答え', a === answer00(3, 40, 80) && a >= 0 && a <= 100);
  reportSelfTest();
}

// ==================================================
// ここから下は「画面の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function rangeN(n) { return Array.from({ length: n }, (_, i) => i); }            // 0, 1, …, n − 1
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function frameSec() { return Math.min(deltaTime || 16, 100) / 1000; }            // 前のコマからの秒（長くても 0.1 秒）
function yoruBg() {                      // 夜の図書館：うすい本棚の影と、右上のランプの明かり
  background(...YORU); let c = drawingContext; c.save();
  for (let i = 0, x = 0; x < width; i++) { let w = 10 + ((i * 37) % 11), h = 46 + ((i * 53) % 34); c.fillStyle = 'rgba(255,240,210,' + (0.012 + ((i * 29) % 5) * 0.005) + ')'; for (let y = 100; y < height + 90; y += 100) c.fillRect(x, y - h, w - 2, h); x += w; }
  let g = c.createRadialGradient(width * 0.86, -40, 0, width * 0.86, -40, width * 0.6); g.addColorStop(0, 'rgba(250,206,120,0.20)'); g.addColorStop(1, 'rgba(250,206,120,0)'); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...BRASS); rect(0, 18, 12, 28); textWrap(CHAR); fill(...HOSHI); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMY); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(0, 0, 0, 60); rect(x + 4, y + 5, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? [236, 196, 110] : DIMY, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
