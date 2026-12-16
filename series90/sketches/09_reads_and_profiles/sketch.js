// ============================================
// 09 分けて持った情報を読む ─ 値 x を 2 つの「分け前」の和 x = u_1 + u_2 に分け、u_1 を線分 K_1（原点 O から a まで）、
// u_2 を線分 K_2（O から b まで）の上で持つとする。
// 【古典】線分 K = [O, a] の支持関数は h_K(P) = max(0, a·P)。極グラフでは O と a を直径の両端とする円。
//          2 つの小さいほう f = min(h_K1, h_K2) を全方向で積分すると（dμ = 角度の半分）、
//          ∫ f dμ = W(K_1) + W(K_2) − W(K_1 ∪ K_2) = (|a| + |b| − |a − b|) / 2。直角で長さ 1 なら 1 − 1/√2、反対向きなら 0。
// 【読み】Eto の解説による読み方では、この f を「読み（read）のプロファイル」と呼び、∫ f dμ × log|G| が
//          「分けて持った 2 つが、和について運んでいる情報」を測る（08 の差と同じ数）。再計算した例。
// ドラッグ a, b を動かす　↑↓ 値の数 |G|　1 直角　2 反対向き　3 同じ向き　S 画像を保存
// ============================================

const NDIR9 = 720;                       // ★ 積分に使う方向の数
let endA9 = { x: 1, y: 0 }, endB9 = { x: 0, y: 1 }, groupN9 = 2, grab9 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function segSupport9(a, th) { return Math.max(0, a.x * Math.cos(th) + a.y * Math.sin(th)); }   // 線分 [O, a] の支持関数
function profile9(a, b, th) { return Math.min(segSupport9(a, th), segSupport9(b, th)); }      // 読みのプロファイル f
function readIntegral9(a, b, n) { let s = 0; for (let k = 0; k < n; k++) s += profile9(a, b, (2 * Math.PI * (k + 0.5)) / n); return (s * Math.PI) / n; }   // ∫ f dμ = (1/2)·∫ f dθ
function readClosed9(a, b) { return (Math.hypot(a.x, a.y) + Math.hypot(b.x, b.y) - Math.hypot(a.x - b.x, a.y - b.y)) / 2; }

