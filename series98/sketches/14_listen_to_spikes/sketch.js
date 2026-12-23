// ============================================
// 14 スパイクを音で聞く 🔊 ─ 実験室では、電極の信号をスピーカーにつなぎ、スパイクを「パチッ」という音で聞きながら細胞の好みをさがす。
// この細胞（模型）は、刺激が「受容野」（細胞が答える場所）に近いほどよく発火する：
//   発火の速さ r = b + a·exp(−d² / 2σ²) [Hz]　d = 刺激と受容野の中心の距離。受容野の場所は種で決まり、最初はかくしてある。
// スパイクは 1 ms ごとに確率 1 − exp(−r·1 ms) で出す（ポアソン過程）。出た直後の 2 ms は出ない（不応期）。乱数は種つき。
// スパイクが出たときの刺激の場所に点を打っていくと、受容野の地図ができる。
// クリック 音を出す（音量は小さめ）　マウス 刺激の場所（動かすまでは自動で動く）　H 受容野を見せる／かくす　C 点を消す　N 別の細胞　M 音を止める／出す　S 画像を保存
// ============================================

const BASE14 = 4, PEAK14 = 110;          // ★ b, a [Hz]
const SIGMA14 = 0.12;                    // ★ 受容野の広さ σ（刺激の枠の 1 辺を 1 として）
const REF14 = 2;                         // ★ 不応期 [ms]
const CLICK_MS14 = 1.2;                  // ★ 1 個のスパイクの音の長さ [ms]
let seed14 = 1, rfX14 = 0.5, rfY14 = 0.5, stimX14 = 0.5, stimY14 = 0.5, moved14 = false, show14 = false, mute14 = false;
let gen14 = { refLeft: 0 }, msAcc14 = 0, tMs14 = 0, trace14 = [], times14 = [], dots14 = [], total14 = 0, clickBuf14 = null;

