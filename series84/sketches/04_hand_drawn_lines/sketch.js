// ============================================
// 04 手で描いたような線 ─ 定規で引いたまっすぐな線を、細かい点に分け、なめらかなノイズで少しだけ横にゆらし、
// 太さを「入り」と「抜き」で細くする。両端は線の向きに少しはみ出させ、同じ線を何回か重ねて描くと鉛筆のスケッチのようになる。
// ゆれは両端で 0 になる山（sin）をかけているので、はみ出しの分しか端は動かない
// ↑↓ ゆらぎ / ← → はみ出し / 1〜4 重ね書きの回数 / H 手描き ⇔ 定規 / ドラッグ 線を足す / C 足した線を消す / N 新しい絵 / S 画面を保存
// ============================================

const WOBS = [0, 1.5, 3, 5, 8];           // ★ ゆらぎの大きさの候補（ピクセル）
const OVERS = [0, 6, 12, 20];             // ★ はみ出しの最大の候補（ピクセル）
const PEN4 = 2.4;                         // ★ 線の太さ（いちばん太いところ）
let wobI = 2, overI = 2, reps4 = 2, hand4 = true, seed4 = 7, lines4 = [], user4 = [], drag4 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  makeScene();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeScene() {                    // 種から、箱と机と窓の線だけでできた静物（まっすぐな線だけ）
  seedRng(seed4); lines4 = [];
  let x0 = 470, x1 = 1220, ty = 560 + rndRange(-30, 30);
  lines4.push([x0, ty, x1, ty]); lines4.push([x0 + 40, ty + 40, x1 - 30, ty + 40]);
  let wx = rndRange(x0 + 40, x1 - 300), wy = 140;   // 奥の窓（格子）
  for (let k = 0; k <= 2; k++) { lines4.push([wx, wy + k * 90, wx + 260, wy + k * 90]); lines4.push([wx + k * 130, wy, wx + k * 130, wy + 180]); }
  let x = x0 + 30;
  while (x < x1 - 80) {                   // 机の上の箱：手前の面と、右上へのびる奥行き
    let w = rndRange(60, 150), h = rndRange(60, 260), d = rndRange(12, 40);
    if (x + w + d > x1) break;
    lines4.push([x, ty, x, ty - h], [x + w, ty, x + w, ty - h], [x, ty - h, x + w, ty - h]);
    lines4.push([x, ty - h, x + d, ty - h - d], [x + w, ty - h, x + w + d, ty - h - d], [x + d, ty - h - d, x + w + d, ty - h - d], [x + w + d, ty - h - d, x + w + d, ty - d], [x + w, ty, x + w + d, ty - d]);
    for (let k = 1; k < 5; k++) if (rnd() < 0.5) lines4.push([x + w + (d * k) / 5, ty - (d * k) / 5, x + w + (d * k) / 5, ty - h - (d * k) / 5]);   // 影の側の縦線
    x += w + d + rndRange(10, 50);
  }
}

