// ============================================
// 12 鏡の向こうのコピー ─ 幅の計算は【古典】／「鏡の位置のラベルのようにふるまう」は【主張】
// 点 V = (−1, 1) と、横軸についての鏡像 V′ = (−1, −1)。W({O, V, V′}) − W({O, V}) = (1 + √2) − √2 = 1。
// 【主張】OpenAI の原稿の議論では、ラベル Y に「でたらめな置換 π」をかけた πY を点 V で見ると、
//   鏡の位置 V′ にある別のラベルのようにふるまう、とする。置換は横軸より下でだけ知られていて、
//   平面を 2 枚のページに分けて軸で貼り合わせ、2 枚目を軸で折り返して 1 枚に開く、という図で説明される。
//   すると、Y がもう V にあっても、πY を V で見せると新しい情報が得られる（ここでの例では 1·log q）。
// 注記：この値 1 は図解のための例。原稿で証明されると主張されている定数はもっと小さく、(√2 − 1)/2 ≈ 0.207（Eto の解説による）
// このスケッチが計算するのは、3 点の幅の差だけ：W({O, V, V′}) − W({O, V}) = |V の縦の座標|
// ドラッグ V を動かす　スペース ページを開く / 閉じる　R 最初の位置　S 画像を保存
// ============================================

const SCALE12 = 150;                     // ★ 1 の長さ（ピクセル）
let ptV12 = [-1, 1], fold12 = 0, foldTarget12 = 1, drag12 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function mirrorPt(p) { return [p[0], -p[1]]; }
function mirrorGain(p) { return halfPerim([[0, 0], p, mirrorPt(p)]) - halfPerim([[0, 0], p]); }   // W({O, V, V′}) − W({O, V})
function scr12(p) { return [340 + p[0] * SCALE12, 120 + (height - 200) / 2 - p[1] * SCALE12]; }

