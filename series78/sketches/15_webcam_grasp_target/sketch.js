// ============================================
// 15 カメラで見た物をつかむ 📷 ─ カメラの画像を 80 × 60 に小さくし、明るさのしきい値（大津の方法で自動）で物の部分を取り出す
// いちばん大きなかたまり（つながった画素）→ そのふちの点の凸包 → 凸包のふちの 2 点の組を、2 本指のつかみの候補として点数づけ：
// 点数 = 摩擦円錐の余裕（08 の条件：結ぶ線と法線の角が小さいほど良い）+ 物の重心に近いほど良い。指が開く幅をこえる組は使えない
// C カメラ ⇔ 手で描く / I 明るい物 ⇔ 暗い物 / ドラッグ（手で描くとき）形を描く / ↑↓ 摩擦係数 μ / ← → 指が開く幅 / S 画面を保存
// カメラが使えないときは、マウスで描いた形（はじめは用意した形）で動く
// ============================================

const IW = 80, IH = 60, NSAMP = 48;       // ★ 小さくした画像の大きさ、凸包のふちを分ける点の数
let cap15 = null, useCam15 = true, bright = true, mu15 = 0.4, openW = 40, drawn = [], drawing = false, view = null, res15 = null, frameN = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camOpen();
  view = createImage(IW, IH);
  drawn = defaultShape();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function defaultShape() { let P = []; for (let i = 0; i < 40; i++) { let a = (2 * Math.PI * i) / 40, r = 18 + 6 * Math.cos(2 * a); P.push([40 + r * Math.cos(a) * 1.2, 30 + r * Math.sin(a) * 0.8]); } return P; }   // はじめの形（ぼうし形）
