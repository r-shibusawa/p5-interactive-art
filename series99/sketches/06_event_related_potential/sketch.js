// ============================================
// 06 事象関連電位 ─ 同じ音（よくある刺激）の中に、ときどきちがう音（まれな刺激）がまじる。まれな刺激に気づくと、
// 約 300 ms あとに数 µV の小さな山が出る（P300 の模型）。でも 1 回ぶんの波形では、背景の脳波（十数 µV）に埋もれて見えない。
// 刺激の時刻でそろえて N 回ぶんを足して平均すると、刺激と関係のない背景は打ち消し合って約 1/√N になり、山が見えてくる（加算平均）。
// 左：いちばん新しい 1 回と、まれ／よくある刺激ごとの平均。右：残ったノイズが 1/√N で減るようす。合成データの模型
// スペース 止める　↑↓ 刺激を出す速さ　P 山の大きさ（0 にもできる）　N 新しい種で最初から　R 最初から　S 画像を保存
// ============================================

const P3_UV = 9, P3_MS = 300, P3_SD = 50;   // ★ まれな刺激のあとの山：高さ [µV]、中心 [ms]、広がり [ms]
const N1_UV = -3, N1_MS = 100, N1_SD = 25;  // どちらの刺激にも出る小さな谷（音が聞こえたことへの反応の模型）
const RARE_P = 0.2;                      // ★ まれな刺激の割合
const BG_A6 = 8, BG_P6 = 8;              // 背景の脳波：α の量と 1/f ノイズの量 [µV]
const NEP6 = 250, PRE6 = 50;             // 1 回ぶん = 250 点（刺激の 200 ms 前から 800 ms あとまで）、刺激は 50 点目
const SMOOTH6 = 25;                      // 山の時刻を読む前の移動平均（25 点 = 100 ms = α のちょうど 1 周期ぶん）
let run6 = null, seed6 = 606, p3amp6 = P3_UV, running6 = true, rate6 = 6, acc6 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { seedRng(seed6); run6 = runNew6(); for (let k = 0; k < 5; k++) runAdd6(run6, p3amp6); }
// ---- 模型
function epochMs(i) { return ((i - PRE6) * 1000) / FS; }                    // 点の番号 → 刺激からの時間 [ms]
function bump6(ms, a, c, sd) { return a * Math.exp(-0.5 * ((ms - c) / sd) ** 2); }
function template6(rare, amp) {          // 背景がないときの「本当の」反応（まれ：谷 + 山、よくある：谷だけ）
  let o = new Float64Array(NEP6);
  for (let i = 0; i < NEP6; i++) o[i] = bump6(epochMs(i), N1_UV, N1_MS, N1_SD) + (rare ? bump6(epochMs(i), amp, P3_MS, P3_SD) : 0);
  return o;
}
function runNew6() {                     // 実験 1 回ぶんの入れもの。背景の脳波は止めずに作りつづけ、刺激のたびに 250 点を切り出す
  let r = { al: bandRhythm(2), pk: pinkNew(), sum: [new Float64Array(NEP6), new Float64Array(NEP6)], cnt: [0, 0], last: new Float64Array(NEP6), lastRare: false, seq: [], curve: [], single: 0 };
  for (let i = 0; i < 500; i++) { rhythmStep(r.al); pinkStep(r.pk); }
  return r;
}
function runAdd6(r, amp) {               // 刺激を 1 回出す。乱数の順番：まれかどうか → 刺激の間のすきま → 背景 250 点
  let rare = rnd() < RARE_P, gap = 50 + rndInt(100), tp = template6(rare, amp), k = rare ? 1 : 0;
  for (let i = 0; i < gap; i++) { rhythmStep(r.al); pinkStep(r.pk); }
  for (let i = 0; i < NEP6; i++) { r.last[i] = tp[i] + BG_A6 * rhythmStep(r.al) + BG_P6 * pinkStep(r.pk); r.sum[k][i] += r.last[i]; }
  r.cnt[k]++; r.lastRare = rare; r.seq.push(rare); if (r.seq.length > 40) r.seq.shift();
  if (rare) {                            // ノイズ = 平均と「本当の反応」の差の RMS（模型なので本当の反応が分かる）
    let nz = resid6(avg6(r, 1), tp), c = r.cnt[1];
    if (c === 1) r.single = resid6(r.last, tp);
    if ((c & (c - 1)) === 0 || c % 50 === 0) r.curve.push([c, nz]);
  }
  return rare;
}
function avg6(r, k) { let o = new Float64Array(NEP6); if (r.cnt[k]) for (let i = 0; i < NEP6; i++) o[i] = r.sum[k][i] / r.cnt[k]; return o; }
function resid6(a, tp) { let s = 0; for (let i = 0; i < NEP6; i++) s += (a[i] - tp[i]) ** 2; return Math.sqrt(s / NEP6); }
function smooth6(a) {                    // 前後 12 点ずつの移動平均（位相がずれない）。10 Hz の α の残りをちょうど消す
  let o = new Float64Array(a.length), h = (SMOOTH6 - 1) / 2;
  for (let i = 0; i < a.length; i++) { let s = 0, c = 0; for (let j = i - h; j <= i + h; j++) if (j >= 0 && j < a.length) { s += a[j]; c++; } o[i] = s / c; }
  return o;
}
function peakMs6(a) {                    // 平均波形を移動平均でならしてから、150〜500 ms でいちばん高い点の時刻 [ms]
  let s = smooth6(a), bi = -1;
  for (let i = 0; i < NEP6; i++) { let ms = epochMs(i); if (ms >= 150 && ms <= 500 && (bi < 0 || s[i] > s[bi])) bi = i; }
  return epochMs(bi);
}

