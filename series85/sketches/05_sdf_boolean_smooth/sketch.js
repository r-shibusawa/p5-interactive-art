// ============================================
// 05 形を足す・引く ─ 距離関数 a, b があれば、和（どちらか）= min(a, b)、積（両方）= max(a, b)、差（b から a を引く）= max(−a, b)。
// min の代わりに「なめらかな min」を使うと、2 つの形がとけ合う。k は「どれくらい近づいたらとけ始めるか」の距離で、
// いちばんへこませても k/4 だけ下がる。右下のグラフは横 1 本の断面：a・b と、合わせた結果（JS で計算）
// 1 和 / 2 積 / 3 差 / 4 なめらかな和 ／ ↑↓ とけ具合 k ／ マウス 円を動かす ／ スペース しま あり ⇔ なし
// ============================================

const FS05 = glslTop() + glslSdf2() + `
  uniform vec2 uRes;
  uniform vec2 uCirc;      // 円の中心（画面の単位）
  uniform int uOp;
  uniform float uK;
  uniform float uStripes;
  float distA(vec2 p) { return sdDisk(p - uCirc, 0.38); }                                  // 形 a：円（マウス）
  float distB(vec2 p) { return sdRect(p - vec2(-0.25, -0.05), vec2(0.5, 0.28)) - 0.04; }   // 形 b：角の丸い四角
  float combined(vec2 p) {
    float a = distA(p);
    float b = distB(p);
    if (uOp == 0) return min(a, b);           // 和
    if (uOp == 1) return max(a, b);           // 積（重なり）
    if (uOp == 2) return opSub(a, b);         // 差：b − a
    return softMin(a, b, uK);                 // なめらかな和
  }
  void main() {
    vec2 p = (vUv * uRes - 0.5 * uRes) / uRes.y * 2.4;
    float d = combined(p);
    vec3 col = d > 0.0 ? vec3(0.25, 0.78, 0.98) : vec3(1.0, 0.64, 0.22);
    col *= 1.0 - exp(-5.0 * abs(d));
    col *= 1.0 - uStripes * (0.25 + 0.25 * cos(90.0 * d));
    col = mix(col, vec3(1.0), 1.0 - smoothstep(0.0, 0.012, abs(d)));
    float ghost = min(abs(distA(p)), abs(distB(p)));                  // 元の 2 つの形のふち（うすく）
    col = mix(col, vec3(0.85, 0.8, 1.0), 0.45 * (1.0 - smoothstep(0.0, 0.006, ghost)));
    gl_FragColor = vec4(col, 1.0);
  }
`;
const OP_NAMES = ['和（どちらか）：min(a, b)', '積（両方の重なり）：max(a, b)', '差（四角から円を引く）：max(−a, b)', 'なめらかな和：softMin(a, b, k)'];
const K_CHOICES = [0, 0.05, 0.1, 0.2, 0.3, 0.5, 0.8];   // ★ とけ具合 k の候補
let prog = null, opNo = 3, kIdx = 3, stripesOn = true;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS05, (s) => s.setUniform('uK', 0.2));
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function distAJS(x, y, cx, cy) { return sdDisk(x - cx, y - cy, 0.38); }
function distBJS(x, y) { return sdRect(x + 0.25, y + 0.05, 0.5, 0.28) - 0.04; }
function combineJS(a, b, op, k) { return op === 0 ? Math.min(a, b) : op === 1 ? Math.max(a, b) : op === 2 ? opSub(a, b) : softMin(a, b, k); }
function circCenter() {                // 円の中心（画面の単位。まだマウスを動かしていなければ四角の右上）
  if (mouseX === 0 && mouseY === 0) return [0.42, 0.2];
  let u = height / 2.4; return [(clampv(mouseX, 0, width) - width / 2) / u, (height / 2 - clampv(mouseY, 0, height)) / u];
}

