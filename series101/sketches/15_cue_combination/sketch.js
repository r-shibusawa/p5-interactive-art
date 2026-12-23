// ============================================
// 15 2 つの感覚を合わせる ─ 同じ物の場所を「目」と「耳」で知るとき、どちらの答えにも雑音（ばらつき）がある。
// いちばん正確な合わせ方は、信頼度 = 1/分散 で重みをつけた平均：
//   w目 = (1/σ目²) / (1/σ目² + 1/σ耳²)、合わせた答えの分散 = σ目²·σ耳² / (σ目² + σ耳²)（どちらの分散よりも小さい）
// 片方の雑音を増やすと、重みはもう片方へ移る。目と耳の場所がずれていると、信頼できるほうへ引っぱられる（腹話術の効果の説明）。
// マウスの左右 本当の場所　↑↓ 目の雑音　← → 耳の雑音　C 目と耳のずれ　スペース 記録を消す　S 画像を保存
// ============================================

const SPAN15 = 30;                       // 場所の範囲 −30°〜+30°
const NBIN15 = 120;                      // ヒストグラムの区間の数
const MAXN15 = 20000;                    // 1 つの条件でくり返す回数
let sigEyeA = 2, sigEarA = 5, true15 = 0, gapC = 0, tally = null, one15 = null, frame15 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  clearTally();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function weightEye(s1, s2) { let a = 1 / (s1 * s1), b = 1 / (s2 * s2); return a / (a + b); }              // 目の重み（耳の重みは 1 − これ）
function combinedSd(s1, s2) { return Math.sqrt((s1 * s1 * s2 * s2) / (s1 * s1 + s2 * s2)); }              // 合わせた答えのばらつき
function trial15(x, gap, s1, s2) { let a = x + s1 * randn(), b = x + gap + s2 * randn(), w = weightEye(s1, s2); return [a, b, w * a + (1 - w) * b]; }
function clearTally() { seedRng(1500); tally = { n: 0, h: [0, 1, 2].map(() => new Array(NBIN15).fill(0)), s: [0, 0, 0], q: [0, 0, 0] }; one15 = trial15(0, gapC, sigEyeA, sigEarA); addTally(one15); }
function addTally(t) { tally.n++; for (let c = 0; c < 3; c++) { let b = Math.floor(((t[c] + SPAN15) / (2 * SPAN15)) * NBIN15); if (b >= 0 && b < NBIN15) tally.h[c][b]++; tally.s[c] += t[c]; tally.q[c] += t[c] * t[c]; } }
function tallySd(c) { let m = tally.s[c] / tally.n; return Math.sqrt(Math.max(0, tally.q[c] / tally.n - m * m)); }
function gaussAt(x, m, s) { return Math.exp((-(x - m) * (x - m)) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI)); }

