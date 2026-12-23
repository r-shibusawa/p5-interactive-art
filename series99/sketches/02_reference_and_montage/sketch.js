// ============================================
// 02 基準電極の選び方 ─ 電位は「どこか 1 点との差」としてしか測れない。脳波計の 1 本の波形は、いつも「2 つの場所の差」。
// 同じ脳波でも、(1) 左の耳たぶ A1 を基準にする　(2) となりの電極との差をとる（双極導出）　(3) 全部の電極の平均を基準にする
// で、波形の見え方が大きく変わる。電極の名前は国際 10–20 法（F 前頭・C 中心・P 頭頂・O 後頭・T 側頭、奇数 = 左、偶数 = 右、z = まん中）。
// 模型：後頭の α、前頭の β、左の側頭（A1 のすぐ近く）の θ の 3 つの源。A1 基準では、耳の近くの θ が全部の波形に入りこむ
// 1 耳（A1）基準　2 双極（たての列）　3 平均基準　スペース 止める　N 新しい種　R 最初から
// ============================================

const SRC2 = [                            // ★ 3 つの源：[名前, 位置 x, y, z [m], 向き x, y, z, リズムの帯域の番号, いちばん強い電極での大きさ µV]
  ['後頭の α', 0, -0.055, 0.012, 0, -1, 0.1, 2, 30],
  ['前頭の β', 0, 0.055, 0.015, 0, 1, 0.15, 3, 10],
  ['左側頭の θ', -0.06, 0, -0.01, -1, 0, 0, 1, 25]];
const NOISE2 = 1.5;                       // ★ 電極ごとのノイズ [µV]
const EAR2 = [[-0.085, 0, -0.03], [0.085, 0, -0.03]];   // ★ 耳たぶ A1（左）・A2（右）の位置 [m]
const CHAIN2 = [['Fp1', 'F3', 'C3', 'P3', 'O1'], ['Fp2', 'F4', 'C4', 'P4', 'O2']];       // たての列（左・右）
const NCH2 = 21, NBUF2 = 1000;            // 19 個 + 耳 2 個、画面に出す長さ（4 秒）
let lead2 = [], gens2 = [], bufs2 = [], montage2 = 1, running2 = true, acc2 = 0, seed2 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function elecPos(i) { return i < 19 ? ePos(i) : EAR2[i - 19]; }
function makeLead() {                    // lead[i][k] = 源 k が大きさ 1 のときの電極 i の電位（いちばん強い電極で SRC2 の µV になるようにそろえる）
  let out = []; for (let i = 0; i < NCH2; i++) out.push([0, 0, 0]);
  for (let k = 0; k < 3; k++) {
    let s = SRC2[k], mx = 0, col = [];
    for (let i = 0; i < NCH2; i++) { let e = elecPos(i), v = dipoleUv(s[4], s[5], s[6], s[1], s[2], s[3], e[0], e[1], e[2]); col.push(v); if (i < 19) mx = Math.max(mx, Math.abs(v)); }
    for (let i = 0; i < NCH2; i++) out[i][k] = (col[i] / mx) * s[8];
  }
  return out;
}
function sampleAll(gens, lead) {         // 1 点ぶん：21 個の電極の「本当の電位」（無限に遠い点との差。直接は測れない）
  let s = [rhythmStep(gens[0]), rhythmStep(gens[1]), rhythmStep(gens[2])], v = new Float64Array(NCH2);
  for (let i = 0; i < NCH2; i++) v[i] = lead[i][0] * s[0] + lead[i][1] * s[1] + lead[i][2] * s[2] + NOISE2 * randn();
  return v;
}
// ---- 導出（どれも足し算と引き算だけ = 線形の計算）
function refToA1(v) { let o = []; for (let i = 0; i < 19; i++) o.push(v[i] - v[19]); return o; }            // 耳基準：電極 − A1
function refToAvg(v) { let m = 0; for (let i = 0; i < 19; i++) m += v[i] / 19; let o = []; for (let i = 0; i < 19; i++) o.push(v[i] - m); return o; }   // 平均基準
function bipolarOf(v, names) { let o = []; for (let j = 0; j + 1 < names.length; j++) o.push(v[eIndex(names[j])] - v[eIndex(names[j + 1])]); return o; }   // となりとの差
function resetAll() {
  seedRng(990 + seed2); lead2 = makeLead(); gens2 = SRC2.map((s) => bandRhythm(s[7]));
  bufs2 = []; for (let i = 0; i < NCH2; i++) bufs2.push(new Float64Array(NBUF2));
  for (let n = 0; n < NBUF2; n++) pushSample();
}
function pushSample() { let v = sampleAll(gens2, lead2); for (let i = 0; i < NCH2; i++) { bufs2[i].copyWithin(0, 1); bufs2[i][NBUF2 - 1] = v[i]; } }
function rowsNow() {                     // 今の導出での行：[ラベル, プラス側の電極, マイナス側の電極（−1 = 耳、−2 = 平均）]
  let rows = [];
  for (let c of CHAIN2) {
    if (montage2 === 2) for (let j = 0; j + 1 < c.length; j++) rows.push([c[j] + ' − ' + c[j + 1], eIndex(c[j]), eIndex(c[j + 1])]);
    else for (let nm of c) rows.push([nm + (montage2 === 1 ? ' − A1' : ' − 平均'), eIndex(nm), montage2 === 1 ? -1 : -2]);
  }
  return rows;
}

