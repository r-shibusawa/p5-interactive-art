// ============================================
// 11 青いノイズ（ポアソンディスク・サンプリング）─ 一様な乱数で点を置くと、ところどころ固まり、ところどころ空く。
// ブリッドソンの方法：すでにある点のまわり r〜2r の輪の中に候補を k 回ためし、どの点からも r 以上離れていれば置く。
// 背景の格子（1 マス r/√2、1 マスに点は 1 つまで）があるので、近くの 5 × 5 マスだけ調べればよい。「近すぎない・すき間もない」点の散らばりを青いノイズという
// （点の濃さで絵を描く点描はシリーズ 22 の 07 へ）
// ↑↓ 最短距離 r / K ためす回数 k / V 近い点ごとに色分け / スペース 置きなおす / N 新しい種 / S 画面を保存
// ============================================

const RS11 = [10, 14, 20, 28];             // ★ 最短距離 r の候補（画素）
const KS11 = [3, 10, 30];                  // ★ 1 つの点のまわりでためす回数 k
const SPEED11 = 25;                        // ★ 1 フレームにためす点の数（成長の速さ）
let seed11 = 1, rI11 = 1, kI11 = 2, vor11 = false, pds11 = null, uni11 = null, area11 = null, jobs11 = [null, null], done11 = false, nn11 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  restart11();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); restart11(); }
function restart11() {
  let w = Math.floor((width - 110) / 2), h = Math.max(160, Math.min(Math.round(w * 0.62), height - 360));
  area11 = { w, h, xa: 40, xb: 70 + w, y: 124 };
  seedRng(seed11); pds11 = pdsNew(w, h, RS11[rI11], KS11[kI11]); uni11 = null; done11 = false; nn11 = null; jobs11 = [null, null];
}
function nearestDists(pts) {               // 点ごとの、いちばん近いほかの点までの距離（総当たり）
  return pts.map((p, i) => { let m = Infinity; for (let j = 0; j < pts.length; j++) if (j !== i) m = Math.min(m, (p[0] - pts[j][0]) ** 2 + (p[1] - pts[j][1]) ** 2); return Math.sqrt(m); });
}
function cellJob(pts, w, h, prev) {        // 「いちばん近い点」ごとに色をぬる（ボロノイ風）。小さい画像に少しずつ
  let s = 4, cols = [[214, 222, 204], [196, 210, 200], [226, 214, 196], [206, 200, 214], [220, 226, 214]];
  return jobNew(Math.ceil(w / s), Math.ceil(h / s), (x, y, out) => {
    let px = (x + 0.5) * s, py = (y + 0.5) * s, b = 0, bd = Infinity;
    for (let j = 0; j < pts.length; j++) { let d = (pts[j][0] - px) ** 2 + (pts[j][1] - py) ** 2; if (d < bd) { bd = d; b = j; } }
    let c = cols[(b * 7) % 5]; out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
  }, prev);
}

