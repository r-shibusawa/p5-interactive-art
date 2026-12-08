// ============================================
// 10 空気感と素材 ─ 同じ距離関数から、絵をぐっと本物らしくする 4 つの効果を作る。
// AO（アンビエント・オクルージョン）：法線の向きに少し進んだ点が物に近ければ、すき間や角なので暗く。
// やわらかい影：光へ向かう途中で物に「どれだけ近づいたか」で影のふちをぼかす。霧：遠いほど空の色に混ぜる（exp(−密度·t)）。床の市松模様
// 1 AO / 2 やわらかい影（切ると硬い影）/ 3 霧 / 4 床の模様 をそれぞれ オン ⇔ オフ ／ ↑↓ 影のやわらかさ k ／ ドラッグ カメラを回す
// ============================================

const FS10 = glslTop() + glslSdf2() + glslSdf3() + `
  uniform vec2 uRes;
  uniform float uYaw;
  uniform float uPitch;
  uniform vec4 uOn;          // (AO, やわらかい影, 霧, 床の模様) それぞれ 1 = オン
  uniform float uK;
  float mapScene(vec3 p) {
    float d = p.y;                                                         // 床
    d = min(d, sdBall3(p - vec3(-1.6, 0.8, 0.2), 0.8));                    // 床に乗った球
    float slab = sdBlock3(p - vec3(1.2, 0.7, -0.2), vec3(1.0, 0.7, 0.7));
    d = min(d, opSub(sdBall3(p - vec3(1.2, 1.3, 0.5), 0.75), slab));       // 球でえぐった箱
    vec3 q = p - vec3(0.0, 0.0, -2.6);
    q.x = q.x - 0.9 * clamp(floor(q.x / 0.9 + 0.5), -3.0, 3.0);            // 柱を 7 本（くり返しを 7 回で止める）
    d = min(d, sdBlock3(q - vec3(0.0, 1.1, 0.0), vec3(0.18, 1.1, 0.18)));
    // d = min(d, sdTorus3(p - vec3(-0.2, 0.3, 1.6), 0.5, 0.2));         // ← 形を足す見本（先頭の // を消す）
    return d;
  }
` + glslTrace() + `
  void main() {
    vec2 uv = (vUv * uRes - 0.5 * uRes) / uRes.y;
    vec3 ro = vec3(8.0 * sin(uYaw) * cos(uPitch), 0.6 + 8.0 * sin(uPitch), 8.0 * cos(uYaw) * cos(uPitch));
    vec3 rd = camRayDir(ro, vec3(0.0, 0.7, -0.5), uv, 1.7);
    vec3 sky = vec3(0.55, 0.62, 0.78) - 0.25 * uv.y;
    float nSteps;
    float t = traceRay(ro, rd, 128, 60.0, nSteps);
    vec3 col = sky;
    if (t > 0.0) {
      vec3 p = ro + rd * t;
      vec3 n = estNormal(p);
      vec3 L = normalize(vec3(-0.5, 0.75, 0.45));
      vec3 base = vec3(1.0, 0.68, 0.3);
      if (p.y < 0.01) {
        base = vec3(0.62, 0.66, 0.78);
        if (uOn.w > 0.5) base *= 0.7 + 0.3 * mod(floor(p.x) + floor(p.z), 2.0);   // 市松模様
      } else if (p.z < -2.2) base = vec3(0.3, 0.86, 1.0);
      float dif = max(dot(n, L), 0.0);
      float sha;
      if (uOn.y > 0.5) sha = softShadow(p + n * 0.01, L, uK);
      else { float s2; sha = traceRay(p + n * 0.01, L, 64, 20.0, s2) > 0.0 ? 0.0 : 1.0; }
      float occ = uOn.x > 0.5 ? calcAO(p, n) : 1.0;
      col = base * (dif * sha * vec3(1.0, 0.95, 0.85) + 0.28 * occ * vec3(0.55, 0.65, 0.9));
      if (uOn.z > 0.5) col = mix(sky, col, exp(-0.06 * t));                // 霧：遠いほど空の色
    }
    gl_FragColor = vec4(pow(col, vec3(0.85)), 1.0);
  }
`;
const K_CHOICES = [2, 4, 8, 16, 32];   // ★ やわらかい影の k（小さいほどぼける）
const FX_NAMES = ['AO', 'やわらかい影', '霧', '床の模様'];
let prog = null, fxOn = [true, true, true, true], kIdx = 2, yawA = 0.55, pitchA = 0.32;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS10, (s) => { s.setUniform('uOn', [1, 1, 1, 1]); s.setUniform('uK', 8); });
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function sceneJS(p) {                  // シェーダーの mapScene と同じ式
  let d = Math.min(p[1], sdBall3(v3sub(p, [-1.6, 0.8, 0.2]), 0.8));
  d = Math.min(d, opSub(sdBall3(v3sub(p, [1.2, 1.3, 0.5]), 0.75), sdBlock3(v3sub(p, [1.2, 0.7, -0.2]), 1.0, 0.7, 0.7)));
  let qx = p[0] - 0.9 * clampv(Math.floor(p[0] / 0.9 + 0.5), -3, 3);
  return Math.min(d, sdBlock3([qx, p[1] - 1.1, p[2] + 2.6], 0.18, 1.1, 0.18));
}
function fogFactor(t) { return Math.exp(-0.06 * t); }
function checkerJS(x, z) { return modGL(Math.floor(x) + Math.floor(z), 2); }

