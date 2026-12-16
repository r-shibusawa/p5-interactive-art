// ============================================
// 12 正三角形の温度 ─ 1 辺 1 の正三角形の 3 頂点で N 値のラベルを共有する値段を τ × log N と書き、τ を「温度」と呼ぶ。
// 約束：3 辺のワイヤーはどれも値段 log N（長さ 1）。値段は写像で上がらず、テンソル積で足し算になるとする。すると…
// 【古典】下から：n × n の行列の積 ⟨n,n,n⟩ は 3 辺のワイヤー（n 値）の積で、値段 3·log n。これが R 回の掛け算でできるなら
//          共有ラベル D(R) から写像で作れるので 3·log n ≤ τ·log R。シュトラッセンの 7 回（1969）から τ ≥ 3·log 2 / log 7 ≈ 1.0686。
// 【古典】上から：シュトラッセンの退化の定理により ⟨h,h,h⟩ から大きさ ⌈3h²/4⌉ の共有ラベルが（極限で）作れるので
//          τ·log⌈3h²/4⌉ ≤ 3·log h。h → ∞ で τ ≤ 3/2。
//          だから τ は直径 1 ではありえず、区間 [1.0686, 1.5] の中。
// 【主張】OpenAI のプレプリント（2026 年 11 月）によれば、τ はちょうど 3/2 = 周の半分に決まる（許される範囲のいちばん上）。
// ↑↓ 上界に使う h　← → 下界に使うアルゴリズム　クリック 候補をえらぶ　S 画像を保存
// ============================================

const ALGOS12 = [                        // ★ 下界に使う「n × n の行列の積を R 回の掛け算で」
  { name: '定義どおり（2 × 2 を 8 回）', n: 2, r: 8 },
  { name: 'シュトラッセン（1969、2 × 2 を 7 回）', n: 2, r: 7 },
  { name: '指数 ω < 2.3714（2024）の極限', omega: 2.3714 },
];
const CANDS12 = [                        // 温度の「候補」
  { name: '直径', v: 1 }, { name: '周の半分', v: 1.5 }, { name: 'シュタイナー木の長さ', v: Math.sqrt(3) }, { name: '2 辺の和', v: 2 },
];
let hSize12 = 4, algo12 = 1, pick12 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function lowerFrom12(a) { return a.omega ? 3 / a.omega : (3 * Math.log(a.n)) / Math.log(a.r); }   // τ ≥ 3·log n / log R（極限では 3/ω）
function upperFrom12(h) { return (3 * Math.log(h)) / Math.log(Math.ceil((3 * h * h) / 4)); }       // τ ≤ 3·log h / log⌈3h²/4⌉
const AXIS12 = { lo: 0.85, hi: 2.15 };
function axisX12(v) { return 70 + ((clampv(v, AXIS12.lo, AXIS12.hi) - AXIS12.lo) / (AXIS12.hi - AXIS12.lo)) * (width - 140); }

