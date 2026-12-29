// ============================================
// 03 答え方のくせ ─ 同じように感じていても、まん中ばかり選ぶ人、はしばかり選ぶ人、全部高めにつける人がいる。
// 点数 = まん中 + くせの幅 × 感じ方 + くせのずれ。1 人の中で「平均 0・標準偏差 1」に直す（標準化）と、幅とずれのくせは消える。
// ただし、消えるのはくせだけではない。「本当に全部が好きな人」の情報も、いっしょに消えてしまう
// T 生の点数／標準化　← → 注目する人　↑↓ 感じ方の個人差　N 別の評価者　R 最初から　S 画像を保存
// ============================================

const STY3 = [                           // [名前, くせの幅, くせのずれ, 本当の好みの底上げ] ★
  ['くせなし', 1, 0, 0], ['まん中ばかり', 0.5, 0, 0], ['はしばかり', 2.4, 0, 0], ['全部高め（くせ）', 1, 1.5, 0], ['全部高い（本心）', 1, 0, 1.5], ['全部低め（くせ）', 0.8, -1.5, 0]];
let z3 = false, who3 = 1, sd3 = 0.4, seed3 = 3, dat3 = null, mor3 = 0, auto3 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { z3 = false; who3 = 1; sd3 = 0.4; seed3 = 3; auto3 = 0; rebuild3(); }
function likeOf(k) { return 0.75 * livelyOf(MONS[k]); }                         // 8 つの模様への本当の感じ方（にぎやかなほど好き、という仮の人たち）
function answers3(sty, sd, cont) {      // 1 人ぶんの 8 つの点数。cont = true なら、丸めも範囲もない連続の値
  let o = []; for (let k = 0; k < 8; k++) { let v = likeOf(k) + sty[3] + (sd ? sd * randn() : 0), y = 4 + sty[1] * v + sty[2]; o.push(cont ? y : clampv(Math.round(y), 1, 7)); } return o;
}
function standard(a) { let m = meanOf(a), s = Math.sqrt(varOf(a)); return a.map((v) => (s > 1e-12 ? (v - m) / s : 0)); }   // 1 人の中で標準化（全部同じ点数なら 0）
function rebuild3() { rngPush(seed3 * 31); let e = STY3.map((s) => answers3(s, sd3, false)); rngPop(); dat3 = { raw: e, zz: e.map(standard) }; }