function draw() {
  background(...BG);
  if (mouseIsPressed) { yawA -= movedX * 0.006; pitchA = clampv(pitchA + movedY * 0.004, 0.05, 1.2); }
  fullRect(prog, (s) => { s.setUniform('uYaw', yawA); s.setUniform('uPitch', pitchA); s.setUniform('uOn', fxOn.map((b) => (b ? 1 : 0))); s.setUniform('uK', K_CHOICES[kIdx]); });
  hudBegin();
  hudTitle('空気感と素材：AO・やわらかい影・霧・模様', '1 AO / 2 やわらかい影 / 3 霧 / 4 床の模様（それぞれオン ⇔ オフ）　↑↓ 影のやわらかさ k　ドラッグ カメラを回す');
  hudPanel(20, height - 166, 520, 136);
  for (let i = 0; i < 4; i++) hudNote((i + 1) + ' ' + FX_NAMES[i] + '：' + (fxOn[i] ? 'オン' : 'オフ'), 36 + (i % 2) * 220, height - 136 + Math.floor(i / 2) * 26, fxOn[i] ? GRN : DIMC, 15);
  hudNote('影のやわらかさ k = ' + K_CHOICES[kIdx] + (fxOn[1] ? '' : '（硬い影のときは使わない）') + '　霧 = exp(−0.06·t)', 36, height - 78, CYAN, 13);
  hudNote('どの効果も、同じ距離関数 mapScene を何回か呼ぶだけ', 36, height - 52, DIMC, 13);
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '4') fxOn[+key - 1] = !fxOn[+key - 1];
  if (key === UP_ARROW) kIdx = Math.min(K_CHOICES.length - 1, kIdx + 1);
  if (key === DOWN_ARROW) kIdx = Math.max(0, kIdx - 1);
  return false;
}

// やってみよう
// 1. 1 で AO を切りかえて、柱の根もとや、えぐった穴の奥の明るさをくらべよう
// 2. 2 でやわらかい影 ⇔ 硬い影。k を 2 と 32 でくらべると、影のふちはどう変わる？
// 3. 霧の 0.06 を 0.2 にすると、遠くの柱はどう見える？
// 4. mapScene の最後の行の // を消すと輪が増える（JS の sceneJS は自己テスト用なので、そのままで OK）

