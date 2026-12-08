// ============================================
// 13 種から作品の版を作る ─ 文字列（作品名など）と版の番号をつないだ文字列のハッシュ（FNV-1a）を、乱数の種にする。
// 種が同じなら、同じ規則で、必ず同じ絵になる → 「文字列 + 番号」だけで、作品の版（エディション）を何度でも作り直せる。
// 絵の特徴（色の組・形・密度）は、決めた割合で選ばれる。下のグラフは 1000 版で数えた出現の割合と、決めた割合のくらべ
// コードで作品を生成して発行するしくみ（2020 年代のプラットフォームなど）も、考え方はこれと同じ。種と規則の基本はシリーズ 81 の 00
// 文字を打つ 文字列を変える　Backspace 1 文字消す　← → 版のページ　Enter 画像を保存
// ============================================

const NED13 = 12, NCOUNT13 = 1000;       // ★ 並べる版の数、数える版の数
const PALS13 = [                         // ★ 色の組（名前、割合、色）
  ['朝の白', 40, [[244, 241, 232], [47, 92, 154], [226, 106, 28], [40, 42, 47]]],
  ['海', 30, [[226, 236, 240], [24, 72, 110], [66, 150, 170], [240, 200, 90]]],
  ['森', 20, [[236, 238, 226], [40, 90, 60], [150, 170, 80], [120, 70, 40]]],
  ['夜', 10, [[28, 30, 44], [230, 220, 190], [210, 90, 80], [90, 120, 200]]]];
const FORMS13 = [['円', 40], ['四角', 30], ['線', 20], ['まぜる', 10]];
const DENS13 = [['まばら', 50, 12], ['ふつう', 35, 28], ['ぎっしり', 15, 60]];
let title13 = 'gallery-88', page13 = 0, tally13 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  tally13 = countTraits(title13, NCOUNT13);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function seedOf(s, n) { return strHash(s + '#' + n); }   // 文字列と版の番号 → 32 ビットの種
function pickW13(list, u) {              // u（0〜1）で、割合つきの表から 1 つ選ぶ
  let tot = 0; for (let e of list) tot += e[1];
  let acc = 0; for (let k = 0; k < list.length; k++) { acc += list[k][1] / tot; if (u < acc) return k; }
  return list.length - 1;
}
function makeEdition(s, n) {             // 版の設計図：乱数を引く順番はいつも同じ（色の組 → 形 → 密度 → 角度 → 図形ひとつずつ）
  rngPush(seedOf(s, n));
  let pal = pickW13(PALS13, rnd()), form = pickW13(FORMS13, rnd()), den = pickW13(DENS13, rnd()), tilt = rndRange(-0.4, 0.4), items = [];
  for (let k = 0; k < DENS13[den][2]; k++) {
    let f = form === 3 ? rndInt(3) : form;
    items.push({ f, x: rnd(), y: rnd(), r: rndRange(0.03, 0.16), c: 1 + rndInt(3), a: rndRange(0.5, 1) });
  }
  rngPop();
  return { n, seed: seedOf(s, n), pal, form, den, tilt, items };
}
function editionKey(e) { return [e.pal, e.form, e.den, Math.round(e.tilt * 1e6)].concat(...e.items.map((it) => [it.f, it.c, Math.round(it.x * 1e6), Math.round(it.y * 1e6), Math.round(it.r * 1e6)])).join(','); }
function countTraits(s, N) { let t = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0]]; for (let n = 1; n <= N; n++) { let e = makeEdition(s, n); t[0][e.pal]++; t[1][e.form]++; t[2][e.den]++; } return t; }
function drawEdition(e, x, y, sz) {
  let P = PALS13[e.pal][2];
  noStroke(); fill(...P[0]); rect(x, y, sz, sz);
  push(); drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(x, y, sz, sz); drawingContext.clip();
  translate(x + sz / 2, y + sz / 2); rotate(e.tilt); translate(-sz / 2, -sz / 2);
  for (let it of e.items) {
    let c = P[it.c], px = it.x * sz, py = it.y * sz, r = it.r * sz;
    if (it.f === 0) { noStroke(); fill(c[0], c[1], c[2], 255 * it.a); circle(px, py, 2 * r); }
    else if (it.f === 1) { noStroke(); fill(c[0], c[1], c[2], 255 * it.a); rect(px - r, py - r, 2 * r, 2 * r); }
    else { stroke(c[0], c[1], c[2], 255 * it.a); strokeWeight(Math.max(1.5, r * 0.25)); line(px - 2 * r, py, px + 2 * r, py); }
  }
  drawingContext.restore(); pop();
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, sz, sz);
}