function grabGray() {                     // カメラ → 80 × 60 の明るさ（0〜1）
  if (!cap15 || !(cap15.width > 0) || !(cap15.height > 0)) return null;
  cap15.loadPixels(); let n = cap15.pixels ? cap15.pixels.length / 4 : 0; if (n < IW * IH) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap15.width) / cap15.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return null;
  let g = new Float64Array(IW * IH);
  for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) { let q = (Math.min(H - 1, Math.floor(((y + 0.5) * H) / IH)) * W + Math.min(W - 1, Math.floor(((x + 0.5) * W) / IW))) * 4; g[y * IW + x] = (cap15.pixels[q] + cap15.pixels[q + 1] + cap15.pixels[q + 2]) / 765; }
  return g;
}
function drawnGray(P) {                   // 描いた形 → 明るさ（形の中 = 0.9、外 = 0.2）
  let g = new Float64Array(IW * IH).fill(0.2);
  if (P.length < 3) return g;
  for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) {
    let cnt = 0, qx = x + 0.5, qy = y + 0.5;
    for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length]; if ((a[1] > qy) !== (b[1] > qy) && qx < a[0] + ((qy - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) cnt++; }
    if (cnt % 2) g[y * IW + x] = 0.9;
  }
  return g;
}
function otsu(g) {                        // ★ 大津の方法：2 つに分けたときの「組の間のばらつき」が最大になるしきい値
  let hist = new Array(64).fill(0); for (let v of g) hist[clampv(Math.floor(v * 64), 0, 63)]++;
  let tot = g.length, sumAll = 0; for (let i = 0; i < 64; i++) sumAll += i * hist[i];
  let wB = 0, sB = 0, best = 0, bt = 32;
  for (let t = 0; t < 64; t++) { wB += hist[t]; if (!wB || wB === tot) continue; sB += t * hist[t]; let mB = sB / wB, mF = (sumAll - sB) / (tot - wB), v = wB * (tot - wB) * (mB - mF) * (mB - mF); if (v > best) { best = v; bt = t; } }
  return (bt + 1) / 64;
}
function largestBlob(mask) {              // つながった画素（上下左右）のかたまりのうち、いちばん大きいもの
  let lab = new Int32Array(IW * IH).fill(-1), best = [], stack = [];
  for (let s = 0; s < IW * IH; s++) {
    if (!mask[s] || lab[s] >= 0) continue;
    let comp = []; stack.push(s); lab[s] = s;
    while (stack.length) { let p = stack.pop(), x = p % IW, y = (p - x) / IW; comp.push(p); for (let [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let nx = x + dx, ny = y + dy, q = ny * IW + nx; if (nx >= 0 && ny >= 0 && nx < IW && ny < IH && mask[q] && lab[q] < 0) { lab[q] = s; stack.push(q); } } }
    if (comp.length > best.length) best = comp;
  }
  return best;
}
function analyze(g, wantBright, mu, wmax) {   // 画像 → かたまり → 凸包 → つかみの候補（点数の高い順）
  let th = otsu(g), mask = new Uint8Array(IW * IH); for (let i = 0; i < g.length; i++) mask[i] = (wantBright ? g[i] > th : g[i] <= th) ? 1 : 0;
  let blob = largestBlob(mask), out = { th, mask, blob, hull: [], cands: [], cx: 0, cy: 0 };
  if (blob.length < 12) return out;
  let pts = []; for (let p of blob) { let x = p % IW, y = (p - x) / IW; out.cx += x + 0.5; out.cy += y + 0.5; pts.push([x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]); }
  out.cx /= blob.length; out.cy /= blob.length; out.hull = convexHull(pts);
  if (out.hull.length < 3) return out;
  let S = []; for (let k = 0; k < NSAMP; k++) S.push(polyPoint(out.hull, (k + 0.5) / NSAMP));
  for (let i = 0; i < NSAMP; i++) for (let j = i + 1; j < NSAMP; j++) {
    let a = S[i], b = S[j], w = Math.hypot(b.x - a.x, b.y - a.y); if (w > wmax || w < 2) continue;
    let ang = pairAngles(a, b), lim = Math.atan(mu); if (ang >= lim) continue;
    let mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, off = Math.hypot(mx - out.cx, my - out.cy) / 20;
    out.cands.push({ a, b, w, ang, score: (lim - ang) / lim - 0.5 * off });
  }
  out.cands.sort((p, q) => q.score - p.score || p.w - q.w);
  return out;
}

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(160, 120); cap15.hide(); } catch (e) { cap15 = null; } }
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camSync(on) {                  // 使う・使わないが変わったときだけ、開くか止める
  if (on === camNow) return;
  camNow = on; if (on) camOpen(); else if (cap15) camHalt(cap15.elt);
}