function draw() {
  background(...BG);
  hudTitle('青いノイズ：一様な乱数の点と、ポアソンディスク・サンプリングの点', '↑↓ 最短距離 r　K ためす回数 k　V 近い点ごとに色分け　スペース 置きなおす　N 新しい種　S 画面を保存');
  let w = area11.w, h = area11.h, r = RS11[rI11];
  if (!done11) {
    if (!pdsStep(pds11, SPEED11)) {       // 終わったら、同じ数の一様な点を作って、近さを数える
      done11 = true; rngPush(seed11 * 7 + 1); uni11 = []; for (let i = 0; i < pds11.pts.length; i++) uni11.push([rnd() * w, rnd() * h]); rngPop();
      nn11 = [nearestDists(uni11), nearestDists(pds11.pts)];
    }
  }
  if (done11 && vor11) { if (!jobs11[0]) jobs11 = [cellJob(uni11, w, h), cellJob(pds11.pts, w, h)]; jobRun(jobs11[0], 5); jobRun(jobs11[1], 5); }
  let sets = [[area11.xa, uni11 || [], '一様な乱数：x, y をそれぞれ rnd() で', RUST], [area11.xb, pds11.pts, 'ポアソンディスク：どの 2 点も r = ' + r + ' 以上', MOSS]];
  sets.forEach(([px, pts, title, col], k) => {
    noStroke(); fill(...PANEL); rect(px, area11.y, w, h);
    if (vor11 && jobs11[k]) jobShow(jobs11[k], px, area11.y, w, h);
    let ctx = drawingContext; ctx.fillStyle = 'rgb(' + INK.join(',') + ')';
    for (let p of pts) { ctx.beginPath(); ctx.arc(px + p[0], area11.y + p[1], 2.6, 0, 2 * Math.PI); ctx.fill(); }
    if (k === 1 && !done11) { noFill(); stroke(...RUST); strokeWeight(1); for (let a of pds11.active) circle(px + pds11.pts[a][0], area11.y + pds11.pts[a][1], 2 * r); }
    frameBox(px, area11.y, w, h);
    note(title, px, area11.y - 12, INK, 15);
    note('点 ' + pts.length + ' 個' + (k === 1 && !done11 ? '（増えている… 広げられる点 ' + pds11.active.length + '）' : ''), px, area11.y + h + 22, col, 14);
  });
  if (!done11) note('一様な点は、右が終わってから同じ数だけ置く', area11.xa + 10, area11.y + 26, DIMC, 13);
  // ---- 下：いちばん近い点までの距離のヒストグラム
  if (nn11) {
    let gy = area11.y + h + 70, gh = Math.max(80, height - gy - 70);
    nn11.forEach((d, k) => {
      let px = k === 0 ? area11.xa : area11.xb, g = { x: px + 30, y: gy, w: w - 40, h: gh, x0: 0, x1: 2.5 * r, y0: 0, y1: 1 };
      let bins = new Array(25).fill(0); for (let v of d) bins[Math.min(24, Math.floor((v / (2.5 * r)) * 25))]++;
      let mx = Math.max(...bins, 1); g.y1 = mx;
      plotAxes(g, 'いちばん近い点までの距離', '点の数', [0, r, 2 * r], [0, mx]);
      noStroke(); fill(...(k === 0 ? RUST : MOSS), 200);
      for (let b = 0; b < 25; b++) rect(gX(g, (b * 2.5 * r) / 25) + 1, gY(g, bins[b]), g.w / 25 - 2, gY(g, 0) - gY(g, bins[b]));
      stroke(...INK); strokeWeight(1.5); dashLine(gX(g, r), g.y, gX(g, r), g.y + g.h, 5, 4);
      let mn = Math.min(...d); note('いちばん近い 2 点 = ' + fmtN(mn, 1) + ' 画素' + (mn < r ? '（r より近い）' : '（r 以上）'), g.x + g.w * 0.42, g.y + 22, k === 0 ? RUST : MOSS, 13);
    });
  }
  note('種 ' + seed11 + '　r = ' + r + '　k = ' + KS11[kI11] + '　点線 = r', area11.xa, height - 16, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { rI11 = Math.min(RS11.length - 1, rI11 + 1); restart11(); }
  if (key === DOWN_ARROW) { rI11 = Math.max(0, rI11 - 1); restart11(); }
  if (key === 'k' || key === 'K') { kI11 = (kI11 + 1) % KS11.length; restart11(); }
  if (key === 'v' || key === 'V') vor11 = !vor11;
  if (key === ' ') restart11();
  if (key === 'n' || key === 'N') { seed11++; restart11(); }
  if (key === 's' || key === 'S') saveCanvas('blue_noise_poisson', 'png');
  return false;
}

// やってみよう
// 1. 左と右で、点が固まっている所・大きく空いている所を探そう。どちらが「自然な」散らばり？
// 2. 下のグラフ：右の距離はみんな r と 2r の間。左は？
// 3. K で k = 3 にすると、点の数とすき間はどう変わる？（あきらめるのが早い）
// 4. V で色分けすると、右のマスは大きさがそろっている。点をタイルや石だたみの中心にしてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(121); let st = pdsNew(400, 260, 15, 30), guard = 0;
  while (pdsStep(st, 100) && guard++ < 10000) {}
  let n = st.pts.length, md = minPairDist(st.pts);
  check('ポアソンディスク：総当たりでいちばん近い 2 点 = ' + fmtN(md, 2) + ' ≥ r = 15（点 ' + n + ' 個）', n > 100 && md >= 15);
  check('点は全部 枠（400 × 260）の中、広げられる点は 0 個で終わる', st.pts.every((p) => p[0] >= 0 && p[1] >= 0 && p[0] < 400 && p[1] < 260) && st.active.length === 0);
  let cells = true, seen = new Set(); for (let p of st.pts) { let k = Math.floor(p[1] / st.cs) * st.gw + Math.floor(p[0] / st.cs); if (seen.has(k)) cells = false; seen.add(k); }
  check('背景の格子（1 マス r/√2）の 1 マスに、点は 1 つまで', cells && seen.size === n);
  let uni = []; for (let i = 0; i < n; i++) uni.push([rnd() * 400, rnd() * 260]);
  check('同じ数の一様な乱数の点は、r より近い 2 点がある（いちばん近い ' + fmtN(minPairDist(uni), 2) + '）', minPairDist(uni) < 15);
  let nd = nearestDists(st.pts);
  check('ポアソンディスクの「いちばん近い点までの距離」はみんな r 以上 2r 未満に集まる（95% 以上）', nd.filter((d) => d >= 15 && d < 30).length >= 0.95 * n);
  let run = (sd) => { seedRng(sd); let s = pdsNew(200, 150, 12, 30); while (pdsStep(s, 100)) {} return hashNums(s.pts.flat()); };
  let h1 = run(5), h2 = run(5), h3 = run(6);
  check('同じ種 → 同じ点（指紋が同じ）、ちがう種 → ちがう', h1 === h2 && h1 !== h3);
  reportSelfTest();
}

