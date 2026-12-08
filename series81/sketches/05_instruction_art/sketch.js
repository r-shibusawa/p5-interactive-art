// ============================================
// 05 言葉の指示を実行する ─ 作品を「言葉の指示」として書き、それを実行する人（ここではプログラム）が描く。
// 1960 年代の終わりには、指示に基づく壁画や、指示を作品とする考え方が広がった。ここでは自作の短い指示を 6 つ用意した。
// プログラムは指示を 1 文ずつ解釈して、決めていないところ（どの点か・どの長さか）を乱数で決める。だから同じ指示でも種ごとに違う絵になる
// 1〜6 指示をえらぶ / N 新しい種 / S 画像を保存
// ============================================

const TEXTS = [                          // ★ 指示の文（書きかえたら、下の interpret も合わせて）
  '上の辺の点から下の辺の点へ 20 本の線を引く。線は交わってよい。',
  '中心から外へ 24 本の線を引く。長さはばらばらに。ただし枠の外には出ない。',
  '重ならない円を 30 個かく。大きさは自由。',
  '左の辺から右の辺へ 12 本の波線を引く。下の線ほど波を高く。',
  '8 個の点をえらび、すべての 2 点を直線で結ぶ。',
  '正方形を 4 つに分け、それぞれに向きのちがう平行線を 10 本ずつ引く。',
];
const SZ = 560, AX = 50, AY = 120;        // 絵の大きさと位置
let seed5 = 1, which5 = 0, art5 = null, mini5 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  remake5();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- 指示の解釈：指示の番号と種 → 折れ線の配列（座標は 0〜s の正方形の中）
function interpret(k, sd, s) {
  seedRng(sd * 31 + k);
  let out = [];
  if (k === 0) for (let i = 0; i < 20; i++) out.push([[rnd() * s, 0], [rnd() * s, s]]);
  if (k === 1) for (let i = 0; i < 24; i++) {
    let a = rnd() * 2 * Math.PI, c = Math.cos(a), d = Math.sin(a);
    let tmax = Math.min(Math.abs(c) > 1e-12 ? s / 2 / Math.abs(c) : Infinity, Math.abs(d) > 1e-12 ? s / 2 / Math.abs(d) : Infinity);   // 枠に当たるまでの長さ
    let L = tmax * rndRange(0.2, 1);
    out.push([[s / 2, s / 2], [s / 2 + L * c, s / 2 + L * d]]);
  }
  if (k === 2) {
    let cs = [];
    for (let tries = 0; cs.length < 30 && tries < 20000; tries++) {
      let r = rndRange(8, 70) * (1 - cs.length / 45), x = rndRange(r, s - r), y = rndRange(r, s - r);
      if (cs.every((q) => Math.hypot(q[0] - x, q[1] - y) >= q[2] + r + 2)) cs.push([x, y, r]);
    }
    for (let q of cs) { let p = []; for (let j = 0; j <= 64; j++) p.push([q[0] + q[2] * Math.cos((j * Math.PI) / 32), q[1] + q[2] * Math.sin((j * Math.PI) / 32)]); out.push(p); }
  }
  if (k === 3) for (let i = 0; i < 12; i++) {
    let y0 = ((i + 0.5) / 12) * s, amp = (s / 26) * (i + 1) / 12, f = 1 + rndInt(4), ph = rnd() * 2 * Math.PI, p = [];
    for (let j = 0; j <= 120; j++) { let x = (j / 120) * s; p.push([x, y0 + amp * Math.sin((2 * Math.PI * f * x) / s + ph)]); }
    out.push(p);
  }
  if (k === 4) {
    let pts = []; for (let i = 0; i < 8; i++) pts.push([rndRange(0.05, 0.95) * s, rndRange(0.05, 0.95) * s]);
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) out.push([pts[i], pts[j]]);
  }
  if (k === 5) {
    let ang = [0, 45, 90, 135];
    for (let i = 3; i > 0; i--) { let j = rndInt(i + 1), t = ang[i]; ang[i] = ang[j]; ang[j] = t; }   // 4 つの向きを並べかえる（どれも違う向き）
    for (let qd = 0; qd < 4; qd++) {
      let x0 = (qd % 2) * (s / 2), y0 = Math.floor(qd / 2) * (s / 2), h = s / 2, a = (ang[qd] * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a);
      let span = h * (Math.abs(ux) + Math.abs(uy)), off = rndRange(-0.2, 0.2);
      for (let i = 0; i < 10; i++) {          // 向き a の平行線を、区画の中心から垂直方向にずらして 10 本。区画で切る
        let o = ((i + 0.5 + off) / 10 - 0.5) * span * 0.9, cx = x0 + h / 2 - uy * o, cy = y0 + h / 2 + ux * o;
        let seg = clipSeg(cx - ux * 2 * h, cy - uy * 2 * h, cx + ux * 2 * h, cy + uy * 2 * h, x0 + 6, y0 + 6, x0 + h - 6, y0 + h - 6);
        if (seg) out.push(seg);
      }
    }
  }
  return out;
}
function clipSeg(x1, y1, x2, y2, l, t, r, b) {   // 線分を長方形で切る（リャン＝バースキー法）。外なら null
  let dx = x2 - x1, dy = y2 - y1, u0 = 0, u1 = 1, P4 = [-dx, dx, -dy, dy], Q4 = [x1 - l, r - x1, y1 - t, b - y1];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(P4[i]) < 1e-12) { if (Q4[i] < 0) return null; continue; }
    let u = Q4[i] / P4[i];
    if (P4[i] < 0) u0 = Math.max(u0, u); else u1 = Math.min(u1, u);
  }
  if (u0 >= u1) return null;
  return [[x1 + u0 * dx, y1 + u0 * dy], [x1 + u1 * dx, y1 + u1 * dy]];
}
function render5(k, sd, s) {
  let g = createGraphics(s, s); g.pixelDensity(1); g.background(...PANEL); g.noFill(); g.stroke(...INK); g.strokeWeight(s > 300 ? 1.5 : 1);
  strokePolys(interpret(k, sd, s), g); return g;
}
function remake5() { if (art5) art5.remove(); for (let g of mini5) g.remove(); art5 = render5(which5, seed5, SZ); mini5 = [1, 2, 3].map((d) => render5(which5, seed5 + d, 170)); }