function draw() {
  draftBg();
  hudTitle('正三角形の温度 τ：古典的な事実で 1.0686 ≤ τ ≤ 3/2', '↑↓ 上界に使う行列の大きさ h　← → 下界に使うアルゴリズム　クリック 温度の候補をえらぶ　S 画像を保存');
  let lo = lowerFrom12(ALGOS12[algo12]), up = upperFrom12(hSize12), best = lowerFrom12(ALGOS12[1]), ay = 300;
  // ---- 数直線
  panelBox(30, 110, width - 60, 290);
  noStroke(); fill(BADC[0], BADC[1], BADC[2], 40); rect(axisX12(AXIS12.lo), ay - 46, axisX12(lo) - axisX12(AXIS12.lo), 92); rect(axisX12(up), ay - 46, axisX12(AXIS12.hi) - axisX12(up), 92);
  fill(OKC[0], OKC[1], OKC[2], 50); rect(axisX12(lo), ay - 46, axisX12(up) - axisX12(lo), 92);
  stroke(...INK); strokeWeight(2); line(axisX12(AXIS12.lo), ay, axisX12(AXIS12.hi), ay);
  for (let v = 0.9; v < 2.11; v += 0.1) { stroke(...INK); strokeWeight(1); line(axisX12(v), ay - 5, axisX12(v), ay + 5); if (Math.abs(v * 2 - Math.round(v * 2)) < 1e-6) note(fmtN(v, 1), axisX12(v) - 10, ay + 24, DIMC, 13); }
  stroke(...BADC); strokeWeight(3); line(axisX12(lo), ay - 46, axisX12(lo), ay + 46); line(axisX12(up), ay - 46, axisX12(up), ay + 46);
  note('下界 ' + fmtN(lo, 4), axisX12(lo) - 40, ay + 66, BADC, 14); note('上界 ' + fmtN(up, 4) + '（h = ' + hSize12 + '）', axisX12(up) - 30, ay + 66, BADC, 14);
  stroke(...CYAN); strokeWeight(1.5); dashOn(); line(axisX12(1.5), ay + 30, axisX12(1.5), ay + 76); dashOff(); note('h → ∞ の上界 3/2', axisX12(1.5) - 56, ay + 92, CYAN, 13);
  for (let i = 0; i < CANDS12.length; i++) {
    let c = CANDS12[i], x = axisX12(c.v), okNow = c.v >= lo - 1e-12 && c.v <= up + 1e-12, okLim = c.v >= best - 1e-12 && c.v <= 1.5 + 1e-12;
    stroke(...INK); strokeWeight(i === pick12 ? 3 : 1.5); fill(...(okLim ? OKC : okNow ? AMBER : BADC)); circle(x, ay, i === pick12 ? 22 : 16);
    noStroke(); fill(...INK); textSize(i === pick12 ? 15 : 13); textAlign(CENTER, BASELINE); text(c.name, x, ay - 100 + (i % 2) * 22); text(fmtN(c.v, 4), x, ay - 20 - 0 * i);
    stroke(...LINEC); strokeWeight(1); line(x, ay - 96 + (i % 2) * 22, x, ay - 36);
  }
  note('赤い帯 = ありえない範囲　緑の帯 = いま使っている 2 つの事実で残る範囲　　丸：緑 = 極限でも残る　オレンジ = いまの h では残るが h を上げると消える　赤 = 消える', 44, 132, DIMC, 13);
  // ---- 下：説明（左）と h ごとの上界（右）
  let c = CANDS12[pick12], colW = (width - 90) / 2;
  penAt(40, 420, colW - 20);
  pen('【古典】下界：' + ALGOS12[algo12].name, CYAN, 15);
  pen(ALGOS12[algo12].omega ? 'ω より大きい指数なら n^ω 回くらいでできる → τ ≥ 3/ω = ' + fmtN(lo, 4) : '⟨' + ALGOS12[algo12].n + ',' + ALGOS12[algo12].n + ',' + ALGOS12[algo12].n + '⟩ の値段 3·log ' + ALGOS12[algo12].n + ' ≤ τ·log ' + ALGOS12[algo12].r + '　→　τ ≥ ' + fmtN(lo, 4), INK, 14);
  pen('【古典】上界：⟨h,h,h⟩ から大きさ ⌈3h²/4⌉ = ' + Math.ceil((3 * hSize12 * hSize12) / 4) + ' の共有ラベル（シュトラッセンの退化の定理）', CYAN, 15);
  pen('τ·log ' + Math.ceil((3 * hSize12 * hSize12) / 4) + ' ≤ 3·log ' + hSize12 + '　→　τ ≤ ' + fmtN(up, 4), INK, 14);
  penGap();
  pen('候補「' + c.name + '」= ' + fmtN(c.v, 4) + '：' + (c.v < best - 1e-12 ? '7 回の掛け算の下界 ' + fmtN(best, 4) + ' より小さい → ありえない' : c.v > 1.5 + 1e-12 ? 'h を大きくした上界（→ 3/2）より大きい → ありえない' : '2 つの古典的な事実と矛盾しない'), c.v >= best - 1e-12 && c.v <= 1.5 + 1e-12 ? OKC : BADC, 16);
  pen('【主張】プレプリントによれば、ワイヤーが長さになる値段のつけ方では τ = 3/2（周の半分）に決まる。許される範囲のいちばん上の値。');
  let g = { x: 40 + colW + 50, y: 440, w: colW - 90, h: height - 440 - 110, x0: 1, x1: 7, y0: 1.4, y1: 1.95 };   // 横軸は log₂ h
  plotAxes(g, 'h（2 の何乗）', '上界 3·log h / log⌈3h²/4⌉', [1, 2, 3, 4, 5, 6, 7], [1.5, 1.7, 1.9]);
  stroke(...CYAN); strokeWeight(1.5); dashOn(); line(g.x, gY(g, 1.5), g.x + g.w, gY(g, 1.5)); dashOff();
  let pts = []; for (let h = 2; h <= 128; h++) pts.push([gX(g, Math.log2(h)), gY(g, upperFrom12(h))]);
  stroke(...BADC); strokeWeight(2); polyline(pts); noStroke(); fill(...BADC); circle(gX(g, Math.log2(hSize12)), gY(g, up), 10);
  drawSelfTest();
}
function mousePressed() { for (let i = 0; i < CANDS12.length; i++) if (Math.abs(mouseX - axisX12(CANDS12[i].v)) < 22 && mouseY > 170 && mouseY < 330) pick12 = i; }
function keyPressed() {
  if (key === UP_ARROW) hSize12 = Math.min(128, hSize12 * 2);
  if (key === DOWN_ARROW) hSize12 = Math.max(2, hSize12 / 2);
  if (key === RIGHT_ARROW) algo12 = (algo12 + 1) % ALGOS12.length;
  if (key === LEFT_ARROW) algo12 = (algo12 + ALGOS12.length - 1) % ALGOS12.length;
  if (key === 's' || key === 'S') saveCanvas('temperature_bounds', 'png');
  return false;
}

