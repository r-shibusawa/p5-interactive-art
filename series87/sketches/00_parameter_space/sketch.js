// ============================================
// 00 パラメータの空間 ─ 作品は「パラメータの空間」の 1 点。2 つの数（周波数の比 r と位相 φ）で決まる
// 振り子の模様（ハーモノグラフのしくみ：x = e^(−δt)·sin(r·t + φ)、y = e^(−δt)·sin(t)）を、左に 12 × 10 のサムネイルで並べる。
// マウスをのせた場所の作品を右に大きく描く。どこに「良い作品」があるかを、目で探してみよう
// マウス 空間を動く / クリック 気に入った点に印 / ↑↓ 減衰 δ / T ランダムな点へ跳ぶ / C 印を消す / S 保存
// ============================================

const COLS0 = 12, ROWS0 = 10;            // ★ サムネイルの数（横 × 縦）
const R_LO = 1, R_HI = 4;                // ★ 周波数の比 r の範囲（横軸）
const PH_LO = 0, PH_HI = Math.PI;        // ★ 位相 φ の範囲（縦軸）
const TMAX0 = 2 * Math.PI * 14, NPT0 = 1600;   // ★ 描く時間の長さと点の数
const GX0 = 40, GY0 = 120, CS0 = 50;     // サムネイルの左上と 1 マスの大きさ
let dec0 = 0.012, curR = 2.5, curPh = 1.2, favs0 = [], thumbBuf = null, thumbNext = 0, jumpSeed = 1;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  thumbBuf = makeBuf(COLS0 * CS0, ROWS0 * CS0); thumbNext = 0;
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function harmoPt(r, ph, dec, t) { let e = Math.exp(-dec * t); return [e * Math.sin(r * t + ph), e * Math.sin(t)]; }   // 作品をつくる式
function cellParam(i, j) { return [R_LO + (R_HI - R_LO) * (i + 0.5) / COLS0, PH_LO + (PH_HI - PH_LO) * (j + 0.5) / ROWS0]; }   // マスの真ん中のパラメータ
function paramAtPx(mx, my) { return [R_LO + (R_HI - R_LO) * (mx - GX0) / (COLS0 * CS0), PH_LO + (PH_HI - PH_LO) * (my - GY0) / (ROWS0 * CS0)]; }
function pxOfParam(r, ph) { return [GX0 + (r - R_LO) / (R_HI - R_LO) * COLS0 * CS0, GY0 + (ph - PH_LO) / (PH_HI - PH_LO) * ROWS0 * CS0]; }
function cellOfParam(r, ph) { return [clampv(Math.floor((r - R_LO) / (R_HI - R_LO) * COLS0), 0, COLS0 - 1), clampv(Math.floor((ph - PH_LO) / (PH_HI - PH_LO) * ROWS0), 0, ROWS0 - 1)]; }
function drawHarmo(g, r, ph, cx, cy, rad, n, col, sw) {   // g は画面か画像バッファ
  g.noFill(); g.stroke(...col); g.strokeWeight(sw); g.beginShape();
  for (let k = 0; k <= n; k++) { let p = harmoPt(r, ph, dec0, TMAX0 * k / n); g.vertex(cx + rad * p[0], cy + rad * p[1]); }
  g.endShape();
}