function draw() {
  draftBg();
  hudTitle('分けて持った情報を読む：プロファイル f = min(h_K1, h_K2)', 'ドラッグ a, b を動かす　↑↓ 値の数 |G|　1 直角　2 反対向き　3 同じ向き　S 画像を保存');
  stageSet(30, 96, width * 0.56, height - 140, Math.min(width * 0.56, height - 140) / 3.4);
  stageFrame(); stageClip();
  let org = { x: 0, y: 0 }, c1 = [], c2 = [], lens = [];
  for (let k = 0; k <= NDIR9; k++) { let th = (2 * Math.PI * k) / NDIR9, cs = Math.cos(th), sn = Math.sin(th), h1 = segSupport9(endA9, th), h2 = segSupport9(endB9, th), f = Math.min(h1, h2);
    c1.push([w2sx(h1 * cs), w2sy(h1 * sn)]); c2.push([w2sx(h2 * cs), w2sy(h2 * sn)]); lens.push([w2sx(f * cs), w2sy(f * sn)]); }
  noStroke(); fill(VIOLET[0], VIOLET[1], VIOLET[2], 90); beginShape(); for (let p of lens) vertex(p[0], p[1]); endShape(CLOSE);   // f の極グラフ（2 つの円の重なり）
  stroke(...AMBER); strokeWeight(1.5); dashOn(5, 4); polyline(c1); stroke(...CYAN); polyline(c2); dashOff();
  drawWire(org, endA9, AMBER, 5); drawWire(org, endB9, CYAN, 5);
  drawSite(org, PANEL, 'O', 14); drawSite(endA9, AMBER, 'a（K_1 の端）', 18); drawSite(endB9, CYAN, 'b（K_2 の端）', 18);
  stageUnclip();
  // ---- 右：方向のグラフと数
  let px = stg.x + stg.w + 24, pw = width - px - 30, g = { x: px + 34, y: 140, w: pw - 44, h: 170, x0: 0, x1: 360, y0: 0, y1: 2 };
  plotAxes(g, '方向 θ（度）', '支持関数', [0, 90, 180, 270, 360], [0, 1, 2]);
  let a1 = [], a2 = [];
  for (let k = 0; k <= 360; k++) { let th = (k * Math.PI) / 180, f = profile9(endA9, endB9, th); a1.push([gX(g, k), gY(g, segSupport9(endA9, th))]); a2.push([gX(g, k), gY(g, segSupport9(endB9, th))]);
    if (f > 0) { stroke(VIOLET[0], VIOLET[1], VIOLET[2], 120); strokeWeight(1.2); line(gX(g, k), gY(g, 0), gX(g, k), gY(g, f)); } }
  stroke(...AMBER); strokeWeight(2); polyline(a1); stroke(...CYAN); polyline(a2);
  let num = readIntegral9(endA9, endB9, NDIR9), cl = readClosed9(endA9, endB9);
  let w1 = halfPerim([org, endA9]), w2 = halfPerim([org, endB9]), w12 = halfPerim([org, endA9, endB9]);
  penAt(px, g.y + g.h + 50, pw);
  pen('オレンジ：h_K1（線分 K_1 = O–a が分け前 u_1 を持つ）　青緑：h_K2（K_2 = O–b が u_2 を持つ）　紫の塗り：小さいほう f', DIMC, 13);
  pen('【古典】∫ f dμ（' + NDIR9 + ' 方向の和）= ' + fmtN(num, 4));
  pen('W(K_1) + W(K_2) − W(K_1 ∪ K_2)', INK, 14);
  pen('= ' + fmtN(w1, 3) + ' + ' + fmtN(w2, 3) + ' − ' + fmtN(w12, 3) + ' = ' + fmtN(w1 + w2 - w12, 4), INK, 17);
  pen('(|a| + |b| − |a − b|) / 2 = ' + fmtN(cl, 4), DIMC, 13);
  penGap();
  pen('【読み】Eto の解説による読み方：|G| = ' + groupN9 + ' のとき、分け前が和について運ぶ情報');
  pen('∫ f dμ × log|G| = ' + fmtN(cl * Math.log(groupN9), 4), VIOLET, 22);
  pen('2 つの線分が同じ方向に「のびている」分だけが数えられる。反対向きなら、どの方向でも片方が 0 なので、読める分は 0。', DIMC, 13);
  drawSelfTest();
}
function mousePressed() { grab9 = grabPoint([endA9, endB9], mouseX, mouseY, 24); }
function mouseDragged() { if (grab9 >= 0) movePoint(grab9 === 0 ? endA9 : endB9, mouseX, mouseY); }
function mouseReleased() { grab9 = -1; }
function keyPressed() {
  if (key === UP_ARROW) groupN9 = Math.min(64, groupN9 + 1);
  if (key === DOWN_ARROW) groupN9 = Math.max(2, groupN9 - 1);
  if (key === '1') { endA9 = { x: 1, y: 0 }; endB9 = { x: 0, y: 1 }; }
  if (key === '2') { endA9 = { x: 1, y: 0 }; endB9 = { x: -1, y: 0 }; }
  if (key === '3') { endA9 = { x: 1, y: 0 }; endB9 = { x: 0.6, y: 0 }; }
  if (key === 's' || key === 'S') saveCanvas('reads_and_profiles', 'png');
  return false;
}

