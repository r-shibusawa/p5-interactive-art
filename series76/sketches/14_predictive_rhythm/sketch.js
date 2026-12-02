// ============================================
// 14 次の拍を予測する 🔊 ─ 少しゆらぐリズムを聞いて、「次の音はいつ来るか」を予測し、予測した時刻に別の音（高い音）を鳴らす
// 世界モデル = 「拍と拍の間（間隔）」の見積もり Î。次の拍の予測 = 最後の拍 + Î。拍が来るたびに Î ← Î − η (Î − 本当の間隔)（二乗誤差の勾配を 1 歩）
// テンポが変わると、しばらく予測がずれ（誤差が大きくなり）、そのあと合ってくる。η が大きいと早く合うが、ゆらぎにふり回される
// クリック / キーで音 ON（音量ひかえめ）/ ↑↓ テンポを変える / ← → η（学ぶ速さ）/ J ゆらぎ あり ⇔ なし / A 16 拍ごとに自動でテンポを変える ON ⇔ OFF / R やり直し
// ============================================

const BPM_LIST = [72, 90, 110, 132, 160], ETA_LIST = [0.05, 0.15, 0.3, 0.6, 1], JITTER = 0.04, AUTO_EVERY = 16;   // ★ テンポの候補・η の候補・ゆらぎ（間隔の何割）・自動で変える拍数
const LOW_HZ = 220, HIGH_HZ = 880;                                                                                 // ★ 聞こえる拍の音・予測の音の高さ
let bpmIdx = 2, etaIdx = 2, jitterOn = true, autoOn = true, clock = 0, nextOnset = 0, lastOnset = 0, estI = 0.6, predT = 0, predPlayed = false, beats = [], errs = [], beatNo = 0, flash = 0, flashP = 0, runNo = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { seedRng(76 + runNo++); clock = 0; lastOnset = 0; estI = 0.6; nextOnset = drawInterval(); predT = lastOnset + estI; predPlayed = false; beats = []; errs = []; beatNo = 0; }
function trueInterval() { return 60 / BPM_LIST[bpmIdx]; }
function drawInterval() { let I0 = trueInterval(); return I0 * (1 + (jitterOn ? JITTER * clampv(randn(), -2.5, 2.5) : 0)); }   // 本物：次の間隔（少しゆらぐ）
function learnStep(est, actual, eta) { return est - eta * (est - actual); }                                                   // ★ ½(Î − I)² の勾配 = (Î − I)。η だけ下る
function onBeat(t) {                    // 拍が来た：予測の誤差を記録して、見積もりを直す
  let err = t - predT, actual = t - lastOnset;
  errs.push({ err, bpm: BPM_LIST[bpmIdx] }); if (errs.length > 64) errs.shift();
  beats.push({ t, pred: predT }); if (beats.length > 40) beats.shift();
  estI = learnStep(estI, actual, ETA_LIST[etaIdx]);
  lastOnset = t; predT = t + estI; predPlayed = false; beatNo++;
  playHit(LOW_HZ, 0.7, 0.18, 'triangle'); flash = 1;
  if (autoOn && beatNo % AUTO_EVERY === 0) bpmIdx = (bpmIdx + 1 + rndInt(BPM_LIST.length - 1)) % BPM_LIST.length;
  nextOnset = t + drawInterval();
}