// ---- 自己テスト（JS の同じ式で）
function selfTest() {
  selfTestResults = [];
  let open = [4.5, 0, 3.5], up = [0, 1, 0];
  check('物から離れた床の AO = 1（法線の向きに h 進んだ点の距離がちょうど h なので、さえぎりなし）', near(calcAOJS(open, up, sceneJS), 1, 1e-12));
  let corner = [0.9 * 1 + 0.18 + 0.03, 0, -2.6], aoC = calcAOJS(corner, up, sceneJS);
  check('柱の根もと（柱から 0.03）の床の AO は 0.9 より小さい（すき間は暗い）', aoC < 0.9 && aoC >= 0);
  rngPush(1010); let inR = true;
  for (let i = 0; i < 200; i++) { let p = [rndRange(-4, 4), 0.005, rndRange(-4, 4)], L = v3norm([rndRange(-1, 1), rndRange(0.2, 1), rndRange(-1, 1)]), s = softShadowJS(p, L, sceneJS, 8); if (!(s >= 0 && s <= 1)) inR = false; }
  rngPop();
  check('やわらかい影の値は 200 点・いろいろな光の向きで 0〜1 の中', inR);
  let sOpen = softShadowJS([4.5, 0.01, 3.5], up, sceneJS, 8), sUnder = softShadowJS([-1.1, 0.01, 0.2], up, sceneJS, 8);
  check('真上に何もなければやわらかい影 = 1（光が全部届く）、球の下（球の外）からなら 0.01 未満', near(sOpen, 1, 1e-12) && sUnder < 0.01);
  check('霧：t = 0 で 1、遠いほど小さく、exp なので f(a + b) = f(a)·f(b)', near(fogFactor(0), 1) && fogFactor(10) < fogFactor(5) && near(fogFactor(3 + 4.5), fogFactor(3) * fogFactor(4.5), 1e-12));
  rngPush(1011); let chk = true;
  for (let i = 0; i < 2000; i++) { let x = rndRange(-20, 20), z = rndRange(-20, 20); if (checkerJS(x + 1, z) !== 1 - checkerJS(x, z) || checkerJS(x, z + 1) !== 1 - checkerJS(x, z)) chk = false; }
  rngPop();
  check('市松模様：となりのマス（x か z を 1 ずらす）は必ず反対の色（2000 点）', chk);
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS10));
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
// ---- 3D のベクトル（[x, y, z] の配列）と 3D の距離関数。同じ式の GLSL 版が glslSdf3()
function v3add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function v3sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function v3mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function v3dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function v3len(a) { return Math.hypot(a[0], a[1], a[2]); }
function v3norm(a) { let L = v3len(a) || 1; return [a[0] / L, a[1] / L, a[2] / L]; }
function v3cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function sdBall3(p, r) { return v3len(p) - r; }                                               // 球
function sdBlock3(p, bx, by, bz) {                                                            // 箱（半分の大きさ bx, by, bz）
  let qx = Math.abs(p[0]) - bx, qy = Math.abs(p[1]) - by, qz = Math.abs(p[2]) - bz;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, Math.max(qy, qz)), 0);
}
function sdTorus3(p, R, r) { return Math.hypot(Math.hypot(p[0], p[2]) - R, p[1]) - r; }        // 輪（ドーナツ）
function camRayDir(ro, ta, u, v, fl) {  // カメラ ro が ta を見るときの、画面の点 (u, v) を通る光線の向き（fl = 焦点距離）
  let f = v3norm(v3sub(ta, ro)), r = v3norm(v3cross(f, [0, 1, 0])), up = v3cross(r, f);
  return v3norm(v3add(v3add(v3mul(r, u), v3mul(up, v)), v3mul(f, fl)));
}
function glslSdf3() { return `
  float sdBall3(vec3 p, float r) { return length(p) - r; }
  float sdBlock3(vec3 p, vec3 b) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
  }
  float sdTorus3(vec3 p, float R, float r) { return length(vec2(length(p.xz) - R, p.y)) - r; }
  vec3 camRayDir(vec3 ro, vec3 ta, vec2 uv, float fl) {
    vec3 f = normalize(ta - ro);
    vec3 r = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
    vec3 u = cross(r, f);
    return normalize(uv.x * r + uv.y * u + fl * f);
  }
`; }
// ---- スフィアトレーシング：今いる点の距離の値 d だけ進めば、どの物体にもぶつからない → くり返して表面に近づく
// de(p) は 3D の距離関数。当たりの判定は d < 1e-4 + 5e-4·t（遠いほど少しゆるく）
function traceRay(ro, rd, de, maxSteps, tMax) {
  let t = 0;
  for (let i = 0; i < 128; i++) {
    if (i >= maxSteps) break;
    let d = de(v3add(ro, v3mul(rd, t)));
    if (d < 1e-4 + 5e-4 * t) return { hit: true, t: t, steps: i + 1 };
    t += d;
    if (t > tMax) return { hit: false, t: t, steps: i + 1 };
  }
  return { hit: false, t: t, steps: maxSteps };
}
function estNormal(p, de) {            // 法線 = 距離関数の傾き（勾配）。x・y・z の両側の差で求める
  let e = 1e-3;
  return v3norm([de([p[0] + e, p[1], p[2]]) - de([p[0] - e, p[1], p[2]]), de([p[0], p[1] + e, p[2]]) - de([p[0], p[1] - e, p[2]]), de([p[0], p[1], p[2] + e]) - de([p[0], p[1], p[2] - e])]);
}
function softShadowJS(ro, rd, de, k) {  // やわらかい影：光へ向かう途中で、物にどれだけ近づいたか（近いほど暗い）
  let res = 1, t = 0.02;
  for (let i = 0; i < 48; i++) {
    let h = de(v3add(ro, v3mul(rd, t)));
    res = Math.min(res, (k * h) / t); t += clampv(h, 0.02, 0.4);
    if (res < 0.001 || t > 12) break;
  }
  return clampv(res, 0, 1);
}
function calcAOJS(p, n, de) {           // アンビエント・オクルージョン：法線の向きに少し進んだ点が、物にどれだけ近いか
  let occ = 0, sca = 1;
  for (let i = 0; i < 5; i++) { let h = 0.01 + (0.12 * i) / 4, d = de(v3add(p, v3mul(n, h))); occ += (h - d) * sca; sca *= 0.95; }
  return clampv(1 - 3 * occ, 0, 1);
}
// GLSL 版。この文字列の前に float mapScene(vec3 p) を書いておくこと
function glslTrace() { return `
  float traceRay(vec3 ro, vec3 rd, int maxSteps, float tMax, out float nSteps) {
    float t = 0.0;
    nSteps = 0.0;
    for (int i = 0; i < 128; i++) {
      if (i >= maxSteps) break;
      float d = mapScene(ro + rd * t);
      nSteps += 1.0;
      if (d < 1e-4 + 5e-4 * t) return t;
      t += d;
      if (t > tMax) break;
    }
    return -1.0;
  }
  vec3 estNormal(vec3 p) {
    vec2 e = vec2(1e-3, 0.0);
    return normalize(vec3(mapScene(p + e.xyy) - mapScene(p - e.xyy), mapScene(p + e.yxy) - mapScene(p - e.yxy), mapScene(p + e.yyx) - mapScene(p - e.yyx)));
  }
  float softShadow(vec3 ro, vec3 rd, float k) {
    float res = 1.0;
    float t = 0.02;
    for (int i = 0; i < 48; i++) {
      float h = mapScene(ro + rd * t);
      res = min(res, k * h / t);
      t += clamp(h, 0.02, 0.4);
      if (res < 0.001 || t > 12.0) break;
    }
    return clamp(res, 0.0, 1.0);
  }
  float calcAO(vec3 p, vec3 n) {
    float occ = 0.0;
    float sca = 1.0;
    for (int i = 0; i < 5; i++) {
      float h = 0.01 + 0.12 * float(i) / 4.0;
      float d = mapScene(p + h * n);
      occ += (h - d) * sca;
      sca *= 0.95;
    }
    return clamp(1.0 - 3.0 * occ, 0.0, 1.0);
  }
`; }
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
