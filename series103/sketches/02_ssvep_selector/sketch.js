// ============================================
// 02 点滅で選ぶ ─ 上下左右の 4 つのまとが、それぞれ別の速さで点滅する。見つめているまとの周波数が、後頭部の脳波に出る（SSVEP の模型）。
// 脳波に sin・cos（f と 2f）を当てはめて「どれを見ているか」を当て、当てた向きに台車を 1 マス動かす。星に着いたら次の星へ。
// 観測の時間を伸ばすと当たりやすいが、1 手に時間がかかる。まちがえても、見て直せばよい（輪が閉じている）。信号そのものの話は series99 の 07 へ
// 配慮：画面のまとは本当の速さでは点滅させない（0.4 Hz でゆっくり・うすく明るさが変わるだけ）
// ↑ ↓ ← → 見つめるまと　Z X 観測の時間　A 自動（台車から見た星の向きを見つめる）　C 信号の強さ　R 最初から　S 画像を保存
// ============================================

const FREQS2 = [13, 15, 17, 19];         // ★ 上・右・下・左のまとの周波数 [Hz]
const DIRS2 = [[0, -1], [1, 0], [0, 1], [-1, 0]], NAMES2 = ['上', '右', '下', '左'];
const AMPS2 = [3, 1.5, 5];               // ★ 引きこまれた成分の振幅 [µV]（C で切りかえ）
const BG_A2 = 6, BG_P2 = 8;              // 背景の脳波：α の量と 1/f ノイズの量 [µV]
const SHIFT2 = 0.5;                      // 視線を移す時間 [秒]
const COLS2 = 7, ROWS2 = 5, WINS2 = [0.5, 1, 1.5, 2, 3, 4];
let st2 = null, ampI2 = 0, win2 = 2, look2 = 1, auto2 = true, acc2 = 0, wait2 = 0, buf2 = [], pts2 = [0, 0, 0, 0], got2 = -1, cart2 = [1, 2], star2 = [5, 1], nOk2 = 0, nAll2 = 0, stars2 = 0, path2 = [], curve2 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { ampI2 = 0; win2 = 2; auto2 = true; restart2(); curve2 = windowCurve2(AMPS2[ampI2]); }
function restart2() { seedRng(1032); st2 = eegNew2(); cart2 = [1, 2]; star2 = [5, 1]; path2 = [[1, 2]]; look2 = 1; nOk2 = nAll2 = stars2 = 0; got2 = -1; pts2 = [0, 0, 0, 0]; begin2(); }
function begin2() { buf2 = []; wait2 = SHIFT2; st2.ph = rndRange(0, 2 * Math.PI); st2.ph2 = rndRange(0, 2 * Math.PI); if (auto2) look2 = wayTo2(cart2, star2); }
function wayTo2(a, b) { let dx = b[0] - a[0], dy = b[1] - a[1]; return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0; }   // 台車から星への向き
// ---- 模型：背景（α + 1/f ノイズ）+ 見つめているまとの周波数の正弦波 + その 2 倍（0.4 倍の大きさ）
function eegNew2() { let s = { al: rhythmNew(10, 6), pk: pinkNew(), n: 0, ph: 0, ph2: 0 }; for (let i = 0; i < 500; i++) { rhythmStep(s.al); pinkStep(s.pk); } return s; }
function eegStep2(s, f, amp) { let t = s.n++ / FS; return BG_A2 * rhythmStep(s.al) + BG_P2 * pinkStep(s.pk) + amp * Math.sin(2 * Math.PI * f * t + s.ph) + 0.4 * amp * Math.sin(4 * Math.PI * f * t + s.ph2); }
function points2(y) { return FREQS2.map((f) => sinePower(y, [f, 2 * f])); }   // 候補ごとに「当てはめで説明できたパワー」
function accuracy2(seed, amp, sec, m) {  // 種つきの m 回で当たった割合
  rngPush(seed); let s = eegNew2(), ok = 0, n = Math.round(sec * FS);
  for (let k = 0; k < m; k++) { s.ph = rndRange(0, 2 * Math.PI); s.ph2 = rndRange(0, 2 * Math.PI); let y = new Float64Array(n); for (let i = 0; i < n; i++) y[i] = eegStep2(s, FREQS2[k % 4], amp); if (argMax(points2(y)) === k % 4) ok++; }
  rngPop(); return ok / m;
}
function windowCurve2(amp) { return WINS2.map((w) => accuracy2(77, amp, w, 80)); }
function moveCart2(k) {                  // 当てた向きに 1 マス（壁なら動かない）。星に着いたら次の星をくじ引き
  cart2 = [clampv(cart2[0] + DIRS2[k][0], 0, COLS2 - 1), clampv(cart2[1] + DIRS2[k][1], 0, ROWS2 - 1)]; path2.push(cart2.slice()); if (path2.length > 14) path2.shift();
  if (cart2[0] === star2[0] && cart2[1] === star2[1]) { stars2++; while (cart2[0] === star2[0] && cart2[1] === star2[1]) star2 = [rndInt(COLS2), rndInt(ROWS2)]; }
}

