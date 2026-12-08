// ============================================
// 00 同じ規則・違う種 ─ 作者がつくるのは「絵」ではなく「絵を生む手順」。
// 規則：左の辺から 16 本の線を出し、4 px ずつ右へ進む。1 歩ごとに向きを「乱数 × 強さ」だけ変え、少しずつ水平に戻す。
// 9 枚はどれも同じ規則で、ちがうのは乱数の種だけ。同じ種なら、何度描いても、どこに置いても同じ絵になる
// （乱数で絵を描くいちばん基本の話はシリーズ 1 の 05 へ）
// N 種を 9 つ進める / B 種を 9 つ戻す / 1〜5 規則の強さ / クリック その 1 枚を右に大きく / S 画像を保存
// ============================================

const STRENGTHS = [0, 0.15, 0.35, 0.8, 1.6]; // ★ 規則の強さ（1 歩で向きを変える量の大きさ）
const NLINE = 16, STEP_PX = 4, PULL = 0.96; // ★ 線の本数、1 歩の長さ、水平に戻す強さ（1 に近いほど戻らない）
const PW = 236, PH = 180, GAP = 18, PX0 = 40, PY0 = 120;   // 9 枚の大きさと並べる位置
let baseSeed = 1, strIdx = 2, pick0 = 4, buf0 = null, hashes0 = [], polys0 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  remake0();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- 規則（ここが「作品」）：種と強さから、折れ線の配列をつくる。座標は 1 枚の中（0〜w, 0〜h）
function ruleDrawing(s, strength, w, h) {
  seedRng(s);
  let out = [];
  for (let k = 0; k < NLINE; k++) {
    let x = 0, y = ((k + 0.5) / NLINE) * h, a = 0, pts = [[x, y]];
    while (x < w) {
      a = clampv((a + strength * (rnd() - 0.5)) * PULL, -1.3, 1.3);   // 向きを少し変えて、少し水平に戻す（真上・真下・後ろへは向かない）
      x = Math.min(w, x + STEP_PX * Math.cos(a));
      y = clampv(y + STEP_PX * Math.sin(a), 2, h - 2);       // 枠からははみ出さない
      pts.push([x, y]);
      if (pts.length > 4000) break;                          // 念のため（後ろ向きに進みつづけないように）
    }
    out.push(pts);
  }
  return out;
}
function remake0() {
  polys0 = []; hashes0 = [];
  for (let i = 0; i < 9; i++) { let p = ruleDrawing(baseSeed + i, STRENGTHS[strIdx], PW, PH); polys0.push(p); hashes0.push(hashPolys(p)); }
  if (buf0) buf0.remove();                 // 古い画用紙は片づける
  buf0 = createGraphics(3 * PW + 2 * GAP, 3 * PH + 2 * GAP); buf0.pixelDensity(1); buf0.clear();
  for (let i = 0; i < 9; i++) {
    let ox = (i % 3) * (PW + GAP), oy = Math.floor(i / 3) * (PH + GAP);
    buf0.noStroke(); buf0.fill(...PANEL); buf0.rect(ox, oy, PW, PH);
    buf0.push(); buf0.translate(ox, oy); buf0.stroke(...INK); buf0.strokeWeight(1.3); buf0.noFill(); strokePolys(polys0[i], buf0); buf0.pop();
  }
}

