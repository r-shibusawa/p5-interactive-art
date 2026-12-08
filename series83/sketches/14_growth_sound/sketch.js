// ============================================
// 14 育つ音 🔊 ─ 02 の DLA を育てながら、粒がくっつくたびに音を鳴らす。
// くっついた場所の高さ（画面の上ほど高い音、5 音の音階に合わせる）、中心からの距離で音色（近い = やわらかい正弦波 → 遠い = 角ばった音）、左右の位置で左右の耳。
// 0.1 秒ごとの拍に、そのあいだにくっついた粒があれば 1 音だけ鳴らす。育つのが速いと拍が埋まり、遅いとまばらになる：成長の速さがリズムになる
// クリック 音を出す / ↑↓ 育つ速さ / M 音を消す ⇔ 出す / N 新しい種 / R 最初から / S 画像を保存
// ============================================

const N14 = 241;                          // ★ マス目の大きさ
const CAP14 = 6000;                       // ★ 粒の数の上限
const SPEEDS14 = [800, 3000, 12000, 40000];   // ★ 1 コマに歩かせる歩数の候補（育つ速さ）
const TICK = 6;                           // ★ 拍の長さ（コマ数。6 コマ = 0.1 秒）
const SCALE = [0, 3, 5, 7, 10];           // ★ 5 音の音階（短調のペンタトニック、半音の数）
const BASE = 196;                         // ★ いちばん低い音の高さ（Hz）
let spI14 = 1, seed14 = 1, dla14 = null, img14 = null, mute14 = false, pend14 = null, roll14 = [], last14 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  restart14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() {
  dla14 = makeDla(N14, seed14, 1, CAP14); roll14 = []; pend14 = null;
  img14 = createImage(N14, N14); img14.loadPixels();
  for (let i = 0; i < N14 * N14; i++) img14.pixels.set([PANEL[0], PANEL[1], PANEL[2], 255], i * 4);
  paint14(dla14.c, dla14.c, 0); img14.updatePixels();
}
function pitchOf(y, N) {                  // 高さ → 音の高さ：上ほど高い。3 オクターブを 15 段に分けて、5 音の音階に合わせる
  let k = Math.min(14, Math.floor(((N - 1 - y) / N) * 15)), oct = Math.floor(k / 5);
  return BASE * Math.pow(2, (12 * oct + SCALE[k % 5]) / 12);
}
function waveOf(t) { return t < 0.34 ? 'sine' : t < 0.67 ? 'triangle' : 'square'; }   // 中心からの距離の割合 → 音色
function tickGate(frame, last, tick) { return frame - last >= tick; }   // 前に鳴らしてから 1 拍たったか
function waveCol(w) { return w === 'sine' ? LEAF : w === 'triangle' ? OCHRE : CORAL; }
function paint14(x, y, k) { let t = Math.hypot(x - dla14.c, y - dla14.c) / (N14 / 2), c = waveCol(waveOf(t)); img14.pixels.set([c[0], c[1], c[2], 255], (y * N14 + x) * 4); }

