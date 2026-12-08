// ============================================
// 11 巻き貝の成長（3D）─ 貝は、入り口（殻口）に少しずつ殻を足して育つ。足すたびに、管の断面の円が少し回って、少し大きくなる。
// 中心からの距離 r = a·e^(bθ)（対数らせん）：1 回りで W = e^(2πb) 倍。管の太さも r に比例するので、どこを切っても同じ形の拡大になる（自己相似）。
// 下へずらす量 T を足すと、平らな巻き（アンモナイト風）から、とがった巻き貝の形へ（植物の葉の並び＝葉序はシリーズ 33 の 07 へ）
// ドラッグ 回す / ↑↓ 1 回りで広がる割合 W / ← → 下へずらす量 T / 1 2 3 管の太さ / スペース 最初から育てる / G 全部育てる / A 自動回転 / S 保存
// ============================================

const TURNS = 4;                          // ★ 何回り育てるか
const RPT = 48, SEG = 20;                 // ★ 1 回りの輪の数、輪 1 つの点の数
const WS = [1.6, 2, 2.8, 4];              // ★ 1 回りで大きくなる割合 W の候補
const TS = [0, 0.5, 1, 1.8];              // ★ 下へずらす量 T（中心からの距離 r に対する割合）の候補
const KS = [0.25, 0.38, 0.5];             // ★ 管の太さ k（r に対する割合）の候補
const CHUNK = 8;                          // 輪 8 つぶんずつ、形（ジオメトリ）にまとめて作る（軽くするため）
let wI = 1, tI = 2, kI = 1, age11 = 0, spin11 = true, rotY11 = 0.6, rotX11 = -0.5, geoms11 = [], hud11 = null, hudKey11 = '';

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  hud11 = createGraphics(width, height); hud11.pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); hud11 = createGraphics(width, height); hud11.pixelDensity(1); hudKey11 = ''; }
function params11() { let W = WS[wI]; return { b: Math.log(W) / (2 * Math.PI), W, T: TS[tI], k: KS[kI], rings: TURNS * RPT + 1 }; }
function ringOf(i, P) {                   // i 番目の輪：中心と、断面の円の点 SEG + 1 個（最後は最初と同じ点）
  let th = (2 * Math.PI * i) / RPT, r = Math.exp(P.b * th), rho = P.k * r;
  let ux = Math.cos(th), uz = Math.sin(th), c = [r * ux, P.T * r, r * uz], pts = [];
  for (let j = 0; j <= SEG; j++) { let f = (2 * Math.PI * j) / SEG; pts.push([c[0] + rho * Math.cos(f) * ux, c[1] - rho * Math.sin(f), c[2] + rho * Math.cos(f) * uz]); }
  return { c, r, rho, pts };
}
function ringCol(i, j) {                  // 色：成長線（6 輪ごとに濃い）と、らせんのすじ
  let band = i % 6 === 0 ? 0.55 : 0, stripe = 0.5 + 0.5 * Math.cos((2 * Math.PI * j * 3) / SEG + i * 0.05);
  return mixCol(mixCol([246, 232, 210], CORAL, 0.25 + 0.45 * stripe), INK, band);
}
function stripBetween(P, i, sc) {         // 輪 i と輪 i+1 のあいだの管の面（三角形の帯）
  let A = ringOf(i, P), B = ringOf(i + 1, P);
  beginShape(TRIANGLE_STRIP);
  for (let j = 0; j <= SEG; j++) {
    fill(...ringCol(i, j)); vertex(A.pts[j][0] * sc, A.pts[j][1] * sc, A.pts[j][2] * sc);
    fill(...ringCol(i + 1, j)); vertex(B.pts[j][0] * sc, B.pts[j][1] * sc, B.pts[j][2] * sc);
  }
  endShape();
}
function scaleOf(P) { let rEnd = Math.exp(P.b * 2 * Math.PI * TURNS); return (Math.min(width, height) * 0.42) / (rEnd * (1 + P.k)); }
function rebuildAll() { for (let g of geoms11) if (g) freeGeometry(g); geoms11 = []; }