function draw() {
  camSync(useCam15);
  gymFloor();
  hudTitle('カメラで見た物をつかむ：形を取り出し、2 本指のつかみ位置の候補に点数をつける', 'C カメラ ⇔ 手で描く　I 明るい物 ⇔ 暗い物　ドラッグ 形を描く（手で描くとき）　↑↓ 摩擦係数 μ　← → 指が開く幅　S 画面を保存');
  let camG = useCam15 ? grabGray() : null, g = camG || drawnGray(drawn);
  if (++frameN % 3 === 0 || !res15) res15 = analyze(g, camG ? bright : true, mu15, openW);
  let sc = 9, ix = 40, iy = 110;
  view.loadPixels(); for (let p = 0; p < IW * IH; p++) { let v = g[p] * 255, m = res15.mask[p]; view.pixels[p * 4] = m ? 120 + v * 0.5 : v; view.pixels[p * 4 + 1] = m ? 150 + v * 0.4 : v; view.pixels[p * 4 + 2] = m ? 210 : v; view.pixels[p * 4 + 3] = 255; } view.updatePixels();
  noSmooth(); image(view, ix, iy, IW * sc, IH * sc); smooth(); stroke(...LINEC); noFill(); rect(ix, iy, IW * sc, IH * sc);
  let X = (x) => ix + x * sc, Y = (y) => iy + y * sc;
  if (res15.hull.length >= 3) { stroke(...CORNG); strokeWeight(2); noFill(); beginShape(); for (let p of res15.hull) vertex(X(p[0]), Y(p[1])); endShape(CLOSE); noStroke(); fill(...CORNG); circle(X(res15.cx), Y(res15.cy), 10); }
  res15.cands.slice(0, 3).reverse().forEach((c, k, arr) => {
    let best = k === arr.length - 1, col = best ? CGREEN : [150, 170, 140];
    stroke(...col); strokeWeight(best ? 4 : 2); line(X(c.a.x), Y(c.a.y), X(c.b.x), Y(c.b.y));
    for (let q of [c.a, c.b]) { stroke(...col); strokeWeight(best ? 12 : 6); line(X(q.x), Y(q.y), X(q.x - q.nx * 3), Y(q.y - q.ny * 3)); }
  });
  if (!camG && drawing && drawn.length > 1) { stroke(...LRED); strokeWeight(2); polyline(drawn.map((p) => [X(p[0]), Y(p[1])])); }
  note(camG ? 'カメラ（左右反転）　青 = 取り出した物の画素' : useCam15 && cap15 ? 'カメラを待っています（いまは描いた形）' : '手で描いた形（ドラッグで描き直す）', ix, iy + IH * sc + 22, DIMC, 13);
  // ---- 数字
  panelBox(800, 110, 440, 330);
  note('しきい値（大津の方法）= ' + fmtN(res15.th, 2) + '（' + (bright || !camG ? '明るい' : '暗い') + '物を取り出す）', 816, 140, INK, 14);
  note('いちばん大きなかたまり ' + res15.blob.length + ' 画素　凸包の頂点 ' + res15.hull.length, 816, 166, INK, 14);
  note('摩擦係数 μ = ' + fmtN(mu15, 2) + '　指が開く幅 ' + openW + ' 画素', 816, 192, INK, 14);
  note('つかめる候補 ' + res15.cands.length + ' 組（上位 3 組を表示、緑 = 1 位）', 816, 218, CBLUE, 14);
  res15.cands.slice(0, 3).forEach((c, k) => note((k + 1) + ' 位：幅 ' + fmtN(c.w, 1) + '、角 ' + fmtN((c.ang * 180) / Math.PI, 1) + '°、点数 ' + fmtN(c.score, 2), 816, 248 + k * 22, k ? DIMC : CGREEN, 14));
  if (!res15.cands.length) note(res15.blob.length < 12 ? '物が見つからない（I で明暗を切りかえ）' : 'つかめる組がない（μ か幅を大きく）', 816, 248, LRED, 14);
  note('点数 = 円錐の余裕（1 − 角/arctan μ）− 0.5 × 重心からのずれ/20', 816, 330, DIMC, 12);
  note('橙 = 凸包と、物の重心　線 = 2 本指のつかみ', 816, 352, DIMC, 12);
  note('凸包のふちで考えるので、へこんだ所はつかめない', 816, 374, DIMC, 12);
  note('本物のロボットは、深さのカメラや学習したモデルで候補を作る', 816, 396, DIMC, 12);
  drawSelfTest();
}
function mousePressed() {
  let ix = 40, iy = 110, sc = 9;
  if ((!useCam15 || !grabGray()) && mouseX > ix && mouseX < ix + IW * sc && mouseY > iy && mouseY < iy + IH * sc) { drawing = true; drawn = []; }
}
function mouseDragged() { if (drawing) { let p = [clampv((mouseX - 40) / 9, 0, IW), clampv((mouseY - 110) / 9, 0, IH)]; if (!drawn.length || Math.hypot(p[0] - drawn[drawn.length - 1][0], p[1] - drawn[drawn.length - 1][1]) > 0.8) drawn.push(p); if (drawn.length > 400) drawn.shift(); } }
function mouseReleased() { if (drawing) { drawing = false; if (drawn.length < 3) drawn = defaultShape(); res15 = null; } }
function keyPressed() {
  if (key === 'c' || key === 'C') { useCam15 = !useCam15; res15 = null; }
  if (key === 'i' || key === 'I') { bright = !bright; res15 = null; }
  if (key === UP_ARROW) mu15 = Math.min(1.2, Math.round((mu15 + 0.05) * 100) / 100);
  if (key === DOWN_ARROW) mu15 = Math.max(0.05, Math.round((mu15 - 0.05) * 100) / 100);
  if (key === RIGHT_ARROW) openW = Math.min(80, openW + 4);
  if (key === LEFT_ARROW) openW = Math.max(8, openW - 4);
  if (key === 's' || key === 'S') saveCanvas('grasp_target', 'png');
  return false;
}