function draw() {
  wallBg();
  hudTitle('種から作品の版を作る：同じ文字列なら、必ず同じ作品', '文字を打つ 文字列を変える　Backspace 1 文字消す　← → 版のページ　Enter 画像を保存');
  // 文字列
  stroke(...BLUE); strokeWeight(2); fill(...PANEL); rect(30, 100, 420, 40, 6);
  noStroke(); fill(...INK); textSize(20); textAlign(LEFT, CENTER); text(title13 + (frameCount % 60 < 30 ? '｜' : ''), 42, 120);
  note('版 n の種 = ハッシュ（「' + title13 + '#n」）', 470, 116, DIMC, 13);
  note('例：「' + title13 + '#1」→ ' + hex8(seedOf(title13, 1)), 470, 136, DIMC, 13);
  // 版を並べる
  let sz = 128, x0 = 30, y0 = 166;
  for (let k = 0; k < NED13; k++) {
    let n = page13 * NED13 + k + 1, e = makeEdition(title13, n), x = x0 + (k % 6) * (sz + 20), y = y0 + Math.floor(k / 6) * (sz + 58);
    drawEdition(e, x, y, sz);
    note('#' + n + '　種 ' + hex8(e.seed), x, y + sz + 16, INK, 12);
    note(PALS13[e.pal][0] + '・' + FORMS13[e.form][0] + '・' + DENS13[e.den][0], x, y + sz + 34, DIMC, 12);
  }
  // 特徴の出現割合
  let gx = 30, gy = 560, groups = [['色の組', PALS13, 0], ['形', FORMS13, 1], ['密度', DENS13, 2]];
  note('「' + title13 + '」の版 1〜' + NCOUNT13 + ' で数えた特徴の割合（色つき = 数えた割合、黒い線 = 決めた割合）', gx, gy - 12, INK, 14);
  let bx = gx;
  for (let [nm, list, gi] of groups) {
    note(nm, bx, gy + 12, INK, 13);
    let tot = 0; for (let e of list) tot += e[1];
    for (let k = 0; k < list.length; k++) {
      let x = bx + k * 70, frac = tally13[gi][k] / NCOUNT13, want = list[k][1] / tot, hh = 110 * frac / 0.6;
      noStroke(); fill(...(gi === 0 ? BLUE : gi === 1 ? ORANGE : OKC), 200); rect(x, gy + 140 - hh, 44, hh);
      stroke(...INK); strokeWeight(2); line(x - 4, gy + 140 - (110 * want) / 0.6, x + 48, gy + 140 - (110 * want) / 0.6);
      note(Math.round(frac * 1000) / 10 + '%', x, gy + 156, INK, 11); note(list[k][0], x, gy + 172, DIMC, 11);
    }
    bx += list.length * 70 + 40;
  }
  note('数えた割合は、決めた割合のまわりでゆれる', bx, gy + 60, DIMC, 13);
  note('（文字列を変えると、ゆれ方も変わる）', bx, gy + 80, DIMC, 13);
  note('めずらしい特徴（夜・まぜる・ぎっしり）は、', bx, gy + 110, DIMC, 13);
  note('少ない版にしか出ない', bx, gy + 130, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) page13++;
  else if (key === LEFT_ARROW) page13 = Math.max(0, page13 - 1);
  else if (key === BACKSPACE) { title13 = title13.slice(0, -1); tally13 = countTraits(title13, NCOUNT13); }
  else if (key === ENTER) saveCanvas('edition_' + title13, 'png');
  else if (key.length === 1 && title13.length < 24) { title13 += key; tally13 = countTraits(title13, NCOUNT13); }
  return false;
}

