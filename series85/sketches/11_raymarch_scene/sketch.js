// ============================================
// 11 自分の 3D 作品 ─ 06 の「座標のくり返し」と 05 の「なめらかな min」を 3D で使うと、1 本の柱の距離関数だけで
// 無限に続く風景が作れる。床は sin のうねり（傾きがあるぶん、距離の値を少し小さくして安全に）。柱の根もとと輪は
// なめらかな min でとけ合う。マスごとの色はハッシュ（02 と同じ）。構成はこのスケッチのための自作
// ドラッグ 見回す / ↑↓ とけ具合 k / ← → 柱の間隔 / スペース 進む ⇔ 止まる / N 種（色の並び）/ S 保存
// ============================================

const FS11 = glslTop() + glslHash() + glslSdf2() + glslSdf3() + `
  uniform vec2 uRes;
  uniform float uGap;
  uniform float uK;
  uniform float uFly;
  uniform float uYaw;
  uniform float uPitch;
  uniform vec2 uSeedOff;
  float floorH(vec2 xz) { return 0.15 * sin(6.2831853 * xz.x / uGap) * sin(6.2831853 * xz.y / uGap); }   // 床のうねり
  float mapScene(vec3 p) {
    float slope = 0.15 * 6.2831853 / uGap;                   // うねりのいちばん急な傾き
    float fl = (p.y - floorH(p.xz)) / sqrt(1.0 + slope * slope);  // 傾きのぶん小さくして、進みすぎないように
    vec2 c = repeatCoord(p.xz, vec2(uGap));                  // 横と奥にくり返す（06）
    vec3 q = vec3(c.x, p.y, c.y);
    float pillar = sdBlock3(q - vec3(0.0, 1.2, 0.0), vec3(0.22, 1.2, 0.22)) - 0.05;
    float ring = sdTorus3(q - vec3(0.0, 2.55, 0.0), 0.62, 0.1);
    float ball = sdBall3(q - vec3(0.0, 2.55, 0.0), 0.3);
    float d = softMin(fl, pillar, uK);                       // 柱の根もとがとける（05）
    d = softMin(d, ring, uK * 0.6);
    return min(d, ball);
  }
` + glslTrace() + `
  void main() {
    vec2 uv = (vUv * uRes - 0.5 * uRes) / uRes.y;
    vec3 ro = vec3(0.5 * uGap, 1.45, -uFly);                 // 柱と柱のあいだを奥へ進む
    vec3 fw = vec3(sin(uYaw) * cos(uPitch), sin(uPitch), -cos(uYaw) * cos(uPitch));
    vec3 rd = camRayDir(ro, ro + fw, uv, 1.3);
    vec3 L = normalize(vec3(0.45, 0.6, 0.55));
    vec3 sky = mix(vec3(0.98, 0.62, 0.32), vec3(0.06, 0.08, 0.22), smoothstep(-0.05, 0.45, rd.y));
    float nSteps;
    float t = traceRay(ro, rd, 128, 70.0, nSteps);
    if (t < 0.0 && gLastT < 70.0) t = gLastT;                // 歩数が足りなかった光線（床すれすれ）は、そこで当たったことに
    vec3 col = sky;
    if (t > 0.0) {
      vec3 p = ro + rd * t;
      vec3 n = estNormal(p);
      vec2 id = floor(p.xz / uGap + 0.5);
      float h = hash2i(id.x + uSeedOff.x, id.y + uSeedOff.y);      // マスごとの色
      vec3 tint = h < 0.25 ? vec3(0.3, 0.88, 1.0) : (h < 0.5 ? vec3(1.0, 0.66, 0.26) : (h < 0.75 ? vec3(0.78, 0.6, 1.0) : vec3(1.0, 0.45, 0.45)));
      vec2 c = repeatCoord(p.xz, vec2(uGap));
      float ballD = sdBall3(vec3(c.x, p.y, c.y) - vec3(0.0, 2.55, 0.0), 0.3);
      vec3 base = ballD < 0.01 ? tint : mix(vec3(0.2, 0.24, 0.4), vec3(0.42, 0.46, 0.62), smoothstep(0.0, 0.5, p.y));
      float dif = max(dot(n, L), 0.0) * softShadow(p + n * 0.01, L, 10.0);
      float occ = calcAO(p, n);
      col = base * (dif * vec3(1.0, 0.85, 0.7) * 1.2 + 0.3 * occ * vec3(0.4, 0.5, 0.9));
      if (ballD < 0.01) col += tint * 0.35;                    // 球は少し光る
      col = mix(sky, col, exp(-0.045 * t));                    // 霧（10）
    }
    gl_FragColor = vec4(pow(col, vec3(0.9)), 1.0);
  }
`;
const K_CHOICES = [0, 0.2, 0.4, 0.7, 1.0];     // ★ とけ具合 k
const GAP_CHOICES = [2.5, 3, 4, 5];            // ★ 柱の間隔（2.5 未満にすると輪がとなりのマスにはみ出す）
let prog = null, kIdx = 2, gapIdx = 1, flyZ = 0, flyOn = true, yawA = 0.12, pitchA = 0.08, seedv = 5, seedOff = [0, 0], wantSave = false;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS11, (s) => { s.setUniform('uGap', 3); s.setUniform('uK', 0.4); });
  selfTest();
  newSeed(seedv);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newSeed(sd) { seedv = sd; seedRng(sd); seedOff = [rndInt(289), rndInt(289)]; }