// やってみよう
// 1. 明るい物（白い紙・スマホの画面）をカメラに映して、つかみの候補を見る。物を回すと候補はどう変わる？
// 2. ← で指の幅をせまくすると、細い向きのつかみだけが残る
// 3. C で手で描くにして、三角形・星形を描いてみよう。星のへこみはつかみに使われる？
// 4. ★ 点数の式の 0.5 を 0 にすると、重心から遠いつかみも選ばれる。持ち上げたらどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let g = new Float64Array(IW * IH).fill(0.2); for (let i = 0; i < 1000; i++) g[i * 3] = 0.85;
  let t = otsu(g);
  check('大津の方法：明るさ 0.2 と 0.85 の 2 つの山の間にしきい値がある', t > 0.2 && t <= 0.85);
  let m = new Uint8Array(IW * IH); for (let y = 5; y < 10; y++) for (let x = 5; x < 11; x++) m[y * IW + x] = 1; for (let y = 30; y < 33; y++) for (let x = 40; x < 44; x++) m[y * IW + x] = 1;
  check('つながった画素のかたまり：30 画素と 12 画素のうち、大きいほう（30）を選ぶ', largestBlob(m).length === 30);
  let sq = drawnGray([[20, 20], [50, 20], [50, 30], [20, 30]]), r = analyze(sq, true, 0.4, 40);
  check('長方形（30 × 10）を描くと、凸包は 4 つの角で、面積 = 30 × 10', r.hull.length === 4 && near(Math.abs(polyArea(r.hull)), 300, 1e-9));
  let b = r.cands[0];
  check('長方形のいちばん良いつかみ：短い向き（幅 10）を、法線にそってはさむ（角 0）', b && near(b.w, 10, 1e-9) && b.ang < 1e-9);
  check('どの候補も 08 の 2 本指の条件を満たし、指の幅以内', r.cands.length > 0 && r.cands.every((c) => pairOK(c.a, c.b, 0.4) && c.w <= 40));
  reportSelfTest();
}