function draw() {
  background(...BG);
  let cc = circCenter(), k = K_CHOICES[kIdx];
  fullRect(prog, (s) => { s.setUniform('uCirc', cc); s.setUniform('uOp', opNo); s.setUniform('uK', k); s.setUniform('uStripes', stripesOn ? 1 : 0); });
  hudBegin();
  hudTitle('形を足す・引く：min・max となめらかな min', '1 和 / 2 積 / 3 差 / 4 なめらかな和　↑↓ とけ具合 k　マウス 円を動かす　スペース しま あり ⇔ なし');
  hudPanel(20, height - 150, 470, 120);
  hudNote((opNo + 1) + '. ' + OP_NAMES[opNo], 36, height - 120, INK, 16);
  hudNote('k = ' + k + (opNo === 3 ? '　（いちばん下がるのは a = b のところで k/4 = ' + fmtN(k / 4, 3) + '）' : '　（4 のときだけ使う）'), 36, height - 94, CYAN, 13);
  hudNote('うすい紫の線 = 元の円と四角のふち', 36, height - 70, DIMC, 13);
  hudNote('なめらかな min は min 以下：とけた部分は少しふくらむ', 36, height - 48, DIMC, 13);
  // ---- 右下：円の中心を通る横 1 本の断面
  let pg = { x: width - 470, y: height - 262, w: 420, h: 150, x0: -2.2, x1: 2.2, y0: -0.6, y1: 0.9 };
  plotFrame(pg, '横の位置 x（円の中心の高さで切った断面）', '距離：シアン a（円）　アンバー b（四角）　白 = 合わせた結果');
  plotFn(pg, (x) => distAJS(x, cc[1], cc[0], cc[1]), CYAN, 1.5);
  plotFn(pg, (x) => distBJS(x, cc[1]), AMB, 1.5);
  plotFn(pg, (x) => combineJS(distAJS(x, cc[1], cc[0], cc[1]), distBJS(x, cc[1]), opNo, k), INK, 3);
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '4') opNo = +key - 1;
  if (key === UP_ARROW) kIdx = Math.min(K_CHOICES.length - 1, kIdx + 1);
  if (key === DOWN_ARROW) kIdx = Math.max(0, kIdx - 1);
  if (key === ' ') stripesOn = !stripesOn;
  return false;
}

// やってみよう
// 1. 4 で k を 0 → 0.8 にしながら、円を四角に近づけよう。とけ始める距離は k と同じ
// 2. 3 の差を max(−b, a) にすると、何から何を引くことになる？
// 3. 形を 3 つにしよう：softMin(softMin(a, b, k), c, k)。c は sdDisk(p − vec2(0.8, −0.5), 0.2) など
// 4. 断面のグラフで、白い線（結果）がいつも a と b のどちらか以下になっているのを確かめよう（なめらかな和のとき）

// ---- 自己テスト（JS の同じ式で）
function selfTest() {
  selfTestResults = [];
  rngPush(505); let opsOk = true, below = true, eqK = true;
  for (let i = 0; i < 2000; i++) {
    let x = rndRange(-2, 2), y = rndRange(-1.2, 1.2), cx = rndRange(-1, 1), cy = rndRange(-0.6, 0.6), a = distAJS(x, y, cx, cy), b = distBJS(x, y);
    let u = a < b ? a : b, n = a > b ? a : b, s = -a > b ? -a : b;       // 比べて小さい方・大きい方を、Math.min を使わずに
    if (combineJS(a, b, 0, 0) !== u || combineJS(a, b, 1, 0) !== n || combineJS(a, b, 2, 0) !== s) opsOk = false;
    let k = rndRange(0.01, 1), sm = softMin(a, b, k);
    if (!(sm <= Math.min(a, b) + 1e-15 && sm >= Math.min(a, b) - k / 4 - 1e-12)) below = false;
    if (Math.abs(a - b) >= k && sm !== Math.min(a, b)) eqK = false;
  }
  rngPop();
  check('和・積・差 = 小さいほう・大きいほう・(−a と b の大きいほう)（2000 点、ちょうど）', opsOk);
  check('なめらかな min は min 以下で、下がるのは k/4 まで（2000 点、k = 0.01〜1）', below);
  check('|a − b| ≥ k なら、なめらかな min = ふつうの min（ちょうど）', eqK);
  check('a = b のとき、ちょうど k/4 下がる：softMin(0.3, 0.3, 0.2) = 0.3 − 0.05', near(softMin(0.3, 0.3, 0.2), 0.25, 1e-12));
  let toMin = true; for (let i = 0; i < 200; i++) { let a = Math.sin(i), b = Math.cos(i * 1.3); if (!(Math.abs(softMin(a, b, 1e-4) - Math.min(a, b)) <= 2.5e-5 + 1e-15)) toMin = false; }
  check('k → 0（k = 1e-4）で、なめらかな min はふつうの min に近づく（差 ≤ k/4）', toMin);
  check('和・積・差・なめらかな和の 4 つとも 1-リプシッツ（各 2000 組、円の中心 (0.42, 0.2)）', [0, 1, 2, 3].every((op) => lipschitzOk((x, y) => combineJS(distAJS(x, y, 0.42, 0.2), distBJS(x, y), op, 0.3), 2000, 1.5, 50 + op)));
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS05));
  reportSelfTest();
}