function sceneJS(p, gap, k) {          // シェーダーの mapScene と同じ式
  let slope = (0.15 * 2 * Math.PI) / gap, h = 0.15 * Math.sin((2 * Math.PI * p[0]) / gap) * Math.sin((2 * Math.PI * p[2]) / gap);
  let fl = (p[1] - h) / Math.sqrt(1 + slope * slope), q = [repeatCoord(p[0], gap), p[1], repeatCoord(p[2], gap)];
  let pillar = sdBlock3(v3sub(q, [0, 1.2, 0]), 0.22, 1.2, 0.22) - 0.05, ring = sdTorus3(v3sub(q, [0, 2.55, 0]), 0.62, 0.1), ball = sdBall3(v3sub(q, [0, 2.55, 0]), 0.3);
  return Math.min(softMin(softMin(fl, pillar, k), ring, k * 0.6), ball);
}

function draw() {
  background(...BG);
  if (flyOn) flyZ += deltaTime / 1000 * 0.9;
  if (mouseIsPressed) { yawA += movedX * 0.005; pitchA = clampv(pitchA - movedY * 0.004, -0.5, 0.9); }
  fullRect(prog, (s) => { s.setUniform('uGap', GAP_CHOICES[gapIdx]); s.setUniform('uK', K_CHOICES[kIdx]); s.setUniform('uFly', flyZ); s.setUniform('uYaw', yawA); s.setUniform('uPitch', pitchA); s.setUniform('uSeedOff', seedOff); });
  if (wantSave) { saveCanvas('scene_seed' + seedv, 'png'); wantSave = false; }
  hudBegin();
  hudTitle('自分の 3D 作品：くり返し + なめらかな min の風景', 'ドラッグ 見回す　↑↓ とけ具合 k　← → 柱の間隔　スペース 進む ⇔ 止まる　N 種（色の並び）　S 保存');
  hudPanel(20, height - 126, 540, 96);
  hudNote('とけ具合 k = ' + K_CHOICES[kIdx] + '　柱の間隔 = ' + GAP_CHOICES[gapIdx] + '　種 ' + seedv + '　進んだ距離 ' + fmtN(flyZ, 1), 36, height - 96, CYAN, 14);
  hudNote('距離関数は柱 1 本 + 輪 + 球 + 床だけ。くり返しで無限に並ぶ', 36, height - 70, INK, 13);
  hudNote('影・AO・霧は 10 と同じ。床のうねりは傾きのぶん距離を小さくしている', 36, height - 46, DIMC, 13);
  hudEnd();
}
function keyPressed() {
  if (key === UP_ARROW) kIdx = Math.min(K_CHOICES.length - 1, kIdx + 1);
  if (key === DOWN_ARROW) kIdx = Math.max(0, kIdx - 1);
  if (key === RIGHT_ARROW) gapIdx = Math.min(GAP_CHOICES.length - 1, gapIdx + 1);
  if (key === LEFT_ARROW) gapIdx = Math.max(0, gapIdx - 1);
  if (key === ' ') flyOn = !flyOn;
  if (key === 'n' || key === 'N') newSeed(seedv + 1);
  if (key === 's' || key === 'S') wantSave = true;
  return false;
}

// やってみよう
// 1. k を 0 と 1.0 でくらべよう。柱の根もとと輪のつけ根はどう変わる？
// 2. mapScene の柱を sdTorus3 や sdBall3 に変えて、自分の風景を作ろう（JS の sceneJS は自己テスト用）
// 3. 床の 0.15（うねりの高さ）を大きくすると、sqrt(1.0 + slope * slope) で割る意味がわかる（割らないと床に穴があく）
// 4. ro の高さ 1.45 や、霧の 0.045 を変えると、風景の雰囲気はどう変わる？