function draw() {
  tankBg();
  hudTitle('次の拍を予測する 🔊：リズムを聞いて次の音の時刻を予測し、その時刻に高い音を鳴らす', 'クリック / キーで音 ON　↑↓ テンポ　← → η（学ぶ速さ）　J ゆらぎ　A 自動でテンポを変える　R やり直し');
  clock += Math.min(deltaTime || 16, 50) / 1000;
  if (!predPlayed && clock >= predT) { predPlayed = true; playHit(HIGH_HZ, 0.35, 0.08, 'sine'); flashP = 1; }
  if (clock >= nextOnset) onBeat(nextOnset);
  flash *= 0.85; flashP *= 0.85;
  // ---- 左上：2 つの光（聞こえた拍・予測の音）
  let cx = 150, cy = 230;
  noStroke(); fill(...INK, 30 + 200 * flash); circle(cx, cy, 120 + 30 * flash);
  fill(...GOLD, 30 + 200 * flashP); circle(cx + 200, cy, 80 + 20 * flashP);
  note('聞こえた拍（低い音）', cx - 70, cy + 100, INK, 14); note('予測した拍（高い音）', cx + 130, cy + 100, GOLD, 14);
  let on = audioCtx && audioCtx.state === 'running';
  note(on ? '音 ON（全体の音量 ≤ ' + MASTER + '）' : 'クリックかキーで音 ON', 40, 130, on ? MINT : CORAL, 15);
  // ---- 下：流れる時間軸（右が今）。白い線 = 本物の拍、金の三角 = その拍の予測
  let tlX = 40, tlY = 400, tlW = width - 80, span = 6, toX = (t) => tlX + tlW - (clock - t) / span * tlW;
  noStroke(); fill(...PANEL); rect(tlX, tlY, tlW, 90, 6);
  for (let b of beats) { let x = toX(b.t); if (x < tlX) continue; stroke(...INK); strokeWeight(3); line(x, tlY + 15, x, tlY + 75); let xp = toX(b.pred); if (xp > tlX) { noStroke(); fill(...GOLD); triangle(xp - 7, tlY + 8, xp + 7, tlY + 8, xp, tlY + 22); stroke(...GOLD, 120); strokeWeight(1); line(xp, tlY + 22, x, tlY + 45); } }
  let xn = toX(predT); if (xn <= tlX + tlW) { noStroke(); fill(...GOLD, 120); triangle(xn - 7, tlY + 8, xn + 7, tlY + 8, xn, tlY + 22); }
  stroke(...CORAL); strokeWeight(2); line(tlX + tlW, tlY, tlX + tlW, tlY + 90);
  note('← 6 秒前　　　　白い線 = 本物の拍　金の三角 = その拍をいつと予測したか（細い線でつなぐ）　　　　今 →', tlX, tlY + 112, DIMC, 13);
  // ---- 右上：パネル
  let rx = Math.max(480, width - 460), pw = width - rx - 40;
  panelBox(rx, 110, pw, 250);
  note('テンポ ' + BPM_LIST[bpmIdx] + ' BPM（↑↓）＝ 間隔 ' + fmtN(trueInterval() * 1000, 0) + ' ms', rx + 16, 140, INK, 15);
  note('モデルの見積もり Î = ' + fmtN(estI * 1000, 0) + ' ms', rx + 16, 168, GOLD, 15);
  note('η = ' + ETA_LIST[etaIdx] + '（← →）　ゆらぎ ' + (jitterOn ? '±' + JITTER * 100 + '%' : 'なし') + '（J）', rx + 16, 196, INK, 14);
  note('自動でテンポを変える：' + (autoOn ? AUTO_EVERY + ' 拍ごと' : 'OFF') + '（A）', rx + 16, 222, DIMC, 13);
  let last = errs.length ? errs[errs.length - 1].err : 0;
  note('いまの予測のずれ ' + (last >= 0 ? '+' : '') + fmtN(last * 1000, 0) + ' ms（+ = 予測が早すぎ）', rx + 16, 254, INK, 14);
  note('Î ← Î − η (Î − 本当の間隔)', rx + 16, 290, DIMC, 13);
  note('= 予測の二乗誤差を小さくする向きへ 1 歩', rx + 16, 312, DIMC, 13);
  note('拍 ' + beatNo + ' 個', rx + 16, 338, DIMC, 13);
  // ---- グラフ：拍ごとの予測のずれ
  let g = { x: tlX, y: 560, w: tlW, h: Math.max(100, height - 640), x0: 0, x1: 63, y0: -200, y1: 200 };
  plotAxes(g, '拍（右が新しい）', '予測のずれ [ms]（0 = ぴったり。色が変わる所 = テンポが変わった）', [], [-200, 0, 200]);
  stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  for (let i = 0; i < errs.length; i++) { let e = errs[i], x = gX(g, 64 - errs.length + i), y = gY(g, clampv(e.err * 1000, -200, 200)); stroke(...(BPM_LIST.indexOf(e.bpm) % 2 ? AQUA : CORAL)); strokeWeight(5); line(x, gY(g, 0), x, y); }
  drawSelfTest();
}
function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  if (key === UP_ARROW || key === DOWN_ARROW) bpmIdx = clampv(bpmIdx + (key === UP_ARROW ? 1 : -1), 0, BPM_LIST.length - 1);
  if (key === LEFT_ARROW || key === RIGHT_ARROW) etaIdx = clampv(etaIdx + (key === RIGHT_ARROW ? 1 : -1), 0, ETA_LIST.length - 1);
  if (key === 'j' || key === 'J') jitterOn = !jitterOn;
  if (key === 'a' || key === 'A') autoOn = !autoOn;
  if (key === 'r' || key === 'R') { bpmIdx = 2; etaIdx = 2; jitterOn = true; autoOn = true; restart(); }
  return false;
}