// ==================================================
// ここから下は「シェーダーの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜のスクリーン：濃い紺の地に明るい文字、アクセントは電気のシアンと温かいアンバー）
const BG = [9, 13, 32];                  // 背景（濃い紺）
const INK = [232, 238, 250];             // 文字（白に近い）
const CYAN = [64, 222, 255], AMB = [255, 178, 64], GRN = [110, 226, 160], CORAL = [255, 112, 112], LILAC = [184, 154, 255];
const DIMC = [150, 162, 196], PANEL = [12, 18, 42], LINEC = [60, 76, 124];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
// GLSL と同じ名前・同じ定義の関数（JS で同じ式を計算して、シェーダーの答えを確かめるため）
function fract1(x) { return x - Math.floor(x); }                     // GLSL の fract
function modGL(x, y) { return x - y * Math.floor(x / y); }            // GLSL の mod（負の数でも 0〜y）
function mixv(a, b, t) { return a + (b - a) * t; }                    // GLSL の mix
function stepFn(e, x) { return x < e ? 0 : 1; }                       // GLSL の step
function smoothStep(e0, e1, x) { let t = clampv((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }   // GLSL の smoothstep
// ---- 画面の上の文字（HUD）は 2D の別の画用紙 hudG に描いて、最後にシェーダーの絵の上に重ねる
let hudG = null;
function hudBegin() {
  if (!hudG || hudG.width !== width || hudG.height !== height) { hudG = createGraphics(width, height); hudG.pixelDensity(1); }
  hudG.clear(); hudG.textWrap(CHAR);
}
function hudEnd() {                     // 自己テストの行とエラーを描いて、画面に重ねる
  drawGlError(); drawSelfTest();
  resetShader(); push(); noStroke(); image(hudG, -width / 2, -height / 2, width, height); pop();
}
function hudPanel(x, y, w, h, a) { hudG.stroke(...LINEC); hudG.strokeWeight(1); hudG.fill(PANEL[0], PANEL[1], PANEL[2], a === undefined ? 215 : a); hudG.rect(x, y, w, h, 8); }
function hudTitle(t, sub, w) {          // 左上の見出しと操作の説明（うす暗い板の上に）
  w = w || Math.min(width - 40, 760);
  hudG.textSize(14); let lines = Math.max(1, Math.ceil(hudG.textWidth(sub) / (w - 40)));
  hudPanel(20, 14, w, 60 + lines * 19, 200);
  hudG.noStroke(); hudG.fill(...INK); hudG.textSize(21); hudG.textAlign(LEFT, BASELINE); hudG.text(t, 34, 42);
  hudG.fill(...DIMC); hudG.textSize(14); hudG.textLeading(19); hudG.text(sub, 34, 52, w - 28);
}
function hudNote(s, x, y, col, sz) { hudG.noStroke(); hudG.fill(...(col || DIMC)); hudG.textSize(sz || 13); hudG.textAlign(LEFT, BASELINE); hudG.text(s, x, y); }
// ---- シェーダーの道具。頂点シェーダーは全部のスケッチで同じ：画面いっぱいの四角形を描くだけ
// vUv = 画面の位置（左下 0,0 〜 右上 1,1）、vTex = テクスチャ（画像）を読むときの位置（上下が逆）
function vertSrc() {
  return `
  precision highp float;
  attribute vec3 aPosition;
  attribute vec2 aTexCoord;
  uniform mat4 uModelViewMatrix;
  uniform mat4 uProjectionMatrix;
  varying vec2 vUv;
  varying vec2 vTex;
  void main() {
    vUv = vec2(aTexCoord.x, 1.0 - aTexCoord.y);
    vTex = aTexCoord;
    gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
  }`;
}
function glslTop() { return `
  precision highp float;
  varying vec2 vUv;
  varying vec2 vTex;
`; }
let glErr = '';
function makeShaderSafe(fsrc, setU) {   // 作って、小さな画用紙に 1 回描いてみる（失敗したら null とエラー文）
  let s = null;
  try {
    s = createShader(vertSrc(), fsrc);
    let px = gpuReadback(s, 8, 6, setU);
    let lit = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 0) lit++;
    s.probeOk = lit === 48;              // 8 × 6 の全部の画素が描かれた
    return s;
  } catch (e) {
    try { resetShader(); } catch (e2) { }
    glErr = String(e && e.message ? e.message : e).slice(0, 400);
    console.error('シェーダーのエラー: ' + glErr);
    return null;
  }
}
function gpuReadback(s, w, h, setU) {   // シェーダーを w × h の画用紙に描いて、画素（RGBA、上の行から）を読み戻す
  let f = createFramebuffer({ width: w, height: h, density: 1 });
  f.begin();
  try { clear(); shader(s); s.setUniform('uRes', [w, h]); if (setU) setU(s); noStroke(); rect(-w / 2, -h / 2, w, h); }
  finally { resetShader(); f.end(); }
  f.loadPixels(); let px = Array.from(f.pixels); f.remove();
  return px;
}
function fullRect(s, setU) {           // 画面いっぱいの四角形をシェーダーで塗る（画素ごとに main が 1 回ずつ動く）
  if (!s) return;
  shader(s); s.setUniform('uRes', [width, height]); if (setU) setU(s);
  noStroke(); rect(-width / 2, -height / 2, width, height); resetShader();
}
function mouseGL() { return [clampv(mouseX, 0, width), height - clampv(mouseY, 0, height)]; }   // シェーダーの向き（下が 0）のマウス
function shaderCheck(s, src) { return !!s && s.probeOk === true && src.indexOf('void main') >= 0; }
function drawGlError() {
  if (!glErr) return;
  hudPanel(width / 2 - 360, height / 2 - 90, 720, 180, 240);
  hudG.noStroke(); hudG.fill(...CORAL); hudG.textSize(20); hudG.textAlign(LEFT, BASELINE);
  hudG.text('シェーダーのコンパイルに失敗しました', width / 2 - 336, height / 2 - 52);
  hudG.fill(...INK); hudG.textSize(13); hudG.textLeading(18); hudG.text(glErr + '\n→ GLSL の文字列（` ` の中）の書きまちがいを確かめよう', width / 2 - 336, height / 2 - 36, 672, 120);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵）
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
let rngSaved = [];                     // 自己テストで乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 2D の距離関数（符号つき：外 +、中 −、ふち 0）。同じ式の GLSL 版が glslSdf2()
function sdDisk(x, y, r) { return Math.hypot(x, y) - r; }                                    // 円
function sdRect(x, y, bx, by) {                                                               // 四角（半分の幅 bx、半分の高さ by）
  let qx = Math.abs(x) - bx, qy = Math.abs(y) - by;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
}
function sdSeg(x, y, ax, ay, bx, by) {                                                        // 線分 a〜b（太さ 0）
  let pax = x - ax, pay = y - ay, bax = bx - ax, bay = by - ay;
  let h = clampv((pax * bax + pay * bay) / (bax * bax + bay * bay + 1e-12), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}
function sdTriEq(x, y, r) {                                                                   // 正三角形（上向き、半分の辺 r）
  const k = Math.sqrt(3);
  x = Math.abs(x) - r; y = y + r / k;
  if (x + k * y > 0) { let nx = (x - k * y) / 2, ny = (-k * x - y) / 2; x = nx; y = ny; }
  x -= clampv(x, -2 * r, 0);
  return -Math.hypot(x, y) * Math.sign(y);
}
function softMin(a, b, k) {            // なめらかな min：差が k より小さいところだけ、角を丸めて少し下げる（いちばん下げても k/4）
  if (k <= 1e-6) return Math.min(a, b);
  let h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
function opSub(a, b) { return Math.max(-a, b); }                                              // b から a を引く
function repeatCoord(x, c) { return x - c * Math.floor(x / c + 0.5); }                        // 間隔 c でくり返す（−c/2〜c/2 に戻す）
function rot2(x, y, a) { let c = Math.cos(a), s = Math.sin(a); return [c * x - s * y, s * x + c * y]; }
function foldPolar(x, y, n) {          // n 回の回転対称 + 鏡：角度を 0〜π/n にたたむ
  let sec = (2 * Math.PI) / n, a = Math.atan2(y, x);
  a = modGL(a + sec * 0.5, sec) - sec * 0.5; a = Math.abs(a);
  let r = Math.hypot(x, y); return [r * Math.cos(a), r * Math.sin(a)];
}
function glslSdf2() { return `
  float sdDisk(vec2 p, float r) { return length(p) - r; }
  float sdRect(vec2 p, vec2 b) {
    vec2 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  }
  float sdSeg(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / (dot(ba, ba) + 1e-12), 0.0, 1.0);
    return length(pa - ba * h);
  }
  float sdTriEq(vec2 p, float r) {
    float k = 1.7320508;
    p.x = abs(p.x) - r;
    p.y = p.y + r / k;
    if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
    p.x -= clamp(p.x, -2.0 * r, 0.0);
    return -length(p) * sign(p.y);
  }
  float softMin(float a, float b, float k) {
    if (k <= 1e-6) return min(a, b);
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
  }
  float opSub(float a, float b) { return max(-a, b); }
  vec2 repeatCoord(vec2 p, vec2 c) { return p - c * floor(p / c + 0.5); }
  vec2 rot2(vec2 p, float a) { float c = cos(a); float s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
  vec2 foldPolar(vec2 p, float n) {
    float sec = 6.2831853 / n;
    float a = atan(p.y, p.x);
    a = mod(a + sec * 0.5, sec) - sec * 0.5;
    a = abs(a);
    return length(p) * vec2(cos(a), sin(a));
  }
`; }
// ---- 距離関数の性質「1-リプシッツ」：2 点の距離の値の差は、2 点の間の長さを超えない |d(p) − d(q)| ≤ |p − q|
function lipschitzOk(fn, nPairs, spread, seedv) {   // 種つきの乱数で nPairs 組（近い組と遠い組をまぜる）
  rngPush(seedv || 12345); let ok = true, worst = 0;
  for (let i = 0; i < nPairs; i++) {
    let px = rndRange(-spread, spread), py = rndRange(-spread, spread), r = i % 2 ? rndRange(0, 0.05) : rndRange(0, spread), a = rndRange(0, 2 * Math.PI);
    let qx = px + r * Math.cos(a), qy = py + r * Math.sin(a);
    let lhs = Math.abs(fn(px, py) - fn(qx, qy)), rhs = Math.hypot(px - qx, py - qy);
    if (!(lhs <= rhs + 1e-9)) ok = false; worst = Math.max(worst, lhs - rhs);
  }
  rngPop(); return ok;
}
// ---- HUD にグラフを描く道具：pg = { x, y, w, h, x0, x1, y0, y1 }
function gX(pg, v) { return pg.x + clampv((v - pg.x0) / (pg.x1 - pg.x0), -0.02, 1.02) * pg.w; }
function gY(pg, v) { return pg.y + pg.h - clampv((v - pg.y0) / (pg.y1 - pg.y0), -0.02, 1.02) * pg.h; }
function plotFrame(pg, xl, yl) {
  hudPanel(pg.x - 46, pg.y - 30, pg.w + 62, pg.h + 62, 225);
  hudG.stroke(...LINEC); hudG.strokeWeight(1); hudG.noFill(); hudG.rect(pg.x, pg.y, pg.w, pg.h);
  if (pg.y0 < 0 && pg.y1 > 0) { hudG.stroke(LINEC[0], LINEC[1], LINEC[2], 180); hudG.line(pg.x, gY(pg, 0), pg.x + pg.w, gY(pg, 0)); }
  hudG.noStroke(); hudG.fill(...DIMC); hudG.textSize(11); hudG.textAlign(RIGHT, CENTER);
  hudG.text(+pg.y1.toPrecision(3), pg.x - 4, pg.y); hudG.text(+pg.y0.toPrecision(3), pg.x - 4, pg.y + pg.h);
  hudG.textAlign(LEFT, TOP); hudG.text(+pg.x0.toPrecision(3), pg.x, pg.y + pg.h + 3); hudG.textAlign(RIGHT, TOP); hudG.text(+pg.x1.toPrecision(3), pg.x + pg.w, pg.y + pg.h + 3);
  hudG.textAlign(LEFT, BASELINE); hudG.fill(...INK); hudG.textSize(12); hudG.text(yl, pg.x, pg.y - 10);
  hudG.textAlign(CENTER, TOP); hudG.text(xl, pg.x + pg.w / 2, pg.y + pg.h + 14); hudG.textAlign(LEFT, BASELINE);
}
function plotFn(pg, fn, col, sw, n) {  // y = fn(x) を n 本の線分で
  n = n || 240; hudG.stroke(...col); hudG.strokeWeight(sw || 2); hudG.noFill(); hudG.beginShape();
  for (let i = 0; i <= n; i++) { let x = pg.x0 + ((pg.x1 - pg.x0) * i) / n, y = fn(x); if (isFinite(y)) hudG.vertex(gX(pg, x), gY(pg, y)); }
  hudG.endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) {
  x = x === undefined ? width - 200 : x; y = y === undefined ? height - 16 : y;
  hudPanel(x - 10, y - 22, 190, 32, 210);
  hudG.noStroke(); hudG.fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); hudG.textSize(14); hudG.textAlign(LEFT, BASELINE); hudG.text(selfTestLine(), x, y);
}
