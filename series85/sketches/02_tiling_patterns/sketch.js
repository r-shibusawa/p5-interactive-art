// ============================================
// 02 敷き詰めと回転 ─ 座標に N をかけて fract（小数部分）を取ると、画面が N × N のマスに分かれ、どのマスにも同じ 0〜1 の座標ができる。
// floor（整数部分）はマスの番号。番号からハッシュ関数で乱数を作り、マスごとに 90° 単位の回転・反転・色を変えると、
// 1 つの小さな模様から大きな模様ができる（ハッシュは整数だけの計算なので GPU でも JS でも同じ値）
// 1 回転 / 2 市松に鏡 / 3 回転 + 色 / 4 ゆっくり回る ／ ↑↓ マスの数 ／ N 種を変える ／ S 画像を保存
// ============================================

const FS02 = glslTop() + glslHash() + glslSdf2() + `
  uniform vec2 uRes;
  uniform float uCells;
  uniform vec2 uSeedOff;
  uniform int uMode;
  uniform float uTime;
  void main() {
    vec2 p = vUv * vec2(uCells * uRes.x / uRes.y, uCells);   // マスの単位の座標
    vec2 id = floor(p);                                      // マスの番号
    vec2 q = fract(p) - 0.5;                                 // マスの中の座標（−0.5〜0.5）
    float h = hash2i(id.x + uSeedOff.x, id.y + uSeedOff.y);  // マスごとの乱数（0〜1）
    float turn = floor(h * 4.0);                             // 0, 1, 2, 3 回の 90° 回転
    if (uMode == 1) {
      if (mod(id.x + id.y, 2.0) > 0.5) q.x = -q.x;           // 市松の位置だけ鏡に映す（乱数なし）
    } else if (uMode == 3) {
      q = rot2(q, turn * 1.5707963 + smoothstep(0.2, 0.8, fract(0.15 * uTime + h)) * 1.5707963);
    } else {
      q = rot2(q, turn * 1.5707963);
    }
    float band = sdSeg(q, vec2(-0.5, -0.5), vec2(0.5, 0.5)) - 0.09;   // ★ マスの模様：斜めの帯
    float dotD = sdDisk(q - vec2(0.27, -0.27), 0.11);                  //   と、片側の点
    vec3 c1 = vec3(1.0, 0.66, 0.24);
    vec3 c2 = vec3(0.25, 0.86, 1.0);
    if (uMode == 2) {                                        // 色もマスごとに（別の乱数）
      float h2 = hash2i(id.x + uSeedOff.x + 101.0, id.y + uSeedOff.y);
      c1 = mix(vec3(1.0, 0.55, 0.2), vec3(0.75, 0.55, 1.0), step(0.5, h2));
      c2 = mix(vec3(0.25, 0.86, 1.0), vec3(1.0, 0.9, 0.6), step(0.7, h2));
    }
    float aa = 1.5 * uCells / uRes.y;                        // 1.5 画素ぶんのなめらかさ
    vec3 col = vec3(0.04, 0.06, 0.16);
    col = mix(col, c1, 1.0 - smoothstep(-aa, aa, band));
    col = mix(col, c2, 1.0 - smoothstep(-aa, aa, dotD));
    gl_FragColor = vec4(col, 1.0);
  }
`;
const MODE_NAMES = ['マスごとに 90° × (0〜3) 回転', '市松の位置だけ鏡に映す（乱数なし）', '回転 + マスごとの色', 'ゆっくり回る（マスごとに時刻をずらす）'];
const CELL_CHOICES = [3, 4, 6, 8, 12, 16, 24];   // ★ 縦のマスの数の候補
let prog = null, modeNo = 0, cellIdx = 3, seedv = 2, seedOff = [0, 0], tNow = 0, wantSave = false;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS02, (s) => s.setUniform('uCells', 8));
  selfTest();
  newSeed(seedv);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function seedOffsets(sd) { seedRng(sd); return [rndInt(289), rndInt(289)]; }   // 種 → ハッシュの番号のずらし
function newSeed(sd) { seedv = sd; seedOff = seedOffsets(sd); }
function turnOf(i, j, off) { return Math.floor(hash2i(i + off[0], j + off[1]) * 4); }   // シェーダーと同じ回転の回数