// ==================================================
// ここから下は「ノイズの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（「霧と苔」：うすい灰緑の地、濃い炭色の文字、苔の緑とさびの橙。明るさもはっきり変える）
const BG = [232, 236, 228];              // 背景（霧のような灰緑）
const INK = [36, 40, 42];                // 文字（炭色）
const MOSS = [78, 116, 52], RUST = [184, 86, 43], SLATE = [58, 98, 128], SAND = [196, 160, 88], PLUM = [126, 84, 118];
const DIMC = [104, 112, 106], PANEL = [246, 248, 243], LINEC = [192, 200, 188], GRIDC = [220, 226, 216];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function meanArr(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h); }
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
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
// ---- 少しずつ描く：1 フレームに ms ミリ秒まで、上の行から順に画素を計算する（画面が止まらない）
// fn(x, y, out) が out = [r, g, b] を書く。描きかけの間は、前の絵を下に見せる
function jobNew(w, h, fn, prev) {
  let img = createImage(w, h); img.loadPixels();
  return { img, w, h, fn, y: 0, done: false, prevImg: prev ? (prev.done ? prev.img : prev.prevImg) : null };
}
function jobRun(job, ms) {
  if (job.done) return;
  let t0 = performance.now(), px = job.img.pixels, out = [0, 0, 0];
  while (job.y < job.h && performance.now() - t0 < ms) {
    for (let x = 0; x < job.w; x++) { job.fn(x, job.y, out); let q = 4 * (job.y * job.w + x); px[q] = out[0]; px[q + 1] = out[1]; px[q + 2] = out[2]; px[q + 3] = 255; }
    job.y++;
  }
  job.img.updatePixels();
  if (job.y >= job.h) job.done = true;
}
function jobShow(job, x, y, w, h) {    // 前の絵の上に、描けたところまで重ねる。下に進み具合
  if (!job.done && job.prevImg) image(job.prevImg, x, y, w, h);
  image(job.img, x, y, w, h);
  if (!job.done) { noStroke(); fill(...RUST); rect(x, y + h + 3, (w * job.y) / job.h, 4); }
}
// ---- ブリッドソンのポアソンディスク・サンプリング：どの 2 点も r 以上離れた点を、背景の格子（1 マス r/√2 に点は 1 つまで）で速く
function pdsNew(w, h, r, k) {
  let cs = r / Math.SQRT2, gw = Math.ceil(w / cs), gh = Math.ceil(h / cs);
  let st = { w, h, r, k: k || 30, cs, gw, gh, grid: new Int32Array(gw * gh).fill(-1), pts: [], active: [] };
  pdsAdd(st, rnd() * w, rnd() * h);
  return st;
}
function pdsAdd(st, x, y) { st.grid[Math.floor(y / st.cs) * st.gw + Math.floor(x / st.cs)] = st.pts.length; st.active.push(st.pts.length); st.pts.push([x, y]); }
function pdsFar(st, x, y) {            // まわりの 5 × 5 マスだけ調べれば十分
  let gx = Math.floor(x / st.cs), gy = Math.floor(y / st.cs);
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    let X = gx + dx, Y = gy + dy; if (X < 0 || Y < 0 || X >= st.gw || Y >= st.gh) continue;
    let q = st.grid[Y * st.gw + X]; if (q >= 0) { let p = st.pts[q]; if ((p[0] - x) ** 2 + (p[1] - y) ** 2 < st.r * st.r) return false; }
  }
  return true;
}
function pdsStep(st, iters) {          // 「まだ広げられる点」を 1 つ選び、r〜2r の輪の中に k 回ためす。だめならその点は引退
  for (let it = 0; it < iters && st.active.length; it++) {
    let ai = rndInt(st.active.length), p = st.pts[st.active[ai]], found = false;
    for (let t = 0; t < st.k; t++) {
      let a = rnd() * 2 * Math.PI, rr = st.r * (1 + rnd()), x = p[0] + rr * Math.cos(a), y = p[1] + rr * Math.sin(a);
      if (x >= 0 && y >= 0 && x < st.w && y < st.h && pdsFar(st, x, y)) { pdsAdd(st, x, y); found = true; break; }
    }
    if (!found) { st.active[ai] = st.active[st.active.length - 1]; st.active.pop(); }
  }
  return st.active.length > 0;
}
function minPairDist(pts) {            // 総当たりで、いちばん近い 2 点の距離
  let m = Infinity;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) m = Math.min(m, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]));
  return m;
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 800 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 800)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前, 点線か], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s, dash] of items) { stroke(...c); strokeWeight(3); if (dash) dashLine(x, y, x + 18, y, 4, 3); else line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MOSS : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function hashNums(arr) {               // 数の列を 1e-6 に丸めた整数にして混ぜた「指紋」（同じ列なら同じ数）
  let h = 2166136261;
  for (let v of arr) { let q = Math.round(v * 1e6); h = Math.imul(h ^ (q | 0), 16777619) >>> 0; h = Math.imul(h ^ Math.floor(q / 4294967296), 16777619) >>> 0; }
  return h;
}
