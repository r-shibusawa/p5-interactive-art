// ============================================
// 06 くり返しと対称 ─ 形そのものではなく「座標」を変える。座標をくり返す（間隔 c で −c/2〜c/2 に戻す）、鏡に映す（|x|）、
// 角度を 360°/n ごとにたたむ（n 回の回転対称 + 鏡）。どれも、元の 1 つの形の距離関数に「たたんだ座標」を入れるだけで、
// たくさんの形が描ける。計算の量は 1 つぶんのまま（万華鏡はシリーズ 1 の 04 でも作った。ここでは距離関数で）
// 1 くり返し / 2 鏡 / 3 n 回の回転対称 / 4 万華鏡（回転対称 + 半径方向のくり返し）／ ↑↓ n ／ ← → 間隔 ／ マウスの横 形の回転 ／ S 保存
// ============================================

const FS06 = glslTop() + glslSdf2() + `
  uniform vec2 uRes;
  uniform int uMode;
  uniform float uN;
  uniform float uGap;
  uniform float uSpin;
  uniform float uTime;
  float motif(vec2 q) {                      // ★ 元の形：小さな線分と円をなめらかにつなぐ（回転できる）
    q = rot2(q, uSpin);
    float a = sdSeg(q, vec2(-0.14, -0.05), vec2(0.12, 0.07)) - 0.035;
    float b = sdDisk(q - vec2(0.12, 0.07), 0.065);
    return softMin(a, b, 0.06);
  }
  void main() {
    vec2 p = (vUv * uRes - 0.5 * uRes) / uRes.y * 2.4;
    vec2 q = p;
    float guide = 1e3;                       // たたむ境目（うすい線で見せる）
    if (uMode == 0) {
      q = repeatCoord(p, vec2(uGap));
      guide = min(abs(abs(q.x) - 0.5 * uGap), abs(abs(q.y) - 0.5 * uGap));
    } else if (uMode == 1) {
      q = vec2(abs(p.x), p.y) - vec2(0.3, 0.0);
      guide = abs(p.x);
    } else if (uMode == 2) {
      q = foldPolar(p, uN) - vec2(0.42, 0.0);
      float a = atan(p.y, p.x);
      float sec = 6.2831853 / uN;
      guide = length(p) * abs(sin(mod(a + sec * 0.5, sec) - sec * 0.5));
    } else {
      vec2 f = foldPolar(rot2(p, 0.1 * uTime), uN);
      f.x = f.x - uGap * floor(f.x / uGap + 0.5);                  // 半径の方向にくり返す
      q = f;
    }
    float d = motif(q);
    float aa = 3.6 / uRes.y;
    vec3 col = mix(vec3(0.035, 0.05, 0.14), vec3(0.06, 0.1, 0.24), 0.5 + 0.5 * cos(60.0 * d));   // 距離のしま（うすく）
    col = mix(col, vec3(0.45, 0.5, 0.75), 0.6 * (1.0 - smoothstep(0.0, aa, guide)));
    col = mix(col, vec3(1.0, 0.66, 0.24), 1.0 - smoothstep(-aa, aa, d));
    col = mix(col, vec3(0.3, 0.88, 1.0), 1.0 - smoothstep(0.0, aa, abs(d + 0.012)));
    gl_FragColor = vec4(col, 1.0);
  }
`;
const MODE_NAMES = ['くり返し：q = p − c·floor(p/c + 0.5)', '鏡：q = (|x|, y)', 'n 回の回転対称：角度を 360°/n ごとにたたんで鏡に', '万華鏡：回転対称 + 半径の方向にくり返し'];
let prog = null, modeNo = 2, nFold = 6, gapK = 0.5, tNow = 0, wantSave = false;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS06, (s) => { s.setUniform('uN', 6); s.setUniform('uGap', 0.5); });
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function spinNow() { return mouseX === 0 && mouseY === 0 ? 0.6 : (clampv(mouseX / width, 0, 1) - 0.5) * 2 * Math.PI; }
function motifJS(x, y, spin) {         // シェーダーの motif と同じ式
  let q = rot2(x, y, spin), a = sdSeg(q[0], q[1], -0.14, -0.05, 0.12, 0.07) - 0.035, b = sdDisk(q[0] - 0.12, q[1] - 0.07, 0.065);
  return softMin(a, b, 0.06);
}