// ---- 自己テスト（JS の同じ式で）
function selfTest() {
  selfTestResults = [];
  rngPush(1111); let per = true, below = true;
  for (let i = 0; i < 2000; i++) {
    let gap = GAP_CHOICES[i % 4], p = [rndRange(-20, 20), rndRange(-0.5, 4), rndRange(-20, 20)], d = sceneJS(p, gap, 0.4);
    if (!near(sceneJS([p[0] + gap, p[1], p[2]], gap, 0.4), d, 1e-9) || !near(sceneJS([p[0], p[1], p[2] - 2 * gap], gap, 0.4), d, 1e-9)) per = false;
    if (!(d <= sceneJS(p, gap, 0) + 1e-12)) below = false;
  }
  rngPop();
  check('風景は横にも奥にも間隔ごとにくり返す：d(p + 間隔) = d(p)（2000 点、4 つの間隔、1e-9）', per);
  check('なめらかな min を使った風景の距離 ≤ ふつうの min の距離（とけた部分がふくらむだけ、2000 点）', below);
  let ortho = true;
  for (let i = 0; i < 100; i++) {
    let ya = i * 0.37, pa = -0.5 + (i % 10) * 0.14, ro = [0, 1, 0], fw = [Math.sin(ya) * Math.cos(pa), Math.sin(pa), -Math.cos(ya) * Math.cos(pa)];
    let f = v3norm(fw), r = v3norm(v3cross(f, [0, 1, 0])), up = v3cross(r, f);
    if (!near(v3dot(r, f), 0, 1e-12) || !near(v3dot(up, f), 0, 1e-12) || !near(v3len(up), 1, 1e-12) || !near(v3len(camRayDir(ro, v3add(ro, fw), 0.3, -0.2, 1.3)), 1, 1e-12)) ortho = false;
  }
  check('カメラの向き（前・右・上）は互いに直角で長さ 1、光線の向きも長さ 1（100 通り）', ortho);
  let gap = 3, de = (p) => sceneJS(p, gap, 0.4), down = traceRay([gap / 2, 5, gap / 2], [0, -1, 0], de, 128, 40);
  check('柱と柱のまん中（うねりの高さ 0）から真下へ：床に t = 5 で当たる（5e-3）', down.hit && near(down.t, 5, 5e-3));
  rngPush(1112); let noPass = true, hits = 0;
  for (let i = 0; i < 200; i++) {
    let ro = [gap / 2, 1.45, rndRange(-5, 5)], rd = v3norm([rndRange(-1, 1), rndRange(-0.6, 0.2), rndRange(-1, 1)]), t = 0;
    for (let k = 0; k < 128; k++) { let d = de(v3add(ro, v3mul(rd, t))); if (d < -1e-9) noPass = false; if (d < 1e-4 + 5e-4 * t) { hits++; break; } t += d; if (t > 70) break; }
  }
  rngPop();
  check('200 本の光線：どの歩みの点も物の外（うねった床を突き抜けない）、120 本以上が当たる', noPass && hits >= 120);
  let colors = (sd) => { seedRng(sd); let o = [rndInt(289), rndInt(289)], s = ''; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) s += Math.floor(hash2i(i + o[0], j + o[1]) * 4); return s; };
  check('同じ種なら同じ色の並び（8 × 8 のマス）、ちがう種ならちがう', colors(3) === colors(3) && colors(3) !== colors(4));
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS11));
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
// ---- 格子の点ごとの乱数（ハッシュ関数）と値ノイズ。整数の計算だけなので GPU（32 ビットの小数）でも JS でも同じ値
// permute(x) = (34x² + x) を 289 で割った余り。2 回使って (i, j) を 0〜288 の数にし、289 で割る
function mod289(x) { return x - 289 * Math.floor(x / 289); }
function permute289(x) { return mod289((x * 34 + 1) * x); }
function hash2i(i, j) { return permute289(mod289(permute289(mod289(i)) + mod289(j))) / 289; }   // 0〜288/289
function valueNoise(x, y) {            // 格子の 4 つの角の乱数を、なめらかな重み（3t² − 2t³）で混ぜる → 0〜1
  let ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  let ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  let a = hash2i(ix, iy), b = hash2i(ix + 1, iy), c = hash2i(ix, iy + 1), d = hash2i(ix + 1, iy + 1);
  return mixv(mixv(a, b, ux), mixv(c, d, ux), uy);
}
function fbm2(x, y, oct) {             // fBm：細かさ 2 倍・強さ 1/2 のノイズを oct 枚重ねて、合計の強さで割る（0〜1）
  let s = 0, amp = 0.5, tot = 0;
  for (let i = 0; i < 8; i++) {
    if (i >= oct) break;
    s += amp * valueNoise(x, y); tot += amp;
    x = x * 2 + 17; y = y * 2 + 31; amp *= 0.5;
  }
  return s / tot;
}
function glslHash() { return `
  float mod289(float x) { return x - 289.0 * floor(x / 289.0); }
  float permute289(float x) { return mod289((x * 34.0 + 1.0) * x); }
  float hash2i(float i, float j) { return permute289(mod289(permute289(mod289(i)) + mod289(j))) / 289.0; }
  float valueNoise(vec2 p) {
    vec2 ip = floor(p);
    vec2 f = p - ip;
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash2i(ip.x, ip.y);
    float b = hash2i(ip.x + 1.0, ip.y);
    float c = hash2i(ip.x, ip.y + 1.0);
    float d = hash2i(ip.x + 1.0, ip.y + 1.0);
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }
  float fbm2(vec2 p, int oct) {
    float s = 0.0;
    float amp = 0.5;
    float tot = 0.0;
    for (int i = 0; i < 8; i++) {
      if (i >= oct) break;
      s += amp * valueNoise(p);
      tot += amp;
      p = p * 2.0 + vec2(17.0, 31.0);
      amp *= 0.5;
    }
    return s / tot;
  }
`; }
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
  float gLastT;                               // 当たらなかったときに、最後に進んでいた距離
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
    gLastT = t;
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