function draw() {
  background(...BG);
  let P = params11(), sc = scaleOf(P), maxRing = P.rings - 1;
  age11 = Math.min(maxRing, age11 + 0.4);                     // ★ 育つ速さ（1 コマに足す輪の数）
  if (spin11) rotY11 += 0.006;
  ambientLight(150); directionalLight(255, 250, 240, 0.4, 0.6, -0.7); directionalLight(90, 80, 70, -0.5, -0.3, 0.5);
  push(); translate(0, -P.T * Math.exp(P.b * 2 * Math.PI * TURNS) * sc * 0.45, 0); rotateX(rotX11); rotateY(rotY11); noStroke();
  let done = Math.floor(age11), nChunk = Math.floor(done / CHUNK);
  for (let c = 0; c < nChunk; c++) {      // できあがった区間は、まとめた形を使い回す
    if (!geoms11[c]) geoms11[c] = buildGeometry(() => { noStroke(); for (let i = c * CHUNK; i < (c + 1) * CHUNK; i++) stripBetween(P, i, sc); });
    model(geoms11[c]);
  }
  for (let i = nChunk * CHUNK; i < done; i++) stripBetween(P, i, sc);   // 育っている途中の区間は、そのまま描く
  pop();
  drawHud11(P, done);
}
function drawHud11(P, done) {
  let key11 = [wI, tI, kI, Math.floor(done / 4), width].join('/');
  if (key11 !== hudKey11) {               // 文字は、変わったときだけ描き直す
    hudKey11 = key11; let h = hud11; h.clear(); h.textWrap(CHAR);
    h.noStroke(); h.fill(...INK); h.textSize(22); h.textAlign(LEFT, BASELINE); h.text('巻き貝の成長：断面の円を、回しながら少しずつ大きくして積み重ねる（対数らせん）', 30, 38);
    h.fill(...DIMC); h.textSize(14); h.text('ドラッグ 回す　↑↓ 広がる割合 W　← → 下へずらす量 T　1 2 3 管の太さ　スペース 最初から育てる　G 全部育てる　A 自動回転　S 保存', 30, 62, width - 60);
    let y = 100, ln = (s, c, z) => { h.fill(...(c || INK)); h.textSize(z || 15); h.text(s, 30, y); y += 24; };
    ln('r = a·e^(bθ)　1 回りで W = e^(2πb) = ' + P.W + ' 倍　（b = ' + fmtN(P.b, 4) + '）', CORAL, 16);
    ln('下へずらす量 T = ' + P.T + ' × r　　管の太さ = ' + P.k + ' × r');
    ln('育った輪 ' + done + ' / ' + (P.rings - 1) + '（' + fmtN(done / RPT, 1) + ' 回り）', DIMC, 14);
    ln('となりの巻きと離れている条件（T = 0）：k < (W−1)/(W+1) = ' + fmtN((P.W - 1) / (P.W + 1), 3) + (P.k < (P.W - 1) / (P.W + 1) ? '　→ 離れている' : '　→ 重なる（T で下へずらすと離れる）'), DIMC, 14);
    h.fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); h.textSize(14); h.text(selfTestLine(), width - 170, height - 14);
  }
  drawingContext.clear(drawingContext.DEPTH_BUFFER_BIT);
  push(); resetMatrix(); noLights(); noStroke(); image(hud11, -width / 2, -height / 2, width, height); pop();
}
function mouseDragged() { rotY11 += (mouseX - pmouseX) * 0.01; rotX11 = clampv(rotX11 + (mouseY - pmouseY) * 0.01, -1.4, 1.4); }
function keyPressed() {
  let old = [wI, tI, kI].join();
  if (key === UP_ARROW) wI = Math.min(WS.length - 1, wI + 1);
  if (key === DOWN_ARROW) wI = Math.max(0, wI - 1);
  if (key === RIGHT_ARROW) tI = Math.min(TS.length - 1, tI + 1);
  if (key === LEFT_ARROW) tI = Math.max(0, tI - 1);
  if (key === '1' || key === '2' || key === '3') kI = +key - 1;
  if (old !== [wI, tI, kI].join()) rebuildAll();
  if (key === ' ') age11 = 0;
  if (key === 'g' || key === 'G') age11 = TURNS * RPT;
  if (key === 'a' || key === 'A') spin11 = !spin11;
  if (key === 's' || key === 'S') saveCanvas('shell', 'png');
  return false;
}

