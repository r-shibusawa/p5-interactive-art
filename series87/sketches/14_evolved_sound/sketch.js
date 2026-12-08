// ============================================
// 14 音を進化させる 🔊 ─ FM 音色（搬送波を、周波数比 ratio の変調波で index だけ揺らす）と、6 音の短いフレーズを遺伝子（0〜1 の数 12 個）にする。
// 9 つの候補をクリックで試聴して、気に入ったものを親に選ぶ（2 つ選ぶと交叉）。スペースで次の世代。音は 5 音音階（ペンタトニック）の中だけ。
// 遺伝子：0 主音、1 周波数比、2 変調の深さ、3 立ち上がり、4 消える長さ、5 速さ、6〜11 フレーズの 6 音
// 音量は小さめ（MASTER 0.06）。最初にキャンバスをクリックすると音が出るようになる
// クリック 試聴して選ぶ（2 つまで） / スペース 子をつくる / ← → 変異の確率 / P 選んだ音をもう一度 / N 最初から（種）
// ============================================

const PENTA = [0, 2, 4, 7, 9];           // ★ 5 音音階（半音いくつ上か）
const RATIOS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];   // ★ 周波数比の候補（整数や半整数だと、倍音がそろって澄んだ音）
const BASE14 = 196;                      // ★ いちばん低い音（Hz）
let rate14 = 0.25, seed14 = 1, gen14 = 0, ind14 = [], sel14 = [], cells14 = [], play14 = { i: -1, t0: 0 }, spec14 = null, specFor14 = -2;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  cells14 = cellsOf(9, 3, 40, 100, 600, 600, 10);
  restart14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function voiceOf(g) {                   // 遺伝子 → 音のパラメータ
  let root = PENTA[Math.min(4, Math.floor(g[0] * 5))], notes = [];
  for (let k = 0; k < 6; k++) { let d = Math.min(9, Math.floor(g[6 + k] * 10)), semi = root + PENTA[d % 5] + 12 * Math.floor(d / 5); notes.push(BASE14 * Math.pow(2, semi / 12)); }
  return { ratio: RATIOS[Math.min(7, Math.floor(g[1] * 8))], index: 8 * g[2], att: 0.005 + 0.15 * g[3], dec: 0.08 + 0.6 * g[4], gap: 0.12 + 0.25 * g[5], notes, root };
}
function fmWave(fc, ratio, idx, t) { return Math.sin(2 * Math.PI * fc * t + idx * Math.sin(2 * Math.PI * fc * ratio * t)); }
function crossNums(a, b) { return a.map((v, i) => (rnd() < 0.5 ? v : b[i])); }   // 一様交叉：遺伝子ごとに A か B
function restart14() { rngPush(seed14); ind14 = []; for (let i = 0; i < 9; i++) ind14.push(randGenes(12)); rngPop(); gen14 = 0; sel14 = []; }
function breed14() {
  if (!sel14.length) return;
  rngPush(seed14 * 7919 + gen14 + 1); let a = ind14[sel14[0]], b = sel14.length > 1 ? ind14[sel14[1]] : null, out = [a.slice()];
  for (let i = 1; i < 9; i++) out.push(mutateNums(b ? crossNums(a, b) : a, rate14, 0.12));
  rngPop(); ind14 = out; gen14++; sel14 = [];
}
function playInd(i) {
  startAudio(); let v = voiceOf(ind14[i]);
  v.notes.forEach((f, k) => playFM(f, v.ratio, v.index, v.att, v.dec, 0.5, k * v.gap));
  play14 = { i, t0: millis() };
}
function spectrum(g) {                  // フレーズの最初の音の FM 波形 512 点（8000 Hz）→ 大きさのスペクトル（DFT）
  let v = voiceOf(g), fc = v.notes[0], n = 512, x = [], out = [];
  for (let k = 0; k < n; k++) x.push(fmWave(fc, v.ratio, v.index, k / 8000) * (0.5 - 0.5 * Math.cos((2 * Math.PI * k) / n)));
  for (let f = 0; f < 192; f++) { let re = 0, im = 0; for (let k = 0; k < n; k++) { re += x[k] * Math.cos((2 * Math.PI * f * k) / n); im -= x[k] * Math.sin((2 * Math.PI * f * k) / n); } out.push(Math.hypot(re, im) / 128); }
  return out;
}