function draw() {
  paperBg();
  hudTitle('答え方のくせ：1 人の中で標準化すると、何が直り、何が失われるか', 'T ' + (z3 ? '標準化した点数 → 生の点数へ' : '生の点数 → 標準化へ') + '　← → 注目する人（' + STY3[who3][0] + '）　↑↓ 感じ方の個人差（' + fmtN(sd3, 1) + '）　N 別の評価者　R 最初から　S 画像を保存');
  auto3 += Math.min(deltaTime, 100) / 1000; if (auto3 > 6) { auto3 = 0; z3 = !z3; }      // 6 秒ごとに自動で切りかわる（T を押すと数え直し）
  mor3 += ((z3 ? 1 : 0) - mor3) * (1 - Math.exp(-Math.min(deltaTime, 100) / 220));
  // ---- 左：6 人 × 8 模様の点数。模様の大きさ = 点数
  let ord = MONS.map((_, k) => k).sort((a, b) => likeOf(a) - likeOf(b)), x0 = 176, cw = Math.min(72, (width * 0.6 - x0) / 8), y0 = 206, ch = Math.min(76, (height - 330) / 6);
  ord.forEach((k, j) => { monAt(k, x0 + (j + 0.5) * cw, 146, cw * 0.86); note(MONN[k], x0 + (j + 0.5) * cw, 194, INK, 13, CENTER); });
  STY3.forEach((s, i) => {
    let y = y0 + (i + 0.5) * ch, on = i === who3; if (on) { noStroke(); fill(...KIN, 40); rect(24, y - ch / 2 + 2, x0 + 8 * cw - 18, ch - 4, 6); }
    note(s[0], 36, y - 2, on ? SHU : INK, 14); note('平均 ' + fmtN(meanOf(dat3.raw[i]) * (1 - mor3), 1) + '　幅 ' + fmtN(Math.sqrt(varOf(dat3.raw[i])) * (1 - mor3) + mor3, 1), 36, y + 17, DIMC, 11);
    ord.forEach((k, j) => {
      let u = ((dat3.raw[i][k] - 4) / 3) * (1 - mor3) + (dat3.zz[i][k] / 2.2) * mor3, d = clampv(Math.abs(u), 0, 1), x = x0 + (j + 0.5) * cw;
      noStroke(); fill(...mixCol(PANEL, u >= 0 ? SHU : AIC, 0.12 + 0.88 * d)); rect(x - cw * 0.45, y - ch * 0.42, cw * 0.9, ch * 0.84, 5);
      note(z3 ? fmtN(dat3.zz[i][k], 1) : String(dat3.raw[i][k]), x, y + 6, d > 0.45 ? PANEL : INK, 16, CENTER);
    });
  });
  note('左から、にぎやかな順。色：朱 = 高い、藍 = 低い（' + (z3 ? 'その人の平均より、標準偏差の何倍か' : '7 段階の点数、まん中は 4') + '）', 36, y0 + 6 * ch + 24, DIMC, 13);
  // ---- 右：6 本の折れ線
  let gx = x0 + 8 * cw + 76, g = { x: gx, y: 150, w: width - gx - 40, h: Math.min(290, height - 440), x0: 0, x1: 7, y0: 1 - mor3 * 3.4, y1: 7 - mor3 * 4.6 };
  plotAxes(g, 'にぎやかな順', z3 ? '標準化した点数（平均 0・標準偏差 1）' : '生の点数（1〜7）', [], z3 ? [-2, -1, 0, 1, 2] : [1, 2, 3, 4, 5, 6, 7]);
  let cs = [INK, MATSU, FUJI, SHU, KIN, AIC];
  STY3.forEach((s, i) => { stroke(...cs[i], i === who3 ? 255 : 120); strokeWeight(i === who3 ? 4 : 1.8); polyline(ord.map((k, j) => [gX(g, j), gY(g, dat3.raw[i][k] * (1 - mor3) + dat3.zz[i][k] * mor3) + (i - 2.5) * 1.2])); });
  STY3.forEach((s, i) => { let x = g.x + (i % 2) * (g.w / 2), y = g.y + g.h + 48 + Math.floor(i / 2) * 20; stroke(...cs[i]); strokeWeight(4); line(x, y - 5, x + 16, y - 5); note(s[0], x + 22, y, i === who3 ? SHU : INK, 12); });
  let raw = [], zv = [], tv = []; STY3.forEach((s, i) => ord.forEach((k) => { raw.push(dat3.raw[i][k]); zv.push(dat3.zz[i][k]); tv.push(likeOf(k)); }));
  let ty = g.y + g.h + 128; note('点数と「模様のちがい」の相関', gx, ty, INK, 14); note('生 ' + fmtN(corrOf(raw, tv), 2) + '　→　標準化 ' + fmtN(corrOf(zv, tv), 2), gx, ty + 26, SHU, 19);
  note('でも：「全部高め（くせ）」と「全部高い（本心）」は、', gx, ty + 58, INK, 13); note('点数だけでは見分けられず、標準化すると両方とも', gx, ty + 77, INK, 13); note('「ふつうの人」になる。順位や一対比較で聞いても、', gx, ty + 96, INK, 13); note('全体の高さは分からない。別の質問や情報が必要。', gx, ty + 115, INK, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 't' || key === 'T') { z3 = !z3; auto3 = -30; }
  if (key === RIGHT_ARROW) who3 = (who3 + 1) % 6;
  if (key === LEFT_ARROW) who3 = (who3 + 5) % 6;
  if (key === UP_ARROW) { sd3 = Math.min(1.5, Math.round(sd3 * 10 + 1) / 10); rebuild3(); }
  if (key === DOWN_ARROW) { sd3 = Math.max(0, Math.round(sd3 * 10 - 1) / 10); rebuild3(); }
  if (key === 'n' || key === 'N') { seed3++; rebuild3(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('response_styles', 'png');
  return false;
}

// やってみよう
// 1. T で標準化すると、「まん中ばかり」の人の行はどう変わる？
// 2. 「全部高め（くせ）」と「全部高い（本心）」の行をくらべよう。生の点数で見分けられる？
// 3. 「はしばかり」の人は、にぎやかな模様どうしの差が消えている。標準化でもどる？（丸めと範囲で失われたものは、もどらない）
// 4. 「この人は何でも好き」を知りたい調査で、標準化してよい？ どんなときに標準化する？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(77);
  let z = STY3.map((s) => standard(answers3(s, 0.4, false))); check('標準化すると、どの人も平均 0・標準偏差 1', z.every((a) => near(meanOf(a), 0, 1e-9) && near(varOf(a), 1, 1e-9)));
  let c = STY3.map((s) => answers3(s, 0, true)), zc = c.map(standard);
  check('ばらつきと丸めのない連続の答えなら、標準化で「くせ」は完全に消え、6 人とも同じになる', zc.every((a) => a.every((v, k) => near(v, zc[0][k], 1e-9))) && Math.abs(meanOf(c[3]) - meanOf(c[0])) > 1);
  check('「全部高め（くせ）」と「全部高い（本心）」は、生の点数でもまったく同じ → 点数だけでは見分けられない', c[3].every((v, k) => near(v, c[4][k], 1e-9)) && STY3[3][3] !== STY3[4][3]);
  let raw = [], zv = [], tv = []; for (let r = 0; r < 40; r++) for (let s of STY3) { let a = answers3(s, 0.4, false), b = standard(a); a.forEach((v, k) => { raw.push(v); zv.push(b[k]); tv.push(likeOf(k)); }); }
  let r0 = corrOf(raw, tv), r1 = corrOf(zv, tv); check('240 人分：模様のちがいとの相関は、標準化で上がる（' + fmtN(r0, 2) + ' → ' + fmtN(r1, 2) + '）', r1 > r0 + 0.08 && r1 < 1);
  let a = answers3(STY3[1], 0.4, false), b = standard(a), okO = true; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (Math.sign(a[i] - a[j]) !== Math.sign(Math.round((b[i] - b[j]) * 1e9))) okO = false;
  check('標準化しても、1 人の中の順番と同点は変わらない', okO && new Set(a).size > 1);
  check('全部同じ点数の人は標準化できない（0 で割らずに、全部 0 とする）', standard([4, 4, 4, 4]).every((v) => v === 0));
  rngPop(); reportSelfTest();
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