function draw() {
  nightBg();
  hudTitle('基準電極の選び方：同じ脳波が、導出でちがって見える', '1 耳（A1）基準　2 双極（たての列）　3 平均基準　スペース 止める　N 新しい種　R 最初から');
  if (running2) { acc2 += (FS * Math.min(deltaTime, 100)) / 1000; while (acc2 >= 1) { pushSample(); acc2 -= 1; } }
  let avg = new Float64Array(NBUF2); for (let i = 0; i < 19; i++) for (let n = 0; n < NBUF2; n++) avg[n] += bufs2[i][n] / 19;
  let rows = rowsNow(), cur = [];
  for (let i = 0; i < 19; i++) cur.push(bufs2[i][NBUF2 - 1] - (montage2 === 1 ? bufs2[19][NBUF2 - 1] : montage2 === 3 ? avg[NBUF2 - 1] : 0));
  // ---- 左：頭の図（上が鼻）と 10–20 法の電極
  let cx = 235, cy = 370, rr = 170;
  drawHeadOutline(cx, cy, rr);
  let pos = (i) => { let f = i < 19 ? eFlat(i) : [i === 19 ? -1.13 : 1.13, 0]; return [cx + f[0] * rr, cy - f[1] * rr]; };
  if (montage2 === 2) for (let r of rows) { let a = pos(r[1]), b = pos(r[2]); stroke(...ORANGE); strokeWeight(3); line(a[0], a[1], b[0], b[1]); }
  for (let k = 0; k < 3; k++) {            // 源の位置（上から見た図に投影）
    let s = SRC2[k], sx = cx + (s[1] / HEAD_R) * rr * 0.9, sy = cy - (s[2] / HEAD_R) * rr * 0.9;
    noStroke(); fill(BAND_COL[s[7]][0], BAND_COL[s[7]][1], BAND_COL[s[7]][2], 70); ellipse(sx, sy, 46, 46);
    fill(...BAND_COL[s[7]]); textSize(15); textAlign(CENTER, CENTER); text(BAND_NAMES[s[7]], sx, sy + (k === 1 ? 0 : 22));
  }
  for (let i = 0; i < NCH2; i++) {
    let p = pos(i), isRef = montage2 === 1 && i === 19, used = rows.some((r) => r[1] === i || r[2] === i);
    stroke(...(isRef ? ORANGE : used ? INK : LINEC)); strokeWeight(isRef ? 3 : 1.5);
    fill(...(i < 19 && montage2 !== 2 ? divColor(cur[i] / 40) : PANEL)); ellipse(p[0], p[1], 26, 26);
    noStroke(); fill(...(isRef ? ORANGE : INK)); textSize(10); textAlign(CENTER, CENTER); text(i < 19 ? E1020[i][0] : i === 19 ? 'A1' : 'A2', p[0], p[1]);
  }
  let ty = cy + rr + 42, names = ['', '耳（A1）基準：どの電極も「A1 との差」', '双極導出：となりの電極との差（オレンジの線）', '平均基準：19 個の平均との差'];
  note(names[montage2], 30, ty, ORANGE, 15);
  let why = ['', 'A1 のすぐ近くに θ の源がある → 全部の波形に、逆さまの θ が入りこむ', '近くの差だけを見る → 広がった成分は消え、場所ごとの変化が強く出る', '基準が特定の場所によらない。19 本を足すとちょうど 0 になる'];
  note(why[montage2], 30, ty + 24, INK, 13);
  note('名前：F 前頭　C 中心　P 頭頂　O 後頭　T 側頭　Fp 前頭極　A 耳たぶ', 30, ty + 56, DIMC, 13);
  note('数字：奇数 = 左、偶数 = 右、z = まん中の線（今は T3・T4・T5・T6 を', 30, ty + 76, DIMC, 13);
  note('T7・T8・P7・P8 と呼ぶことも多い）。色の丸 = 3 つの源の場所（模型）', 30, ty + 96, DIMC, 13);
  // ---- 右：波形（4 秒）
  let x0 = 610, w = Math.max(300, width - x0 - 40), uvpp = 2.4, dy = Math.min(60, (height - 210) / rows.length);
  for (let j = 0; j < rows.length; j++) {
    let r = rows[j], y = 165 + j * dy + (j >= rows.length / 2 ? 14 : 0), d = new Float64Array(NBUF2), a = bufs2[r[1]], b = r[2] >= 0 ? bufs2[r[2]] : r[2] === -1 ? bufs2[19] : avg;
    for (let n = 0; n < NBUF2; n++) d[n] = a[n] - b[n];
    noStroke(); fill(...INK); textSize(13); textAlign(RIGHT, CENTER); text(r[0], x0 - 12, y);
    stroke(...LINEC); strokeWeight(1); line(x0, y, x0 + w, y);
    traceRow(d, x0, y, w, uvpp, j < rows.length / 2 ? LAV : TEAL, 1.3);
  }
  noStroke(); fill(...DIMC); textSize(12); textAlign(LEFT, BASELINE); text('上の半分 = 左の列、下の半分 = 右の列', x0, 118);
  scaleBar(x0 + w - 170, 120, 50, uvpp, 1, w / 4);
  note(running2 ? '' : '止めています', x0, height - 20, DIMC, 13);
  drawSelfTest(30, height - 14);
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') montage2 = +key;
  if (key === ' ') running2 = !running2;
  if (key === 'n' || key === 'N') { seed2++; resetAll(); }
  if (key === 'r' || key === 'R') { seed2 = 1; montage2 = 1; running2 = true; resetAll(); }
  return false;
}