function draw() {
  paperBoard();
  hudTitle('言葉の指示を実行する：同じ指示でも、決めていないところは乱数で決まる', '1〜6 指示をえらぶ　N 新しい種　S 画像を保存');
  image(art5, AX, AY); noFill(); stroke(...LINEC); rect(AX, AY, SZ, SZ);
  memo('指示 ' + (which5 + 1) + '　種 ' + seed5 + '　指紋 ' + hex8(hashPolys(interpret(which5, seed5, SZ))), AX, AY + SZ + 24, INK, 14);
  let rx = AX + SZ + 50;
  panelBox(rx, AY, 1240 - rx, 210);
  memo('指示 ' + (which5 + 1), rx + 20, AY + 34, RED, 18);
  textWrap(CHAR); noStroke(); fill(...INK); textSize(24); textLeading(36); textAlign(LEFT, TOP); text(TEXTS[which5], rx + 20, AY + 52, 1240 - rx - 40);
  memo('同じ指示・ちがう種（' + (seed5 + 1) + '、' + (seed5 + 2) + '、' + (seed5 + 3) + '）', rx, AY + 250, INK, 15);
  mini5.forEach((g, i) => { let x = rx + i * 188; image(g, x, AY + 262); noFill(); stroke(...LINEC); rect(x, AY + 262, 170, 170); });
  memo('ほかの指示', rx, AY + 470, INK, 15);
  TEXTS.forEach((s, i) => memo((i + 1) + '. ' + s, rx, AY + 494 + i * 22, i === which5 ? RED : DIMC, 12));
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '6') which5 = +key - 1;
  if (key === 'n' || key === 'N') seed5++;
  if (key === 's' || key === 'S') saveCanvas('instruction_' + (which5 + 1) + '_' + seed5, 'png');
  remake5();
  return false;
}