function draw() {
  boardBg();
  fold12 += (foldTarget12 - fold12) * 0.08;
  hudTitle('鏡の向こうのコピー：W({O, V, V′}) − W({O, V}) = |V の高さ|', 'ドラッグ V を動かす　スペース ページを開く / 閉じる　R 最初の位置　S 画像を保存', '幅は【古典】／鏡のふるまいは【主張】');
  let pO = scr12([0, 0]), pV = scr12(ptV12), vm = mirrorPt(ptV12), yFold = ptV12[1] * Math.cos(Math.PI * fold12), pM = scr12([ptV12[0], yFold]), pMfull = scr12(vm);
  let left = 50, right = 630, top = 115, bot = height - 85, axisY = pO[1];
  // ページ 1（上半分）と、折り返されるページ 2
  noStroke(); fill(SKY[0], SKY[1], SKY[2], 26); rect(left, top, right - left, axisY - top);
  let p2top = axisY - (axisY - top) * Math.cos(Math.PI * fold12);
  fill(PINK[0], PINK[1], PINK[2], 30); rect(left, Math.min(axisY, p2top), right - left, Math.abs(p2top - axisY));
  fill(110, 130, 120, 40); rect(left, axisY, right - left, Math.min(bot - axisY, 46));
  stroke(...CHALK); strokeWeight(2); line(left, axisY, right, axisY);
  note('ページ 1：Y が O と V にある', left + 10, top + 20, SKY, 13);
  note(fold12 > 0.6 ? 'ページ 2（軸で折り返して開いたところ）：πY はここに見える' : 'ページ 2（ページ 1 に重なっている）', left + 10, fold12 > 0.6 ? bot - 12 : top + 40, PINK, 13);
  note('横軸（ここより下でだけ、置換 π が知られている）', left + 10, axisY + 18, DIMC, 12);
  // 凸包
  let hp = hullOf([[0, 0], ptV12, [ptV12[0], yFold]]).map(scr12);
  if (hp.length >= 3) { fill(YEL[0], YEL[1], YEL[2], 36); stroke(...YEL); strokeWeight(1.5); beginShape(); for (let h of hp) vertex(h[0], h[1]); endShape(CLOSE); }
  stroke(...SKY); strokeWeight(3); line(pO[0], pO[1], pV[0], pV[1]);
  stroke(...PINK); strokeWeight(1); drawingContext.setLineDash([4, 5]); line(pV[0], pV[1], pMfull[0], pMfull[1]); drawingContext.setLineDash([]);
  noStroke(); fill(...CHALK); circle(pO[0], pO[1], 12); fill(...SKY); circle(pV[0], pV[1], 16); fill(...PINK); circle(pM[0], pM[1], 14);
  noFill(); stroke(...PINK); strokeWeight(1); circle(pMfull[0], pMfull[1], 16);
  note('O', pO[0] + 10, pO[1] - 8, CHALK, 14); note('V = (' + fmtN(ptV12[0], 2) + ', ' + fmtN(ptV12[1], 2) + ')', pV[0] - 40, pV[1] - 16, SKY, 14); note('V′（鏡像）', pMfull[0] - 30, pMfull[1] + 28, PINK, 14);
  // 右：数字
  let px = 670, py = 120; panelBox(px, py, width - px - 30, height - py - 50);
  let w2 = halfPerim([[0, 0], ptV12]), w3 = halfPerim([[0, 0], ptV12, vm]), gain = w3 - w2;
  let rows = [['W({O, V}) = |V| = ' + fmtN(w2, 6), SKY, 15], ['W({O, V, V′}) = |V| + |V の高さ| = ' + fmtN(w3, 6), YEL, 15], ['差 = ' + fmtN(gain, 6) + '　（= |V の高さ| = ' + fmtN(Math.abs(ptV12[1]), 6) + '）', PINK, 17], ['', DIMC, 6],
    ['V = (−1, 1) のとき：(1 + √2) − √2 = 1', CHALK, 14], ['V が横軸の上にあると、鏡像は自分自身 → 差は 0', DIMC, 13], ['', DIMC, 6],
    ['【主張】原稿の議論の筋書き', YEL, 14], ['・レーン（出力）ごとに独立なラベル Y がある', DIMC, 13], ['・レーンを入れかえるでたらめな置換 π を、横軸より', DIMC, 13], ['　下でだけ持つ。上の点からは π がわからない', DIMC, 13],
    ['・だから πY を V で見ると、鏡の位置 V′ にある', DIMC, 13], ['　「別のラベル」のようにふるまう、と主張される', DIMC, 13], ['・決まった（でたらめでない）置換なら、何も増えない', DIMC, 13], ['', DIMC, 6],
    ['注記：差 1 は図解のための例の値。原稿で示されると', PINK, 13], ['主張されている定数は (√2 − 1)/2 ≈ ' + fmtN((Math.SQRT2 - 1) / 2, 3) + '（レーンごと、', PINK, 13], ['log q あたり）で、もっと小さい（Eto の解説による）', PINK, 13], ['', DIMC, 6],
    ['このスケッチが計算しているのは幅の差だけ。', DIMC, 13], ['置換やテンソルそのものは作っていない', DIMC, 13]];
  let yy = py + 30; for (let [s, c, sz] of rows) { if (s) note(s, px + 16, yy, c, sz); yy += sz + 9; }
  drawSelfTest();
}
function mousePressed() { let p = scr12(ptV12); drag12 = Math.hypot(mouseX - p[0], mouseY - p[1]) < 30; }
function mouseDragged() {
  if (!drag12) return;
  let o = scr12([0, 0]);
  ptV12 = [clampv((mouseX - o[0]) / SCALE12, -1.8, 1.8), clampv((o[1] - mouseY) / SCALE12, 0, 1.6)];
  if (ptV12[1] < 0.03) ptV12[1] = 0;
}
function mouseReleased() { drag12 = false; }
function keyPressed() {
  if (key === ' ') foldTarget12 = foldTarget12 > 0.5 ? 0 : 1;
  else if (key === 'r' || key === 'R') { ptV12 = [-1, 1]; foldTarget12 = 1; }
  else if (key === 's' || key === 'S') saveCanvas('reflection_pages', 'png');
  return false;
}