function draw() {
  background(...BG);
  tNow += deltaTime / 1000;
  fullRect(prog, (s) => { s.setUniform('uCells', CELL_CHOICES[cellIdx]); s.setUniform('uSeedOff', seedOff); s.setUniform('uMode', modeNo); s.setUniform('uTime', tNow); });
  if (wantSave) { saveCanvas('tiling_seed' + seedv, 'png'); wantSave = false; }
  hudBegin();
  hudTitle('敷き詰めと回転：fract でくり返し、マスごとに変える', '1 回転 / 2 市松に鏡 / 3 回転 + 色 / 4 ゆっくり回る　↑↓ マスの数　N 種を変える　S 画像を保存');
  let nC = CELL_CHOICES[cellIdx], nx = Math.ceil((nC * width) / height), cnt = [0, 0, 0, 0];
  for (let j = 0; j < nC; j++) for (let i = 0; i < nx; i++) cnt[turnOf(i, j, seedOff)]++;
  hudPanel(20, height - 132, 560, 102);
  hudNote((modeNo + 1) + '. ' + MODE_NAMES[modeNo], 36, height - 102, INK, 16);
  hudNote('種 ' + seedv + '（ずらし ' + seedOff[0] + ', ' + seedOff[1] + '）　マス ' + nx + ' × ' + nC + ' = ' + nx * nC + ' 個', 36, height - 76, CYAN, 14);
  hudNote('回転の回数ごとのマスの数（JS で同じハッシュ）：0 回 ' + cnt[0] + '　1 回 ' + cnt[1] + '　2 回 ' + cnt[2] + '　3 回 ' + cnt[3], 36, height - 50, DIMC, 13);
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '4') modeNo = +key - 1;
  if (key === UP_ARROW) cellIdx = Math.min(CELL_CHOICES.length - 1, cellIdx + 1);
  if (key === DOWN_ARROW) cellIdx = Math.max(0, cellIdx - 1);
  if (key === 'n' || key === 'N') newSeed(seedv + 1);
  if (key === 's' || key === 'S') wantSave = true;
  return false;
}

// やってみよう
// 1. マスの模様（band と dotD）を変えよう。例：点を 2 つにする、帯を細くする。全体の模様はどう変わる？
// 2. floor(h * 4.0) を floor(h * 2.0) にすると、回転は 0° と 90° だけになる
// 3. 2 の市松の鏡は乱数を使わない。それでも規則正しい大きな模様ができるのはなぜ？
// 4. N で種を変えても、同じ種にもどせば同じ絵になることを確かめよう

// ---- 自己テスト（JS の同じハッシュで）
function selfTest() {
  selfTestResults = [];
  rngPush(202); let intOk = true;
  for (let k = 0; k < 2000; k++) { let i = rndInt(4000) - 2000, j = rndInt(4000) - 2000, v = hash2i(i, j) * 289; if (!(near(v, Math.round(v), 1e-9) && v >= 0 && v <= 288)) intOk = false; }
  rngPop();
  check('ハッシュ：2000 個の整数の組（負の数も）で、289 倍すると 0〜288 の整数（小数の誤差なし → GPU と同じ値）', intOk);
  let off = seedOffsets(5), cnt = [0, 0, 0, 0];
  for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) cnt[turnOf(i, j, off)]++;
  check('64 × 64 のマスで、回転 0・1・2・3 回はどれも 18%〜32% 使われる（かたよりが小さい）', cnt.every((c) => c > 0.18 * 4096 && c < 0.32 * 4096));
  let table = (sd) => { let o = seedOffsets(sd), s = 0; for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) s = (s * 31 + turnOf(i, j, o)) % 1000000007; return s; };
  check('同じ種なら同じ回転の表（32 × 32 の整数のハッシュが一致）、ちがう種ならちがう表', table(7) === table(7) && table(7) !== table(8));
  let rotOk = true;
  for (let k = 0; k < 100; k++) { let x = Math.cos(k), y = Math.sin(3 * k) * 0.4, q = [x, y]; for (let r = 0; r < 4; r++) q = rot2(q[0], q[1], Math.PI / 2); if (!near(q[0], x, 1e-12) || !near(q[1], y, 1e-12)) rotOk = false; }
  check('90° の回転を 4 回すると元にもどる（100 点で 1e-12）', rotOk);
  rngPush(203); let cellOk = true;
  for (let k = 0; k < 2000; k++) { let x = rndRange(-30, 30), q = fract1(x) - 0.5, id = Math.floor(x); if (!(q >= -0.5 && q < 0.5) || !near(id + q + 0.5, x, 1e-9)) cellOk = false; }
  rngPop();
  check('マスの番号 floor(x) とマスの中の座標 fract(x) − 0.5 から元の x にもどせる（2000 点）', cellOk);
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS02));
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
