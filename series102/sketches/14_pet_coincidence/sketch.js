// ============================================
// 14 PET の同時計数 ─ 目印をつけた薬（模型）から陽電子が 1 つ出ると、すぐ近くの電子と出会って消え、
// そのとき 2 本のガンマ線（511 keV）が、ほぼ反対向きに飛び出す。まわりを囲む検出器の輪で、2 か所が「同時に」（数ナノ秒以内）
// 受けたら、薬はその 2 つを結ぶ線の上のどこかにある。1 本では分からないが、線を何千本も重ねると、集まった場所が浮かぶ。
// 線の束を角度ごとに数えたものは CT のサイノグラムと同じ形 → 03 のランプフィルタで、ぼけを消せる
// ドラッグ 薬の集まりを動かす　スペース 止める／進める　↑↓ 速さ　C 偶然の同時計数　R 最初から　S 保存
// ============================================

const ND14 = 240, RR14 = 1.15;           // 検出器の数、輪の半径（座標 1 = 10 cm）
const NG14 = 64, NA14 = 90, NS14 = 64;   // 絵は 64 × 64、角度 90 × 位置 64 に数える
const RATE14 = [1, 5, 20, 60, 200];      // 1 コマに起こる回数
const FALSE14 = 0.3;                     // ★ 「偶然の同時計数」をオンにしたときの割合
let hot14 = [], sp14 = 2, stray14 = false, run14 = true, held14 = -1, count14 = 0, sum14 = null, sino14 = null, recent14 = [], work14 = null, at14 = 0, fbp14 = null, gSum14, gFbp14, ker14 = null, rows14 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gSum14 = grayNew(NG14, NG14); gFbp14 = grayNew(NG14, NG14); ker14 = hannKernel(NS14, 2 / NS14); resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function hotList() { return [{ x: 0.3, y: 0.3, s: 0.05, w: 0.28 }, { x: -0.3, y: -0.2, s: 0.08, w: 0.27 }]; }   // 薬の集まり：中心、広がり、割合。残りは体全体にうすく広がる
function resetAll() { hot14 = hotList(); clearCount(); }
function clearCount() { seedRng(1400); count14 = 0; sum14 = new Float64Array(NG14 * NG14); sino14 = new Float64Array(NA14 * NS14); recent14 = []; fbp14 = new Float64Array(NG14 * NG14); work14 = null; at14 = 0; }
function birth14(hot) {                  // 陽電子が消える場所を 1 つ選ぶ
  let u = rnd(); for (let h of hot) { if (u < h.w) return [h.x + h.s * randn(), h.y + h.s * randn()]; u -= h.w; }
  let r = Math.sqrt(rnd()), a = 2 * Math.PI * rnd(); return [0.62 * r * Math.cos(a), 0.8 * r * Math.sin(a)];
}
function hitRing(x, y, a) {              // 点 (x, y) から角度 a と a + 180° に飛んだ 2 本が当たる検出器の番号
  let c = Math.cos(a), s = Math.sin(a), b = x * c + y * s, d = Math.sqrt(Math.max(0, b * b - (x * x + y * y - RR14 * RR14))), out = [];
  for (let t of [-b + d, -b - d]) { let p = Math.atan2(y + t * s, x + t * c); out.push(((Math.round((p / (2 * Math.PI)) * ND14) % ND14) + ND14) % ND14); } return out;
}
function detPos(k) { let a = (2 * Math.PI * k) / ND14; return [RR14 * Math.cos(a), RR14 * Math.sin(a)]; }
function event14(hot, stray) {           // 1 回の同時計数 → 検出器 2 つ
  if (stray && rnd() < FALSE14) { let a = rndInt(ND14); return { d: [a, (a + 1 + rndInt(ND14 - 1)) % ND14], p: null }; }   // 別々の 2 回の片方ずつを、まちがえて組にしたもの
  let p = birth14(hot); return { d: hitRing(p[0], p[1], Math.PI * rnd()), p };
}
function lineOf(d) {                     // 2 つの検出器を結ぶ線 → 角度 th（0〜π）と位置 s（x·cos th + y·sin th = s）
  let m = (Math.PI * (d[0] + d[1])) / ND14, s = RR14 * Math.cos((Math.PI * (d[0] - d[1])) / ND14); m %= 2 * Math.PI; if (m >= Math.PI) { m -= Math.PI; s = -s; } return [m, s];
}
function addLine(sum, sino, d) {         // 線の通るマスに 1 ずつ足し、サイノグラムにも 1 つ数える
  let [a, b] = [detPos(d[0]), detPos(d[1])], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil((L * NG14) / 2 / 0.7), last = -1;
  for (let k = 0; k <= n; k++) { let x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n, i = Math.floor(((x + 1) / 2) * NG14), j = Math.floor(((1 - y) / 2) * NG14); if (i >= 0 && i < NG14 && j >= 0 && j < NG14 && j * NG14 + i !== last) { last = j * NG14 + i; sum[last]++; } }
  let [th, s] = lineOf(d), ia = Math.floor((th / Math.PI) * NA14), is = Math.floor(((s + 1) / 2) * NS14); if (is >= 0 && is < NS14 && ia < NA14) sino[ia * NS14 + is]++;
}
function filt14(sino, k) { return filterRow(sino.subarray(k * NS14, (k + 1) * NS14), ker14, 2 / NS14); }