function draw() {
  tankBg();
  hudTitle('2 つの感覚を合わせる：信頼度で重みをつけると、どちらよりも正確', 'マウスの左右 本当の場所　↑↓ 目の雑音　← → 耳の雑音　C 目と耳のずれ（' + gapC + '°）　スペース 記録を消す　S 画像を保存');
  let x0 = 80, w = Math.min(780, width - 460), cols = [TEAL, VIOL, CORAL], names = ['目', '耳', '合わせた答え'], sds = [sigEyeA, sigEarA, combinedSd(sigEyeA, sigEarA)], we = weightEye(sigEyeA, sigEarA);
  if (mouseX > 0 || mouseY > 0) true15 = clampv(((mouseX - x0) / w) * 2 * SPAN15 - SPAN15, -15, 15);
  if (tally.n < MAXN15) for (let k = 0; k < 40; k++) addTally(trial15(0, gapC, sigEyeA, sigEarA));   // 記録は「本当の場所からのずれ」でためる
  if (++frame15 % 45 === 0) { rngPush(frame15); one15 = trial15(0, gapC, sigEyeA, sigEarA); rngPop(); }
  // ---- 上：今の 1 回（目の答え・耳の答え・合わせた答え）
  let g = { x: x0, y: 130, w, h: 210, x0: -SPAN15, x1: SPAN15, y0: 0, y1: 0.42 }, xs = []; for (let q = -SPAN15; q <= SPAN15; q += 0.2) xs.push(q);
  g.y1 = Math.max(0.12, gaussAt(0, 0, sds[2]) * 1.12);
  plotAxes(g, '場所 [°]', '今の 1 回：それぞれの答えと、その自信の広がり', [-30, -15, 0, 15, 30], []);
  for (let c = 0; c < 3; c++) { let m = true15 + one15[c]; drawCurve(g, xs.map((q) => gaussAt(q, m, sds[c])), cols[c], c === 2 ? 3 : 2, xs); noStroke(); fill(...cols[c]); ellipse(gX(g, m), g.y + g.h, 12, 12); }
  stroke(...GOLD); strokeWeight(2); line(gX(g, true15), g.y, gX(g, true15), g.y + g.h); note('本当の場所', gX(g, true15) + 6, g.y + 16, GOLD, 13);
  if (gapC) { stroke(...GOLD); drawingContext.setLineDash([5, 5]); line(gX(g, true15 + gapC), g.y, gX(g, true15 + gapC), g.y + g.h); drawingContext.setLineDash([]); note('音の場所', gX(g, true15 + gapC) + 6, g.y + 34, GOLD, 13); }
  // ---- 下：何回もくり返したときの答えの分布
  let gh = { x: x0, y: 430, w, h: Math.max(120, height - 430 - 110), x0: -SPAN15, x1: SPAN15, y0: 0, y1: g.y1 };
  plotAxes(gh, '答えのずれ [°]（本当の場所 = 0）', tally.n + ' 回の答えの分布（棒 = 数えた割合、線 = 式）', [-30, -15, 0, 15, 30], []);
  let bw = (2 * SPAN15) / NBIN15;
  for (let c of [1, 0, 2]) {
    noStroke(); fill(cols[c][0], cols[c][1], cols[c][2], 90); for (let b = 0; b < NBIN15; b++) { let v = tally.h[c][b] / tally.n / bw, py = gY(gh, v); if (v > 0) rect(gh.x + (b / NBIN15) * gh.w, py, gh.w / NBIN15, gh.y + gh.h - py); }
    let m = c === 0 ? 0 : c === 1 ? gapC : (1 - we) * gapC; drawCurve(gh, xs.map((q) => gaussAt(q, m, sds[c])), cols[c], 2, xs);
  }
  // ---- 右：重みと数字
  let rx = x0 + w + 60; note('重み', rx, 136, INK, 15);
  noStroke(); fill(...TEAL); rect(rx, 148, 280 * we, 34); fill(...VIOL); rect(rx + 280 * we, 148, 280 * (1 - we), 34);
  note('目 ' + fmtN(100 * we, 0) + ' %', rx, 202, TEAL, 14); textAlign(RIGHT, BASELINE); fill(...VIOL); textSize(14); text('耳 ' + fmtN(100 * (1 - we), 0) + ' %', rx + 280, 202);
  note('ばらつき（標準偏差）', rx, 250, INK, 15); note('式', rx + 128, 274, DIMC, 13); note('数えた値', rx + 200, 274, DIMC, 13);
  for (let c = 0; c < 3; c++) { let y = 300 + c * 28; note(names[c], rx, y, cols[c], 15); note(fmtN(sds[c], 2) + '°', rx + 128, y, INK, 15); note(fmtN(tallySd(c), 2) + '°', rx + 200, y, INK, 15); }
  note('目だけより ' + fmtN(100 * (1 - sds[2] / sds[0]), 0) + ' %、耳だけより ' + fmtN(100 * (1 - sds[2] / sds[1]), 0) + ' % 小さい', rx, 396, CORAL, 14);
  let avg = Math.sqrt(sigEyeA * sigEyeA + sigEarA * sigEarA) / 2;
  note('重みをつけない平均（半分ずつ）なら ' + fmtN(avg, 2) + '°', rx, 440, INK, 14); note(avg > Math.min(sds[0], sds[1]) ? '→ よいほうだけを使うより悪くなる' : '→ それでも、よいほうだけよりは正確', rx, 461, DIMC, 13);
  if (gapC) { note('目と耳が ' + gapC + '° ずれているとき、合わせた答えは', rx, 505, GOLD, 14); note('目の場所から ' + fmtN((1 - we) * gapC, 1) + '° だけ耳のほうへ寄る', rx, 526, GOLD, 14); note('（目が信頼できると、声は「見えた口」から聞こえる）', rx, 546, DIMC, 13); }
  else note('C で、目と耳の場所をずらしてみよう', rx, 505, GOLD, 14);
  note('考え方はカルマンフィルタやセンサの統合と同じ', rx, 590, DIMC, 13); note('（制御とロボットのシリーズも見てみよう）', rx, 608, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) sigEyeA = Math.min(10, sigEyeA + 0.5);
  if (key === DOWN_ARROW) sigEyeA = Math.max(1, sigEyeA - 0.5);
  if (key === RIGHT_ARROW) sigEarA = Math.min(10, sigEarA + 0.5);
  if (key === LEFT_ARROW) sigEarA = Math.max(1, sigEarA - 0.5);
  if (key === 'c' || key === 'C') gapC = gapC === 0 ? 8 : gapC === 8 ? 14 : 0;
  if (key === 's' || key === 'S') { saveCanvas('cue_combination', 'png'); return false; }
  clearTally(); return false;
}