// やってみよう
// 1. 自分の名前を打とう。#1 の絵を覚えておき、文字列を消して打ち直すと、同じ絵に戻る？
// 2. 1 文字だけ変えると、絵はどれくらい変わる？（ハッシュは少しの変化で全部変わる）
// 3. ★ PALS13 の割合を変えて、「めずらしい色」を作ろう。1000 版の中に何回出る？
// 4. 同じ規則から何千もの版を出すとき、作者が決めているのは何で、偶然にまかせているのは何？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = makeEdition('gallery-88', 5), b = makeEdition('gallery-88', 5), c = makeEdition('gallery-89', 5), d = makeEdition('gallery-88', 6);
  check('同じ文字列と番号 → まったく同じ版（設計図が一致）', editionKey(a) === editionKey(b) && a.items.length > 0);
  check('文字列か番号が 1 つでもちがえば、ちがう版', editionKey(a) !== editionKey(c) && editionKey(a) !== editionKey(d));
  check('ハッシュ：同じ文字列なら同じ数、1 文字ちがえばちがう数（' + hex8(strHash('abc')) + ' / ' + hex8(strHash('abd')) + '）', strHash('abc') === strHash('abc') && strHash('abc') !== strHash('abd') && strHash('') === 0x811c9dc5);
  let t = countTraits('selftest', 2000), ok = true, worst = 0;
  [PALS13, FORMS13, DENS13].forEach((list, gi) => { let tot = 0; for (let e of list) tot += e[1]; for (let k = 0; k < list.length; k++) { let d = Math.abs(t[gi][k] / 2000 - list[k][1] / tot); worst = Math.max(worst, d); if (d > 0.04) ok = false; } });
  check('2000 版で数えた特徴の割合が、決めた割合の ±4% 以内（いちばん大きいずれ ' + fmtN(worst * 100, 1) + '%）', ok && sumOf(t[0]) === 2000);
  check('割合つきの選び方：u = 0 → 最初、u = 0.39 → 朝の白、u = 0.41 → 海、u = 0.999 → 夜', pickW13(PALS13, 0) === 0 && pickW13(PALS13, 0.39) === 0 && pickW13(PALS13, 0.41) === 1 && pickW13(PALS13, 0.999) === 3);
  let seen = {}, dup = 0; for (let n = 1; n <= 500; n++) { let s = seedOf('gallery-88', n); if (seen[s]) dup++; seen[s] = 1; }
  check('版 1〜500 の種は全部ちがう（重なり ' + dup + '）', dup === 0);
  reportSelfTest();
}

// ==================================================
// ここから下は「生成 AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（ギャラリーの白い壁：グラファイトの文字、作品ラベルの青、合図のオレンジ）
const WALL = [245, 243, 239];            // 背景（白い壁）
const INK = [40, 42, 47];                // 文字（グラファイト）
const BLUE = [47, 92, 154], ORANGE = [226, 106, 28], OKC = [38, 128, 84], BADC = [196, 52, 40];
const DIMC = [118, 121, 128], PANEL = [255, 255, 255], LINEC = [214, 209, 200], PAPER = [251, 250, 247];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function wallBg() { background(...WALL); noStroke(); fill(232, 229, 223); rect(0, height - 6, width, 6); }   // 白い壁と、下に床のふち
function progressBar(x, y, w, v, label) {   // 学習の進み具合（0〜1）
  noStroke(); fill(...LINEC); rect(x, y, w, 8, 4); fill(...BLUE); rect(x, y, w * clampv(v, 0, 1), 8, 4);
  if (label) note(label, x, y - 6, DIMC, 12);
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ絵・同じ学習をくり返せる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function randnVec(n) { let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); return o; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 文字列のハッシュ（FNV-1a 32 ビット。暗号には使えない、おもちゃのハッシュ）
function strHash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { let c = s.charCodeAt(i); h ^= c & 255; h = Math.imul(h, 16777619) >>> 0; h ^= c >>> 8; h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function hex8(h) { return ('00000000' + (h >>> 0).toString(16)).slice(-8); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-8, Math.abs(a) + Math.abs(b)); }
function gradCheckMlp(net, lossFn, picks) {   // 逆伝播の勾配と、差分 (L(w + h) − L(w − h)) / 2h をくらべる → いちばん大きい相対誤差
  let worst = 0;
  for (let [l, k] of picks) {
    let La = net.L[l], w0 = La.W[k], h = 1e-5;
    La.W[k] = w0 + h; let lp = lossFn(); La.W[k] = w0 - h; let lm = lossFn(); La.W[k] = w0;
    let fd = (lp - lm) / (2 * h);
    if (Math.abs(fd) + Math.abs(La.gW[k]) > 1e-7) worst = Math.max(worst, relErr(fd, La.gW[k]));
  }
  return worst;
}
