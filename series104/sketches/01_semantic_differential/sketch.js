// ============================================
// 01 SD 法（セマンティック・ディファレンシャル法）─ 反対のことばの対を両はしに置いた 7 段階の物差しで、印象をはかる。
// 平均を上から順につないだ折れ線を「プロフィール」という。2 つの模様の印象のちがいが、形のちがいとして見える。
// 点数は合成の評価者（特徴 → 印象の対応は、この教材で決めた模型）。A で、自分も答えられる（任意。保存も送信もしない）
// ← → 左の模様　Z X 右の模様　↑↓ 評価者の人数　A 自分も答える（目もりをクリック、1〜7 でも可）　N 別の評価者　R 最初から　S 画像を保存
// ============================================

const NQ1 = 7, NOISE1 = 1.0;             // ことばの対の数、★ 評価者のばらつき
let pa1 = 0, pb1 = 6, crowd1 = 24, seed1 = 11, dat1 = null, me1 = false, mine1 = [[], []], cur1 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { pa1 = 0; pb1 = 6; crowd1 = 24; seed1 = 11; me1 = false; mine1 = [[], []]; cur1 = 0; rebuild1(); }
function rebuild1() { dat1 = [pa1, pb1].map((k, s) => sdPanel(k, crowd1, seed1 * 100 + k)); }
function sdPanel(k, m, seed) {           // m 人が 7 つの対に答える。返り値は [人][対] の点数（1〜7）
  rngPush(seed); let ps = panelNew(m, 0.2, 0.3), o = ps.map((p) => IMPR.map((_, q) => rate7(imprOf(q, MONS[k]), p.gn, p.bs, NOISE1))); rngPop(); return o;
}
function profile(rows) { return IMPR.map((_, q) => meanOf(rows.map((r) => r[q]))); }          // 対ごとの平均 = プロフィール
function profGap(p, q) { let s = 0; for (let i = 0; i < p.length; i++) s += (p[i] - q[i]) ** 2; return Math.sqrt(s); }   // 2 つのプロフィールの距離 D