// やってみよう
// 1. 1 を押して直角にする。∫ f dμ は 1 − 1/√2 ≈ 0.2929 になっている？（08 の差と同じ数）
// 2. 2 を押して反対向きにする。紫の塗りが消える。b を少し回すと、どこから塗りが出てくる？
// 3. 3 を押して同じ向きにする。∫ f dμ は短いほうの長さになる。なぜ？
// 4. a と b の長さを変えずに角度だけ変えて、∫ f dμ がいちばん大きい角度・小さい角度をさがそう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = { x: 1, y: 0 }, b = { x: 0, y: 1 }, org = { x: 0, y: 0 };
  check('直角で長さ 1：∫ f dμ = 1 − 1/√2（4096 方向の和で誤差 1e-6 未満、閉じた式で誤差 1e-12）', Math.abs(readIntegral9(a, b, 4096) - (1 - Math.SQRT1_2)) < 1e-6 && near(readClosed9(a, b), 1 - Math.SQRT1_2, 1e-12));
  check('反対向き：∫ f dμ = 0（和でも閉じた式でも）', readIntegral9(a, { x: -1, y: 0 }, 4096) < 1e-12 && readClosed9(a, { x: -1.3, y: 0 }) === 0);
  let worst = 0, worstW = 0, sym = true, small = true;
  for (let s = 1; s <= 20; s++) {
    let p = randomPts(2, 900 + s, 1.5), num = readIntegral9(p[0], p[1], 4096), cl = readClosed9(p[0], p[1]);
    worst = Math.max(worst, Math.abs(num - cl));
    worstW = Math.max(worstW, Math.abs(cl - (halfPerim([org, p[0]]) + halfPerim([org, p[1]]) - halfPerim([org, p[0], p[1]]))));
    if (!near(readClosed9(p[1], p[0]), cl, 1e-12)) sym = false;
    if (cl > Math.min(Math.hypot(p[0].x, p[0].y), Math.hypot(p[1].x, p[1].y)) + 1e-12 || cl < -1e-12) small = false;
  }
  check('∫ min(h_K1, h_K2) dμ = (|a| + |b| − |a − b|)/2（種つきの 20 通り、4096 方向、誤差 1e-6 未満）', worst < 1e-6);
  check('= W(K_1) + W(K_2) − W(K_1 ∪ K_2)（凸包の周の半分で計算、20 通り、誤差 1e-12 未満）', worstW < 1e-12);
  check('a と b を入れかえても同じ。値は 0 以上で、短いほうの線分の長さ以下（20 通り）', sym && small);
  check('同じ向き（長さ 1 と 0.6）なら短いほうの長さ 0.6', near(readClosed9(a, { x: 0.6, y: 0 }), 0.6, 1e-12));
  check('08 との一致：(独立の値段 − z = w の値段) = ∫ f dμ × log 2（a = (1,0), b = (0,1)）', near((2 - (1 + Math.SQRT1_2)) * LN2, readClosed9(a, b) * LN2, 1e-12));
  reportSelfTest();
}