function draw() {
  dawnBg();
  let amp = AMPS2[ampI2];
  hudTitle('点滅で選ぶ：見つめたまとの周波数を脳波から当てて、台車を動かす（SSVEP の模型）', '↑ ↓ ← → 見つめるまと　Z X 観測の時間（' + win2 + ' 秒）　A 自動（' + (auto2 ? '入' : '切') + '）　C 信号の強さ（' + amp + ' µV）　R 最初から　S 画像を保存');
  acc2 += (FS * Math.min(deltaTime, 100)) / 1000;
  while (acc2 >= 1) {
    acc2 -= 1; let v = eegStep2(st2, FREQS2[look2], amp);
    if (wait2 > 0) { wait2 -= 1 / FS; continue; }     // 視線を移しているあいだは使わない
    buf2.push(v);
    if (buf2.length >= Math.round(win2 * FS)) { pts2 = points2(buf2); got2 = argMax(pts2); nAll2++; if (got2 === look2) nOk2++; moveCart2(got2); begin2(); }
  }
  // ---- 左：マス目と台車、まわりに 4 つのまと
  let cz = 56, gx = 150, gy = 190, gw = COLS2 * cz, gh = ROWS2 * cz;
  let spots = [[gx + gw / 2 - 60, gy - 82], [gx + gw + 14, gy + gh / 2 - 35], [gx + gw / 2 - 60, gy + gh + 12], [gx - 116, gy + gh / 2 - 35]];
  for (let k = 0; k < 4; k++) {
    let [bx, by] = spots[k], w = k % 2 ? 102 : 120, slow = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.4 * (millis() / 1000) + k * 1.6);
    stroke(...(k === look2 ? MAGE : LINEC)); strokeWeight(k === look2 ? 3 : 1); fill(26 + 10 * slow, 38 + 12 * slow, 58 + 14 * slow); rect(bx, by, w, 70, 10);
    noStroke(); fill(...INK); textSize(18); textAlign(CENTER, CENTER); text(NAMES2[k] + '　' + FREQS2[k] + ' Hz', bx + w / 2, by + 26);
    textSize(12); fill(...(k === got2 ? OKC : DIMC)); text(k === got2 ? '◆ 前の判定' : k === look2 ? '見つめている' : '', bx + w / 2, by + 52);
  }
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(gx, gy, gw, gh);
  for (let i = 1; i < COLS2; i++) line(gx + i * cz, gy, gx + i * cz, gy + gh); for (let i = 1; i < ROWS2; i++) line(gx, gy + i * cz, gx + gw, gy + i * cz);
  let ctr = (c) => [gx + (c[0] + 0.5) * cz, gy + (c[1] + 0.5) * cz], pc = ctr(cart2), ps = ctr(star2);
  stroke(...SKYC, 120); strokeWeight(3); polyline(path2.map(ctr));
  noStroke(); fill(...AMBR); textSize(34); textAlign(CENTER, CENTER); text('★', ps[0], ps[1]);
  fill(...MINT); rect(pc[0] - 17, pc[1] - 13, 34, 22, 6); fill(...DAWN); circle(pc[0] - 9, pc[1] + 11, 9); circle(pc[0] + 9, pc[1] + 11, 9);
  textAlign(LEFT, BASELINE);
  note('まとは本当の速さでは点滅させていません（ゆっくり・うすく明るさが変わるだけ）', 36, 588, DIMC, 12);
  note('とった星 ' + stars2 + '　　判定 ' + nOk2 + ' / ' + nAll2 + ' 正解' + (nAll2 ? '（' + fmtN((100 * nOk2) / nAll2, 0) + ' %）' : '') + '　でたらめなら 25 %', 36, 622, INK, 15);
  note('1 手 = 観測 ' + win2 + ' 秒 + 視線を移す ' + SHIFT2 + ' 秒', 36, 648, DIMC, 13);
  note('まちがえても、台車の新しい場所を見て、次に見つめるまとを選び直せる', 36, 672, DIMC, 13);
  note('（自動のときは、台車から見た星の向きをいつも見つめる）', 36, 692, DIMC, 13);
  // ---- 右上：いま集めている脳波
  let tx = 720, tw = width - tx - 50, nW = Math.round(win2 * FS), show = new Array(nW).fill(NaN); for (let i = 0; i < buf2.length; i++) show[i] = buf2[i];
  note('後頭部の電極の脳波（模型）　' + fmtN(buf2.length / FS, 1) + ' / ' + win2 + ' 秒' + (wait2 > 0 ? '　視線を移しています' : ''), tx, 116, INK, 14);
  stroke(...LINEC); strokeWeight(1); line(tx, 172, tx + tw, 172); traceRow(show, tx, 172, tw, 0.9, INK, 1.3); scaleBar(tx + 4, 236, 20, 0.9, 0.5, tw / win2);
  // ---- 右中：候補の点数
  let mxp = Math.max(1e-9, ...pts2);
  note('前の 1 手の点数：当てはめで説明できたパワー [µV²]', tx, 292, INK, 14);
  for (let k = 0; k < 4; k++) { let y = 306 + k * 28; note(NAMES2[k] + ' ' + FREQS2[k] + ' Hz', tx, y + 14, DIMC, 13); hbar(tx + 70, y + 2, tw - 160, 15, pts2[k] / mxp, k === got2 ? MINT : SKYC); note(fmtN(pts2[k], 2), tx + tw - 78, y + 14, INK, 13); }
  // ---- 右下：観測の時間と、正答率・ビット/分
  let g = { x: tx + 20, y: 470, w: tw - 60, h: 190, x0: 0, x1: 4, y0: 0, y1: 1 }, rpm = WINS2.map((w, i) => itrPerMin(4, curve2[i], w + SHIFT2)), top = Math.max(10, ...rpm) * 1.15;
  plotAxes(g, '観測の時間 [秒]', '正答率（青）と情報転送率（緑、上端 = ' + fmtN(top, 0) + ' ビット/分）', [0, 1, 2, 3, 4], [0, 0.25, 0.5, 0.75, 1]);
  stroke(...LINEC); line(g.x, gY(g, 0.25), g.x + g.w, gY(g, 0.25)); drawCurve(g, curve2, SKYC, 2.5, WINS2); drawCurve(g, rpm.map((v) => v / top), MINT, 2.5, WINS2);
  for (let i = 0; i < WINS2.length; i++) { noStroke(); fill(...SKYC); circle(gX(g, WINS2[i]), gY(g, curve2[i]), 7); fill(...MINT); circle(gX(g, WINS2[i]), gY(g, rpm[i] / top), 7); }
  stroke(...AMBR); strokeWeight(1); line(gX(g, win2), g.y, gX(g, win2), g.y + g.h);
  let iw = WINS2.indexOf(win2);
  note('いまの設定：正答率 ' + fmtN(100 * curve2[iw], 0) + ' % → ' + fmtN(rpm[iw], 1) + ' ビット/分（種つきの 80 回の試しから）', tx, 726, MINT, 14);
  drawSelfTest();
}
function keyPressed() {
  let k = [UP_ARROW, RIGHT_ARROW, DOWN_ARROW, LEFT_ARROW].indexOf(key);
  if (k >= 0) { auto2 = false; if (k !== look2) { begin2(); look2 = k; } }
  let i = WINS2.indexOf(win2);
  if (key === 'x' || key === 'X') { win2 = WINS2[Math.min(WINS2.length - 1, i + 1)]; restart2(); }
  if (key === 'z' || key === 'Z') { win2 = WINS2[Math.max(0, i - 1)]; restart2(); }
  if (key === 'a' || key === 'A') { auto2 = !auto2; begin2(); }
  if (key === 'c' || key === 'C') { ampI2 = (ampI2 + 1) % AMPS2.length; restart2(); curve2 = windowCurve2(AMPS2[ampI2]); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('ssvep_selector', 'png');
  return false;
}

// やってみよう
// 1. 矢印キーで台車を星まで運ぼう。Z で観測を 0.5 秒にすると、台車はどう動く？
// 2. 情報転送率がいちばん高い観測の時間は？ 星がいちばん早くとれる時間と同じだろうか？
// 3. C で信号を 1.5 µV に弱めると、いちばんよい時間は長くなる？ 短くなる？
// 4. ★ FREQS2 の 1 つを 10 にすると、α 波（約 10 Hz）のせいで何が起きる？

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  let a = accuracy2(31, 3, 0.5, 80), b = accuracy2(31, 3, 3, 80);
  check('観測を 0.5 秒 → 3 秒に伸ばすと、正答率が 15 % 以上上がる（' + fmtN(100 * a, 0) + ' % → ' + fmtN(100 * b, 0) + ' %）', b >= a + 0.15 && b >= 0.85);
  let z = accuracy2(32, 0, 2, 80);
  check('信号がない（0 µV）なら、でたらめと同じくらい（' + fmtN(100 * z, 0) + ' % < 50 %）', z < 0.5);
  let y = new Float64Array(500); for (let i = 0; i < 500; i++) y[i] = 2 * Math.sin((2 * Math.PI * 17 * i) / FS + 0.4);
  let p = points2(y);
  check('きれいな 17 Hz の波（振幅 2）の点数は 2² ÷ 2 = 2、ほかの候補はほぼ 0（2 秒ではちょうど直交する）', near(p[2], 2, 1e-9) && p[0] < 1e-9 && p[1] < 1e-9 && p[3] < 1e-9);
  check('候補の周波数はたがいに 1 Hz 以上ちがい、別の候補の 2 倍でもない', FREQS2.every((f, i) => FREQS2.every((h, j) => i === j || (Math.abs(f - h) >= 1 && Math.abs(2 * f - h) > 0.5))));
  let c = [0, 4], n = 0; while ((c[0] !== 6 || c[1] !== 0) && n < 99) { let k = wayTo2(c, [6, 0]); c = [c[0] + DIRS2[k][0], c[1] + DIRS2[k][1]]; n++; }
  check('いつも正しく当たれば、台車は最短の手数（横 6 + たて 4 = 10 手）で星に着く', n === 10);
  check('情報転送率：4 択・正答率 100 %・1 手 2 秒なら 60 ビット/分、25 % なら 0', near(itrPerMin(4, 1, 2), 60, 1e-9) && itrPerMin(4, 0.25, 2) === 0);
  let mk = (s) => { rngPush(s); let q = eegNew2(), o = []; for (let i = 0; i < 200; i++) o.push(eegStep2(q, 15, 3)); rngPop(); return intHash([o]); };
  check('同じ種なら同じ記録（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(5) === mk(5) && mk(5) !== mk(6));
  reportSelfTest();
}

// ==================================================
// ここから下は「脳と機械をつなぐ道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜明けの実験室：青みがかった黒、ミントとやわらかいマゼンタ、オフホワイトの文字）
const DAWN = [11, 17, 28];               // 背景（夜明け前の青みがかった黒）
const INK = [240, 236, 226];             // 文字（オフホワイト）
const MINT = [122, 226, 190], MAGE = [232, 138, 196], AMBR = [246, 200, 110], SKYC = [120, 180, 246], OKC = [122, 226, 150], BADC = [255, 116, 116];
const DIMC = [150, 168, 186], PANEL = [20, 30, 46], LINEC = [52, 72, 96];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function dawnBg() { background(...DAWN); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
function button3(x, y, w, h, s, on) {   // 押せる場所・えらばれているものの箱
  stroke(...(on ? MINT : LINEC)); strokeWeight(on ? 2.5 : 1); fill(...PANEL); rect(x, y, w, h, 8);
  noStroke(); fill(...(on ? INK : DIMC)); textSize(14); textAlign(CENTER, CENTER); text(s, x + w / 2, y + h / 2); textAlign(LEFT, BASELINE);
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。標本化周波数は、書かなければ FS = 250 Hz
const FS = 250;                        // 脳波計の標本化周波数 [Hz]（1 秒に 250 点）
function bqMake(type, f0, q, fs) {       // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過／'notch' f0 だけ消す
  let w0 = (2 * Math.PI * f0) / (fs || FS), c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'lp') { b1 = 1 - c; b0 = b2 = (1 - c) / 2; }
  else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; }
  else { b0 = 1; b1 = -2 * c; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
}
function bqStep(f, x) {                // 1 点入れて 1 点出す：y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
  let y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
  f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y; return y;
}
function bqReset(f) { f.x1 = f.x2 = f.y1 = f.y2 = 0; }
function bqRun(f, arr) { bqReset(f); let o = new Float64Array(arr.length); for (let i = 0; i < arr.length; i++) o[i] = bqStep(f, arr[i]); bqReset(f); return o; }
function bqGain(f, freq, fs) {           // 周波数 freq [Hz] での利得 |H|
  let w = (2 * Math.PI * freq) / (fs || FS), c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = f.b0 + f.b1 * c1 + f.b2 * c2, ni = -(f.b1 * s1 + f.b2 * s2), dr = 1 + f.a1 * c1 + f.a2 * c2, di = -(f.a1 * s1 + f.a2 * s2);
  return Math.hypot(nr, ni) / Math.hypot(dr, di);
}
function bqNoiseGain(f) {              // 白色ノイズ（RMS 1）を通したときの出力の RMS = √(Σ h[n]²)（h はインパルス応答）
  let g = { b0: f.b0, b1: f.b1, b2: f.b2, a1: f.a1, a2: f.a2, x1: 0, x2: 0, y1: 0, y2: 0 }, s = 0;
  for (let n = 0; n < 6000; n++) { let h = bqStep(g, n === 0 ? 1 : 0); s += h * h; }
  return Math.sqrt(s);
}
// ---- 合成の脳波：リズム = 白色ノイズを共振するバイカッド（帯域通過）に通したもの。背景 = 1/f に近いノイズ
// （本物の記録は使わない。振幅の単位は µV）
function rhythmNew(f0, q) { let f = bqMake('bp', f0, q); return { f, g: 1 / bqNoiseGain(f) }; }
function rhythmStep(r) { return bqStep(r.f, randn()) * r.g; }        // RMS がほぼ 1 のリズムを 1 点
let pinkGain = 0;
function pinkNew() {                   // 1/f に近いノイズ（1 次の低域通過 3 つの和）+ 0.5 Hz の高域通過（アンプの時定数のかわり）
  let p = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 };
  if (!pinkGain) {                       // 雑音利得は 1 回だけ計算して使いまわす
    let q = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 }, s = 0;
    for (let n = 0; n < 20000; n++) { let h = pinkRaw(q, n === 0 ? 1 : 0); s += h * h; }
    pinkGain = 1 / Math.sqrt(s);
  }
  p.g = pinkGain; return p;
}
function pinkRaw(p, w) {
  p.s0 = 0.99765 * p.s0 + w * 0.099046; p.s1 = 0.963 * p.s1 + w * 0.2965164; p.s2 = 0.57 * p.s2 + w * 1.0526913;
  return bqStep(p.hp, p.s0 + p.s1 + p.s2 + w * 0.1848);
}
function pinkStep(p) { return pinkRaw(p, randn()) * p.g; }           // RMS がほぼ 1
// ---- 小さな線形代数（行列は「行の配列」）
function matMul(a, b) { let n = a.length, m = b[0].length, k = b.length, o = []; for (let i = 0; i < n; i++) { let r = new Array(m).fill(0); for (let t = 0; t < k; t++) { let v = a[i][t]; if (v !== 0) for (let j = 0; j < m; j++) r[j] += v * b[t][j]; } o.push(r); } return o; }
function matT(a) { let o = []; for (let j = 0; j < a[0].length; j++) { let r = []; for (let i = 0; i < a.length; i++) r.push(a[i][j]); o.push(r); } return o; }
function matVec(a, x) { let o = []; for (let i = 0; i < a.length; i++) { let s = 0; for (let j = 0; j < x.length; j++) s += a[i][j] * x[j]; o.push(s); } return o; }
function vecDot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function vecNorm(a) { return Math.sqrt(vecDot(a, a)); }
function solveLin(a0, b0) {            // a·x = b を解く（ガウスの消去法、部分ピボット選択）。解けないときは null
  let n = a0.length, a = a0.map((r, i) => r.concat([b0[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (!(Math.abs(a[p][c]) > 1e-300)) return null;
    let t = a[c]; a[c] = a[p]; a[p] = t;
    for (let r = c + 1; r < n; r++) { let f = a[r][c] / a[c][c]; if (f !== 0) for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k]; }
  }
  let x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = a[r][n]; for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k]; x[r] = s / a[r][r]; }
  return x;
}
function symEig(a0) {                  // 対称行列の固有値と固有ベクトル（ヤコビ法）。vec[k] が k 番目の固有ベクトル、固有値は大きい順
  let n = a0.length, a = a0.map((r) => r.slice()), v = []; for (let i = 0; i < n; i++) { v.push(new Array(n).fill(0)); v[i][i] = 1; }
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-26) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let idx = []; for (let i = 0; i < n; i++) idx.push(i);
  idx.sort((i, j) => a[j][j] - a[i][i]);
  return { val: idx.map((i) => a[i][i]), vec: idx.map((i) => v.map((r) => r[i])) };
}
function matInv(a) {                    // 逆行列（1 列ずつ連立方程式を解く）
  let n = a.length, cols = []; for (let j = 0; j < n; j++) { let e = new Array(n).fill(0); e[j] = 1; cols.push(solveLin(a, e) || new Array(n).fill(0)); }
  return matT(cols);
}
function matAdd(a, b, s) { return a.map((r, i) => r.map((v, j) => v + (s === undefined ? 1 : s) * b[i][j])); }   // a + s·b
// ---- 正弦波の当てはめ：y ≈ Σ (a_k·sin 2πf_k t + b_k·cos 2πf_k t) を最小 2 乗で解き、説明できたパワー [µV²] を返す
function sinePower(y, freqs) {
  let n = y.length, m = 2 * freqs.length, cols = [], mu = meanOf(y), a = [], b = [];
  for (let f of freqs) { let s = new Float64Array(n), c = new Float64Array(n); for (let i = 0; i < n; i++) { let w = (2 * Math.PI * f * i) / FS; s[i] = Math.sin(w); c[i] = Math.cos(w); } cols.push(s, c); }
  for (let p = 0; p < m; p++) { let r = []; for (let q = 0; q < m; q++) r.push(vecDot(cols[p], cols[q])); a.push(r); let sb = 0; for (let i = 0; i < n; i++) sb += cols[p][i] * (y[i] - mu); b.push(sb); }
  let coef = solveLin(a, b); return coef ? vecDot(coef, b) / n : 0;
}
// ---- 情報転送率（ウォルポーの式）：N 個から 1 つを選ぶとき、正答率 P の 1 回の選択が運ぶ情報 [ビット]
// B = log2 N + P·log2 P + (1 − P)·log2((1 − P)/(N − 1))　（どの選択肢も同じ確率で選ばれ、まちがいも残りに均等、という仮定）
function itrBits(n, p) {
  if (!(n >= 2) || !(p > 1 / n)) return 0;                 // でたらめ（P = 1/N）以下は 0 とみなす（式そのものは、P が 1/N より下がるとまた増える）
  if (p >= 1) return Math.log2(n);                         // 0·log 0 = 0 とみなす
  return Math.log2(n) + p * Math.log2(p) + (1 - p) * Math.log2((1 - p) / (n - 1));
}
function itrPerMin(n, p, sec) { return sec > 0 ? (itrBits(n, p) * 60) / sec : 0; }   // 1 回に sec 秒かかるときの [ビット/分]
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