let gx1 = 0, gw1 = 1, gy1 = 0, gh1 = 1;
function draw() {
  paperBg();
  hudTitle('SD 法：反対のことばの対で、印象のプロフィールを描く', '← → 左の模様　Z X 右の模様　↑↓ 評価者（' + crowd1 + ' 人）　A ' + (me1 ? '自分の答えをやめる' : '自分も答える') + '　N 別の評価者　R 最初から　S 画像を保存');
  let ms = Math.min(280, width * 0.22), lx = 40 + ms / 2, rx = width - 40 - ms / 2, my = 330;
  gx1 = 40 + ms + 130; gw1 = width - 2 * gx1; gy1 = 150; gh1 = Math.min(68, (height - 270) / 6.6);
  for (let s = 0; s < 2; s++) { let x = s ? rx : lx, on = me1 && Math.floor(cur1 / NQ1) === s; if (on) { noFill(); stroke(...KIN); strokeWeight(5); circle(x, my, ms + 16); } monAt(s ? pb1 : pa1, x, my, ms); note('模様 ' + MONN[s ? pb1 : pa1], x, my + ms / 2 + 34, s ? AIC : SHU, 20, CENTER); }
  // ---- 物差しと点
  let P = dat1.map(profile), X = (v) => gx1 + ((v - 1) / 6) * gw1;
  for (let k = 1; k <= 7; k++) { stroke(...LINEC); strokeWeight(k === 4 ? 2 : 1); line(X(k), gy1 - 18, X(k), gy1 + 6 * gh1 + 18); note(String(k), X(k), gy1 - 26, DIMC, 13, CENTER); }
  IMPR.forEach((im, q) => {
    let y = gy1 + q * gh1; stroke(...LINEC); strokeWeight(1); line(gx1, y, gx1 + gw1, y);
    note(im[0], gx1 - 18, y + 5, INK, 15, RIGHT); note(im[1], gx1 + gw1 + 18, y + 5, INK, 15);
    for (let s = 0; s < 2; s++) { let c = new Array(8).fill(0); for (let r of dat1[s]) c[r[q]]++; noStroke(); fill(...(s ? AIC : SHU), 46); for (let k = 1; k <= 7; k++) if (c[k]) circle(X(k), y + (s ? 9 : -9), 6 + 34 * Math.sqrt(c[k] / crowd1)); }
  });
  for (let s = 0; s < 2; s++) { let c = s ? AIC : SHU; stroke(...c); strokeWeight(3.5); polyline(P[s].map((v, q) => [X(v), gy1 + q * gh1])); stroke(...PANEL); strokeWeight(2); fill(...c); P[s].forEach((v, q) => circle(X(v), gy1 + q * gh1, 13)); }
  // ---- 自分の答え
  if (me1) {
    for (let s = 0; s < 2; s++) { let pts = mine1[s].map((v, q) => [X(v), gy1 + q * gh1]); drawingContext.setLineDash([7, 6]); stroke(...(s ? AIC : SHU)); strokeWeight(2); polyline(pts); drawingContext.setLineDash([]); fill(...PANEL); for (let p of pts) square(p[0] - 5, p[1] - 5, 10); }
    if (cur1 < 2 * NQ1) { let q = cur1 % NQ1, y = gy1 + q * gh1; noFill(); stroke(...KIN); strokeWeight(3); rect(gx1 - 8, y - gh1 * 0.42, gw1 + 16, gh1 * 0.84, 8); }
  }
  let by = gy1 + 6 * gh1 + 52;
  note('プロフィールの距離 D = √（差の 2 乗の和）= ' + fmtN(profGap(P[0], P[1]), 2) + (pa1 === pb1 ? '（同じ模様でも、評価者がちがえば 0 にはならない）' : ''), gx1, by, INK, 15);
  note('丸の大きさ：その段階を選んだ人の割合　太い線：平均（朱 = 左、藍 = 右）' + (me1 ? '　点線と四角：あなたの回答' : ''), gx1, by + 24, DIMC, 13);
  if (me1) note(cur1 < 2 * NQ1 ? '模様 ' + MONN[cur1 < NQ1 ? pa1 : pb1] + ' は？　黄色の行の 1〜7 をクリック（または数字キー）' : 'あなたの回答がそろいました（この画面の中だけ。保存も送信もしません）', gx1, by + 50, KIN, 15);
  else note('実際の調査では、よい意味のことばを片側に集めず、向きや順番をまぜて聞くことが多い', gx1, by + 50, DIMC, 13);
  drawSelfTest();
}
function answer1(v) { if (me1 && cur1 < 2 * NQ1 && v >= 1 && v <= 7) { mine1[Math.floor(cur1 / NQ1)].push(v); cur1++; } }
function mousePressed() { if (me1 && cur1 < 2 * NQ1) { let y = gy1 + (cur1 % NQ1) * gh1; if (Math.abs(mouseY - y) < gh1 * 0.45 && mouseX > gx1 - 20 && mouseX < gx1 + gw1 + 20) answer1(Math.round(clampv(1 + ((mouseX - gx1) / gw1) * 6, 1, 7))); } }
function swap1() { mine1 = [[], []]; cur1 = 0; rebuild1(); }
function keyPressed() {
  if (key === RIGHT_ARROW) { pa1 = (pa1 + 1) % 8; swap1(); }
  if (key === LEFT_ARROW) { pa1 = (pa1 + 7) % 8; swap1(); }
  if (key === 'x' || key === 'X') { pb1 = (pb1 + 1) % 8; swap1(); }
  if (key === 'z' || key === 'Z') { pb1 = (pb1 + 7) % 8; swap1(); }
  if (key === UP_ARROW) { crowd1 = Math.min(96, crowd1 * 2); rebuild1(); }
  if (key === DOWN_ARROW) { crowd1 = Math.max(3, crowd1 / 2); rebuild1(); }
  if (key === 'n' || key === 'N') { seed1++; rebuild1(); }
  if (key === 'a' || key === 'A') { me1 = !me1; mine1 = [[], []]; cur1 = 0; }
  if (key >= '1' && key <= '7') answer1(+key);
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('semantic_differential', 'png');
  return false;
}