function draw() {
  greenBoard();
  hudTitle('パラメータの空間：作品は 2 つの数 (r, φ) で決まる 1 点', 'マウス 空間を動く　クリック 気に入った点に印　↑↓ 減衰 δ　T ランダムな点へ跳ぶ　C 印を消す　S 保存');
  for (let k = 0; k < 6 && thumbNext < COLS0 * ROWS0; k++, thumbNext++) {   // サムネイルを 1 コマに 6 枚ずつ描く
    let i = thumbNext % COLS0, j = Math.floor(thumbNext / COLS0), p = cellParam(i, j), g = thumbBuf;
    g.noStroke(); g.fill(...PANEL); g.rect(i * CS0, j * CS0, CS0, CS0);
    drawHarmo(g, p[0], p[1], i * CS0 + CS0 / 2, j * CS0 + CS0 / 2, CS0 * 0.42, 500, [...MINT, 200], 0.8);
  }
  image(thumbBuf, GX0, GY0);
  stroke(...LINEC); strokeWeight(1); noFill(); rect(GX0, GY0, COLS0 * CS0, ROWS0 * CS0);
  let inGrid = mouseX >= GX0 && mouseX < GX0 + COLS0 * CS0 && mouseY >= GY0 && mouseY < GY0 + ROWS0 * CS0;
  if (inGrid) { let p = paramAtPx(mouseX, mouseY); curR = p[0]; curPh = p[1]; }
  for (let f of favs0) { let q = pxOfParam(f[0], f[1]); noStroke(); fill(...ORC); circle(q[0], q[1], 9); }
  let q = pxOfParam(curR, curPh); stroke(...SUN); strokeWeight(2); line(q[0] - 9, q[1], q[0] + 9, q[1]); line(q[0], q[1] - 9, q[0], q[1] + 9);
  noStroke(); fill(...DIMC); textSize(13); textAlign(CENTER, TOP);
  for (let r = R_LO; r <= R_HI; r++) text('r = ' + r, pxOfParam(r, 0)[0], GY0 + ROWS0 * CS0 + 6);
  textAlign(LEFT, BASELINE); fill(...INK); textSize(14);
  text('→ 周波数の比 r（' + R_LO + '〜' + R_HI + '）', GX0, GY0 + ROWS0 * CS0 + 42);
  text('↓ 位相 φ（0〜π）', GX0 + 330, GY0 + ROWS0 * CS0 + 42);
  note('r が整数に近いと形が閉じて、ととのった模様。半端な r では線が重なりあう', GX0, GY0 + ROWS0 * CS0 + 70, DIMC, 13);
  note('サムネイルはマスの真ん中の 1 点だけ。マスとマスの間にも、無限に作品がある', GX0, GY0 + ROWS0 * CS0 + 92, DIMC, 13);
  // ---- 右：大きく
  let bx = 680, by = 110, bs = 560;
  noStroke(); fill(...PANEL); rect(bx, by, bs, bs, 8);
  drawHarmo(window, curR, curPh, bx + bs / 2, by + bs / 2, bs * 0.44, NPT0, [...SUN, 190], 1.3);
  note('r = ' + fmtN(curR, 3) + '　φ = ' + fmtN(curPh, 3) + '　δ = ' + fmtN(dec0, 3), bx, by + bs + 26, INK, 16);
  note('印 ' + favs0.length + ' 個。印の多いところが「あなたの好みの地域」', bx, by + bs + 50, ORC, 14);
  note('次のスケッチからは、この空間を「選ぶ」「評価する」で探していく', bx, by + bs + 72, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  if (mouseX >= GX0 && mouseX < GX0 + COLS0 * CS0 && mouseY >= GY0 && mouseY < GY0 + ROWS0 * CS0) favs0.push([curR, curPh]);
}
function keyPressed() {
  if (key === UP_ARROW || key === DOWN_ARROW) { dec0 = clampv(dec0 + (key === UP_ARROW ? 0.004 : -0.004), 0, 0.06); thumbNext = 0; }
  if (key === 't' || key === 'T') { rngPush(jumpSeed++); curR = rndRange(R_LO, R_HI); curPh = rndRange(PH_LO, PH_HI); rngPop(); }
  if (key === 'c' || key === 'C') favs0 = [];
  if (key === 's' || key === 'S') saveCanvas('parameter_space', 'png');
  return false;
}

// やってみよう
// 1. 印をたくさんつけてから、印が集まる場所をながめよう。r が整数のあたり？それとも半端なところ？
// 2. ↑↓ で減衰 δ を 0 にすると、線はどうなる？（いつまでも同じ道を回る）
// 3. ★ R_HI を 8 にして、空間を広げよう。サムネイルの数はそのままだと、見落とす作品は増える？
// 4. パラメータが 3 つ、10 個になったら、この「並べて見る」方法はどうなる？（→ 次の「選んで進化」へ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let p = harmoPt(2, Math.PI / 2, 0, Math.PI / 4);
  check('式の手計算：r = 2, φ = π/2, δ = 0, t = π/4 → (sin π, sin π/4) = (0, 0.7071)', near(p[0], 0, 1e-12) && near(p[1], Math.SQRT1_2, 1e-12));
  let a = harmoPt(3, 0.7, 0, 0), b = harmoPt(3, 0.7, 0, 2 * Math.PI);
  check('r が整数で減衰 0 なら、t = 0 と t = 2π で同じ点（線が閉じる）', near(a[0], b[0], 1e-9) && near(a[1], b[1], 1e-9));
  let c = harmoPt(2.5, 0.7, 0, 0), d = harmoPt(2.5, 0.7, 0, 2 * Math.PI);
  check('r = 2.5 では 2π で閉じない（4π で閉じる）', Math.abs(c[0] - d[0]) > 0.1 && near(c[0], harmoPt(2.5, 0.7, 0, 4 * Math.PI)[0], 1e-9));
  let okc = 0;
  for (let j = 0; j < ROWS0; j++) for (let i = 0; i < COLS0; i++) { let q = cellParam(i, j), e = cellOfParam(q[0], q[1]), px = pxOfParam(q[0], q[1]), back = paramAtPx(px[0], px[1]); if (e[0] === i && e[1] === j && near(back[0], q[0], 1e-9) && near(back[1], q[1], 1e-9)) okc++; }
  check('120 マスすべてで「マス → パラメータ → 画面の位置 → パラメータ → マス」が元にもどる（' + okc + ' / 120）', okc === COLS0 * ROWS0);
  let pts = (r, ph) => { let o = []; for (let k = 0; k < 300; k++) o.push(...harmoPt(r, ph, 0.012, TMAX0 * k / 300)); return o; };
  check('同じパラメータ → 同じ作品（点の指紋が一致）、ちがうパラメータ → ちがう指紋', hashQ(pts(2.5, 1.2)) === hashQ(pts(2.5, 1.2)) && hashQ(pts(2.5, 1.2)) !== hashQ(pts(2.51, 1.2)));
  reportSelfTest();
}