function draw() {
  greenBoard();
  hudTitle('音を進化させる：FM 音色とフレーズの遺伝子を、聞いて選んで育てる（音量は小さめ）', 'クリック 試聴して選ぶ（2 つまで）　スペース 子をつくる　← → 変異の確率　P 選んだ音をもう一度　N 最初から（種）');
  let hov = cellAt(cells14, mouseX, mouseY);
  for (let i = 0; i < 9; i++) {
    let c = cells14[i], v = voiceOf(ind14[i]); noStroke(); fill(...PANEL); rect(c.x, c.y, c.w, c.h, 8);
    stroke(...MINT, 200); strokeWeight(1.5); noFill(); beginShape();   // 波形（主音の 2 周期ぶん）
    for (let k = 0; k <= 120; k++) { let t = (k / 120) * (2 / v.notes[0]); vertex(c.x + 10 + (k / 120) * (c.w - 20), c.y + 46 + 28 * fmWave(v.notes[0], v.ratio, v.index, t)); }
    endShape();
    let lo = BASE14, hi = BASE14 * 4.5;                                // フレーズ（ピアノロール）
    for (let k = 0; k < 6; k++) { let y = c.y + c.h - 18 - ((Math.log2(v.notes[k] / lo)) / Math.log2(hi / lo)) * (c.h - 110), x = c.x + 12 + k * (c.w - 24) / 6, w = Math.max(6, ((c.w - 24) / 6) * Math.min(1, (v.att + v.dec) / v.gap) - 4);
      let on = play14.i === i && (millis() - play14.t0) / 1000 >= k * v.gap && (millis() - play14.t0) / 1000 < k * v.gap + v.att + v.dec;
      noStroke(); fill(...(on ? SUN : ORC), on ? 255 : 170); rect(x, y - 5, w, 10, 3); }
    note('比 ' + v.ratio + '　深さ ' + fmtN(v.index, 1), c.x + 10, c.y + 20, DIMC, 12);
    let si = sel14.indexOf(i);
    if (si >= 0) { frameSel(c.x, c.y, c.w, c.h, si === 0 ? SUN : ORC, 4); note(si === 0 ? '親 A' : '親 B', c.x + c.w - 44, c.y + 20, si === 0 ? SUN : ORC, 14); }
    else if (i === hov) frameSel(c.x, c.y, c.w, c.h, INK, 1);
  }
  // ---- 右：選んだ音の中身
  let px = 690, show = hov >= 0 ? hov : sel14.length ? sel14[0] : 0, v = voiceOf(ind14[show]);
  if (specFor14 !== show + 100 * gen14) { spec14 = spectrum(ind14[show]); specFor14 = show + 100 * gen14; }
  panelBox(px, 100, 550, 250);
  note('音色のスペクトル（主音 ' + fmtN(v.notes[0], 0) + ' Hz、横 0〜3000 Hz）', px + 16, 126, INK, 14);
  let sm = Math.max(1e-6, ...spec14);
  for (let f = 0; f < spec14.length; f++) { let h = (170 * spec14[f]) / sm; noStroke(); fill(...SUN, 220); rect(px + 16 + f * 2.7, 330 - h, 2, h); }
  note('FM：搬送波 fc の両側、fc ± k·(fc·比) に音（側帯波）が並ぶ', px, 372, DIMC, 13);
  note('深さが大きいほど遠くまで並んで、明るい音になる', px, 392, DIMC, 13);
  let names = ['主音', '周波数比', '変調の深さ', '立ち上がり', '消える長さ', '速さ', '音 1', '音 2', '音 3', '音 4', '音 5', '音 6'];
  for (let k = 0; k < 12; k++) {
    let x = px + (k < 6 ? 0 : 280), y = 412 + (k % 6) * 26, gv = ind14[show][k];
    note(names[k], x, y + 12, DIMC, 13); noStroke(); fill(...LINEC); rect(x + 90, y + 3, 160, 8, 3); fill(...ORC); rect(x + 90, y + 3, 160 * gv, 8, 3);
  }
  note('世代 ' + gen14 + '　種 ' + seed14 + '　変異の確率 ' + fmtN(rate14, 2) + '（遺伝子 1 つあたり）', px, 590, INK, 15);
  note('1 つ選んでスペース → 変異、2 つ選んでスペース → 遺伝子ごとに A か B（交叉）+ 変異', px, 614, DIMC, 13);
  note('耳で選ぶ進化は、画面の進化より時間がかかる（1 つ聞くのに 1〜2 秒）', px, 636, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  startAudio();
  let i = cellAt(cells14, mouseX, mouseY); if (i < 0) return;
  let k = sel14.indexOf(i);
  if (k >= 0) sel14.splice(k, 1); else { sel14.push(i); if (sel14.length > 2) sel14.shift(); playInd(i); }
}
function keyPressed() {
  startAudio();
  if (key === ' ') breed14();
  if (key === RIGHT_ARROW) rate14 = clampv(rate14 + 0.05, 0.05, 1);
  if (key === LEFT_ARROW) rate14 = clampv(rate14 - 0.05, 0.05, 1);
  if ((key === 'p' || key === 'P') && sel14.length) playInd(sel14[0]);
  if (key === 'n' || key === 'N') { seed14++; restart14(); }
  return false;
}

// やってみよう
// 1. 「鐘のような音」「やわらかい笛の音」をねらって育ててみよう。周波数比と深さはどうなった？
// 2. 周波数比が 1.5 や 3.5 の音と、1 や 2 の音をくらべよう。スペクトルの並び方は？
// 3. ★ PENTA を [0, 2, 3, 7, 8] にすると、フレーズの雰囲気はどう変わる？
// 4. 音色だけを進化させ、フレーズは固定するには？（遺伝子 6〜11 を変異させない）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(141); let g0 = randGenes(12), same = 0; for (let k = 0; k < 50; k++) if (hashQ(mutateNums(g0, 0, 0.12)) === hashQ(g0)) same++; rngPop();
  check('変異の確率 0 なら遺伝子は元のまま（50 回中 ' + same + ' 回）', same === 50);
  rngPush(142); let okx = true, nA = 0, nB = 0;
  for (let t = 0; t < 20; t++) { let a = randGenes(12), b = randGenes(12).map((v) => (v + 0.5) % 1), c = crossNums(a, b); c.forEach((v, i) => { if (v === a[i]) nA++; else if (v === b[i]) nB++; else okx = false; }); }
  rngPop();
  check('交叉の子の遺伝子は、どれも A か B のもの（A ' + nA + '・B ' + nB + ' / 240、両方から）', okx && nA + nB === 240 && nA > 60 && nB > 60);
  let run = (s) => { rngPush(s); let g = randGenes(12); for (let k = 0; k < 10; k++) g = mutateNums(g, 0.3, 0.12); rngPop(); return hashQ(g); };
  check('同じ種 → 10 回変異させた遺伝子の指紋が一致、ちがう種 → ちがう', run(3) === run(3) && run(3) !== run(4));
  rngPush(143); let inScale = true, cnt = 0;
  for (let t = 0; t < 200; t++) { let v = voiceOf(randGenes(12)); for (let f of v.notes) { let s = 12 * Math.log2(f / BASE14), r = Math.round(s); cnt++; if (Math.abs(s - r) > 1e-9 || !PENTA.includes((((r - v.root) % 12) + 12) % 12)) inScale = false; } }
  rngPop();
  check('フレーズの音はどれも、主音からの 5 音音階の上（200 個 × 6 音 = ' + cnt + '）', inScale && cnt === 1200);
  let pure = true, bound = true; for (let k = 0; k < 100; k++) { let t = k / 7919; if (!near(fmWave(330, 2, 0, t), Math.sin(2 * Math.PI * 330 * t), 1e-12)) pure = false; if (Math.abs(fmWave(330, 3.5, 7, t)) > 1) bound = false; }
  check('FM の式：深さ 0 ならただの正弦波 sin(2π·fc·t)、どんな深さでも振幅は 1 以下', pure && bound);
  let sp = spectrum([0, 0.15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), pk = argMax(sp);
  check('深さ 0 のスペクトルの山は主音 196 Hz のところ（' + fmtN((pk * 8000) / 512, 1) + ' Hz、刻み 15.6 Hz）', Math.abs((pk * 8000) / 512 - 196) <= 8000 / 512);
  reportSelfTest();
}

// ==================================================
// ここから下は「進化の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（温室：深い緑の地、ミントの白い文字、蘭の紫とひまわりの黄色）
const BG = [14, 26, 20];                 // 背景（深い緑）
const INK = [232, 246, 236];             // 文字（ミントがかった白）
const ORC = [214, 130, 232], SUN = [255, 204, 64], MINT = [120, 220, 170], CORAL = [255, 120, 100], SKY = [120, 186, 250];
const DIMC = [146, 176, 158], PANEL = [22, 40, 31], LINEC = [52, 84, 66], GRIDC = [20, 36, 28];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function greenBoard() {                 // 深い緑の地にうすい点（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.noStroke(); boardBuf.fill(...GRIDC);
    for (let x = 20; x < width; x += 40) for (let y = 20; y < height; y += 40) boardBuf.circle(x, y, 3);
  }
  image(boardBuf, 0, 0);
}
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 3); rect(x - 2, y - 2, w + 4, h + 4, 6); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ作品をもう一度つくれる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 数の列の「指紋」：1e-6 に丸めた整数で FNV-1a ハッシュ（同じ遺伝子なら同じ指紋）
function hashQ(arr) {
  let h = 2166136261 >>> 0;
  let feed = (v) => {
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (let u of v) feed(u); h = Math.imul(h ^ 59, 16777619) >>> 0; return; }
    if (typeof v === 'string') { for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619) >>> 0; return; }
    let q = Math.round(v * 1e6);
    for (let k = 0; k < 4; k++) { h = Math.imul(h ^ (((q % 256) + 256) % 256), 16777619) >>> 0; q = Math.floor(q / 256); }
  };
  feed(arr); return ('0000000' + h.toString(16)).slice(-8);
}
// ---- 子どもを並べるマス目：n 個を cols 列に。クリックした位置 → 何番目か
function cellsOf(n, cols, x, y, w, h, gap) {
  let rows = Math.ceil(n / cols), cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows, s = Math.min(cw, ch), out = [];
  for (let i = 0; i < n; i++) out.push({ x: x + (i % cols) * (s + gap), y: y + Math.floor(i / cols) * (s + gap), w: s, h: s });
  return out;
}
function cellAt(cs, mx, my) { for (let i = 0; i < cs.length; i++) { let c = cs[i]; if (mx >= c.x && mx < c.x + c.w && my >= c.y && my < c.y + c.h) return i; } return -1; }
// ---- 数の遺伝子：0〜1 の数の列をつくる・変異させる
function randGenes(n) { let g = []; for (let i = 0; i < n; i++) g.push(rnd()); return g; }
function mutateNums(gn, rate, sd) {     // 各遺伝子を確率 rate で、ずれ sd（正規分布）だけ動かす（0〜1 に折り返す）。rate 0 なら元のまま
  return gn.map((v) => { if (rnd() >= rate) return v; let u = v + sd * randn(); u = u - Math.floor(u); return u; });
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
function playFM(freq, ratio, index, att, dec, vol, delay) {   // FM の 1 音：搬送波 freq を、周波数 freq·ratio の変調波で index だけ揺らす
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime + (delay || 0), fc = clampv(freq, 60, 3000), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + clampv(att, 0.005, 1)); gn.gain.exponentialRampToValueAtTime(0.0005, now + clampv(att, 0.005, 1) + clampv(dec, 0.05, 2)); gn.connect(masterOut);
  let car = audioCtx.createOscillator(), mo = audioCtx.createOscillator(), mg = audioCtx.createGain();
  car.frequency.setValueAtTime(fc, now); mo.frequency.setValueAtTime(fc * ratio, now); mg.gain.setValueAtTime(fc * ratio * clampv(index, 0, 12), now);
  mo.connect(mg); mg.connect(car.frequency); car.connect(gn);
  let end = now + clampv(att, 0.005, 1) + clampv(dec, 0.05, 2) + 0.05; car.start(now); mo.start(now); car.stop(end); mo.stop(end);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-6, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