// やってみよう
// 1. 1〜6 の指示を声に出して読み、自分なら紙にどう描くか考えてから、プログラムの絵を見よう
// 2. 指示 1 の「20 本」を「上の辺の左半分から下の辺の右半分へ」に変えてみよう（k === 0 の行）
// 3. 自分の指示を 7 番目として TEXTS に足し、interpret に k === 6 の場合を書こう
// 4. 友だちに指示だけを渡して紙に描いてもらい、プログラムの絵とくらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s = 500, h1 = [], h2 = [], h3 = [];
  for (let k = 0; k < 6; k++) { h1.push(hashPolys(interpret(k, 4, s))); h2.push(hashPolys(interpret(k, 4, s))); h3.push(hashPolys(interpret(k, 5, s))); }
  check('6 つの指示とも、同じ種なら同じ絵（指紋が同じ）、種を変えると違う絵', h1.every((v, i) => v === h2[i] && v !== h3[i]));
  let a = interpret(0, 4, s);
  check('指示 1：線は 20 本で、どれも上の辺（y = 0）から下の辺（y = ' + s + '）へ', a.length === 20 && a.every((p) => p[0][1] === 0 && p[1][1] === s && p[0][0] >= 0 && p[0][0] <= s));
  let b = interpret(1, 4, s);
  check('指示 2：中心から 24 本、どの線の先も枠の中', b.length === 24 && b.every((p) => p[0][0] === s / 2 && p[1][0] >= -1e-9 && p[1][0] <= s + 1e-9 && p[1][1] >= -1e-9 && p[1][1] <= s + 1e-9));
  let ok3 = true, n3 = 0;
  for (let sd = 1; sd <= 5; sd++) {
    let cs = interpret(2, sd, s).map((p) => { let x = 0, y = 0; for (let j = 0; j < 64; j++) { x += p[j][0]; y += p[j][1]; } return [x / 64, y / 64, Math.hypot(p[0][0] - x / 64, p[0][1] - y / 64)]; });
    n3 += cs.length; if (cs.length !== 30) ok3 = false;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (Math.hypot(cs[i][0] - cs[j][0], cs[i][1] - cs[j][1]) < cs[i][2] + cs[j][2]) ok3 = false;
  }
  check('指示 3：5 つの種で、円はどれもちょうど 30 個、どの 2 つも重ならない（中心の距離 ≥ 半径の和）', ok3 && n3 === 150);
  check('指示 5：8 点のすべての組 = 8·7/2 = 28 本', interpret(4, 4, s).length === 28);
  let f = interpret(5, 4, s), okq = f.length === 40, dirs = new Set();
  for (let p of f) { let qx = p[0][0] + p[1][0] < s ? 0 : 1, qy = p[0][1] + p[1][1] < s ? 0 : 1; for (let q of p) if (q[0] < qx * s / 2 - 1e-9 || q[0] > (qx + 1) * s / 2 + 1e-9 || q[1] < qy * s / 2 - 1e-9 || q[1] > (qy + 1) * s / 2 + 1e-9) okq = false; dirs.add(qx + 2 * qy + ':' + Math.round((Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]) * 180) / Math.PI + 360) % 180); }
  check('指示 6：平行線は 4 区画 × 10 本 = 40 本、どれも自分の区画の中、区画ごとに向きが 1 つで 4 つとも違う', okq && dirs.size === 4 && new Set([...dirs].map((d) => d.split(':')[1])).size === 4);
  reportSelfTest();
}

// ==================================================
// ここから下は「ペンと方眼紙の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（方眼紙とペン：うすいクリーム色の紙、紺に近い黒のインク、プロッタの赤と青緑）
const BG = [246, 243, 234];              // 紙の色
const INK = [30, 36, 58];                // インク（紺に近い黒）
const RED = [206, 58, 46], TEAL = [14, 122, 126], OCHRE = [190, 132, 20], PLUM = [118, 70, 140], SKYB = [52, 110, 190];
const DIMC = [98, 104, 120], PANEL = [252, 250, 244], LINEC = [178, 188, 202], GRIDC = [218, 228, 238];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function memo(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let paperBuf = null;
function paperBoard() {                 // 紙にうすい方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.pixelDensity(1); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...GRIDC, x % 100 === 0 ? 255 : 120); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...GRIDC, y % 100 === 0 ? 255 : 120); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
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
// ---- 絵の「指紋」：折れ線の座標を 1e-6 に丸めた整数から作る 32 ビットのハッシュ（同じ種 → 同じ指紋）
function hashMix(h, v) { return Math.imul(h ^ (v | 0), 16777619) >>> 0; }
function hashPolys(ps) {
  let h = 2166136261;
  for (let p of ps) {
    h = hashMix(h, p.length);
    for (let q of p) for (let c = 0; c < 2; c++) { let v = Math.round(q[c] * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); }
  }
  return h >>> 0;
}
function hashNums(a) { let h = 2166136261; for (let x of a) { let v = Math.round(x * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); } return h >>> 0; }
function hex8(h) { return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
// ---- 折れ線の道具：折れ線 = 点 [x, y] の配列。絵 = 折れ線の配列（ペンを下ろして、動かして、上げる）
function polyLen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
function polysLen(ps) { let s = 0; for (let p of ps) s += polyLen(p); return s; }
function strokePolys(ps, gb) {           // 折れ線をまとめて描く（色と太さは先に stroke / strokeWeight で。gb を渡すとその画用紙に）
  let ctx = gb ? gb.drawingContext : drawingContext; ctx.beginPath();
  for (let p of ps) { if (p.length < 2) continue; ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); }
  ctx.stroke();
}
function chaikin(p, it) {                // 角を丸める（チャイキン法）：各辺を 1/4 と 3/4 で切る。両端の点はそのまま
  for (let k = 0; k < it; k++) {
    if (p.length < 3) return p;
    let q = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) {
      let a = p[i], b = p[i + 1];
      q.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    q.push(p[p.length - 1]); p = q;
  }
  return p;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