// やってみよう
// 1. スペースでページを閉じたり開いたりしよう。閉じているとき、ピンクの点は V に重なる（同じ場所の別のページ）
// 2. V を動かして、差がいつも「V の高さ」になるのを確かめよう。なぜ横の位置によらない？（三角形 O, V, V′ の周を計算しよう）
// 3. V を横軸まで下ろすと差は 0。「鏡に近いほど、鏡像は新しい情報を運ばない」と読める
// 4. 10 では線分の内側へのコピーは無料だった。ここでは V にもう Y があるのに、πY を V で見せると値段がつく。何がちがう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('W({O, V, V′}) − W({O, V}) = 1（V = (−1, 1)、誤差 1e-12 未満）', near(mirrorGain([-1, 1]), 1, 1e-12));
  check('W({O, V}) = √2、W({O, V, V′}) = 1 + √2', near(halfPerim([[0, 0], [-1, 1]]), Math.SQRT2, 1e-12) && near(halfPerim([[0, 0], [-1, 1], [-1, -1]]), 1 + Math.SQRT2, 1e-12));
  seedRng(1292); let ok = true, n = 0;
  for (let i = 0; i < 200; i++) { let p = [-1.8 + 3.6 * rnd(), 0.01 + 1.6 * rnd()]; if (Math.abs(p[0]) < 1e-6) continue; n++; if (Math.abs(mirrorGain(p) - Math.abs(p[1])) > 1e-12) ok = false; }
  check('どの V でも 差 = |V の高さ|（種つきの乱数で ' + n + ' 点、凸包から計算）', ok && n >= 190);
  check('V が横軸の上なら鏡像は自分自身で、差は 0', near(mirrorGain([-1.3, 0]), 0, 1e-12) && mirrorPt([2, 0])[1] === 0);
  check('鏡像を 2 回とると元に戻る。鏡像は O からの距離を変えない', mirrorPt(mirrorPt([0.3, 0.7]))[1] === 0.7 && near(Math.hypot(...mirrorPt([0.3, 0.7])), Math.hypot(0.3, 0.7), 1e-15));
  check('注記の定数 (√2 − 1)/2 = 0.2071…は、例の値 1 より小さい', near((Math.SQRT2 - 1) / 2, 0.20710678, 1e-8) && (Math.SQRT2 - 1) / 2 < mirrorGain([-1, 1]));
  reportSelfTest();
}

// ==================================================
// ここから下は「証明の骨組みの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板：深い緑の地、チョークの白・黄・ピンク・水色）
const BOARD = [22, 42, 36];              // 背景（黒板）
const CHALK = [238, 238, 228];           // 文字（白いチョーク）
const YEL = [246, 214, 92], PINK = [244, 150, 176], SKY = [136, 204, 232], OKC = [140, 224, 150], BADC = [255, 128, 112];
const DIMC = [158, 180, 168], PANEL = [30, 56, 48], LINEC = [72, 104, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub, tier) {       // 左上の見出し、操作の説明、右上に確かさの段（【古典】【主張】【読み】）
  textWrap(CHAR); noStroke(); fill(...CHALK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
  if (tier) { textSize(15); textAlign(RIGHT, BASELINE); fill(...YEL); text(tier, width - 30, 38); textAlign(LEFT, BASELINE); }
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function boardBg() { background(...BOARD); noStroke(); fill(96, 74, 52); rect(0, height - 6, width, 6); }   // 黒板と、下に木のふち
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列）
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
// ---- 平面の点の道具：凸包と W(S) = 凸包の周の長さ / 2（線分ならその長さ、1 点なら 0）
function hullOf(pts) {                 // 凸包（アンドリューの方法）。同じ直線上の点は端だけ残す
  let p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  p = p.filter((q, i) => i === 0 || q[0] !== p[i - 1][0] || q[1] !== p[i - 1][1]);
  if (p.length < 3) return p;
  let turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (let q of p) { while (lo.length >= 2 && turn(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { let q = p[i]; while (up.length >= 2 && turn(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  lo.pop(); up.pop();
  return lo.concat(up);
}
function halfPerim(pts) {              // W(S)
  let h = hullOf(pts), n = h.length, s = 0;
  if (n < 2) return 0;
  if (n === 2) return Math.hypot(h[1][0] - h[0][0], h[1][1] - h[0][1]);
  for (let i = 0; i < n; i++) { let a = h[i], b = h[(i + 1) % n]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  return s / 2;
}
function supportFn(pts, px, py) { let m = -Infinity; for (let q of pts) m = Math.max(m, q[0] * px + q[1] * py); return m; }   // h_K(P) = max x·P
function widthByAngles(pts, n) {       // コーシーの公式：W(S) = (1/2)·∫_0^{2π} h_S(cos θ, sin θ) dθ（台形公式）
  let s = 0; for (let i = 0; i < n; i++) { let th = (2 * Math.PI * i) / n; s += supportFn(pts, Math.cos(th), Math.sin(th)); }
  return (s * Math.PI) / n;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