function draw() {
  nightBg();
  hudTitle('事象関連電位：N 回の加算平均で、埋もれた山が見えてくる（P300 の模型）', 'スペース 止める　↑↓ 刺激を出す速さ（1 秒に ' + rate6 + ' 回）　P 山の大きさ（' + p3amp6 + ' µV）　N 新しい種で最初から　R 最初から　S 画像を保存');
  if (running6 && run6.cnt[0] + run6.cnt[1] < 5000) { acc6 += (rate6 * Math.min(deltaTime, 100)) / 1000; while (acc6 >= 1) { runAdd6(run6, p3amp6); acc6 -= 1; } }
  let xs = []; for (let i = 0; i < NEP6; i++) xs.push(epochMs(i));
  // ---- 刺激の列
  note('刺激の列（新しい順に右へ）：', 30, 118, INK, 13);
  for (let i = 0; i < run6.seq.length; i++) { let rr = run6.seq[i]; noStroke(); fill(...(rr ? ORANGE : LINEC)); ellipse(215 + i * 14, 113, rr ? 11 : 7, rr ? 11 : 7); }
  note('● まれな刺激（' + run6.cnt[1] + ' 回）　・よくある刺激（' + run6.cnt[0] + ' 回）', 215 + 40 * 14 + 16, 118, DIMC, 13);
  // ---- 左上：いちばん新しい 1 回
  let gw = Math.min(620, width * 0.5), g1 = { x: 80, y: 165, w: gw, h: 200, x0: -200, x1: 800, y0: -40, y1: 40 };
  plotAxes(g1, '', 'いちばん新しい 1 回ぶん [µV]（' + (run6.lastRare ? 'まれな刺激' : 'よくある刺激') + '）', [-200, 0, 300, 800], [-40, 0, 40]);
  stroke(...LINEC); strokeWeight(1); line(g1.x, gY(g1, 0), g1.x + g1.w, gY(g1, 0)); stroke(...DIMC); line(gX(g1, 0), g1.y, gX(g1, 0), g1.y + g1.h);
  drawCurve(g1, run6.last, run6.lastRare ? ORANGE : DIMC, 1.5, xs);
  if (run6.lastRare) drawCurve(g1, template6(true, p3amp6), INK, 1, xs);
  // ---- 左下：加算平均
  let g2 = { x: 80, y: 440, w: gw, h: 250, x0: -200, x1: 800, y0: -8, y1: 14 };
  plotAxes(g2, '刺激からの時間 [ms]（0 = 刺激）', '加算平均 [µV]（たての目もりは上の約 4 倍に拡大）', [-200, 0, 100, 300, 500, 800], [-8, 0, 7, 14]);
  stroke(...LINEC); strokeWeight(1); line(g2.x, gY(g2, 0), g2.x + g2.w, gY(g2, 0)); stroke(...DIMC); line(gX(g2, 0), g2.y, gX(g2, 0), g2.y + g2.h);
  drawCurve(g2, template6(true, p3amp6), INK, 1, xs);
  if (run6.cnt[0]) drawCurve(g2, avg6(run6, 0), LAV, 2, xs);
  if (run6.cnt[1]) drawCurve(g2, avg6(run6, 1), ORANGE, 2.5, xs);
  // ---- 右：ノイズと N
  let gx = 80 + gw + 90, g3 = { x: gx, y: 165, w: Math.max(240, width - gx - 60), h: 200, x0: 0, x1: Math.max(100, run6.cnt[1]), y0: 0, y1: Math.max(4, Math.ceil(run6.single * 1.1)) };
  plotAxes(g3, 'まれな刺激の回数 N', '平均に残ったノイズ [µV]（本当の反応との差の RMS）', [0, g3.x1 / 2, g3.x1], [0, g3.y1 / 2, g3.y1]);
  if (run6.single > 0) {
    let pts = []; for (let k = 1; k <= 100; k++) { let nn = 1 + ((g3.x1 - 1) * (k - 1)) / 99; pts.push([gX(g3, nn), gY(g3, run6.single / Math.sqrt(nn))]); }
    stroke(...DIMC); strokeWeight(1.5); polyline(pts);
    for (let [c, nz] of run6.curve) { stroke(...INK); strokeWeight(1); fill(...ORANGE); ellipse(gX(g3, c), gY(g3, nz), 9, 9); }
  }
  legend(gx + g3.w - 190, g3.y + 16, [[DIMC, '1 回のノイズ ÷ √N'], [ORANGE, 'はかった値（点）']]);
  let ty = g3.y + g3.h + 70, a1 = avg6(run6, 1), nz = run6.cnt[1] ? resid6(a1, template6(true, p3amp6)) : NaN;
  note('1 回ぶんのノイズ（背景の脳波）：約 ' + fmtN(run6.single, 1) + ' µV　山の高さ：' + p3amp6 + ' µV', gx, ty, INK, 14);
  note('N = ' + run6.cnt[1] + ' の平均に残ったノイズ：' + fmtN(nz, 2) + ' µV（1 回の ' + fmtN(nz / Math.max(1e-9, run6.single), 2) + ' 倍、1/√N = ' + fmtN(1 / Math.sqrt(Math.max(1, run6.cnt[1])), 2) + '）', gx, ty + 26, INK, 14);
  note('平均の山の時刻：' + (run6.cnt[1] >= 10 ? fmtN(peakMs6(a1), 0) + ' ms（100 ms の移動平均でならして読む）' : '―（まだ回数が少ない）'), gx, ty + 52, INK, 14);
  note('ノイズを半分にするには、回数は 4 倍いる', gx, ty + 88, DIMC, 13);
  note('P で山を 0 にすると、平均しても何も出てこない', gx, ty + 108, DIMC, 13);
  note('合成データの模型です（標本化 ' + FS + ' Hz）' + (running6 ? '' : '　― 止めています'), gx, ty + 128, DIMC, 13);
  note('左下のグラフの線：', gx, ty + 164, INK, 13);
  legend(gx, ty + 184, [[ORANGE, 'まれな刺激の平均（N = ' + run6.cnt[1] + '）'], [LAV, 'よくある刺激の平均（N = ' + run6.cnt[0] + '）'], [INK, '模型の「本当の」反応（背景がないとき）']]);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') running6 = !running6;
  if (key === UP_ARROW) rate6 = Math.min(30, rate6 + 2);
  if (key === DOWN_ARROW) rate6 = Math.max(2, rate6 - 2);
  if (key === 'p' || key === 'P') { p3amp6 = p3amp6 === P3_UV ? 0 : p3amp6 === 0 ? 3 : P3_UV; resetAll(); }
  if (key === 'n' || key === 'N') { seed6++; resetAll(); }
  if (key === 'r' || key === 'R') { seed6 = 606; p3amp6 = P3_UV; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('event_related_potential', 'png');
  return false;
}

// やってみよう
// 1. R で最初からにして、まれな刺激の平均（オレンジ）を見よう。N がいくつくらいで「山がある」と言える？
// 2. 右のグラフで、N = 25 と N = 100 のノイズをくらべよう。回数が 4 倍で、ノイズは何倍？
// 3. P で山を 3 µV にすると、同じ N で見える？ 0 µV にすると、まれな刺激とよくある刺激の平均に差は出る？
// 4. ★ BG_A6（背景の α）を 30 にすると？ 目を閉じてうとうとした人の記録では、なぜ回数がたくさんいる？

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  rngPush(61);
  let r = runNew6(), tp = template6(true, P3_UV), singles = [];
  while (r.cnt[1] < 100) { if (runAdd6(r, P3_UV)) singles.push(resid6(r.last, tp)); }
  rngPop();
  let a1 = avg6(r, 1), a0 = avg6(r, 0), s1 = Math.sqrt(meanOf(singles.map((v) => v * v))), nz = resid6(a1, tp), tot = r.cnt[0] + r.cnt[1];
  check('100 回の加算平均に残るノイズ（' + fmtN(nz, 2) + ' µV）は、1 回のノイズ（' + fmtN(s1, 1) + ' µV）の 0.15 倍以下（理論は 1/√100 = 0.1）', s1 > 5 && nz <= 0.15 * s1);
  let pm = peakMs6(a1);
  check('100 回の平均の山の時刻（100 ms の移動平均のあと）は ' + fmtN(pm, 0) + ' ms：300 ms の ±20 ms 以内', Math.abs(pm - P3_MS) <= 20);
  let i300 = PRE6 + Math.round((P3_MS * FS) / 1000), sm1 = smooth6(a1), sm0 = smooth6(a0);
  check('まれな刺激の平均には 300 ms に山がある（' + fmtN(sm1[i300], 1) + ' µV）が、よくある刺激の平均にはない（' + fmtN(sm0[i300], 1) + ' µV）', sm1[i300] > 0.6 * P3_UV && Math.abs(sm0[i300]) < 0.2 * P3_UV && r.cnt[0] > 200);
  check('まれな刺激の割合は約 20 %（' + tot + ' 回のうち ' + r.cnt[1] + ' 回 = ' + fmtN((100 * r.cnt[1]) / tot, 0) + ' %、12〜28 %）', r.cnt[1] / tot > 0.12 && r.cnt[1] / tot < 0.28);
  let tq = template6(true, P3_UV), bi = 0; for (let i = 0; i < NEP6; i++) if (tq[i] > tq[bi]) bi = i;
  check('模型の「本当の」反応：山は 300 ms で高さ ' + P3_UV + ' µV、刺激の前（−200〜0 ms）はほぼ 0', near(epochMs(bi), P3_MS, 4) && near(tq[bi], P3_UV, 0.01) && Math.abs(tq[0]) < 1e-3 && near(epochMs(PRE6), 0, 1e-12));
  rngPush(62); let r0 = runNew6(); while (r0.cnt[1] < 50) runAdd6(r0, 0); rngPop();
  let z = smooth6(avg6(r0, 1)), zm = 0; for (let i = 0; i < NEP6; i++) if (epochMs(i) >= 200 && epochMs(i) <= 400) zm = Math.max(zm, Math.abs(z[i]));
  check('山を 0 µV にすると、50 回平均しても 200〜400 ms に山は出ない（最大 ' + fmtN(zm, 2) + ' µV < 2 µV）', zm < 2);
  let mk = (seed) => { rngPush(seed); let q = runNew6(); for (let k = 0; k < 30; k++) runAdd6(q, P3_UV); rngPop(); return intHash([q.sum[0], q.sum[1], q.cnt]); };
  check('同じ種なら同じ実験（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(5) === mk(5) && mk(5) !== mk(6));
  reportSelfTest();
}

// ==================================================
// ここから下は「脳をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の記録室：藍色の部屋、ラベンダーの波形、オレンジの合図）
const NIGHT = [20, 22, 43];              // 背景（夜の藍色）
const INK = [236, 232, 224];             // 文字（オフホワイト）
const LAV = [178, 160, 255], ORANGE = [255, 160, 88], TEAL = [104, 204, 222], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [156, 159, 194], PANEL = [30, 33, 62], LINEC = [70, 74, 116];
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
function nightBg() { background(...NIGHT); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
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
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。標本化周波数 FS = 250 Hz
const FS = 250;                        // 脳波計の標本化周波数 [Hz]（1 秒に 250 点）
function bqMake(type, f0, q) {         // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過／'notch' f0 だけ消す
  let w0 = (2 * Math.PI * f0) / FS, c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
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
function bqGain(f, freq) {             // 周波数 freq [Hz] での利得 |H|
  let w = (2 * Math.PI * freq) / FS, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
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
const BAND_NAMES = ['δ', 'θ', 'α', 'β', 'γ'];
const BAND_LO = [0.5, 4, 8, 13, 30], BAND_HI = [4, 8, 13, 30, 45];   // 帯域の境目 [Hz]（教科書によって少しちがう）
const BAND_F0 = [2, 6, 10, 20, 38], BAND_Q = [1.5, 4, 6, 4, 6];      // 各リズムの中心の周波数と鋭さ Q
const BAND_COL = [[122, 150, 255], [104, 204, 222], [178, 160, 255], [255, 160, 88], [255, 118, 160]];
function rhythmNew(f0, q) { let f = bqMake('bp', f0, q); return { f, g: 1 / bqNoiseGain(f) }; }
function rhythmStep(r) { return bqStep(r.f, randn()) * r.g; }        // RMS がほぼ 1 のリズムを 1 点
function bandRhythm(b) { return rhythmNew(BAND_F0[b], BAND_Q[b]); }
function pinkNew() {                   // 1/f に近いノイズ（1 次の低域通過 3 つの和）+ 0.5 Hz の高域通過（アンプの時定数のかわり）
  let p = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 };
  let q = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 }, s = 0;
  for (let n = 0; n < 20000; n++) { let h = pinkRaw(q, n === 0 ? 1 : 0); s += h * h; }
  p.g = 1 / Math.sqrt(s); return p;
}
function pinkRaw(p, w) {
  p.s0 = 0.99765 * p.s0 + w * 0.099046; p.s1 = 0.963 * p.s1 + w * 0.2965164; p.s2 = 0.57 * p.s2 + w * 1.0526913;
  return bqStep(p.hp, p.s0 + p.s1 + p.s2 + w * 0.1848);
}
function pinkStep(p) { return pinkRaw(p, randn()) * p.g; }           // RMS がほぼ 1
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
