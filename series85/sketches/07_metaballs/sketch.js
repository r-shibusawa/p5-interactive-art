// ============================================
// 07 メタボール ─ 点ごとに「近いほど強い影響」r²/距離² を作って全部足し、合計がしきい値 T を超えるところを塗る（陰関数）。
// 点が近づくと影響が重なって、形がくっつく。距離関数とのちがい：この合計は「距離」ではない（中心では無限に大きく、
// 1-リプシッツでもない）ので、05 のようにレイマーチングで「その値だけ進む」ことはできない
// 1 塗る / 2 影響の等高線 / 3 くらべる：円の距離関数をなめらかな min でつないだもの ／ ↑↓ しきい値 T ／ マウス 点を 1 つ動かす ／ スペース 止める ／ N 種
// ============================================

const MAXB = 8;                        // ★ 点の数（シェーダーの配列の大きさと同じ）
const FS07 = glslTop() + glslSdf2() + `
  uniform vec2 uRes;
  uniform vec3 uBalls[8];   // (x, y, 半径 r)
  uniform int uMode;
  uniform float uT;
  float fieldAt(vec2 p) {                    // 影響の合計 F = Σ r² / |p − c|²
    float s = 0.0;
    for (int i = 0; i < 8; i++) {
      vec2 d = p - uBalls[i].xy;
      s += uBalls[i].z * uBalls[i].z / max(dot(d, d), 1e-6);
    }
    return s;
  }
  float blendedDist(vec2 p) {                // くらべる用：円の距離関数を、なめらかな min でつなぐ
    float d = 1e3;
    for (int i = 0; i < 8; i++) d = softMin(d, sdDisk(p - uBalls[i].xy, uBalls[i].z * 1.4), 0.12);
    return d;
  }
  void main() {
    vec2 p = (vUv * uRes - 0.5 * uRes) / uRes.y * 2.4;
    float F = fieldAt(p);
    vec3 col = vec3(0.035, 0.05, 0.14);
    float aa = 3.0 / uRes.y;
    if (uMode == 0) {
      col += vec3(0.1, 0.35, 0.5) * clamp(F / uT, 0.0, 1.0) * 0.6;                 // まわりのぼんやりした光
      float inside = smoothstep(uT * 0.97, uT * 1.03, F);
      col = mix(col, mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.9, 0.7), clamp((F - uT) / (3.0 * uT), 0.0, 1.0)), inside);
    } else if (uMode == 1) {
      float lv = log2(F / uT);                                                     // 2 倍ごとに 1 本の等高線
      col = mix(col, vec3(0.25, 0.85, 1.0), (1.0 - smoothstep(0.0, 0.06, abs(fract(lv + 0.5) - 0.5))) * 0.8);
      col = mix(col, vec3(1.0, 0.66, 0.24), 1.0 - smoothstep(0.0, 0.08, abs(lv)));
    } else {
      float d = blendedDist(p);
      col = mix(col, vec3(0.06, 0.1, 0.24), 0.5 + 0.5 * cos(60.0 * d));
      col = mix(col, vec3(0.3, 0.88, 1.0), 1.0 - smoothstep(-aa, aa, d));
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;
const MODE_NAMES = ['F ≥ T のところを塗る（メタボール）', '影響 F の等高線（2 倍ごと。アンバー = F = T）', 'くらべる：円の距離関数をなめらかな min でつないだ形'];
let prog = null, modeNo = 0, thrT = 1, seedv = 4, paths = [], tNow = 0, runOn = true;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); pixelDensity(1);
  prog = makeShaderSafe(FS07, (s) => { s.setUniform('uT', 1); s.setUniform('uBalls', new Array(24).fill(0.1)); });
  selfTest();
  newSeed(seedv);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makePaths(sd) {               // 点ごとのゆっくりした動き（リサージュ曲線）の係数。乱数を決まった順に引く
  seedRng(sd); let out = [];
  for (let i = 0; i < MAXB; i++) out.push({ ax: rndRange(0.4, 1.6), ay: rndRange(0.25, 0.8), fx: rndRange(0.15, 0.5), fy: rndRange(0.15, 0.5), px: rndRange(0, 6.283), py: rndRange(0, 6.283), r: rndRange(0.1, 0.2) });
  return out;
}
function newSeed(sd) { seedv = sd; paths = makePaths(sd); }
function ballsAt(t, ps, mouseBall) {   // 時刻 t の点 [x, y, r] の列。mouseBall があれば 0 番をそこへ
  let b = ps.map((q) => [q.ax * Math.sin(q.fx * t + q.px), q.ay * Math.cos(q.fy * t + q.py), q.r]);
  if (mouseBall) { b[0][0] = mouseBall[0]; b[0][1] = mouseBall[1]; }
  return b;
}
function fieldJS(x, y, balls) { let s = 0; for (let b of balls) { let d2 = (x - b[0]) ** 2 + (y - b[1]) ** 2; s += (b[2] * b[2]) / Math.max(d2, 1e-6); } return s; }
function mouseBallPos() { if (mouseX === 0 && mouseY === 0) return null; let u = height / 2.4; return [(clampv(mouseX, 0, width) - width / 2) / u, (height / 2 - clampv(mouseY, 0, height)) / u]; }

function draw() {
  background(...BG);
  if (runOn) tNow += deltaTime / 1000;
  let balls = ballsAt(tNow, paths, mouseBallPos());
  fullRect(prog, (s) => { s.setUniform('uBalls', balls.flat()); s.setUniform('uMode', modeNo); s.setUniform('uT', thrT); });
  hudBegin();
  hudTitle('メタボール：影響の合計がしきい値を超えるところ', '1 塗る / 2 等高線 / 3 くらべる（距離関数）　↑↓ しきい値 T　マウス 点を 1 つ動かす　スペース 止める　N 種');
  hudPanel(20, height - 124, 480, 94);
  hudNote((modeNo + 1) + '. ' + MODE_NAMES[modeNo], 36, height - 94, INK, 14);
  hudNote('F(p) = Σ rᵢ² / |p − cᵢ|²　T = ' + fmtN(thrT, 2) + '　点 ' + MAXB + ' 個　種 ' + seedv, 36, height - 68, CYAN, 14);
  hudNote('F = 1 は、点が 1 つだけならちょうど半径 r の円', 36, height - 44, DIMC, 13);
  // ---- 右下：0 番の点を通る横 1 本の F
  let y0 = balls[0][1], pg = { x: width - 470, y: height - 252, w: 420, h: 140, x0: -2.2, x1: 2.2, y0: 0, y1: 4 };
  plotFrame(pg, '横の位置 x（0 番の点の高さで切った断面）', '影響の合計 F（4 で切る）　アンバー = T。中心で無限に大きい → 距離ではない');
  hudG.stroke(...AMB); hudG.strokeWeight(1.5); hudG.line(pg.x, gY(pg, thrT), pg.x + pg.w, gY(pg, thrT));
  plotFn(pg, (x) => Math.min(4, fieldJS(x, y0, balls)), CYAN, 2, 400);
  hudEnd();
}
function keyPressed() {
  if (key >= '1' && key <= '3') modeNo = +key - 1;
  if (key === UP_ARROW) thrT = Math.min(3, +(thrT * 1.25).toFixed(3));
  if (key === DOWN_ARROW) thrT = Math.max(0.3, +(thrT / 1.25).toFixed(3));
  if (key === ' ') runOn = !runOn;
  if (key === 'n' || key === 'N') newSeed(seedv + 1);
  return false;
}

// やってみよう
// 1. マウスの点を別の点に近づけよう。くっつき始める距離は、T を下げると遠くなる
// 2. 影響を r² / 距離² から r / 距離 に変えると、くっつき方はどう変わる？（シェーダーと fieldJS の両方を変える）
// 3. 3 の距離関数版とくらべよう。形は似ているが、こちらは「距離」なので 3D のレイマーチングにも使える
// 4. 等高線（2）の間隔が、点の近くでせまく、遠くで広いのはなぜ？

// ---- 自己テスト（JS の同じ式で）
function selfTest() {
  selfTestResults = [];
  let ps = makePaths(11), bs = ballsAt(3.7, ps, null);
  rngPush(707); let geEach = true, mono = true;
  for (let i = 0; i < 2000; i++) {
    let x = rndRange(-2, 2), y = rndRange(-1.2, 1.2), F = fieldJS(x, y, bs);
    for (let b of bs) if (!(F >= fieldJS(x, y, [b]))) geEach = false;
    if (!(fieldJS(x, y, bs.slice(0, 5)) <= fieldJS(x, y, bs.slice(0, 6)))) mono = false;
  }
  rngPop();
  check('影響の合計 F は、どの 1 つの点の影響以上（2000 点 × 8 個）', geEach);
  check('点を 1 つ足すと F は減らない（5 個 → 6 個、2000 点）', mono);
  let one = [[0.3, -0.2, 0.15]], okOne = true;
  for (let k = 0; k < 36; k++) { let a = (k * Math.PI) / 18; if (!near(fieldJS(0.3 + 0.15 * Math.cos(a), -0.2 + 0.15 * Math.sin(a), one), 1, 1e-12) || !near(fieldJS(0.3 + 0.45 * Math.cos(a), -0.2 + 0.45 * Math.sin(a), one), 1 / 9, 1e-12)) okOne = false; }
  check('点が 1 つなら、半径 r の円の上で F = 1、3r で F = 1/9（36 方向、閉じた式）', okOne);
  let r = 0.15, Dc = 2 * Math.SQRT2 * r, mid = (D) => fieldJS(0, 0, [[-D / 2, 0, r], [D / 2, 0, r]]);
  check('同じ大きさの 2 点のまん中の F = 8r²/D²：くっつくのは D ≤ 2√2·r のとき（その少し内と外で確かめる）', near(mid(0.5), (8 * r * r) / 0.25, 1e-12) && mid(Dc * 0.99) > 1 && mid(Dc * 1.01) < 1);
  let viol = false; for (let k = 1; k < 50 && !viol; k++) { let x = 0.3 + 0.004 * k; if (Math.abs(fieldJS(x, -0.2, one) - fieldJS(x + 0.001, -0.2, one)) > 0.001) viol = true; }
  check('F は距離関数ではない：点の近くでは、0.001 動くと F が 0.001 より大きく変わる組がある（1-リプシッツでない）', viol);
  let dig = (sd) => { let b = ballsAt(5.5, makePaths(sd), null), s = 0; for (let q of b) for (let v of q) s = (s * 31 + Math.round(v * 1e6)) % 1000000007; return s; };
  check('同じ種なら同じ動き（時刻 5.5 の位置を 1e-6 に丸めて一致）、ちがう種ならちがう', dig(21) === dig(21) && dig(21) !== dig(22));
  check('シェーダーがコンパイルでき、画用紙の全部の画素を塗った（void main を含む）', shaderCheck(prog, FS07));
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