// やってみよう
// 1. 2 つの折れ線がいちばん離れている対はどれ？ 模様の何のちがいから来ている？
// 2. ↓ で 3 人にして、N を何度か押そう。プロフィールはどのくらい動く？ 96 人では？
// 3. A で自分も答えて、合成の評価者の平均とくらべよう（ちがっていて当たり前。模型は人の代表ではない）
// 4. ★ IMPR に、自分で考えた反対のことばの対を入れかえてみよう。「反対」が作りにくいことばは？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let hand = [[1, 2, 3, 4, 5, 6, 7], [3, 2, 1, 4, 7, 6, 5], [2, 5, 5, 4, 3, 3, 3]], p = profile(hand);
  check('プロフィールは、手で計算した平均（2, 3, 3, 4, 5, 5, 5）と同じ', [2, 3, 3, 4, 5, 5, 5].every((v, i) => near(p[i], v)));
  let d = sdPanel(0, 400, 5); check('点数はどれも 1〜7 の整数で、2800 個ある', d.length === 400 && d.every((r) => r.length === NQ1 && r.every((v) => v === Math.round(v) && v >= 1 && v <= 7)));
  let ok = true; for (let k = 0; k < 8; k++) { let pr = profile(sdPanel(k, 400, 50 + k)); pr.forEach((v, q) => { let t = imprOf(q, MONS[k]); if (Math.abs(t) < 1.3 && !near(v - 4, t, 0.3)) ok = false; if (Math.abs(t) > 1 && (v - 4) * t <= 0) ok = false; }); }
  check('400 人の平均は、仕込んだ印象と合う（物差しの中ほどで 0.3 以内、強い印象は向きが同じ）', ok);
  let fl = d.map((r) => r.map((v) => 8 - v)), a = profile(d), b = profile(fl); check('ことばの左右を入れかえると、点数は 8 − もとの点数。平均もそうなる', a.every((v, q) => near(b[q], 8 - v, 1e-9)));
  let e = profile(sdPanel(6, 400, 5)); check('距離 D は、自分とは 0、順番によらず、向きをそろえて入れかえても変わらない', profGap(a, a) === 0 && near(profGap(a, e), profGap(e, a)) && near(profGap(a, e), profGap(b, e.map((v) => 8 - v)), 1e-9) && profGap(a, e) > 1);
  check('同じ種なら同じ評価者、ちがう種ならちがう評価者', intHash(sdPanel(2, 20, 9)) === intHash(sdPanel(2, 20, 9)) && intHash(sdPanel(2, 20, 9)) !== intHash(sdPanel(2, 20, 10)));
  reportSelfTest();
}