function draw() {
  paperBoard();
  hudTitle('同じ規則・違う種：9 枚とも同じ規則。ちがうのは乱数の種だけ', 'N 種を 9 つ進める　B 種を 9 つ戻す　1〜5 規則の強さ　クリック その 1 枚を右に大きく　S 画像を保存');
  image(buf0, PX0, PY0);
  for (let i = 0; i < 9; i++) {
    let ox = PX0 + (i % 3) * (PW + GAP), oy = PY0 + Math.floor(i / 3) * (PH + GAP);
    noFill(); stroke(...(i === pick0 ? RED : LINEC)); strokeWeight(i === pick0 ? 3 : 1); rect(ox, oy, PW, PH);
    memo('種 ' + (baseSeed + i) + '　指紋 ' + hex8(hashes0[i]), ox + 4, oy + PH + 14, i === pick0 ? RED : DIMC, 12);
  }
  // ---- 右：選んだ 1 枚を大きく、規則の文
  let rx = 830, ry = 120, sc = 1.75;
  panelBox(rx, ry, PW * sc, PH * sc);
  push(); translate(rx, ry); scale(sc); stroke(...INK); strokeWeight(1.3 / sc); noFill(); strokePolys(polys0[pick0]); pop();
  memo('種 ' + (baseSeed + pick0) + ' を大きく（同じ折れ線を 1.75 倍）', rx, ry + PH * sc + 22, RED, 15);
  let tx = rx, ty = ry + PH * sc + 60;
  memo('規則（どの 1 枚も同じ）', tx, ty, INK, 17);
  let rl = ['1. 左の辺から ' + NLINE + ' 本、同じ間をあけて出発する', '2. 1 歩 ' + STEP_PX + ' px ずつ右へ進む', '3. 1 歩ごとに、向きを「乱数 × 強さ」だけ変える', '4. 向きを少しずつ水平に戻す（× ' + PULL + '、±75° まで）', '5. 右の辺に着いたら、その線は終わり'];
  rl.forEach((s, i) => memo(s, tx, ty + 26 + i * 22, INK, 14));
  memo('強さ ' + (strIdx + 1) + ' / 5 = ' + STRENGTHS[strIdx] + (strIdx === 0 ? '（乱数が効かない → 9 枚とも同じ）' : ''), tx, ty + 148, TEAL, 15);
  memo('指紋 = 座標を 1e-6 に丸めた整数のハッシュ。同じ種なら同じ指紋', tx, ty + 174, DIMC, 13);
  memo('N のあと B で戻ると、9 枚とも前とまったく同じ絵と指紋にもどる', tx, ty + 194, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  for (let i = 0; i < 9; i++) {
    let ox = PX0 + (i % 3) * (PW + GAP), oy = PY0 + Math.floor(i / 3) * (PH + GAP);
    if (mouseX >= ox && mouseX < ox + PW && mouseY >= oy && mouseY < oy + PH) pick0 = i;
  }
}
function keyPressed() {
  if (key === 'n' || key === 'N') { baseSeed += 9; remake0(); }
  if ((key === 'b' || key === 'B') && baseSeed > 9) { baseSeed -= 9; remake0(); }
  if (key >= '1' && key <= '5') { strIdx = +key - 1; remake0(); }
  if (key === 's' || key === 'S') saveCanvas('rule_and_chance_' + baseSeed, 'png');
  return false;
}

// やってみよう
// 1. N を何回か押して、B で戻ろう。同じ種の絵と指紋は、毎回まったく同じ
// 2. 強さを 1 にすると 9 枚が同じになる。2 → 5 と上げていくと、どこから「同じ規則の仲間」に見えなくなる？
// 3. PULL を 1 にする（水平に戻さない）と、絵の印象はどう変わる？
// 4. 規則の 3 を「上下どちらかに 90° 曲がる」に書きかえて、自分の規則をつくろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = ruleDrawing(7, 1.6, PW, PH), b = ruleDrawing(7, 1.6, PW, PH), c = ruleDrawing(8, 1.6, PW, PH);
  check('同じ種（7）で 2 回描くと、指紋（座標を 1e-6 に丸めた整数のハッシュ）が同じ', hashPolys(a) === hashPolys(b) && a.length === NLINE);
  check('種を 7 → 8 に変えると指紋が変わる', hashPolys(a) !== hashPolys(c));
  let flat = ruleDrawing(3, 0, PW, PH), flatOk = flat.length === NLINE;
  flat.forEach((p, k) => { if (p.length < 10 || p[p.length - 1][0] < PW - 1e-9) flatOk = false; for (let q of p) if (Math.abs(q[1] - ((k + 0.5) / NLINE) * PH) > 1e-12) flatOk = false; });
  check('強さ 0 なら乱数が効かず、どの線もまっすぐ水平で右の辺まで届く', flatOk);
  let cnt = 0, inside = true;
  for (let s = 1; s <= 9; s++) for (let st of STRENGTHS) for (let p of ruleDrawing(s, st, PW, PH)) for (let q of p) { cnt++; if (!(q[0] >= 0 && q[0] <= PW && q[1] >= 0 && q[1] <= PH)) inside = false; }
  check('9 個の種 × 5 つの強さで、すべての点（' + cnt + ' 個）が枠の中', inside && cnt > 9 * 5 * NLINE * 50);
  let reach = true; for (let s = 1; s <= 9; s++) for (let p of ruleDrawing(s, 1.6, PW, PH)) if (p[p.length - 1][0] < PW - 1e-9) reach = false;
  check('いちばん強くしても、どの線も右の辺に着いて終わる', reach);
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