// やってみよう
// 1. 1（耳基準）と 3（平均基準）をくらべよう。後頭（O1・O2）の α は、どちらが見やすい？ θ はどこに見える？
// 2. 2（双極）で、α がいちばん大きく出るのはどの組？ となり合う 2 つの行で、波が逆さまになるところはある？
// 3. ★ SRC2 の θ の位置を右（x を +0.06）にすると、A1 基準の波形はどう変わる？
// 4. ★ EAR2 を使って「両耳の平均」を基準にするには、refToA1 をどう書きかえる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(31);
  let lead = makeLead(), gens = SRC2.map((s) => bandRhythm(s[7])), recs = []; for (let n = 0; n < 2000; n++) recs.push(sampleAll(gens, lead));
  rngPop();
  let worst = 0; for (let v of recs) worst = Math.max(worst, Math.abs(sumOf(refToAvg(v))));
  check('平均基準：19 本を足すと、どの時刻でも 0（いちばん大きいずれ ' + worst.toExponential(1) + ' µV < 1e-9）', worst < 1e-9 && recs.length === 2000);
  let tele = 0; for (let v of recs) for (let c of CHAIN2) tele = Math.max(tele, Math.abs(sumOf(bipolarOf(v, c)) - (v[eIndex(c[0])] - v[eIndex(c[4])])));
  check('双極導出：たての列の 4 本を足すと、両はしの差 Fp1 − O1 になる（ずれ < 1e-9 µV）', tele < 1e-9 && bipolarOf(recs[0], CHAIN2[0]).length === 4);
  let indep = 0;
  for (let v of recs.slice(0, 200)) {
    let a1 = refToA1(v), cz = []; for (let i = 0; i < 19; i++) cz.push(v[i] - v[eIndex('Cz')]);   // Cz 基準の記録
    let p = refToAvg(a1.concat([0, 0])), q = refToAvg(cz.concat([0, 0])), r = refToAvg(v);
    for (let i = 0; i < 19; i++) indep = Math.max(indep, Math.abs(p[i] - q[i]), Math.abs(p[i] - r[i]));
    let b1 = bipolarOf(a1, CHAIN2[1]), b2 = bipolarOf(v, CHAIN2[1]); for (let j = 0; j < 4; j++) indep = Math.max(indep, Math.abs(b1[j] - b2[j]));
  }
  check('平均基準と双極導出の波形は、もとの記録の基準（A1 でも Cz でも）によらない（ずれ < 1e-9 µV）', indep < 1e-9);
  let names = E1020.map((e) => e[0]), uniq = new Set(names).size === 19, rule = true;
  for (let e of E1020) { let last = e[0].slice(-1); if (last === 'z' ? !(e[2] === 0 || e[2] === 180) : (+last % 2 === 1) !== (e[2] < 0)) rule = false; }
  let mir = true; for (let pr of [['Fp1', 'Fp2'], ['F3', 'F4'], ['C3', 'C4'], ['T5', 'T6'], ['O1', 'O2']]) { let a = ePos(eIndex(pr[0])), b = ePos(eIndex(pr[1])); if (!near(a[0], -b[0], 1e-12) || !near(a[1], b[1], 1e-12) || !near(a[2], b[2], 1e-12)) mir = false; }
  check('10–20 法の 19 個：名前が重ならず、奇数は左・偶数は右・z はまん中、左右は鏡の位置', uniq && rule && mir);
  let o2 = eIndex('O2'), m = 0; for (let i = 0; i < 19; i++) m += lead[i][2] / 19;
  let viaEar = Math.abs(lead[o2][2] - lead[19][2]), viaAvg = Math.abs(lead[o2][2] - m);
  check('耳の近くの θ は、A1 基準だと遠い O2 にも入りこむ（θ の混ざり方：A1 基準 ' + fmtN(viaEar, 1) + ' µV、平均基準 ' + fmtN(viaAvg, 1) + ' µV、3 倍以上）', viaEar > 3 * viaAvg && viaEar > 5);
  let o1 = eIndex('O1'), fp1 = eIndex('Fp1');
  check('後頭の α は O1 で大きく、Fp1 で小さい（' + fmtN(Math.abs(lead[o1][0]), 1) + ' と ' + fmtN(Math.abs(lead[fp1][0]), 1) + ' µV）', Math.abs(lead[o1][0]) > 4 * Math.abs(lead[fp1][0]));
  let mk = (seed) => { rngPush(seed); let g = SRC2.map((s) => bandRhythm(s[7])), o = []; for (let n = 0; n < 50; n++) o.push(sampleAll(g, lead)); rngPop(); return intHash(o); };
  check('同じ種なら同じ記録（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(3) === mk(3) && mk(3) !== mk(4));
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
// ---- 頭のモデル：頭を「均一な導体が無限に広がったもの」とみなした簡単なモデル（頭蓋骨や空気との境目は無視）
// 電流双極子 p（位置 s）が点 e につくる電位：V = p·(e − s) / (4πσ |e − s|³)
const SIGMA = 0.33;                    // 導電率 σ [S/m]（脳の組織のおおよその値）
const HEAD_R = 0.09;                   // 頭の半径 [m]（9 cm の球とみなす）
function dipoleUv(px, py, pz, sx, sy, sz, ex, ey, ez) {   // p は [nA·m]、位置は [m] → 電位 [µV]
  let dx = ex - sx, dy = ey - sy, dz = ez - sz, r2 = dx * dx + dy * dy + dz * dz, r = Math.sqrt(Math.max(r2, 1e-8));
  return ((px * dx + py * dy + pz * dz) * 1e-3) / (4 * Math.PI * SIGMA * r * r * r);   // 1 nA·m = 1e-9 A·m、1 V = 1e6 µV
}
// 国際 10–20 法の 19 個の電極（おおよその位置）：[名前, 頭のてっぺん Cz からの角度°, 向き°（0 = 前、+ = 右）]
const E1020 = [['Fp1', 90, -18], ['Fp2', 90, 18], ['F7', 90, -54], ['F3', 62, -40], ['Fz', 45, 0], ['F4', 62, 40], ['F8', 90, 54],
  ['T3', 90, -90], ['C3', 45, -90], ['Cz', 0, 0], ['C4', 45, 90], ['T4', 90, 90],
  ['T5', 90, -126], ['P3', 62, -140], ['Pz', 45, 180], ['P4', 62, 140], ['T6', 90, 126], ['O1', 90, -162], ['O2', 90, 162]];
function ePos(i) {                     // 電極 i の 3 次元の位置 [m]（x = 右、y = 前、z = 上）
  let th = (E1020[i][1] * Math.PI) / 180, az = (E1020[i][2] * Math.PI) / 180;
  return [HEAD_R * Math.sin(th) * Math.sin(az), HEAD_R * Math.sin(th) * Math.cos(az), HEAD_R * Math.cos(th)];
}
function eFlat(i) {                    // 上から見た図での位置（−1〜1。Cz からの角度に比例して外へ）
  let rr = E1020[i][1] / 100, az = (E1020[i][2] * Math.PI) / 180;
  return [rr * Math.sin(az), rr * Math.cos(az)];
}
function eIndex(name) { for (let i = 0; i < E1020.length; i++) if (E1020[i][0] === name) return i; return -1; }
function drawHeadOutline(cx, cy, r) {  // 上から見た頭（上が鼻）
  noFill(); stroke(...DIMC); strokeWeight(2); ellipse(cx, cy, 2 * r, 2 * r);
  line(cx - r * 0.1, cy - r * 0.995, cx, cy - r * 1.1); line(cx + r * 0.1, cy - r * 0.995, cx, cy - r * 1.1);
  arc(cx - r, cy, r * 0.14, r * 0.34, Math.PI / 2, (3 * Math.PI) / 2); arc(cx + r, cy, r * 0.14, r * 0.34, -Math.PI / 2, Math.PI / 2);
}
function divColor(t) {                 // −1〜+1 → 青（−）・暗い色（0）・オレンジ（+）
  t = clampv(t, -1, 1); let a = Math.abs(t), c = t >= 0 ? [255, 150, 70] : [90, 150, 255], z = [34, 37, 68];
  return [z[0] + (c[0] - z[0]) * a, z[1] + (c[1] - z[1]) * a, z[2] + (c[2] - z[2]) * a];
}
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