// ==================================================
// ここから下は「感性をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（和紙と墨と朱：あたたかい紙の色の地に、墨の文字、朱と藍のしるし）
const WASHI = [244, 237, 222];           // 背景（和紙）
const INK = [44, 39, 41];                // 文字（墨）
const SHU = [200, 62, 38], AIC = [38, 74, 122], KIN = [176, 124, 32], MATSU = [62, 108, 80], FUJI = [116, 88, 146], OKC = [42, 104, 66], BADC = [190, 30, 50];
const DIMC = [112, 101, 92], PANEL = [252, 248, 239], LINEC = [208, 195, 172];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }   // 2 つの色のあいだ
let paperImg = null;
function paperBg() {                     // 和紙の地：うすい繊維を 1 回だけ描いて使いまわす
  if (!paperImg || paperImg.width !== width || paperImg.height !== height) {
    if (paperImg) paperImg.remove();
    paperImg = createGraphics(width, height); paperImg.pixelDensity(1); paperImg.background(...WASHI);
    let c = paperImg.drawingContext; rngPush(104);
    for (let i = 0; i < 380; i++) { let x = rnd() * width, y = rnd() * height, a = rnd() * 6.283, L = 10 + 26 * rnd(), b = a + (rnd() - 0.5) * 1.6; c.strokeStyle = rnd() < 0.5 ? 'rgba(255,253,246,0.75)' : 'rgba(176,156,122,0.16)'; c.lineWidth = 0.6 + rnd() * 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L * Math.cos(a), y + L * Math.sin(a), x + L * (Math.cos(a) + Math.cos(b)), y + L * (Math.sin(a) + Math.sin(b))); c.stroke(); }
    rngPop();
  }
  image(paperImg, 0, 0, width, height);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 18, 14, 26);
  textWrap(CHAR); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext; c.save(); c.fillStyle = c.strokeStyle; c.beginPath();
  c.moveTo(x2, y2); c.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); c.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  c.closePath(); c.fill(); c.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「合成の評価者」をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(a) { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { let r = rndInt(k + 1), t = a[k]; a[k] = a[r]; a[r] = t; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }   // 分散（n で割る）
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function rankAvg(a) {                  // 小さい順の順位 1〜n（同じ値は、順位の平均）
  let o = a.map((_, i) => i).sort((i, j) => a[i] - a[j] || i - j), r = new Array(a.length);
  for (let s = 0; s < o.length;) { let e = s; while (e + 1 < o.length && a[o[e + 1]] === a[o[s]]) e++; for (let k = s; k <= e; k++) r[o[k]] = (s + e) / 2 + 1; s = e + 1; }
  return r;
}
function spearman(a, b) { return corrOf(rankAvg(a), rankAvg(b)); }     // 順位の相関
function centred(a) { let m = meanOf(a); return a.map((v) => v - m); } // 平均を 0 にそろえる
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 8 つの模様：1 つの家族。特徴は「まるみ」「こまかさ」「あたたかさ」の 3 つだけ（どれも 0〜1）
const MONS = [[0.90, 0.05, 0.65], [0.10, 0.85, 0.25], [0.70, 0.40, 0.20], [0.20, 0.25, 0.85], [1.00, 0.90, 0.55], [0.35, 0.10, 0.10], [0.55, 0.95, 0.90], [0.00, 0.58, 0.45]];   // ★ A〜H の [まるみ, こまかさ, あたたかさ]
const MONN = 'ABCDEFGHIJKL';
function monPaint(c, f, x, y, s) {     // c = drawingContext。中心 (x, y)、直径 s に模様を描く
  let [ro, de, wa] = f, R = s / 2, col = [mixCol([38, 74, 122], [200, 62, 38], wa), mixCol([112, 166, 178], [230, 166, 62], wa), mixCol([54, 104, 96], [140, 44, 66], wa)], css = (v) => 'rgb(' + v.map((q) => Math.round(q)).join(',') + ')';
  c.save(); c.translate(x, y);
  c.fillStyle = css(mixCol([221, 232, 231], [250, 227, 202], wa)); c.beginPath(); c.arc(0, 0, R, 0, 2 * Math.PI); c.fill();
  c.strokeStyle = css(col[0]); c.lineWidth = Math.max(1, s * 0.012); c.beginPath(); c.arc(0, 0, R * 0.965, 0, 2 * Math.PI); c.stroke();
  let nr = 2 + Math.round(3 * de), base = 6 + Math.round(6 * de), p = 0.72 + 1.4 * ro, un = R * 0.93 / (nr + 0.45);   // 輪の数、花びらの数、花びらの角ばり（|x|^p + |y|^p = 1）
  for (let r = nr - 1; r >= 0; r--) {
    let rc = un * (r + 0.95), n = base + r * Math.max(2, Math.round(base / 2)), a = un * 0.56, b = Math.min((Math.PI * rc / n) * 0.96, un * 0.62);
    c.fillStyle = css(col[r % 3]); 
    for (let i = 0; i < n; i++) {
      c.save(); c.rotate((2 * Math.PI * (i + (r % 2) / 2)) / n); c.beginPath();
      for (let k = 0; k < 28; k++) { let t = (2 * Math.PI * k) / 28, u = Math.cos(t), v = Math.sin(t), px = Math.sign(u) * Math.pow(Math.abs(u), 2 / p), py = Math.sign(v) * Math.pow(Math.abs(v), 2 / p); if (k) c.lineTo(rc + a * px, b * py); else c.moveTo(rc + a * px, b * py); }
      c.closePath(); c.fill(); c.restore();
    }
  }
  c.fillStyle = css(col[1]); c.beginPath(); c.arc(0, 0, un * 0.3, 0, 2 * Math.PI); c.fill(); c.restore();
}
let monCache = {};
function monAt(k, x, y, s, lab) {      // k 番目の模様（または [まるみ, こまかさ, あたたかさ]）を中心 (x, y)、直径 s で。同じ模様は 1 回だけ描いて使いまわす
  let f = typeof k === 'number' ? MONS[k] : k, id = f.join(','), g = monCache[id];
  if (!g) { g = createGraphics(320, 320); g.pixelDensity(1); monPaint(g.drawingContext, f, 160, 160, 316); monCache[id] = g; }
  drawingContext.imageSmoothingQuality = 'high'; image(g, x - s / 2, y - s / 2, s, s);
  if (lab !== undefined) note(lab, x, y + s / 2 + 16, INK, 14, CENTER);
}
// ---- 特徴 → 印象の対応（この教材で決めた模型。人についての事実ではない）。x = 2·特徴 − 1 を −1〜1 として、印象 = 重みつきの和（0 がまん中）
const IMPR = [                           // [左のことば, 右のことば, まるみ・こまかさ・あたたかさの重み] ★
  ['かたい', 'やわらかい', [1.9, -0.2, 0.5]], ['つめたい', 'あたたかい', [0.3, 0, 1.9]], ['しずかな', 'にぎやかな', [0, 1.7, 0.8]], ['単純な', '複雑な', [-0.3, 2.0, 0]],
  ['地味な', '派手な', [-0.3, 0.8, 1.5]], ['おちつかない', 'おちつく', [1.0, -1.1, -0.6]], ['好ましくない', '好ましい', [0.8, 0.5, 0.2]]];
function imprOf(q, f) { let w = IMPR[q][2]; return w[0] * (2 * f[0] - 1) + w[1] * (2 * f[1] - 1) + w[2] * (2 * f[2] - 1); }
function livelyOf(f) { return imprOf(2, f); }        // 「にぎやかさ」の本当の値（仕込んだ値）
// ---- 合成の評価者：点数 = 丸めて範囲に収める（まん中 + くせの幅 × (本当の値 + ばらつき) + くせのずれ）
function rate7(v, gn, bs, sd) { return clampv(Math.round(4 + gn * (v + sd * randn()) + bs), 1, 7); }     // 7 段階（1〜7）
function panelNew(m, gsd, bsd) { let o = []; for (let i = 0; i < m; i++) o.push({ gn: Math.exp(gsd * randn()), bs: bsd * randn() }); return o; }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(String(+v.toPrecision(4)).replace('-', '−'), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(String(+v.toPrecision(4)).replace('-', '−'), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, xs, ys, col, sw) { let pts = []; for (let i = 0; i < ys.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts); }
function legendRow(x, y, its) {        // its = [[色, 名前], …] を横に並べる
  for (let [c, s] of its) { stroke(...c); strokeWeight(4); line(x, y - 5, x + 18, y - 5); note(s, x + 24, y, INK, 13); textSize(13); x += 44 + textWidth(s); }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine() + '　合成の評価データ', width - 24, height - 12, selfTestResults.every((r) => r.ok) ? OKC : BADC, 13, RIGHT); }