// ==================================================
// ここから下は「置かれたテンソルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（製図の紙：うすい青灰の地、木炭色の文字、琥珀色と深い青緑）
const BGC = [231, 237, 242];             // 背景（製図の紙）
const INK = [40, 46, 54];                // 文字（木炭色）
const AMBER = [204, 126, 8], CYAN = [10, 108, 138], VIOLET = [112, 84, 150];
const OKC = [30, 130, 90], BADC = [196, 52, 40], DIMC = [100, 110, 122], PANEL = [247, 250, 252], LINEC = [190, 202, 213], GRIDC = [217, 226, 233];
const LN2 = Math.log(2);
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 3 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {              // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); textAlign(LEFT, TOP); text(sub, 30, 50, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function draftBg() {                     // 製図の紙：40 ピクセルごとのうすい方眼
  background(...BGC); stroke(...GRIDC); strokeWeight(1);
  for (let x = 0; x < width; x += 40) line(x, 0, x, height);
  for (let y = 0; y < height; y += 40) line(0, y, width, y);
}
function tierCol(s) { return s.indexOf('【主張】') >= 0 ? AMBER : s.indexOf('【読み】') >= 0 ? VIOLET : s.indexOf('【古典】') >= 0 ? CYAN : INK; }
let penX = 0, penY = 0, penW = 380;      // 右の欄に上から順に書くペン（長い文は 1 文字ずつ折り返す）
function penAt(x, y, w) { penX = x; penY = y; penW = w || 380; }
function pen(s, col, sz) {               // 色を省くと、【古典】【主張】【読み】の札に合わせた色
  sz = sz || 14; textSize(sz); textWrap(CHAR); noStroke(); fill(...(col || tierCol(s))); textAlign(LEFT, TOP); textLeading(sz * 1.45);
  text(s, penX, penY, penW);
  let n = 0; for (let part of s.split('\n')) n += Math.max(1, Math.ceil(textWidth(part) / (penW - sz * 0.6)));
  penY += n * sz * 1.45 + 7;
}
function penGap(h) { penY += h === undefined ? 8 : h; }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function dashOn(a, b) { drawingContext.setLineDash([a || 6, b || 5]); }
function dashOff() { drawingContext.setLineDash([]); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ図をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                         // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                       // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function randomPts(n, seed, r) {         // 種から n 個の点（半径 r の正方形の中）
  rngPush(seed); let out = []; for (let i = 0; i < n; i++) out.push({ x: rndRange(-r, r), y: rndRange(-r, r) }); rngPop(); return out;
}
// ---- 平面の幾何の道具：凸包、周の半分 W(S)、支持関数、コピーの値段
function crossZ(o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }   // 正なら o→a→b は左回り
function hullOf(pts) {                   // 凸包（単調連鎖法）。左回りの頂点の列。1 点なら 1 個、一直線なら両端の 2 個
  let p = pts.map((q) => ({ x: q.x, y: q.y })).sort((a, b) => a.x - b.x || a.y - b.y);
  p = p.filter((q, i) => i === 0 || q.x !== p[i - 1].x || q.y !== p[i - 1].y);
  if (p.length < 3) return p;
  let lo = [], up = [];
  for (let q of p) { while (lo.length >= 2 && crossZ(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { let q = p[i]; while (up.length >= 2 && crossZ(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  lo.pop(); up.pop();
  return lo.concat(up);
}
function halfPerim(pts) {                // W(S) = 凸包の周の半分。線分ならその長さ（周 = 往復）、1 点なら 0
  let h = hullOf(pts); if (h.length < 2) return 0;
  if (h.length === 2) return Math.hypot(h[1].x - h[0].x, h[1].y - h[0].y);
  let s = 0; for (let i = 0; i < h.length; i++) { let a = h[i], b = h[(i + 1) % h.length]; s += Math.hypot(b.x - a.x, b.y - a.y); }
  return s / 2;
}
function supportFn(pts, th) {            // 支持関数 h_S(θ) = 方向 θ にいちばん進んだ点の「進み具合」（内積の最大）
  let c = Math.cos(th), s = Math.sin(th), m = -Infinity;
  for (let q of pts) { let v = q.x * c + q.y * s; if (v > m) m = v; }
  return m;
}
function widthByIntegral(pts, n) {       // W(S) = (1/2)·∫ h_S(θ) dθ（0〜2π）を n 個の方向の和で
  let s = 0; for (let k = 0; k < n; k++) s += supportFn(pts, (2 * Math.PI * (k + 0.5)) / n);
  return (s * Math.PI) / n;
}
function copyCostW(pts, q) { return halfPerim(pts.concat([q])) - halfPerim(pts); }   // W(S ∪ {x}) − W(S)
function copyByIntegral(pts, q, n) {     // 同じものを (1/2)·∫ (x·P − h_S(P))₊ dθ で（はみ出した分だけを足す）
  let s = 0;
  for (let k = 0; k < n; k++) { let th = (2 * Math.PI * (k + 0.5)) / n, e = q.x * Math.cos(th) + q.y * Math.sin(th) - supportFn(pts, th); if (e > 0) s += e; }
  return (s * Math.PI) / n;
}
function softMaxW(hs, w) {               // やわらかい最大：w·log Σ exp(h_j / w)。w = 0 ならふつうの最大
  let m = Math.max(...hs); if (!(w > 0)) return m;
  let s = 0; for (let h of hs) s += Math.exp((h - m) / w);   // 最大を引いてから計算（あふれないように）
  return m + w * Math.log(s);
}
function gaussWidthMC(pts, n, seed) {    // W(S) = √(2π)·E[max ⟨g, x⟩] を乱数 n 個で。戻り値：平均と標準誤差
  rngPush(seed); let s = 0, s2 = 0, k = Math.sqrt(2 * Math.PI);
  for (let i = 0; i < n; i++) { let gx = randn(), gy = randn(), m = -Infinity; for (let q of pts) { let v = gx * q.x + gy * q.y; if (v > m) m = v; } m *= k; s += m; s2 += m * m; }
  rngPop(); let mean = s / n;
  return { mean, se: Math.sqrt(Math.max(0, s2 / n - mean * mean) / n) };
}
// ---- 舞台：世界の座標（y は上向き）と画面の座標の変換、点をつかむ道具
let stg = { x: 30, y: 100, w: 780, h: 640, sc: 150, cx: 0, cy: 0 };
function stageSet(x, y, w, h, sc, cx, cy) { stg = { x, y, w, h, sc, cx: cx || 0, cy: cy || 0 }; }
function w2sx(x) { return stg.x + stg.w / 2 + (x - stg.cx) * stg.sc; }
function w2sy(y) { return stg.y + stg.h / 2 - (y - stg.cy) * stg.sc; }
function s2wx(px) { return (px - stg.x - stg.w / 2) / stg.sc + stg.cx; }
function s2wy(py) { return -(py - stg.y - stg.h / 2) / stg.sc + stg.cy; }
function inStage(px, py) { return px >= stg.x && px <= stg.x + stg.w && py >= stg.y && py <= stg.y + stg.h; }
function stageFrame(unitNote) {          // 枠と、長さ 1 のものさし
  panelBox(stg.x, stg.y, stg.w, stg.h);
  let x0 = stg.x + 16, y0 = stg.y + stg.h - 16;
  stroke(...DIMC); strokeWeight(2); line(x0, y0, x0 + stg.sc, y0); line(x0, y0 - 5, x0, y0 + 5); line(x0 + stg.sc, y0 - 5, x0 + stg.sc, y0 + 5);
  note(unitNote || '長さ 1', x0 + stg.sc + 8, y0 + 4, DIMC, 12);
}
function stageClip() { push(); drawingContext.beginPath(); drawingContext.rect(stg.x, stg.y, stg.w, stg.h); drawingContext.clip(); }   // 舞台の外には描かない
function stageUnclip() { pop(); }
function grabPoint(list, mx, my, r) {    // マウスにいちばん近い点の番号（r ピクセル以内。なければ −1）
  let bi = -1, bd = (r || 18) * (r || 18);
  for (let i = 0; i < list.length; i++) { let dx = w2sx(list[i].x) - mx, dy = w2sy(list[i].y) - my, d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
  return bi;
}
function movePoint(p, mx, my) {          // 点をマウスの位置へ（舞台の外には出さない）
  p.x = s2wx(clampv(mx, stg.x + 12, stg.x + stg.w - 12)); p.y = s2wy(clampv(my, stg.y + 12, stg.y + stg.h - 12));
}
function drawSite(p, col, lbl, r) {      // 点（足を置く場所）
  stroke(...INK); strokeWeight(1.5); fill(...(col || PANEL)); circle(w2sx(p.x), w2sy(p.y), r || 16);
  if (lbl) { noStroke(); fill(...INK); textSize(14); textAlign(LEFT, BASELINE); text(lbl, w2sx(p.x) + 11, w2sy(p.y) - 9); }
}
function drawHullShape(pts, col, a) {    // 凸包をうすく塗り、ふちを破線で
  let h = hullOf(pts); if (h.length < 2) return;
  if (h.length >= 3) { noStroke(); fill(col[0], col[1], col[2], a === undefined ? 40 : a); beginShape(); for (let q of h) vertex(w2sx(q.x), w2sy(q.y)); endShape(CLOSE); }
  stroke(...col); strokeWeight(2); dashOn(7, 5);
  for (let i = 0; i < (h.length === 2 ? 1 : h.length); i++) { let u = h[i], v = h[(i + 1) % h.length]; line(w2sx(u.x), w2sy(u.y), w2sx(v.x), w2sy(v.y)); }
  dashOff();
}
function drawWire(a, b, col, wt) { stroke(...col); strokeWeight(wt || 4); line(w2sx(a.x), w2sy(a.y), w2sx(b.x), w2sy(b.y)); }
function ptDist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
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
function polyline(pts) {                 // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