// やってみよう
// 1. ← → で「定義どおり（8 回）」にする。下界はちょうど 1 = 直径。7 回のアルゴリズムがあるから、直径はありえなくなる
// 2. ↑ で h を大きくすると上界は 3/2 に近づく。「シュタイナー木の長さ √3」が消えるのは h がいくつのとき？
// 3. もし 2 × 2 の行列の積が 6 回でできたら、下界はいくつ？（3·log 2 / log 6。実際には 7 回が最小と知られている）
// 4. ★ ALGOS12 に { name: '3 × 3 を 23 回', n: 3, r: 23 } を足してみよう（知られているアルゴリズム）。7 回の下界とどちらが強い？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let st = lowerFrom12(ALGOS12[1]);
  check('7 回の掛け算からの下界 3·log 2 / log 7 は 1.0686…（誤差 1e-4）で、1 より大きく 3/2 より小さい', Math.abs(st - 1.0686) < 1e-4 && st > 1 && st < 1.5);
  check('定義どおりの 8 回からの下界は 3·log 2 / log 8 = 1（直径と同じ）', near(lowerFrom12(ALGOS12[0]), 1, 1e-12));
  let above = true, dec = true, prev = Infinity;
  for (let h = 2; h <= 4096; h++) { let u = upperFrom12(h); if (!(u > 1.5)) above = false; if (u > prev + 1e-12) dec = false; prev = u; }
  check('上界 3·log h / log⌈3h²/4⌉ は h = 2〜4096 でいつも 3/2 より大きく、h とともに下がる', above && dec);
  check('上界は 3/2 に近づく：h = 10⁶ で 1.52 未満、h = 2 では 3·log 2 / log 3 ≈ 1.893', upperFrom12(1e6) < 1.52 && near(upperFrom12(2), (3 * LN2) / Math.log(3), 1e-12));
  check('下界はどれも上界の極限 3/2 以下（3 つのアルゴリズム）。ω < 2.3714 からは 3/ω ≈ 1.265', ALGOS12.every((a) => lowerFrom12(a) <= 1.5) && Math.abs(lowerFrom12(ALGOS12[2]) - 1.2651) < 1e-4);
  check('候補：直径 1 は下界より小さく、√3 と 2 は 3/2 より大きく、周の半分 3/2 だけが区間 [下界, 3/2] に入る', CANDS12.filter((c) => c.v >= st && c.v <= 1.5).length === 1 && CANDS12[0].v < st && CANDS12[2].v > 1.5 && near(CANDS12[1].v, halfPerim([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0.5, y: Math.sqrt(3) / 2 }]), 1e-12));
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