// ==================================================
// ここから下は「進化の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（温室：深い緑の地、ミントの白い文字、蘭の紫とひまわりの黄色）
const BG = [14, 26, 20];                 // 背景（深い緑）
const INK = [232, 246, 236];             // 文字（ミントがかった白）
const ORC = [214, 130, 232], SUN = [255, 204, 64], MINT = [120, 220, 170], CORAL = [255, 120, 100], SKY = [120, 186, 250];
const DIMC = [146, 176, 158], PANEL = [22, 40, 31], LINEC = [52, 84, 66], GRIDC = [20, 36, 28];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function greenBoard() {                 // 深い緑の地にうすい点（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.noStroke(); boardBuf.fill(...GRIDC);
    for (let x = 20; x < width; x += 40) for (let y = 20; y < height; y += 40) boardBuf.circle(x, y, 3);
  }
  image(boardBuf, 0, 0);
}
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 3); rect(x - 2, y - 2, w + 4, h + 4, 6); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ作品をもう一度つくれる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 数の列の「指紋」：1e-6 に丸めた整数で FNV-1a ハッシュ（同じ遺伝子なら同じ指紋）
function hashQ(arr) {
  let h = 2166136261 >>> 0;
  let feed = (v) => {
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (let u of v) feed(u); h = Math.imul(h ^ 59, 16777619) >>> 0; return; }
    if (typeof v === 'string') { for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619) >>> 0; return; }
    let q = Math.round(v * 1e6);
    for (let k = 0; k < 4; k++) { h = Math.imul(h ^ (((q % 256) + 256) % 256), 16777619) >>> 0; q = Math.floor(q / 256); }
  };
  feed(arr); return ('0000000' + h.toString(16)).slice(-8);
}
// ---- 色の道具：t（0〜1）→ やわらかい色（コサインの配色）、HSV → RGB（どちらも 0〜1）
function cosPal(t, ph) { let a = 2 * Math.PI * (0.75 * t + ph); return [0.52 + 0.43 * Math.cos(a), 0.52 + 0.43 * Math.cos(a - 1.0), 0.52 + 0.43 * Math.cos(a - 2.0)]; }   // 位相を少しずつずらした 3 本の波
function hsv2rgb(h, s, v) {
  h = ((h % 1) + 1) % 1; let i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
}
function putRGB(g, rgb, w, h) {         // 0〜1 の RGB 配列（w×h×3）→ 画像バッファ g（w×h）
  g.loadPixels(); let px = g.pixels;
  for (let i = 0; i < w * h; i++) { px[4 * i] = 255 * clampv(rgb[3 * i], 0, 1); px[4 * i + 1] = 255 * clampv(rgb[3 * i + 1], 0, 1); px[4 * i + 2] = 255 * clampv(rgb[3 * i + 2], 0, 1); px[4 * i + 3] = 255; }
  g.updatePixels();
}
function makeBuf(w, h) { let g = createGraphics(w, h); g.pixelDensity(1); return g; }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-6, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