// やってみよう
// 1. ↑ で目の雑音を増やそう（暗い所や霧の中のように）。重みはどちらへ移る？
// 2. 目と耳の雑音を同じにすると、合わせた答えのばらつきは何倍になる？（1/√2 = 0.71 倍）
// 3. C でずれを作り、目の雑音を 1 → 10 に変えよう。合わせた答えの山はどう動く？
// 4. ★ trial15 の重み w をいつも 0.5 にすると、数えた値は式とどうずれる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(15);
  let run = (s1, s2, w, n) => { let a = [], b = [], c = []; for (let i = 0; i < n; i++) { let t = trial15(0, 0, s1, s2); a.push(t[0]); b.push(t[1]); c.push(w === null ? t[2] : w * t[0] + (1 - w) * t[1]); } return [a, b, c].map(varOf); };
  let v = run(2, 5, null, 20000), th = (4 * 25) / 29;
  check('分散の式：σ目 = 2、σ耳 = 5 なら 4 × 25 / 29 = ' + fmtN(th, 3), near(combinedSd(2, 5) * combinedSd(2, 5), th, 1e-12));
  check('20000 回の実験の分散 ' + fmtN(v[2], 2) + ' が式と 10 % 以内で一致', Math.abs(v[2] / th - 1) < 0.1);
  check('合わせた答えは、どちらか片方よりばらつきが小さい（' + v.map((q) => fmtN(q, 1)).join('、') + '）', v[2] < v[0] && v[2] < v[1] && [[1, 9], [3, 3], [8, 2]].every(([a, b]) => combinedSd(a, b) < Math.min(a, b)));
  let vw = (w) => w * w * 4 + (1 - w) * (1 - w) * 25, w0 = weightEye(2, 5), best = true; for (let w = 0; w <= 1; w += 0.01) if (vw(w) < vw(w0) - 1e-12) best = false;
  check('この重み（目 ' + fmtN(w0, 3) + '）より分散が小さくなる重みはない', best && near(vw(w0), th, 1e-12) && near(w0, 25 / 29, 1e-12));
  let mono = true; for (let s = 1; s < 10; s += 0.5) if (!(weightEye(s + 0.5, 5) < weightEye(s, 5))) mono = false;
  check('目の雑音を増やすと目の重みはへり、雑音が同じなら半分ずつ', mono && near(weightEye(4, 4), 0.5) && near(combinedSd(4, 4), 4 / Math.SQRT2, 1e-12));
  let sm = 0; for (let i = 0; i < 20000; i++) sm += trial15(0, 10, 2, 5)[2]; let shift = (1 - w0) * 10;
  check('10° のずれがあるとき、答えの平均は耳のほうへ ' + fmtN(shift, 2) + '° 寄る（実験 ' + fmtN(sm / 20000, 2) + '°）', near(sm / 20000, shift, 0.08));
  rngPop(); reportSelfTest();
}

// ==================================================
// ここから下は「感覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本と光：深い青緑の暗がり、サンゴ色の信号、淡い金色の刺激）
const TANK = [8, 26, 31];                // 背景（深い青緑の暗がり）
const INK = [240, 234, 220];             // 文字（オフホワイト）
const CORAL = [255, 127, 107], GOLD = [240, 206, 130], TEAL = [96, 200, 194], VIOL = [178, 158, 240], OKC = [122, 214, 150], BADC = [255, 92, 92];
const DIMC = [146, 174, 176], PANEL = [14, 40, 47], LINEC = [48, 86, 92];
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
function tankBg() { background(...TANK); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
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