function draw() {
  paperBoard();
  hudTitle('手で描いたような線：分けて、ゆらして、入り・抜きで太さを変える', '↑↓ ゆらぎ　← → はみ出し　1〜4 重ね書きの回数　H 手描き ⇔ 定規　ドラッグ 線を足す　C 足した線を消す　N 新しい絵　S 画面を保存');
  let wob = WOBS[wobI], over = OVERS[overI], all = lines4.concat(user4);
  // ---- 右：絵
  for (let li = 0; li < all.length; li++) {
    let s = all[li];
    if (!hand4) { stroke(...INK); strokeWeight(1.2); line(s[0], s[1], s[2], s[3]); continue; }
    for (let r = 0; r < reps4; r++) { fill(INK[0], INK[1], INK[2], r === 0 ? 235 : 150); drawHand(handLine(s[0], s[1], s[2], s[3], wob, over, seed4 * 1000 + li * 17 + r * 101), PEN4 * (r === 0 ? 1 : 0.7)); }
  }
  if (drag4) { stroke(...MAG); strokeWeight(1); line(drag4[0], drag4[1], mouseX, mouseY); }
  // ---- 左：1 本の線のしくみ（拡大図）
  let bx = 30, by = 110; panelBox(bx, by, 400, 330);
  note('1 本の線のしくみ（拡大）', bx + 14, by + 24, INK, 15);
  let ax = bx + 40, ay = by + 150, bxx = bx + 360, ex = handLine(ax, ay, bxx, ay, wob * 3, over * 1.5, 31);
  stroke(...TEAL); strokeWeight(1); for (let x = ax; x < bxx; x += 10) line(x, ay, x + 5, ay);
  noStroke(); fill(...TEAL); circle(ax, ay, 7); circle(bxx, ay, 7);
  fill(...INK, 220); drawHand(ex, 7);
  fill(...MAG); for (let i = 0; i < ex.length; i += 3) circle(ex[i][0], ex[i][1], 3.5);
  note('点線 = 元のまっすぐな線　赤紫の点 = 分けた点', bx + 14, by + 205, DIMC, 13);
  note('端の太さは入り 0.25 倍 → まん中 1 倍 → 抜き 0.25 倍', bx + 14, by + 226, DIMC, 13);
  let g = { x: bx + 40, y: by + 250, w: 320, h: 56, x0: 0, x1: 1, y0: -1.4, y1: 1.4 };
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
  let env = [], off = []; for (let i = 0; i <= 60; i++) { let t = i / 60, s = t * 320; env.push([gX(g, t), gY(g, Math.sin(Math.PI * t))]); off.push([gX(g, t), gY(g, Math.sin(Math.PI * t) * (2 * vnoise1(s / 70, 31) - 1 + 0.35 * (2 * vnoise1(s / 17, 38) - 1)))]); }
  stroke(...OCHRE); strokeWeight(2); polyline(env); stroke(...MAG); strokeWeight(2); polyline(off);
  note('黄 = 山 sin(πt)（両端で 0）　赤紫 = ゆれ = 山 × ノイズ', bx + 14, by + 322, DIMC, 12);
  // ---- 左下：今の設定
  let sy = 470; panelBox(bx, sy, 400, 200);
  note('ゆらぎ ' + wob + ' px', bx + 16, sy + 32, INK, 16); note('はみ出し 最大 ' + over + ' px', bx + 16, sy + 60, INK, 16);
  note('重ね書き ' + reps4 + ' 回　' + (hand4 ? '手描き' : '定規（まっすぐ）'), bx + 16, sy + 88, INK, 16);
  note('線の数 ' + all.length + '（足した線 ' + user4.length + '）　種 ' + seed4, bx + 16, sy + 116, DIMC, 14);
  note('ゆらぎは「くせ」、はみ出しは「勢い」、重ね書きは', bx + 16, sy + 150, DIMC, 13); note('「迷い」に見える。入れすぎると下手に見える', bx + 16, sy + 170, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { if (mouseX > 450) drag4 = [mouseX, mouseY]; }
function mouseReleased() { if (drag4 && Math.hypot(mouseX - drag4[0], mouseY - drag4[1]) > 10) user4.push([drag4[0], drag4[1], mouseX, mouseY]); drag4 = null; }
function keyPressed() {
  if (key === UP_ARROW) wobI = Math.min(WOBS.length - 1, wobI + 1);
  if (key === DOWN_ARROW) wobI = Math.max(0, wobI - 1);
  if (key === RIGHT_ARROW) overI = Math.min(OVERS.length - 1, overI + 1);
  if (key === LEFT_ARROW) overI = Math.max(0, overI - 1);
  if (key >= '1' && key <= '4') reps4 = +key;
  if (key === 'h' || key === 'H') hand4 = !hand4;
  if (key === 'c' || key === 'C') user4 = [];
  if (key === 'n' || key === 'N') { seed4 = (seed4 * 7 + 13) % 10007; makeScene(); }
  if (key === 's' || key === 'S') saveCanvas('hand_drawn', 'png');
  return false;
}

// やってみよう
// 1. ゆらぎ 0・はみ出し 0・重ね 1 回で H を切りかえると、定規の線と手描きのちがいは「太さの変化」だけ。それでも手描きに見える？
// 2. ゆらぎを最大にすると？ どのくらいが「上手な手描き」に見える？
// 3. ★ handLine の 70（ノイズの波の長さ）を 20 にすると、線の性格はどう変わる？
// 4. 自分で箱や家をドラッグで描いて、手描きにしてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(4401); let endOk = true, maxEnd = 0, perpOk = true, n = 0;
  for (let k = 0; k < 200; k++) {
    let x1 = rndRange(0, 800), y1 = rndRange(0, 600), x2 = rndRange(0, 800), y2 = rndRange(0, 600), p = handLine(x1, y1, x2, y2, 6, 12, k);
    let e1 = Math.hypot(p[0][0] - x1, p[0][1] - y1), e2 = Math.hypot(p[p.length - 1][0] - x2, p[p.length - 1][1] - y2);
    if (e1 > 12 + 1e-9 || e2 > 12 + 1e-9) endOk = false; maxEnd = Math.max(maxEnd, e1, e2);
    let L = Math.hypot(x2 - x1, y2 - y1); for (let q of p) { n++; if (Math.abs(((q[0] - x1) * (y2 - y1) - (q[1] - y1) * (x2 - x1)) / L) > 6 * 1.35 + 1e-9) perpOk = false; }
  }
  rngPop();
  check('手描きの線の両端は、元の端から「はみ出し」の最大（12 px）以内（200 本、いちばん遠い ' + maxEnd.toFixed(1) + ' px）', endOk && maxEnd > 6);
  check('線からの横のずれは、ゆらぎ × 1.35 以内（' + n + ' 点）', perpOk && n > 1000);
  let p0 = handLine(10, 20, 410, 220, 0, 0, 5), L0 = Math.hypot(400, 200);
  check('ゆらぎ 0・はみ出し 0 なら、点はすべて元の線分の上（1e-9）', p0.length > 20 && p0.every((q) => Math.abs(((q[0] - 10) * 200 - (q[1] - 20) * 400) / L0) < 1e-9 && q[0] >= 10 - 1e-9 && q[0] <= 410 + 1e-9));
  let hs = (p) => p.map((q) => Math.round(q[0] * 1e6) + ':' + Math.round(q[1] * 1e6)).join(',');
  check('同じ種なら同じ線、ちがう種ならちがう線', hs(handLine(0, 0, 300, 50, 5, 10, 9)) === hs(handLine(0, 0, 300, 50, 5, 10, 9)) && hs(handLine(0, 0, 300, 50, 5, 10, 9)) !== hs(handLine(0, 0, 300, 50, 5, 10, 10)));
  let nOk = true; for (let i = 0; i < 2000; i++) { let x = i * 0.137 - 50, a = vnoise1(x, 3), b = vnoise1(x + 1e-4, 3); if (a < 0 || a > 1 || Math.abs(a - b) > 1e-3) nOk = false; }
  check('自作のノイズは 0〜1 の中で、なめらか（1e-4 動かして 1e-3 以下の変化）', nOk);
  let tp = handLine(0, 0, 500, 0, 3, 0, 2).map((q) => q[2]);
  check('太さ：両端は細く（0.25 倍）、まん中は 1 倍', near(tp[0], 0.25, 1e-9) && near(tp[tp.length - 1], 0.25, 1e-9) && near(tp[Math.floor(tp.length / 2)], 1, 1e-9));
  reportSelfTest();
}

// ==================================================
// ここから下は「画材の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（画材店：生成りの紙に墨の文字。差し色は OKLCH で同じ明るさ L = 0.52 にそろえた青緑と赤紫）
const PAPER = [249, 245, 236];           // 背景（生成りの紙）
const INK = [27, 26, 31];                // 文字（墨）
const TEAL = [17, 120, 120], MAG = [171, 50, 118];        // 差し色（どちらも OKLab の L = 0.52）
const OCHRE = [227, 173, 75], RUST = [185, 72, 52], LEAF = [65, 134, 70];
const DIMC = [104, 97, 87], PANEL = [255, 252, 246], LINEC = [214, 206, 190];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function paperBoard() { background(...PAPER); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 自作のなめらかなノイズ（値ノイズ）。格子点ごとに種つきの値を決め、あいだを 3t² − 2t³ でなめらかにつなぐ。値は 0〜1
function hash01(i, s) {                // 整数 i と種 s → 0〜1（同じ入力なら必ず同じ値）
  let t = (Math.imul(i | 0, 0x9e3779b1) ^ Math.imul((s | 0) + 0x632be5ab, 0x85ebca6b)) >>> 0;
  t = Math.imul(t ^ (t >>> 16), 0x7feb352d); t = Math.imul(t ^ (t >>> 15), 0x846ca68b);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}
function vnoise1(x, s) { let i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (1 - u) * hash01(i, s) + u * hash01(i + 1, s); }
function vnoise2(x, y, s) {
  let i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  let h = (a, b) => hash01(a ^ Math.imul(b, 0x27d4eb2d), s);
  return (1 - v) * ((1 - u) * h(i, j) + u * h(i + 1, j)) + v * ((1 - u) * h(i, j + 1) + u * h(i + 1, j + 1));
}
// ---- 手で描いたような線：まっすぐな線を細かく分け、なめらかなノイズで横にゆらす。ゆれは両端で 0（sin の山）。
// 両端は線の向きに 0〜over だけはみ出す。各点に [x, y, 太さの倍率]（入りと抜きで細く）
function handLine(x1, y1, x2, y2, wob, over, sd) {
  let L = Math.hypot(x2 - x1, y2 - y1);
  if (!(L > 1e-9)) return [[x1, y1, 1], [x2, y2, 1]];
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L, o1 = over * hash01(1, sd), o2 = over * hash01(2, sd);
  let tot = L + o1 + o2, n = Math.max(8, Math.ceil(tot / 5)), pts = [];
  for (let i = 0; i <= n; i++) {
    let t = i / n, s = -o1 + t * tot, env = Math.sin(Math.PI * t);
    let off = wob * env * (2 * vnoise1(s / 70, sd) - 1 + 0.35 * (2 * vnoise1(s / 17, sd + 7) - 1));
    let taper = 0.25 + 0.75 * Math.pow(Math.min(1, t / 0.12, (1 - t) / 0.3), 0.7);
    pts.push([x1 + ux * s - uy * off, y1 + uy * s + ux * off, taper]);
  }
  return pts;
}
function drawHand(pts, w) {             // 太さの変わる線を、左右のふちを結んだ多角形で塗る（色は今の fill）
  if (pts.length < 2) return;
  let left = [], right = [];
  for (let i = 0; i < pts.length; i++) {
    let a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, hw = (w * pts[i][2]) / 2;
    left.push([pts[i][0] - (dy / d) * hw, pts[i][1] + (dx / d) * hw]); right.push([pts[i][0] + (dy / d) * hw, pts[i][1] - (dx / d) * hw]);
  }
  noStroke(); beginShape(); for (let p of left) vertex(p[0], p[1]); for (let i = right.length - 1; i >= 0; i--) vertex(right[i][0], right[i][1]); endShape(CLOSE);
}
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