// ==================================================
// ここから下は「歩く・つかむの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館：明るい木の床、こげ茶の文字、コートの青い線と赤い線）
const BG = [238, 218, 182];              // 背景（体育館の床）
const INK = [62, 40, 24];                // 文字（こげ茶）
const CBLUE = [28, 84, 170], LRED = [198, 42, 38], CGREEN = [36, 128, 68], CORNG = [214, 116, 16], CPURP = [118, 64, 160];
const DIMC = [118, 92, 66], PANEL = [250, 240, 220], LINEC = [196, 166, 124], PLANK = [228, 204, 162];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function wrapPi(a) { a = a % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; }   // −π〜π に
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let floorBuf = null;
function gymFloor() {                   // 体育館の床板（一度だけ描いて使い回す）
  if (!floorBuf || floorBuf.width !== width || floorBuf.height !== height) {
    floorBuf = createGraphics(width, height); floorBuf.background(...BG); floorBuf.noStroke();
    for (let r = 0; r * 36 < height; r++) {
      let off = (r * 157) % 420;
      for (let x = -off; x < width; x += 420) {
        let k = Math.sin(r * 12.9 + x * 0.037) * 0.5 + 0.5;    // 板ごとに少しだけ色をかえる（乱数は使わない）
        floorBuf.fill(BG[0] - 4 * k, BG[1] - 4 * k, BG[2] - 5 * k); floorBuf.rect(x, r * 36, 420, 36);
        floorBuf.fill(...PLANK); floorBuf.rect(x, r * 36, 2, 36);
      }
      floorBuf.fill(...PLANK); floorBuf.rect(0, r * 36, width, 1);
    }
  }
  image(floorBuf, 0, 0);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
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
// ---- 2D の幾何：外積・凸包（モノトーンチェーン）・多角形の内外・多角形のふちの点と内向きの法線
function cross2(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
function convexHull(pts) {             // 反時計回りの凸包（同じ直線上の点は除く）
  let p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  let lo = [], up = [];
  for (let q of p) { while (lo.length >= 2 && cross2(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-12) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { let q = p[i]; while (up.length >= 2 && cross2(up[up.length - 2], up[up.length - 1], q) <= 1e-12) up.pop(); up.push(q); }
  lo.pop(); up.pop(); return lo.concat(up);
}
function polyArea(P) { let s = 0; for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function insideConvex(P, q) {           // 反時計回りの凸多角形の中か（ふちからの距離が正なら中）
  if (P.length < 3) return false;
  for (let i = 0; i < P.length; i++) if (cross2(P[i], P[(i + 1) % P.length], q) < 0) return false;
  return true;
}
function edgeDist(P, q) {               // 凸多角形のふちまでの符号つき距離（中なら +、外なら −）
  let best = Infinity;
  for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-12; best = Math.min(best, cross2(a, b, q) / L); }
  return best;
}
function polyPerim(P) { let s = 0; for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; }
function polyPoint(P, u) {              // 反時計回りの多角形のふちを 0〜1 でたどる。戻り値 { x, y, nx, ny }（n = 内向きの法線）
  u = ((u % 1) + 1) % 1; let s = u * polyPerim(P);
  for (let i = 0; i < P.length; i++) {
    let a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= L || i === P.length - 1) { let t = L > 0 ? clampv(s / L, 0, 1) : 0, tx = (b[0] - a[0]) / (L || 1), ty = (b[1] - a[1]) / (L || 1); return { x: a[0] + t * (b[0] - a[0]), y: a[1] + t * (b[1] - a[1]), nx: -ty, ny: tx }; }
    s -= L;
  }
  return { x: P[0][0], y: P[0][1], nx: 0, ny: 1 };
}
function nearestU(P, q) {              // 点 q にいちばん近いふちの位置（0〜1）
  let per = polyPerim(P), acc = 0, best = 0, bd = Infinity;
  for (let i = 0; i < P.length; i++) {
    let a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-12;
    let t = clampv(((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (L * L), 0, 1), d = Math.hypot(a[0] + t * (b[0] - a[0]) - q[0], a[1] + t * (b[1] - a[1]) - q[1]);
    if (d < bd) { bd = d; best = (acc + t * L) / per; }
    acc += L;
  }
  return best;
}
function regularPoly(n, r, rot) { let P = []; for (let i = 0; i < n; i++) { let a = rot + (2 * Math.PI * i) / n; P.push([r * Math.cos(a), r * Math.sin(a)]); } return P; }
// ---- つかみの解析（平面）。接触 c = { x, y, nx, ny }（n = 物の内側へ向く単位法線）。物の中心は原点
// 摩擦円錐のふちの 2 本の力 f = n ± μ t（垂直の成分を 1 にそろえる）→ レンチ w = (fx, fy, τ/ρ)（ρ = 物の大きさの目安）
function coneForces(c, mu) { let tx = -c.ny, ty = c.nx; return [[c.nx + mu * tx, c.ny + mu * ty], [c.nx - mu * tx, c.ny - mu * ty]]; }
function wrenchesOf(cs, mu, rho) {
  let W = [];
  for (let c of cs) for (let f of coneForces(c, mu)) W.push([f[0], f[1], (c.x * f[1] - c.y * f[0]) / rho]);
  return W;
}
function hullFacets(W) {               // 3 次元の点の凸包の「面」を総当たりで探す：3 点を通る平面で、全部の点が片側にあるもの
  let out = [], n = W.length, sc = 1e-9;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    let a = W[i], u = [W[j][0] - a[0], W[j][1] - a[1], W[j][2] - a[2]], v = [W[k][0] - a[0], W[k][1] - a[1], W[k][2] - a[2]];
    let nv = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(nv[0], nv[1], nv[2]);
    if (L < 1e-10) continue;
    nv = nv.map((q) => q / L);
    let pos = false, neg = false;
    for (let m = 0; m < n; m++) { let s = nv[0] * (W[m][0] - a[0]) + nv[1] * (W[m][1] - a[1]) + nv[2] * (W[m][2] - a[2]); if (s > sc) pos = true; if (s < -sc) neg = true; }
    let d = nv[0] * a[0] + nv[1] * a[1] + nv[2] * a[2];
    if (!pos) out.push({ n: nv, d, ijk: [i, j, k] });                          // 外向きの法線 n、n·w ≤ d
    if (!neg) out.push({ n: nv.map((q) => -q), d: -d, ijk: [i, j, k] });
  }
  return out;
}
function closureOf(W) {                // フォースクロージャ：原点が凸包の内側にあるか。ε = 原点から凸包のいちばん近い面までの距離（つかみの質）
  let F = hullFacets(W), eps = Infinity, weak = null;
  for (let f of F) if (f.d < eps) { eps = f.d; weak = f; }
  if (!F.length || !(eps > 1e-9)) return { fc: false, eps: 0, weak, facets: F };
  return { fc: true, eps, weak, facets: F };
}
function graspQuality(cs, mu, rho) { return closureOf(wrenchesOf(cs, mu, rho)); }
function pairOK(c1, c2, mu) {           // 2 本指の条件：2 点を結ぶ線が、両方の摩擦円錐の中に入っている
  let dx = c2.x - c1.x, dy = c2.y - c1.y, L = Math.hypot(dx, dy); if (L < 1e-9) return false;
  let a1 = Math.acos(clampv((dx * c1.nx + dy * c1.ny) / L, -1, 1)), a2 = Math.acos(clampv((-dx * c2.nx - dy * c2.ny) / L, -1, 1));
  return Math.max(a1, a2) < Math.atan(mu);
}
function pairAngles(c1, c2) {           // 結ぶ線と法線の角（2 つのうち大きいほう、ラジアン）
  let dx = c2.x - c1.x, dy = c2.y - c1.y, L = Math.hypot(dx, dy) || 1e-9;
  return Math.max(Math.acos(clampv((dx * c1.nx + dy * c1.ny) / L, -1, 1)), Math.acos(clampv((-dx * c2.nx - dy * c2.ny) / L, -1, 1)));
}
function contactAt(P, u, ang, cx, cy) {  // 多角形 P（物の座標）を角 ang だけ回して (cx, cy) に置いたときの、ふち u の接触（世界の座標）
  let q = polyPoint(P, u), c = Math.cos(ang), s = Math.sin(ang);
  return { x: cx + c * q.x - s * q.y, y: cy + s * q.x + c * q.y, nx: c * q.nx - s * q.ny, ny: s * q.nx + c * q.ny };
}
function drawCone(sx, sy, c, mu, len, col) { // 画面の (sx, sy) に摩擦円錐（画面の y は下向きなので法線の y を反転）
  let a = Math.atan2(-c.ny, c.nx), h = Math.atan(mu);
  noStroke(); fill(...col, 60); triangle(sx, sy, sx + len * Math.cos(a - h), sy + len * Math.sin(a - h), sx + len * Math.cos(a + h), sy + len * Math.sin(a + h));
  stroke(...col); strokeWeight(1.5); line(sx, sy, sx + len * Math.cos(a - h), sy + len * Math.sin(a - h)); line(sx, sy, sx + len * Math.cos(a + h), sy + len * Math.sin(a + h));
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
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? CGREEN : LRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