// やってみよう
// 1. T = 0 で W を変えよう。k < (W−1)/(W+1) が成り立たないと、となりの巻きが重なる
// 2. T を大きくすると、平らな巻きがとがった塔の形になる。W も小さくすると？
// 3. ringCol を書きかえて、成長線（6 輪ごと）の間隔や、すじの本数を変えよう
// 4. 断面を円ではなく、楕円や角のある形にすると（ringOf の cos と sin）？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okR = true, okS = true, okD = true;
  for (let w of WS) for (let t of TS) {
    let P = { b: Math.log(w) / (2 * Math.PI), W: w, T: t, k: 0.38 };
    for (let i of [0, 17, 60, 100]) {
      let A = ringOf(i, P), B = ringOf(i + RPT, P);
      if (!near(B.r / A.r, w, 1e-9)) okR = false;                        // 1 回り後の距離 / 今の距離 = W
      for (let j = 0; j <= SEG; j++) {
        for (let d = 0; d < 3; d++) if (!near(B.pts[j][d], w * A.pts[j][d], 1e-9 * w * (1 + Math.abs(A.pts[j][d])))) okS = false;   // 1 回り後の輪 = 今の輪を W 倍
        if (!near(Math.hypot(A.pts[j][0] - A.c[0], A.pts[j][1] - A.c[1], A.pts[j][2] - A.c[2]), A.rho, 1e-9 * (1 + A.rho))) okD = false;
      }
    }
  }
  check('1 回り（輪 ' + RPT + ' 個）後の中心からの距離 = W 倍（閉じた式 e^(2πb) と一致）', okR);
  check('自己相似：1 回り後の輪のすべての点 = 今の輪の点を W 倍した点', okS);
  check('断面の点はどれも、輪の中心から管の太さ k·r の距離にある', okD);
  let P0 = { b: Math.log(2) / (2 * Math.PI), W: 2, T: 0, k: 0.3 }, A = ringOf(30, P0), r0 = ringOf(31, P0), A2 = ringOf(30, { ...P0, k: 0.3 });
  check('となりの輪とのつながり：輪 i と i+1 の中心の距離 > 0、同じ設定なら同じ点', Math.hypot(A.c[0] - r0.c[0], A.c[2] - r0.c[2]) > 0 && A.pts.every((p, j) => p.every((v, d) => v === A2.pts[j][d])));
  let okSep = true, nSep = 0, nOver = 0;   // 重ならない条件 k < (W−1)/(W+1)（T = 0）を、点の位置から数値でくらべる
  for (let w of [1.6, 2, 2.8, 4]) for (let k of [0.2, 0.3, 0.45, 0.6]) {
    let P = { b: Math.log(w) / (2 * Math.PI), W: w, T: 0, k }, inn = ringOf(RPT + 5, P), out = ringOf(2 * RPT + 5, P);
    let inMax = Math.max(...inn.pts.map((p) => Math.hypot(p[0], p[2]))), outMin = Math.min(...out.pts.map((p) => Math.hypot(p[0], p[2])));
    let formula = k < (w - 1) / (w + 1), numeric = inMax < outMin;
    if (formula !== numeric) okSep = false; if (numeric) nSep++; else nOver++;
  }
  check('重ならない条件 k < (W−1)/(W+1) が、内側の巻きの外のふちと外側の巻きの内のふちの位置の比較と一致（16 通り、両方の場合をふくむ）', okSep && nSep > 0 && nOver > 0);
  reportSelfTest();
}

// ==================================================
// ここから下は「育てる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本箱：あたたかいクリーム色の台紙に、こげ茶の文字。サンゴ色（明るめ）と葉の緑（暗め）で明るさを変える）
const BG = [244, 238, 224];              // 台紙（クリーム色）
const INK = [62, 44, 32];                // 文字（こげ茶）
const CORAL = [222, 104, 80], LEAF = [58, 122, 68], OCHRE = [196, 146, 58], SLATE = [78, 110, 140], PLUM = [140, 84, 120];
const DIMC = [128, 108, 90], PANEL = [250, 246, 236], LINEC = [204, 190, 168], GRIDC = [235, 227, 210];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function paperBoard() {                 // クリーム色の台紙にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 32) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 32) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hashInts(h, v) { return Math.imul((h ^ (v | 0)) >>> 0, 16777619) >>> 0; }   // 整数を 1 つずつ混ぜるハッシュ（FNV 風）
function hashStart() { return 2166136261; }
function q6(v) { return Math.round(v * 1e6); }   // 小数は 1e-6 に丸めてからハッシュに入れる
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ形が育つ）。r = { s } を 1 つずつ持てば、いくつ育てても混ざらない
function makeRng(s) { return { s: (s >>> 0) || 1 }; }
function rndOf(r) {                    // 0〜1 の一様乱数（mulberry32）
  r.s = (r.s + 0x6d2b79f5) >>> 0;
  let t = r.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndIntOf(r, n) { return Math.min(n - 1, Math.floor(rndOf(r) * n)); }
function rndRangeOf(r, a, b) { return a + (b - a) * rndOf(r); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