function draw() {
  paperBoard();
  hudTitle('育つ音 🔊：くっついた位置の高さが音の高さ、中心からの距離が音色、成長の速さがリズム', 'クリック 音を出す　↑↓ 育つ速さ　M 音を消す ⇔ 出す　N 新しい種　R 最初から　S 画像を保存　（音量は小さめから）');
  let got = dlaRun(dla14, SPEEDS14[spI14]);
  for (let [x, y, k] of got) { paint14(x, y, k); pend14 = [x, y, k]; }
  if (got.length) img14.updatePixels();
  if (pend14 && tickGate(frameCount, last14, TICK)) {          // 拍が来た：最後にくっついた粒の音を 1 つだけ
    let [x, y] = pend14, t = Math.hypot(x - dla14.c, y - dla14.c) / (N14 / 2), f = pitchOf(y, N14), w = waveOf(t);
    if (!mute14) playTone(f, w === 'square' ? 0.12 : 0.3, 0.35, w, (x / N14) * 2 - 1);
    roll14.push([frameCount, f, w]); if (roll14.length > 200) roll14.shift(); pend14 = null; last14 = frameCount;
  }
  let S = Math.min(height - 140, 640), ox = 40, oy = 100;
  noSmooth(); image(img14, ox, oy, S, S); smooth();
  noFill(); stroke(...LINEC); for (let q of [0.34, 0.67]) circle(ox + S / 2, oy + S / 2, q * S);
  // ---- 右：音の巻物（横 = 時間、縦 = 音の高さ）
  let rx = ox + S + 40, g = { x: rx + 40, y: oy + 150, w: width - rx - 80, h: S - 260 };
  panelBox(rx, oy, width - rx - 30, 120);
  note('粒 ' + dla14.count + ' / ' + CAP14 + (dla14.done ? '（上限か端：止まった）' : '') + '　速さ 1 コマ ' + SPEEDS14[spI14] + ' 歩', rx + 16, oy + 30, INK, 15);
  note(audioCtx && audioCtx.state === 'running' ? (mute14 ? '音：消している（M）' : '音：出ている（全体の音量 ' + MASTER + '）') : 'クリックすると音が出ます', rx + 16, oy + 58, mute14 || !audioCtx ? CORAL : LEAF, 15);
  note('音色：緑 = 正弦波（中心の近く）黄土 = 三角波　サンゴ = 矩形波（遠く）', rx + 16, oy + 86, DIMC, 13);
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  for (let k = 0; k <= 15; k++) { let y = g.y + g.h - (k / 15) * g.h; stroke(...GRIDC); line(g.x, y, g.x + g.w, y); }
  let span = 600; noStroke();
  for (let [fr, f, w] of roll14) { let age = frameCount - fr; if (age > span) continue; let k = 12 * Math.log2(f / BASE) / 36; fill(...waveCol(w)); rect(g.x + g.w - (age / span) * g.w - 4, g.y + g.h - k * g.h - 5, 8, 8, 2); }
  note('最後の 10 秒の音（右が今）。上ほど高い音', g.x, g.y - 10, INK, 13);
  let recent = roll14.filter((q) => frameCount - q[0] < 120).length;
  note('いまの 2 秒に鳴った音 ' + recent + ' / 拍は 20（0.1 秒ごと）', g.x, g.y + g.h + 24, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  if (key === UP_ARROW) spI14 = Math.min(SPEEDS14.length - 1, spI14 + 1);
  if (key === DOWN_ARROW) spI14 = Math.max(0, spI14 - 1);
  if (key === 'm' || key === 'M') mute14 = !mute14;
  if (key === 'n' || key === 'N') { seed14++; restart14(); }
  if (key === 'r' || key === 'R') restart14();
  if (key === 's' || key === 'S') saveCanvas('growth_sound', 'png');
  return false;
}

// やってみよう
// 1. 速さを最小にすると、拍がまばらになる。最大にすると、ほぼ毎拍鳴る
// 2. はじめは中心の近くでくっつくのでやわらかい音、育つにつれて角ばった音が増えていく
// 3. SCALE を [0, 2, 4, 7, 9]（長調のペンタトニック）にすると、雰囲気はどう変わる？
// 4. 04 の空間コロニゼーションで、枝が伸びるたびに音を鳴らすには？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okMono = true, okScale = true, allowed = new Set();
  for (let o = 0; o < 3; o++) for (let s of SCALE) allowed.add(Math.round(BASE * Math.pow(2, (12 * o + s) / 12) * 1e6));
  for (let y = 0; y < N14; y++) { let f = pitchOf(y, N14); if (y > 0 && f > pitchOf(y - 1, N14)) okMono = false; if (!allowed.has(Math.round(f * 1e6))) okScale = false; }
  check('画面の上ほど音が高い（下へ行くと、高くならない）', okMono && pitchOf(0, N14) > pitchOf(N14 - 1, N14));
  check('どの音も 5 音の音階（3 オクターブ ' + allowed.size + ' 音）のどれか', okScale && allowed.size === 15);
  check('音色：中心の近く = 正弦波、まん中 = 三角波、遠く = 矩形波', waveOf(0.1) === 'sine' && waveOf(0.5) === 'triangle' && waveOf(0.9) === 'square');
  let notes = 0, last = -1e9; for (let fr = 0; fr < 600; fr++) if (tickGate(fr, last, TICK)) { notes++; last = fr; }
  let notes2 = 0, last2 = -1e9; for (let fr = 0; fr < 600; fr += 20) if (tickGate(fr, last2, TICK)) { notes2++; last2 = fr; }
  check('毎コマくっついても、鳴るのは 1 拍に 1 音まで（600 コマで ' + notes + ' 音 = 600/6）。まばらなら全部鳴る（' + notes2 + ' 音）', notes === 100 && notes2 === 30);
  let a = makeDla(121, 2, 1, 600), b = makeDla(121, 2, 1, 600); while (!a.done) dlaRun(a, 1e5); while (!b.done) dlaRun(b, 1e5);
  check('同じ種 → 同じ形（同じ音の並び）、600 粒すべてがつながっている', occHash(a.occ) === occHash(b.occ) && floodCount(a.occ, 121, 60 * 121 + 60) === 600);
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
// ---- マス目の上で育てる道具（N × N のマス。番号 i = y·N + x）
function makeDla(N, sd, stick, cap) {   // 拡散律速凝集：まん中に 1 粒。歩く粒子を円から放し、かたまりのとなりに来たらくっつく
  let st = { N, r: makeRng(sd), stick: stick === undefined ? 1 : stick, cap: cap || 1e9, occ: new Int32Array(N * N).fill(-1), count: 0, rmax: 0, c: N >> 1, wx: 0, wy: 0, walking: false, done: false, steps: 0, xs: [], ys: [], sr2: 0 };
  dlaStickAt(st, st.c, st.c); return st;
}
function dlaStickAt(st, x, y) {
  st.occ[y * st.N + x] = st.count; st.count++; st.xs.push(x); st.ys.push(y);
  st.rmax = Math.max(st.rmax, Math.hypot(x - st.c, y - st.c)); st.sr2 += (x - st.c) ** 2 + (y - st.c) ** 2;   // sr2：中心からの距離の 2 乗の合計（回転半径に使う）
  if (st.count >= st.cap || st.rmax >= st.N / 2 - 12) st.done = true;     // ★ 上限：粒の数か、かたまりの大きさ
}
function dlaTouch(st, x, y) {           // 上下左右のどれかがかたまりか
  let N = st.N, o = st.occ, i = y * N + x;
  return o[i - 1] >= 0 || o[i + 1] >= 0 || o[i - N] >= 0 || o[i + N] >= 0;
}
function dlaLaunch(st) {                // かたまりのすぐ外の円の上から放す
  let a = rndOf(st.r) * 2 * Math.PI, R0 = st.rmax + 5;
  st.wx = st.c + Math.round(R0 * Math.cos(a)); st.wy = st.c + Math.round(R0 * Math.sin(a)); st.walking = true;
}
function dlaRun(st, budget) {           // 歩数 budget だけ進める → このあいだにくっついた粒 [[x, y, 番号], …]
  let out = [], N = st.N, DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  while (budget-- > 0 && !st.done) {
    if (!st.walking) dlaLaunch(st);
    let dx = st.wx - st.c, dy = st.wy - st.c, r = Math.hypot(dx, dy), kill = Math.min(st.N / 2 - 3, st.rmax * 2 + 30);
    st.steps++;
    if (r > kill) { st.walking = false; continue; }                       // 遠くへ行きすぎた粒は消して、放し直す
    if (r > st.rmax + 8) {                                                 // かたまりから遠いときは大またで（まだ当たらない距離だけ）
      let j = Math.floor(r - st.rmax - 6), a = rndOf(st.r) * 2 * Math.PI;
      st.wx = clampv(Math.round(st.wx + j * Math.cos(a)), 2, N - 3); st.wy = clampv(Math.round(st.wy + j * Math.sin(a)), 2, N - 3); continue;
    }
    let k = rndIntOf(st.r, 4), nx = st.wx + DX[k], ny = st.wy + DY[k];
    if (nx < 1 || ny < 1 || nx > N - 2 || ny > N - 2) { st.walking = false; continue; }
    if (st.occ[ny * N + nx] >= 0) continue;                              // かたまりの上には乗らない
    st.wx = nx; st.wy = ny;
    if (dlaTouch(st, nx, ny) && (st.stick >= 1 || rndOf(st.r) < st.stick)) {   // となりに来た → 粘り stick の確率でくっつく
      dlaStickAt(st, nx, ny); out.push([nx, ny, st.count - 1]); st.walking = false;
    }
  }
  return out;
}
function occHash(occ) { let h = hashStart(); for (let i = 0; i < occ.length; i++) if (occ[i] >= 0) { h = hashInts(h, i); h = hashInts(h, occ[i]); } return h; }   // 埋まったマス（−1 でない）だけ
function makeEden(N, sd, cap) {        // エデン成長：かたまりの縁（となりの空きマス）から 1 つ選んで埋める
  let st = { N, r: makeRng(sd), cap: cap || 1e9, occ: new Int32Array(N * N).fill(-1), count: 0, front: [], inF: new Uint8Array(N * N), done: false };
  edenFill(st, (N >> 1) * N + (N >> 1)); return st;
}
function edenFill(st, i) {
  let N = st.N; st.occ[i] = st.count++;
  for (let j of [i - 1, i + 1, i - N, i + N]) {
    let x = j % N, y = (j / N) | 0;
    if (x < 1 || y < 1 || x > N - 2 || y > N - 2 || st.occ[j] >= 0 || st.inF[j]) continue;
    st.inF[j] = 1; st.front.push(j);
  }
  if (st.count >= st.cap || !st.front.length) st.done = true;
}
function edenStep(st) {                 // 縁のマスを 1 つ（どれも同じ確率で）選んで埋める
  if (st.done) return -1;
  let k = rndIntOf(st.r, st.front.length), i = st.front[k];
  st.front[k] = st.front[st.front.length - 1]; st.front.pop(); st.inF[i] = 0;
  edenFill(st, i); return i;
}
function floodCount(occ, N, start) {    // start から上下左右に、埋まったマスだけをたどって届く数
  if (occ[start] < 0) return 0;
  let seen = new Uint8Array(N * N), stk = [start], c = 0; seen[start] = 1;
  while (stk.length) {
    let i = stk.pop(); c++;
    for (let j of [i - 1, i + 1, i - N, i + N]) if (j >= 0 && j < N * N && !seen[j] && occ[j] >= 0 && Math.abs((j % N) - (i % N)) <= 1) { seen[j] = 1; stk.push(j); }
  }
  return c;
}
function boxCount(isOn, x0, y0, L, s) {   // 一辺 L の正方形を一辺 s の箱に分け、1 マスでも入っている箱の数
  let n = 0;
  for (let by = 0; by < L; by += s) for (let bx = 0; bx < L; bx += s) {
    let hit = false;
    for (let y = by; y < by + s && !hit; y++) for (let x = bx; x < bx + s; x++) if (isOn(x0 + x, y0 + y)) { hit = true; break; }
    if (hit) n++;
  }
  return n;
}
function lineFit(xs, ys) {              // 最小二乗の直線 y = a + b·x
  let n = xs.length, mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += xs[i] / n; my += ys[i] / n; }
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
  let b = sxx > 0 ? sxy / sxx : 0; return { a: my - b * mx, b };
}
function boxDim(isOn, x0, y0, L, sizes) {   // ボックスカウント次元：log(箱の数) と log(1/s) の直線の傾き
  let lx = [], ly = [], cnt = [];
  for (let s of sizes) { let n = boxCount(isOn, x0, y0, L, s); cnt.push(n); lx.push(Math.log(1 / s)); ly.push(Math.log(Math.max(1, n))); }
  return { dim: lineFit(lx, ly).b, lx, ly, cnt };
}
function massDim(st) {                  // 質量–半径の次元：中心から半径 r の円に入る粒の数 ∝ r^D。r = 4 から rmax/2 まで 1.25 倍ずつ
  let lx = [], ly = [], d2 = st.xs.map((x, k) => (x - st.c) ** 2 + (st.ys[k] - st.c) ** 2).sort((a, b) => a - b), j = 0;
  for (let r = 4; r <= st.rmax * 0.5; r *= 1.25) { while (j < d2.length && d2[j] <= r * r) j++; lx.push(Math.log(r)); ly.push(Math.log(j)); }
  return lx.length >= 3 ? lineFit(lx, ly).b : NaN;
}
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）
const MASTER = 0.06;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.1, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playTone(freq, vol, dur, wave, pan) {   // 1 つの短い音：やわらかく立ち上がって消える。pan は −1（左）〜 1（右）
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime, gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.015); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur);
  let out = gn;
  if (audioCtx.createStereoPanner) { let pn = audioCtx.createStereoPanner(); pn.pan.value = clampv(pan || 0, -1, 1); gn.connect(pn); out = pn; }
  out.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'sine'; o.frequency.setValueAtTime(clampv(freq, 60, 4000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