function draw() {
  background(...BG);
  tNow += deltaTime / 1000;
  fullRect(prog, (s) => { s.setUniform('uMode', modeNo); s.setUniform('uN', nFold); s.setUniform('uGap', gapK); s.setUniform('uSpin', spinNow()); s.setUniform('uTime', tNow); });
  if (wantSave) { saveCanvas('symmetry_n' + nFold, 'png'); wantSave = false; }
  hudBegin();
  hudTitle('くり返しと対称：形ではなく座標をたたむ', '1 くり返し / 2 鏡 / 3 n 回の回転対称 / 4 万華鏡　↑↓ n　← → 間隔　マウスの横 形の回転　S 保存');
  hudPanel(20, height - 126, 560, 96);
  hudNote((modeNo + 1) + '. ' + MODE_NAMES[modeNo], 36, height - 96, INK, 15);
  hudNote('n = ' + nFold + '　間隔 c = ' + fmtN(gapK, 2) + '　形の回転 ' + fmtN((spinNow() * 180) / Math.PI, 0) + '°', 36, height - 70, CYAN, 14);
  hudNote('計算するのは元の形 1 つぶん（motif を 1 回）。うすい線 = たたむ境目', 36, height - 46, DIMC, 13);
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '4') modeNo = +key - 1;
  if (key === UP_ARROW) nFold = Math.min(16, nFold + 1);
  if (key === DOWN_ARROW) nFold = Math.max(2, nFold - 1);
  if (key === RIGHT_ARROW) gapK = Math.min(1.2, +(gapK + 0.05).toFixed(2));
  if (key === LEFT_ARROW) gapK = Math.max(0.2, +(gapK - 0.05).toFixed(2));
  if (key === 's' || key === 'S') wantSave = true;
  return false;
}

// やってみよう
// 1. 3 で n を 2〜16 に変えよう。n が大きいと、どんな模様に見える？
// 2. motif を自分の形に変えよう（例：sdTriEq を使う）。くり返しや対称の模様が全部いっしょに変わる
// 3. 1 で間隔を小さくして形が境目からはみ出すと、形が切れる。なぜ？（距離関数は自分のマスの中しか見ていない）
// 4. 4 の 0.1 * uTime を変えると、回る速さが変わる

// ---- 自己テスト（JS の同じ式で）
function selfTest() {
  selfTestResults = [];
  rngPush(606); let per = true, inCell = true, mir = true, nf = true, keepR = true;
  for (let i = 0; i < 2000; i++) {
    let x = rndRange(-5, 5), y = rndRange(-5, 5), c = rndRange(0.2, 1.2), q = repeatCoord(x, c);
    if (!near(repeatCoord(x + c, c), q, 1e-9) || !near(repeatCoord(x - 3 * c, c), q, 1e-9)) per = false;
    if (!(q >= -c / 2 - 1e-12 && q <= c / 2 + 1e-12)) inCell = false;
    let g = (px, py) => motifJS(Math.abs(px) - 0.3, py, 0.6);
    if (g(x, y) !== g(-x, y)) mir = false;
    let n = 2 + (i % 15), r = rot2(x, y, (2 * Math.PI) / n), f1 = foldPolar(x, y, n), f2 = foldPolar(r[0], r[1], n);
    if (!near(motifJS(f1[0] - 0.42, f1[1], 0.6), motifJS(f2[0] - 0.42, f2[1], 0.6), 1e-9)) nf = false;
    let ang = Math.atan2(f1[1], f1[0]);
    if (!near(Math.hypot(f1[0], f1[1]), Math.hypot(x, y), 1e-9) || ang < -1e-12 || ang > Math.PI / n + 1e-9) keepR = false;
  }
  rngPop();
  check('くり返し：x を c だけ（−3c だけ）ずらしても同じ値、結果は −c/2〜c/2（2000 点）', per && inCell);
  check('鏡：|x| を使った形は左右対称 g(x, y) = g(−x, y)（2000 点、ちょうど）', mir);
  check('n 回の回転対称：360°/n 回した点でも同じ距離（n = 2〜16、2000 点で 1e-9）', nf);
  check('角度をたたんでも原点からの長さは同じで、角度は 0〜180°/n に入る', keepR);
  check('くり返した円（間隔 0.5、半径 0.15）は 1-リプシッツ（2000 組。半分は遠い組で、マスの境目をまたぐ）', lipschitzOk((x, y) => sdDisk(repeatCoord(x, 0.5), repeatCoord(y, 0.5), 0.15), 2000, 3, 61));
  check('回転対称にたたんだ形（n = 7）も 1-リプシッツ（2000 組）', lipschitzOk((x, y) => { let f = foldPolar(x, y, 7); return motifJS(f[0] - 0.42, f[1], 0.6); }, 2000, 1.5, 62));
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS06));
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
