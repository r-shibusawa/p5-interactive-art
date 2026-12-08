// ============================================
// 01 形をつくる関数 ─ step・smoothstep・fract・sin・mix は、0〜1 の数を 0〜1 の数に「形を変えて」写す小さな関数。
// 上半分：y = f(x) のグラフ（シェーダーが画素ごとに「この点は線の近くか？」を計算して描く。黄色の点は JS で計算した同じ関数）
// 下半分：同じ f で塗った模様（横の位置と、中心からの距離に f を使う）
// 1〜6 関数を切りかえ / ← → パラメータ a / スペース 模様を動かす ⇔ 止める
// ============================================

const FS01 = glslTop() + `
  uniform vec2 uRes;
  uniform int uFn;
  uniform float uA;
  uniform float uTime;
  float shapeFn(float x) {                   // ★ 形をつくる関数（6 種類）
    float a = uA;
    if (uFn == 0) return step(a, x);                                    // 階段
    if (uFn == 1) return smoothstep(a - 0.2, a + 0.2, x);               // なめらかな階段
    if (uFn == 2) return fract(x * (2.0 + 8.0 * a));                    // のこぎり（小数部分）
    if (uFn == 3) return 0.5 + 0.5 * sin(6.2831853 * x * (1.0 + 5.0 * a)); // 波
    if (uFn == 4) return smoothstep(a - 0.15, a, x) - smoothstep(a, a + 0.15, x); // 山（パルス）
    return mix(x * x, sqrt(x), a);                                      // 2 つの曲線を a で混ぜる
  }
  void main() {
    vec2 uv = vUv;
    vec3 col = vec3(0.035, 0.05, 0.125);
    if (uv.y > 0.5) {                        // ---- 上半分：グラフ
      float gx = (uv.x - 0.06) / 0.88;
      float gy = (uv.y - 0.54) / 0.32 * 1.2 - 0.1;                      // グラフの縦軸（−0.1〜1.1）
      if (gx >= 0.0 && gx <= 1.0 && uv.y >= 0.54 && uv.y <= 0.86) {
        col = vec3(0.06, 0.09, 0.2);
        float pxY = 0.32 * uRes.y / 1.2;                                // 縦の 1 = 何画素か
        float pxX = 0.88 * uRes.x;
        float gridV = min(abs(gy), abs(gy - 1.0)) * pxY;
        col = mix(col, vec3(0.25, 0.3, 0.5), 1.0 - smoothstep(0.5, 1.5, gridV));
        float f = shapeFn(gx);
        float e = 0.0015;
        float slope = (shapeFn(gx + e) - shapeFn(gx - e)) / (2.0 * e) * pxY / pxX;
        float dpx = abs(gy - f) * pxY / sqrt(1.0 + slope * slope);      // 曲線までのおよその距離（画素）
        col = mix(col, vec3(0.25, 0.88, 1.0), 1.0 - smoothstep(1.2, 2.6, dpx));
        col = mix(col, vec3(0.25, 0.88, 1.0) * 0.35, step(gy, f) * step(0.0, gy) * 0.5);   // 曲線の下をうすく塗る
      }
    } else if (uv.y < 0.47) {                // ---- 下半分：同じ f で塗った模様
      vec2 p = vec2((uv.x - 0.5) * uRes.x / uRes.y, uv.y - 0.235);
      float v1 = shapeFn(fract(uv.x * 6.0 + 0.1 * uTime));                // 横の位置に f
      float v2 = shapeFn(fract(length(p) * 3.0 - 0.15 * uTime));          // 中心からの距離に f
      col = mix(vec3(0.04, 0.06, 0.16), vec3(0.2, 0.75, 0.95), v1 * 0.8);
      col = mix(col, vec3(1.0, 0.66, 0.24), v2 * 0.85);
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;
const FN_NAMES = ['step(a, x)：階段', 'smoothstep(a − 0.2, a + 0.2, x)：なめらかな階段', 'fract(x·(2 + 8a))：のこぎり', '0.5 + 0.5·sin(2π·x·(1 + 5a))：波', 'smoothstep の差：山（パルス）', 'mix(x², √x, a)：2 つを混ぜる'];
let prog = null, fnNo = 1, paramA = 0.5, moveOn = true, tNow = 0;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS01);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function shapeFnJS(x, k, a) {           // シェーダーの shapeFn と同じ式
  if (k === 0) return stepFn(a, x);
  if (k === 1) return smoothStep(a - 0.2, a + 0.2, x);
  if (k === 2) return fract1(x * (2 + 8 * a));
  if (k === 3) return 0.5 + 0.5 * Math.sin(2 * Math.PI * x * (1 + 5 * a));
  if (k === 4) return smoothStep(a - 0.15, a, x) - smoothStep(a, a + 0.15, x);
  return mixv(x * x, Math.sqrt(x), a);
}

function draw() {
  background(...BG);
  if (moveOn) tNow += deltaTime / 1000;
  fullRect(prog, (s) => { s.setUniform('uFn', fnNo); s.setUniform('uA', paramA); s.setUniform('uTime', tNow); });
  hudBegin();
  hudTitle('形をつくる関数：0〜1 を 0〜1 へ形を変えて写す', '1〜6 関数　← → パラメータ a　スペース 模様を動かす ⇔ 止める', 700);
  hudPanel(width - 500, 14, 480, 74, 210);
  hudNote((fnNo + 1) + '. ' + FN_NAMES[fnNo], width - 486, 42, CYAN, 15);
  hudNote('a = ' + fmtN(paramA, 2) + '　黄色の点 = JS で計算した同じ f（25 点）', width - 486, 68, INK, 13);
  hudG.noStroke(); hudG.fill(...AMB);
  for (let i = 0; i <= 24; i++) {        // JS の同じ関数の値を、グラフの上に点で重ねる
    let gx = i / 24, f = shapeFnJS(gx, fnNo, paramA);
    hudG.circle((0.06 + 0.88 * gx) * width, height - (0.54 + (0.32 * (f + 0.1)) / 1.2) * height, 8);
  }
  hudNote('x = 0', 0.06 * width, height * 0.46 + 4, DIMC, 12); hudNote('x = 1', 0.94 * width - 34, height * 0.46 + 4, DIMC, 12);
  hudNote('f = 1', 0.06 * width - 44, height - (0.54 + (0.32 * 1.1) / 1.2) * height + 4, DIMC, 12); hudNote('f = 0', 0.06 * width - 44, height - (0.54 + (0.32 * 0.1) / 1.2) * height + 4, DIMC, 12);
  hudPanel(20, height - 74, 640, 44, 200);
  hudNote('下の模様：シアン = f(横の位置のくり返し)、アンバー = f(中心からの距離のくり返し)', 36, height - 46, INK, 13);
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '6') fnNo = +key - 1;
  if (key === RIGHT_ARROW) paramA = Math.min(0.95, +(paramA + 0.05).toFixed(2));
  if (key === LEFT_ARROW) paramA = Math.max(0.05, +(paramA - 0.05).toFixed(2));
  if (key === ' ') moveOn = !moveOn;
  return false;
}

// やってみよう
// 1. 1（step）と 2（smoothstep）をくらべよう。模様のふちはどう変わる？
// 2. 3（fract）で a を大きくすると、くり返しの回数が増える。fract は「くり返し」を作る道具（02 で使う）
// 3. shapeFn に自分の関数を足そう。例：abs(sin(…)) や 1.0 − pow(abs(2.0 * x − 1.0), 3.0)
// 4. 0〜1 の外に出る関数を作ると、模様の色はどうなる？（色は 0〜1 に切りつめられる）

// ---- 自己テスト（JS の同じ関数で）
function selfTest() {
  selfTestResults = [];
  check('smoothstep(0, 1, x)：x = 0 で 0、x = 1 で 1、x = 0.5 で 0.5、範囲の外は 0 と 1', near(smoothStep(0, 1, 0), 0) && near(smoothStep(0, 1, 1), 1) && near(smoothStep(0, 1, 0.5), 0.5) && smoothStep(0, 1, -3) === 0 && smoothStep(0, 1, 7) === 1);
  let mono = true, sym = true;
  for (let i = 0; i < 1000; i++) { let x = i / 1000; if (smoothStep(0, 1, x + 0.001) < smoothStep(0, 1, x)) mono = false; if (!near(smoothStep(0, 1, x) + smoothStep(0, 1, 1 - x), 1, 1e-12)) sym = false; }
  check('smoothstep は減らない（1000 点）、しかも点対称：s(x) + s(1 − x) = 1', mono && sym);
  check('step(a, x)：x < a なら 0、x ≥ a なら 1（GLSL の決まり。x = a ちょうどは 1）', stepFn(0.5, 0.49) === 0 && stepFn(0.5, 0.5) === 1 && stepFn(0.5, 0.51) === 1);
  rngPush(101); let fr = true;
  for (let i = 0; i < 2000; i++) { let x = rndRange(-50, 50), f = fract1(x); if (!(f >= 0 && f < 1) || !near(fract1(x + 1), f, 1e-12)) fr = false; }
  rngPop();
  check('fract：2000 点（負の数も）で 0 ≤ fract(x) < 1、しかも fract(x + 1) = fract(x)', fr);
  check('mix(a, b, t)：t = 0 で a、t = 1 で b、t = 0.25 で a + (b − a)/4', near(mixv(3, 7, 0), 3) && near(mixv(3, 7, 1), 7) && near(mixv(3, 7, 0.25), 4));
  let rng01 = true;
  for (let k = 0; k < 6; k++) for (let a = 0.05; a < 0.96; a += 0.05) for (let i = 0; i <= 200; i++) { let f = shapeFnJS(i / 200, k, a); if (!(f >= -1e-12 && f <= 1 + 1e-12)) rng01 = false; }
  check('6 つの関数はどれも、x ∈ [0, 1]、a ∈ [0.05, 0.95] で 0〜1 の中', rng01);
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS01));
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