// やってみよう
// 1. テンポが変わった直後、予測の音は早い？ 遅い？ 何拍で合ってくる？
// 2. η = 1（いつも「1 つ前の間隔」をそのまま使う）と η = 0.05 で、ゆらぎがあるときのずれをくらべよう
// 3. J でゆらぎをなくすと、どの η がいちばん良い？
// 4. 少しずつ速くなるリズム（アッチェレランド）だと、このモデルはいつも遅れる。なぜ？ どう直す？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('1 歩の学習 = 勾配を下る：Î − η (Î − I)', near(learnStep(0.5, 0.7, 0.25), 0.5 - 0.25 * (0.5 - 0.7), 1e-15));
  let sim = (eta, ints) => { let e = 0.6, out = []; for (let I of ints) { out.push(I - e); e = learnStep(e, I, eta); } return out; };   // 予測のずれ（本物の間隔 − 見積もり）の列
  let flat = new Array(40).fill(0.5), ef = sim(0.3, flat);
  check('同じ間隔が続くと、ずれが小さくなっていく（40 拍で 1000 分の 1 未満）', Math.abs(ef[39]) < 1e-3 * Math.abs(ef[0]));
  let sw = [...new Array(30).fill(0.5), ...new Array(30).fill(0.4)], es = sim(0.3, sw);
  check('テンポが変わると、ずれがはね上がり（> 50 ms）、20 拍以内に 5 ms 未満へ戻る', Math.abs(es[30]) > 0.05 && Math.abs(es[29]) < 0.005 && ((k) => k >= 0 && k <= 20)(es.slice(30).findIndex((v) => Math.abs(v) < 0.005)));
  seedRng(141); bpmIdx = 2; jitterOn = true; let ints = []; for (let k = 0; k < 400; k++) ints.push(drawInterval());
  check('本物のリズム：ゆらいでも、間隔の平均 = 60 / BPM（2% 以内）', Math.abs(meanOf(ints) / trueInterval() - 1) < 0.02);
  let sd = (a) => Math.sqrt(meanOf(a.map((v) => v * v))), eSmall = sim(0.05, ints).slice(200), eBig = sim(1, ints).slice(200);
  check('ゆらぎがあると、η = 1 のずれは η = 0.05 より大きい（ふり回される）', sd(eBig) > 1.2 * sd(eSmall));
  let fast = sim(0.6, sw).slice(30).findIndex((v) => Math.abs(v) < 0.005), slow = sim(0.05, sw).slice(30).findIndex((v) => Math.abs(v) < 0.005);
  check('テンポの変化には、η が大きい方が早く追いつく', fast >= 0 && (slow < 0 || slow > fast));
  check('音がまだ使えなくても、鳴らす関数はエラーにならない', (() => { try { playHit(440, 0.5, 0.1); return true; } catch (e) { return false; } })());
  reportSelfTest();
}

// ==================================================
// ここから下は「世界モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夢の水槽：深い青緑の水、うすい水色の文字、さんご色と金色）
const BG = [8, 44, 54];                  // 背景（深い青緑）
const INK = [226, 246, 244];             // 文字（うすい水色がかった白）
const GOLD = [255, 204, 80], CORAL = [255, 120, 100], AQUA = [110, 220, 226], MINT = [140, 232, 172], LILAC = [190, 172, 250], ROSE = [250, 150, 190];
const DIMC = [130, 178, 184], PANEL = [12, 62, 74], LINEC = [44, 104, 116], GRIDC = [20, 70, 82];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMin(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let tankBuf = null;
function tankBg() {                     // 水槽の背景（上が少し明るい水。一度だけ描いて使い回す）
  if (!tankBuf || tankBuf.width !== width || tankBuf.height !== height) {
    tankBuf = createGraphics(width, height); tankBuf.noStroke();
    for (let y = 0; y < height; y += 4) { let t = y / Math.max(1, height); tankBuf.fill(BG[0] + 10 * (1 - t), BG[1] + 22 * (1 - t), BG[2] + 22 * (1 - t)); tankBuf.rect(0, y, width, 4); }
    tankBuf.stroke(GRIDC[0], GRIDC[1], GRIDC[2]); tankBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 40) tankBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) tankBuf.line(0, y, width, y);
  }
  image(tankBuf, 0, 0);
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndInt(n) { return Math.floor(rnd() * n); }
function randBatch(n, b) { let idx = []; for (let k = 0; k < b; k++) idx.push(rndInt(n)); return idx; }   // 0〜n−1 から b 個（重なりあり）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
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
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
function log10Safe(v) { return Math.log10(Math.max(1e-12, v)); }
// ---- 音の道具（Web Audio）。全体の音量 MASTER は 0.2 以下
const MASTER = 0.12;                   // ★ 全体の音量（0.2 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.2, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playHit(freq, vol, dur, wave, when) {   // 1 回の「コン」：すぐ立ち上がって指数的に消える。when = 鳴らす時刻（audioCtx の秒、省略で今）
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = Math.max(audioCtx.currentTime, when || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(v, now); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'triangle'; o.frequency.setValueAtTime(clampv(freq, 30, 8000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function fdParam(P, i, lossFn) {        // 数 P[i] を ±h ずらして、損失の傾きを中心差分で
  let keep = P[i], h = 1e-5; P[i] = keep + h; let lp = lossFn(); P[i] = keep - h; let lm = lossFn(); P[i] = keep;
  return (lp - lm) / (2 * h);
}
function gradAgree(pairs, lossFn) {     // いくつかの [値, 勾配] で、手で書いた勾配と中心差分の相対誤差の最大
  let worst = 0;
  for (let [P, G] of pairs) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 5))) {
    let fd = fdParam(P, i, lossFn); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  return worst;
}
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