function rfRate(sx, sy, cx, cy) { let d2 = (sx - cx) ** 2 + (sy - cy) ** 2; return BASE14 + PEAK14 * Math.exp(-d2 / (2 * SIGMA14 * SIGMA14)); }   // 発火の速さ [Hz]
function spikeBin(hz, st) {              // 1 ms 進める。スパイクが出たら true。不応期のあいだは乱数を引かない
  if (st.refLeft > 0) { st.refLeft--; return false; }
  if (rnd() < 1 - Math.exp(-hz * 0.001)) { st.refLeft = REF14; return true; }
  return false;
}
function simTrain(hzFn, nMs, seed) {     // 自己テスト用：nMs ミリ秒ぶんのスパイクの時刻 [ms]
  rngPush(seed); let st = { refLeft: 0 }, out = [];
  for (let k = 0; k < nMs; k++) if (spikeBin(hzFn(k), st)) out.push(k);
  rngPop(); return out;
}
function expectedHz(hz) { return 1000 / (REF14 + 1 / (1 - Math.exp(-hz * 0.001))); }   // 不応期こみの実際の速さ：平均の間隔 = 不応期 + 1/p [ms]
function clickShape(n) {                 // 1 個のスパイクの音の波形：上がって下がる 1 周期（両はしは 0、平均も 0）
  let o = new Float32Array(n); for (let i = 0; i < n; i++) { let u = i / (n - 1); o[i] = Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u); }
  return o;
}
function newUnit14() {                   // 受容野の場所を種から決める（枠のはしには置かない）
  rngPush(1400 + seed14); rfX14 = 0.2 + 0.6 * rnd(); rfY14 = 0.2 + 0.6 * rnd(); rngPop();
  seedRng(14000 + seed14); gen14 = { refLeft: 0 }; dots14 = []; times14 = []; trace14 = []; total14 = 0; tMs14 = 0;
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newUnit14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function draw() {
  darkBg();
  hudTitle('スパイクを音で聞く：パチパチ鳴る場所をさがす', 'クリック 音を出す　マウス 刺激の場所（動かすまでは自動）　H 受容野を見せる／かくす　C 点を消す　N 別の細胞　M 音を止める／出す　S 画像を保存');
  let ps = Math.min(width * 0.44, height - 190), px = 40, py = 110;
  if (moved14) { stimX14 = clampv((mouseX - px) / ps, 0, 1); stimY14 = clampv((mouseY - py) / ps, 0, 1); }
  else { stimX14 = 0.5 + 0.42 * Math.sin(frameCount * 0.013); stimY14 = 0.5 + 0.42 * Math.sin(frameCount * 0.0171 + 1); }
  let hz = rfRate(stimX14, stimY14, rfX14, rfY14);
  // ---- 時間を進める（1 フレーム = 1/60 秒 → 16 か 17 ms ぶん）
  msAcc14 += 1000 / 60; let k = 0;
  while (msAcc14 >= 1) {
    msAcc14 -= 1; tMs14++;
    let fired = spikeBin(hz, gen14), v = 9 * randn();   // 画面に出す電位 [µV]：ノイズ + スパイク
    if (fired) { v += 110; times14.push(tMs14); total14++; dots14.push([stimX14, stimY14]); if (dots14.length > 900) dots14.shift(); playClick(k * 0.001); }
    else if (gen14.refLeft === REF14 - 1) v -= 45;
    trace14.push(v); if (trace14.length > 600) trace14.shift(); k++;
  }
  while (times14.length && times14[0] < tMs14 - 500) times14.shift();
  // ---- 左：刺激の枠
  panelBox(px, py, ps, ps); note('刺激の枠（マウスで刺激を動かす）', px, py - 7, INK, 13);
  noStroke(); fill(YEL[0], YEL[1], YEL[2], 150); for (let d of dots14) circle(px + d[0] * ps, py + d[1] * ps, 4);
  if (show14) { noFill(); stroke(...CYA); strokeWeight(1.5); for (let m = 1; m <= 2; m++) circle(px + rfX14 * ps, py + rfY14 * ps, 2 * m * SIGMA14 * ps); noStroke(); fill(...CYA); textSize(12); textAlign(CENTER, BASELINE); text('受容野（σ と 2σ）', px + rfX14 * ps, py + rfY14 * ps - 2 * SIGMA14 * ps - 6); textAlign(LEFT, BASELINE); }
  noFill(); stroke(...MAG); strokeWeight(2.5); circle(px + stimX14 * ps, py + stimY14 * ps, 22); line(px + stimX14 * ps - 16, py + stimY14 * ps, px + stimX14 * ps + 16, py + stimY14 * ps); line(px + stimX14 * ps, py + stimY14 * ps - 16, px + stimX14 * ps, py + stimY14 * ps + 16);
  note('黄色の点 = スパイクが出たときの刺激の場所（' + dots14.length + ' 個）。点が集まる所が受容野', px, py + ps + 22, DIMC, 13);
  // ---- 右：オシロスコープ
  let g = { x: px + ps + 80, y: 130, w: width - (px + ps + 80) - 40, h: height * 0.3, x0: 0, x1: 600, y0: -80, y1: 150 };
  plotAxes(g, '時間 [ms]（最新の 0.6 秒）', '電極の電位 [µV]（模型）', [0, 200, 400, 600], [0, 100]);
  drawCurve(g, trace14, YEL, 1.5);
  let live = times14.length * 2, ty = g.y + g.h + 70;
  note('今の発火の速さ（最新 0.5 秒）', g.x, ty, DIMC, 13); note(live + ' Hz', g.x, ty + 36, YEL, 30);
  noStroke(); fill(...LINEC); rect(g.x + 150, ty + 14, g.w - 150, 16, 4); fill(...YEL); rect(g.x + 150, ty + 14, (g.w - 150) * clampv(live / 150, 0, 1), 16, 4);
  note('式の値 r = ' + fmtN(hz, 0) + ' Hz（不応期こみで ' + fmtN(expectedHz(hz), 0) + ' Hz）　スパイクの合計 ' + total14 + ' 個', g.x, ty + 66, INK, 14);
  let au = !audioCtx ? 'まだ出していません → キャンバスをクリック（音量は小さめ）' : audioCtx.state !== 'running' ? '止まっています → クリック' : mute14 ? '止めています（M で出す）' : '出ています（全体の音量 ' + MASTER + '）';
  note('🔊 音：' + au, g.x, ty + 100, audioCtx && audioCtx.state === 'running' && !mute14 ? OKC : YEL, 15);
  note('刺激が受容野に近いほど、パチパチが速くなる。目を閉じて、音だけで場所をさがしてみよう', g.x, ty + 134, DIMC, 13);
  note('r = ' + BASE14 + ' + ' + PEAK14 + '·exp(−d²/2σ²) [Hz]、σ = ' + SIGMA14 + '、不応期 ' + REF14 + ' ms、細胞の種 ' + seed14 + (show14 ? '' : '　（H で答えを見る）'), g.x, ty + 156, DIMC, 13);
  note('何もしなくても ' + BASE14 + ' Hz くらいで、ときどき鳴る（自発発火）', g.x, ty + 178, DIMC, 13);
  drawSelfTest();
}
function playClick(delay) {              // スパイク 1 個ぶんの音を、少し先の時刻に予約する
  if (!audioCtx || audioCtx.state !== 'running' || mute14) return;
  if (!clickBuf14) { let n = Math.max(8, Math.round((CLICK_MS14 / 1000) * audioCtx.sampleRate)); clickBuf14 = audioCtx.createBuffer(1, n, audioCtx.sampleRate); clickBuf14.getChannelData(0).set(clickShape(n)); }
  let src = audioCtx.createBufferSource(); src.buffer = clickBuf14; src.connect(masterOut); src.start(audioCtx.currentTime + 0.03 + delay);
}
function mouseMoved() { moved14 = true; }
function mousePressed() { startAudio(); moved14 = true; }
function keyPressed() {
  startAudio();
  if (key === 'h' || key === 'H') show14 = !show14;
  if (key === 'c' || key === 'C') dots14 = [];
  if (key === 'n' || key === 'N') { seed14++; show14 = false; newUnit14(); }
  if (key === 'm' || key === 'M') mute14 = !mute14;
  if (key === 's' || key === 'S') saveCanvas('listen_to_spikes', 'png');
  return false;
}

// やってみよう
// 1. クリックして音を出し、マウスをゆっくり動かす。パチパチがいちばん速い場所はどこ？ H で答え合わせ
// 2. N で別の細胞に。今度は目を閉じて、音だけでさがせる？
// 3. 黄色の点がたまると、受容野の形が見えてくる。受容野の外にも点が打たれるのはなぜ？（自発発火）
// 4. ★ SIGMA14 を 0.05 にすると（せまい受容野）、さがすのはむずかしくなる？
// 5. ★ REF14 を 10 にすると、いちばん速いときの音はどう変わる？（1 秒に最大 100 個まで）

// ---- 自己テスト（合成したスパイク列だけを調べる。音は鳴らさない）
function selfTest() {
  selfTestResults = [];
  check('受容野の中心でいちばん速く（b + a = ' + (BASE14 + PEAK14) + ' Hz）、遠ざかるほど遅く、5σ 離れるとほぼ b', near(rfRate(0.3, 0.6, 0.3, 0.6), BASE14 + PEAK14, 1e-9) && rfRate(0.3 + SIGMA14, 0.6, 0.3, 0.6) > rfRate(0.3 + 2 * SIGMA14, 0.6, 0.3, 0.6) && near(rfRate(0.3 + 5 * SIGMA14, 0.6, 0.3, 0.6), BASE14, 0.01));
  check('σ だけ離れると、上乗せ分は exp(−1/2) 倍（式どおり）', near(rfRate(0.5, 0.5 + SIGMA14, 0.5, 0.5) - BASE14, PEAK14 * Math.exp(-0.5), 1e-9));
  let tr = simTrain(() => 50, 60000, 3), hzSim = tr.length / 60;
  check('50 Hz・60 秒：スパイク数は「平均の間隔 = 不応期 + 1/p」の予想と ± 5% で合う（' + fmtN(hzSim, 1) + ' と ' + fmtN(expectedHz(50), 1) + ' Hz）', tr.length > 2000 && Math.abs(hzSim / expectedHz(50) - 1) < 0.05);
  let minIsi = Infinity; for (let i = 1; i < tr.length; i++) minIsi = Math.min(minIsi, tr[i] - tr[i - 1]);
  check('スパイクの間隔は、かならず不応期より長い（最小 ' + minIsi + ' ms > ' + REF14 + ' ms）', minIsi > REF14 && isFinite(minIsi));
  let c5 = simTrain(() => 5, 20000, 4).length, c20 = simTrain(() => 20, 20000, 4).length, c80 = simTrain(() => 80, 20000, 4).length;
  check('速さ 0 ならスパイクなし。5 → 20 → 80 Hz でスパイク数が増える（' + c5 + '、' + c20 + '、' + c80 + '）', simTrain(() => 0, 5000, 4).length === 0 && c5 > 0 && c20 > 2 * c5 && c80 > 2 * c20);
  let ha = intHash([simTrain(() => 30, 5000, 9)]), hb = intHash([simTrain(() => 30, 5000, 9)]), hc = intHash([simTrain(() => 30, 5000, 10)]);
  check('同じ種なら同じスパイク列、ちがう種ならちがう列', ha === hb && ha !== hc);
  let cs = clickShape(53), sum = 0, top = 0; for (let v of cs) { sum += v; top = Math.max(top, Math.abs(v)); }
  check('音の波形：大きさは 1 以下、両はしは 0、平均は 0（直流なし）', top <= 1 && top > 0.5 && Math.abs(cs[0]) < 1e-6 && Math.abs(cs[52]) < 1e-6 && Math.abs(sum) < 1e-4 && MASTER <= 0.1);
  reportSelfTest();
}

// ==================================================
// ここから下は「神経の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（暗室のオシロスコープ：黄色の波形、水色の補助線、白っぽい文字）
const BGC = [17, 13, 27];                // 背景（暗室）
const INK = [238, 234, 224];             // 文字
const YEL = [255, 214, 64], CYA = [104, 218, 232], MAG = [244, 114, 168], OKC = [126, 224, 150], BADC = [255, 112, 92];
const DIMC = [158, 152, 182], PANEL = [27, 22, 41], LINEC = [66, 58, 92], VIO = [168, 140, 255];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function darkBg() { background(...BGC); }
function meanOf(a) { let s = 0; for (let v of a) s += v; return a.length ? s / a.length : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let v of a) s += (v - m) * (v - m); return a.length ? s / a.length : 0; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー）
function rndExp(lam) { return -Math.log(1 - rnd()) / lam; }   // 指数分布（平均 1/lam）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.01, 1.01) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.01, 1.01) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 110);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtTick(v), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(fmtTick(v), g.x - 5, gY(g, v));
  textAlign(RIGHT, TOP); fill(...INK); textSize(13); text(xl, g.x + g.w, g.y + g.h + 20);
  textAlign(LEFT, BASELINE); text(yl, g.x, g.y - 7);
}
function fmtTick(v) { return String(+v.toPrecision(4)).replace('-', '−'); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function hLine(g, v, col, txt) {       // 横の点線（しきい値など）と名前
  stroke(...col); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(g.x, gY(g, v), g.x + g.w, gY(g, v)); drawingContext.setLineDash([]);
  if (txt) { noStroke(); fill(...col); textSize(12); textAlign(RIGHT, BOTTOM); text(txt, g.x + g.w - 4, gY(g, v) - 2); textAlign(LEFT, BASELINE); }
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