function draw() {
  roomBg();
  hudTitle('PET の同時計数：反対向きの 2 本を結ぶ線を、重ねていく', 'ドラッグ 薬の集まりを動かす　スペース 止める／進める　↑↓ 速さ　C 偶然の同時計数　R 最初から　S 保存');
  let r = Math.min(190, width * 0.125, (height - 330) / 2.4), cx = 60 + r * 1.2, cy = 150 + r * 1.2, sz = Math.min(370, (width - cx - r * 1.2 - 150) / 2), x2 = cx + r * 1.2 + 60, x3 = x2 + sz + 40, y0 = 140;
  if (held14 >= 0) { let h = hot14[held14], x = (mouseX - cx) / r, y = -(mouseY - cy) / r, q = Math.hypot(x / 0.5, y / 0.65); if (q > 1) { x /= q; y /= q; } if (Math.hypot(h.x - x, h.y - y) > 0.004) { h.x = x; h.y = y; clearCount(); } }
  if (run14) for (let k = 0; k < RATE14[sp14]; k++) { let e = event14(hot14, stray14); addLine(sum14, sino14, e.d); count14++; recent14.push({ ...e, t: 0 }); if (recent14.length > 14) recent14.shift(); }
  // ---- 左：検出器の輪
  noFill(); stroke(...LINEC); strokeWeight(1.5); ellipse(cx, cy, 1.24 * r, 1.6 * r); for (let h of hot14) { noStroke(); for (let k = 4; k > 0; k--) { fill(AMB[0], AMB[1], AMB[2], 45); ellipse(cx + h.x * r, cy - h.y * r, k * h.s * r * 1.1, k * h.s * r * 1.1); } }
  for (let k = 0; k < ND14; k += 2) { let p = detPos(k), q = 1.05; stroke(...DIMC); strokeWeight(3); line(cx + p[0] * r, cy - p[1] * r, cx + p[0] * q * r, cy - p[1] * q * r); }
  recent14.forEach((e, k) => { let a = detPos(e.d[0]), b = detPos(e.d[1]), al = 40 + (200 * (k + 1)) / recent14.length; stroke(...(e.p ? ICE : ROSE), al); strokeWeight(1.3); line(cx + a[0] * r, cy - a[1] * r, cx + b[0] * r, cy - b[1] * r); noStroke(); fill(...(e.p ? ICE : ROSE), al); for (let p of [a, b]) ellipse(cx + p[0] * 1.03 * r, cy - p[1] * 1.03 * r, 7, 7); if (e.p) { fill(...INK, al); ellipse(cx + e.p[0] * r, cy - e.p[1] * r, 4, 4); } });
  note('検出器の輪と、最近の 14 回', cx - r * 1.2, 124, INK, 14); note('こはく：薬の集まり（ドラッグ）　白い点：消えた場所（本当は見えない）', 40, cy + r * 1.2 + 22, DIMC, 12); if (stray14) note('赤：偶然の同時計数（べつの 2 回をまちがえて組にした）', 40, cy + r * 1.2 + 42, ROSE, 12);
  // ---- 中：線を重ねた絵、右：フィルタをかけて再構成
  let mx = sum14.reduce((m, v) => Math.max(m, v), 1); grayPut(gSum14, sum14, 0, mx); grayDraw(gSum14, x2, y0, sz, sz); note('線を重ねただけの絵', x2, y0 - 12, INK, 14);
  if (!work14) { work14 = new Float64Array(NG14 * NG14); at14 = 0; rows14 = sino14.slice(); } for (let k = 0; k < 12 && at14 < NA14; k++, at14++) smearRow(work14, NG14, filt14(rows14, at14), (Math.PI * (at14 + 0.5)) / NA14, 1);
  if (at14 >= NA14) { fbp14 = work14; work14 = null; } let mf = fbp14.reduce((m, v) => Math.max(m, v), 1e-9); grayPut(gFbp14, fbp14, 0, mf); grayDraw(gFbp14, x3, y0, sz, sz); note('ランプフィルタ（+ ハン窓）をかけた絵', x3, y0 - 12, AMB, 14);
  for (let q of [x2, x3]) for (let h of hot14) { let X = q + ((h.x + 1) / 2) * sz, Y = y0 + ((1 - h.y) / 2) * sz; stroke(...MINT); strokeWeight(1.5); noFill(); ellipse(X, Y, h.s * sz * 2 + 12, h.s * sz * 2 + 12); }
  tagNote('緑の輪 = 本当の場所', x2 + 14, y0 + sz - 14, MINT, 13);
  // ---- 下
  let ty = Math.max(y0 + sz, cy + r * 1.2 + 40) + 40; note('同時計数 ' + count14 + ' 回　1 コマに ' + RATE14[sp14] + ' 回（↑↓）　偶然の同時計数 ' + (stray14 ? FALSE14 * 100 + ' %' : 'なし') + '（C）', 40, ty, AMB, 16);
  note('・1 回の線では「この線の上のどこか」としか分からない。線が増えるほど、交わる場所がはっきりする', 40, ty + 30, INK, 14); note('・ざらつきは、数えた回数を N とすると、およそ 1/√N で減る（光子を数える雑音は 06 と同じポアソン分布）', 40, ty + 54, INK, 14);
  note('・形ではなく「薬がどこに集まったか」（はたらき）を見る方法。体の中での弱まり・散乱・陽電子が動く距離は入れていない模型', 40, ty + 78, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { held14 = -1; let r = Math.min(190, width * 0.125, (height - 330) / 2.4), cx = 60 + r * 1.2, cy = 150 + r * 1.2; hot14.forEach((h, k) => { if (Math.hypot(mouseX - cx - h.x * r, mouseY - cy + h.y * r) < 26) held14 = k; }); }
function mouseReleased() { held14 = -1; }
function keyPressed() {
  if (key === ' ') run14 = !run14;
  if (key === UP_ARROW) sp14 = Math.min(RATE14.length - 1, sp14 + 1);
  if (key === DOWN_ARROW) sp14 = Math.max(0, sp14 - 1);
  if (key === 'c' || key === 'C') { stray14 = !stray14; clearCount(); }
  if (key === 'r' || key === 'R') { sp14 = 2; stray14 = false; run14 = true; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('pet', 'png');
  return false;
}

// やってみよう
// 1. ↓ で 1 コマ 1 回にして R。何本くらいで、2 つの集まりが見えはじめる？
// 2. 2 つの集まりをドラッグで近づけよう。どこまで近づけると 1 つに見える？
// 3. C で偶然の同時計数を入れると、絵のどこが変わる？（集まりの明るさより、背景が増える）
// 4. ★ ND14（検出器の数）を 60 にすると、絵の細かさはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(14); let far = 0, opp = 0; for (let k = 0; k < 500; k++) { let p = birth14(hotList()), a = Math.PI * rnd(), d = hitRing(p[0], p[1], a), [th, s] = lineOf(d); far = Math.max(far, Math.abs(p[0] * Math.cos(th) + p[1] * Math.sin(th) - s)); let e = Math.abs(((th - a - Math.PI / 2) % Math.PI + 1.5 * Math.PI) % Math.PI - Math.PI / 2); opp = Math.max(opp, e); } rngPop();
  let pit = (2 * Math.PI * RR14) / ND14; check('2 つの検出器を結ぶ線は、薬の場所のすぐそば（検出器 1 つのはば ' + fmtN(pit * 100, 1) + ' mm 以内）を通る（500 回、最大 ' + fmtN(far * 100, 1) + ' mm）', far < pit && far > 0);
  let run = (hot, n, seed, stray) => { let s = new Float64Array(NG14 * NG14), q = new Float64Array(NA14 * NS14); rngPush(seed); for (let k = 0; k < n; k++) addLine(s, q, event14(hot, stray).d); rngPop(); return [s, q]; }, one = [{ x: 0.3, y: -0.4, s: 0.02, w: 1 }], cell = (h) => [((h.x + 1) / 2) * NG14 - 0.5, ((1 - h.y) / 2) * NG14 - 0.5];
  let [s1, q1] = run(one, 4000, 3, false), k1 = argMax(s1), c1 = cell(one[0]); check('1 つの集まり：線を重ねた絵の最大は、本当の場所から 2 マス以内（4000 回）', Math.hypot((k1 % NG14) - c1[0], Math.floor(k1 / NG14) - c1[1]) <= 2 && s1[k1] > 1000);
  let hk = hannKernel(NS14, 2 / NS14), fb = new Float64Array(NG14 * NG14); for (let k = 0; k < NA14; k++) smearRow(fb, NG14, filterRow(q1.subarray(k * NS14, (k + 1) * NS14), hk, 2 / NS14), (Math.PI * (k + 0.5)) / NA14, 1); let k2 = argMax(fb), away = (a) => Math.abs(a[Math.round(c1[1]) * NG14 + Math.round(c1[0]) - 12]) / a[argMax(a)];
  check('フィルタをかけた絵の最大も 2 マス以内。12 マス離れた所のにじみは減る（' + fmtN(away(s1), 3) + ' → ' + fmtN(away(fb), 3) + '）', Math.hypot((k2 % NG14) - c1[0], Math.floor(k2 / NG14) - c1[1]) <= 2 && away(fb) < 0.5 * away(s1));
  check('数えた回数 = サイノグラムの合計（視野の中の線）', sumOf(q1) === 4000);
  let two = run([{ x: 0.4, y: 0, s: 0.02, w: 0.67 }, { x: -0.4, y: 0, s: 0.02, w: 0.33 }], 6000, 5, false)[0], v = (x) => { let c = cell({ x, y: 0 }), m = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) m = Math.max(m, two[(Math.round(c[1]) + j) * NG14 + Math.round(c[0]) + i]); return m; }; check('薬の量が 2 倍の集まりは、およそ 2 倍明るい（比 ' + fmtN(v(0.4) / v(-0.4), 2) + '、1.5〜2.5）', v(0.4) / v(-0.4) > 1.5 && v(0.4) / v(-0.4) < 2.5);
  check('同じ種なら同じ線の列、ちがう種ならちがう', intHash([run(hotList(), 200, 7, true)[0]]) === intHash([run(hotList(), 200, 7, true)[0]]) && intHash([run(hotList(), 200, 7, true)[0]]) !== intHash([run(hotList(), 200, 8, true)[0]]));
  reportSelfTest();
}

// ==================================================
// ここから下は「画像をつくる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（読影室：炭色の部屋、青白い画像の光、こはく色の印）
const ROOM = [22, 24, 28];               // 背景（炭色）
const INK = [238, 236, 228];             // 文字（オフホワイト）
const ICE = [158, 204, 240], AMB = [255, 186, 92], MINT = [140, 220, 176], ROSE = [255, 134, 134], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [160, 168, 182], PANEL = [33, 37, 44], LINEC = [78, 86, 100];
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
function tagNote(s, x, y, col, sz) {     // 絵の上に重ねる文字（うしろに暗い板）
  textSize(sz || 14); noStroke(); fill(ROOM[0], ROOM[1], ROOM[2], 215); rect(x - 6, y - (sz || 14) - 3, textWidth(s) + 12, (sz || 14) + 11, 4); note(s, x, y, col, sz || 14);
}
function roomBg() { background(...ROOM); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ雑音をくり返せる）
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
function poissonOf(lam) {               // 平均 lam のポアソン分布の乱数。小さい平均は「かけ算で数える」方法、50 以上は正規分布で近似（四捨五入、0 以上）
  if (!(lam > 0)) return 0;
  if (lam >= 50) return Math.max(0, Math.round(lam + Math.sqrt(lam) * randn()));
  let lim = Math.exp(-lam), k = 0, p = rnd(); while (p > lim) { k++; p *= rnd(); } return k;
}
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
// ---- 数の配列 → 白黒の絵（n × n のマス。p5 を通さず、小さなキャンバスに直接書く）
function grayNew(w, h) { let cv = document.createElement('canvas'); cv.width = w; cv.height = h; let cx = cv.getContext('2d'); return { cv, cx, id: cx.createImageData(w, h), w, h }; }
function grayPut(g, arr, lo, hi) {      // arr の値 lo → 黒、hi → 青白い白
  let d = g.id.data, k = 255 / (hi - lo || 1);
  for (let i = 0; i < g.w * g.h; i++) { let v = (arr[i] - lo) * k; v = v > 0 ? (v < 255 ? v : 255) : 0; d[4 * i] = v * 0.95; d[4 * i + 1] = v * 0.985; d[4 * i + 2] = v; d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDiff(g, arr, m) {          // プラスは こはく色、マイナスは 青、0 は黒（差の絵）
  let d = g.id.data;
  for (let i = 0; i < g.w * g.h; i++) { let t = clampv(arr[i] / m, -1, 1), a = Math.abs(t); d[4 * i] = a * (t > 0 ? 255 : 80); d[4 * i + 1] = a * (t > 0 ? 180 : 150); d[4 * i + 2] = a * (t > 0 ? 80 : 255); d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDraw(g, x, y, w, h) {
  let c = drawingContext; c.save(); c.imageSmoothingEnabled = false; c.drawImage(g.cv, x, y, w, h); c.restore();
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h);
}
// ---- 断面の模型：だ円を重ねたもの（自作の形と値。本物の体のデータではない）
// 座標は −1〜1（1 = 10 cm、たては上がプラス）。e = { x, y, a, b, phi, mu }：中心、2 つの半径、傾き [rad]、足す弱まり方 μ [1/cm]
const CM = 10;                           // 座標の 1 が何 cm か
function headModel() {                   // 頭のような形：骨の輪の中に、水に近い中身と、いくつかの部品
  return [
    { x: 0, y: 0, a: 0.68, b: 0.86, phi: 0, mu: 0.5 }, { x: 0, y: 0, a: 0.6, b: 0.78, phi: 0, mu: -0.3 },
    { x: 0.23, y: 0.26, a: 0.17, b: 0.17, phi: 0, mu: 0.1 }, { x: -0.24, y: 0.14, a: 0.12, b: 0.3, phi: 0.5, mu: -0.1 },
    { x: 0.08, y: -0.2, a: 0.24, b: 0.08, phi: 0.25, mu: -0.07 },
    { x: -0.2, y: -0.48, a: 0.06, b: 0.06, phi: 0, mu: 0.12 }, { x: 0.01, y: -0.52, a: 0.045, b: 0.045, phi: 0, mu: 0.12 }, { x: 0.18, y: -0.48, a: 0.03, b: 0.03, phi: 0, mu: 0.12 }];
}
function insideEll(e, x, y) { let c = Math.cos(e.phi), s = Math.sin(e.phi), u = ((x - e.x) * c + (y - e.y) * s) / e.a, v = (-(x - e.x) * s + (y - e.y) * c) / e.b; return u * u + v * v <= 1; }
function muAt(list, x, y) { let m = 0; for (let e of list) if (insideEll(e, x, y)) m += e.mu; return m; }
function projEll(e, th, s) {             // 角度 th・位置 s の線がだ円を通る長さ × μ（閉じた式）：2ab√(A² − t²) / A²
  let c = Math.cos(th - e.phi), q = Math.sin(th - e.phi), A2 = e.a * e.a * c * c + e.b * e.b * q * q, t = s - (e.x * Math.cos(th) + e.y * Math.sin(th)), d = A2 - t * t;
  return d > 0 ? (2 * e.a * e.b * e.mu * Math.sqrt(d)) / A2 : 0;
}
function projAt(list, th, s) { let p = 0; for (let e of list) p += projEll(e, th, s); return p; }   // 線は s = x·cos(th) + y·sin(th)
function binEll(e, th, s0, s1) {         // 幅のある検出器：s0〜s1 の平均（√ の積分も閉じた式）
  let c = Math.cos(th - e.phi), q = Math.sin(th - e.phi), A = Math.sqrt(e.a * e.a * c * c + e.b * e.b * q * q), m = e.x * Math.cos(th) + e.y * Math.sin(th);
  let G = (s) => { let u = clampv((s - m) / A, -1, 1); return Math.asin(u) + u * Math.sqrt(1 - u * u); };
  return (e.mu * e.a * e.b * (G(s1) - G(s0))) / (s1 - s0);
}
function sinoRow(list, th, nS) { let o = new Float64Array(nS), ds = 2 / nS; for (let e of list) for (let j = 0; j < nS; j++) o[j] += binEll(e, th, -1 + j * ds, -1 + (j + 1) * ds); return o; }   // 1 つの角度の投影（検出器 nS 個、−1〜1）
function rasterEll(list, n, sub) {       // 断面を n × n のマスに塗る（1 マスを sub × sub 点の平均で。0 行目が上）
  let o = new Float64Array(n * n); sub = sub || 3;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = 0; for (let q = 0; q < sub; q++) for (let p = 0; p < sub; p++) m += muAt(list, ((i + (p + 0.5) / sub) / n) * 2 - 1, 1 - ((j + (q + 0.5) / sub) / n) * 2); o[j * n + i] = m / (sub * sub); }
  return o;
}
// ---- 断面を計算する道具（平行な線の CT）。1 つの角度の投影 → ランプフィルタ → 塗り戻し
function rampKernel(n, ds) {             // ランプフィルタ（|周波数| に比例）を位置の世界で書いたもの：0 番目 1/(4ds²)、奇数 −1/(π²k²ds²)、偶数 0
  let h = new Float64Array(n); h[0] = 1 / (4 * ds * ds); for (let k = 1; k < n; k += 2) h[k] = -1 / (Math.PI * Math.PI * k * k * ds * ds); return h;
}
function hannKernel(n, ds) { let h = rampKernel(n + 1, ds), o = new Float64Array(n); for (let k = 0; k < n; k++) o[k] = 0.5 * h[k] + 0.25 * (h[Math.abs(k - 1)] + h[k + 1]); return o; }   // ランプ × ハン窓（高い周波数をおさえる）
function filterRow(row, h, ds) {         // たたみこみ
  let n = row.length, o = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += row[j] * h[i > j ? i - j : j - i]; o[i] = s * ds; }
  return o;
}
function smearRow(img, n, row, th, wt) { // 塗り戻し：各マスに、そのマスを通った線の値（となりの検出器と直線で補間）を足す
  let nS = row.length, c = Math.cos(th), s = Math.sin(th), k = nS / 2, dx = 2 / n;
  for (let j = 0; j < n; j++) { let y = 1 - (j + 0.5) * dx, u = ((0.5 * dx - 1) * c + y * s + 1) * k - 0.5, du = dx * c * k;
    for (let i = 0; i < n; i++, u += du) { let q = Math.floor(u); if (q >= 0 && q < nS - 1) { let f = u - q; img[j * n + i] += wt * (row[q] * (1 - f) + row[q + 1] * f); } } }
}
function reconAll(rows, n, h) {          // 投影の組（角度は 0〜π を等分）→ 断面。h がなければフィルタなし
  let o = new Float64Array(n * n), nA = rows.length, ds = 2 / rows[0].length;
  for (let k = 0; k < nA; k++) smearRow(o, n, h ? filterRow(rows[k], h, ds) : rows[k], (Math.PI * k) / nA, Math.PI / nA);
  return o;
}
function sinoAll(list, nA, nS) { let o = []; for (let k = 0; k < nA; k++) o.push(sinoRow(list, (Math.PI * k) / nA, nS)); return o; }
function errDisk(a, b, n, r) {           // 半径 r の円の中での 2 乗平均の誤差（RMS）
  let s = 0, c = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let x = ((i + 0.5) / n) * 2 - 1, y = 1 - ((j + 0.5) / n) * 2; if (x * x + y * y < r * r) { s += (a[j * n + i] - b[j * n + i]) ** 2; c++; } }
  return c ? Math.sqrt(s / c) : 0;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
