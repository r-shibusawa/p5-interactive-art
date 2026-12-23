// ============================================
// 04 単収縮と強縮 ─ 筋に短い電気の刺激を 1 回入れると、力がぴくっと出て消える（単収縮）。間隔をつめると、消える前に次が重なり、
// 力は大きく、でこぼこは小さくなる。でこぼこが見えなくなるくらい重なった状態が強縮（融合した強縮）。
// 模型：力 = 単収縮 f(t) = P·(t/T)·e^(1 − t/T) の和（足し算だけの模型）。平均の力 = 刺激の回数 × 単収縮の面積（P·e·T）
// 本物の筋の力は頭打ちになる。Q で「頭打ちの模型」F = Fmax·(1 − e^(−和/Fmax)) に切りかえ
// ← → 刺激の周波数　1 2 3 遅い・中くらい・速い筋　Q 頭打ち　R 1 回だけ　スペース 止める／動かす　S 画像を保存
// ============================================

const PK04 = 1;                          // 単収縮の山（これを 1 とする）
const KINDS04 = [{ nm: '遅い筋', tc: 0.090 }, { nm: '中くらいの筋', tc: 0.050 }, { nm: '速い筋', tc: 0.030 }];   // ★ 山までの時間 T [s]
const FMAX04 = 8;                        // ★ 頭打ちの模型の最大の力（単収縮の何倍か）
const RIPPLE04 = 0.05;                   // ★ でこぼこ（最大 − 最小）÷ 平均 がこれより小さければ「融合した」とする約束
const SPAN04 = 1.5;                      // 画面に出す時間 [s]
let hz04 = 12, kind04 = 1, sat04 = false, paused04 = false, tNow04 = 1.2, stims04 = [], nextS04 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  for (let t = 0; t < 1.2; t += 1 / hz04) { stims04.push(t); nextS04 = t + 1 / hz04; }
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function capF04(x) { return sat04 ? FMAX04 * (1 - Math.exp(-x / FMAX04)) : x; }
function sumF04(t, st, tc) { let s = 0; for (let a of st) s += twitchF(t - a, PK04, tc); return s; }
function steady04(t, hz, tc) {           // 刺激をずっと続けたときの力（刺激から t 秒後、0 ≤ t ≤ 1/hz）。等比級数の和の式
  let p = 1 / hz, q = Math.exp(-p / tc); return PK04 * Math.E / tc * Math.exp(-t / tc) * (t / (1 - q) + p * q / ((1 - q) * (1 - q)));
}
function stats04(hz, tc) {               // 1 周期の最小・最大・平均・でこぼこ（足し算の模型）
  let lo = 1e9, hi = -1e9, s = 0; for (let k = 0; k < 200; k++) { let f = steady04((k + 0.5) / 200 / hz, hz, tc); lo = Math.min(lo, f); hi = Math.max(hi, f); s += f; }
  return { lo, hi, mean: s / 200, rip: (hi - lo) / (s / 200) };
}
function fusionHz(tc) { let a = 1, b = 400; for (let k = 0; k < 50; k++) { let m = (a + b) / 2; if (stats04(m, tc).rip > RIPPLE04) a = m; else b = m; } return (a + b) / 2; }   // でこぼこが 5 % になる周波数（二分法）

function draw() {
  boardBg();
  let tc = KINDS04[kind04].tc;
  if (!paused04) { tNow04 += Math.min(deltaTime, 50) / 1000; while (hz04 > 0 && nextS04 <= tNow04) { stims04.push(nextS04); nextS04 += 1 / hz04; } while (stims04.length && stims04[0] < tNow04 - SPAN04 - 12 * tc) stims04.shift(); }
  let st = hz04 > 0 ? stats04(hz04, tc) : null, fz = fusionHz(tc), fused = st && st.rip < RIPPLE04;
  hudTitle('単収縮と強縮：間隔をつめると、力が重なって大きく・なめらかになる', '← → 刺激 ' + (hz04 > 0 ? hz04 + ' 回/s（間隔 ' + fmtN(1000 / hz04, 0) + ' ms）' : '1 回だけ') + '　1 2 3 ' + KINDS04[kind04].nm + '（T = ' + fmtN(tc * 1000, 0) + ' ms）　Q 頭打ちの模型 ' + (sat04 ? 'ON' : 'OFF') + '　R 1 回だけ　スペース 止める／動かす　S 保存');
  // ---- 左上：力の流れ
  let hi = Math.max(3, Math.ceil((st ? capF04(st.hi) : 1) * 1.15)), g = { x: 80, y: 150, w: 760, h: 330, x0: -SPAN04, x1: 0, y0: 0, y1: hi }, dy = hi > 12 ? 5 : hi > 6 ? 2 : 1, yt = [];
  for (let v = 0; v <= hi; v += dy) yt.push(v);
  plotAxes(g, '時間 [s]（右が今）', '力（単収縮の山を 1 として）', [-1.5, -1, -0.5, 0], yt);
  for (let a of stims04) {                                                                 // 1 回ずつの単収縮（うすい線）
    let pts = []; for (let d = 0; d <= 7 * tc; d += tc / 12) { let t = a + d - tNow04; if (t < -SPAN04 || t > 0) continue; pts.push([gX(g, t), gY(g, twitchF(d, PK04, tc))]); }
    stroke(SKYC[0], SKYC[1], SKYC[2], 110); strokeWeight(1.2); polyline(pts);
  }
  let pts = []; for (let k = 0; k <= 380; k++) { let t = -SPAN04 + SPAN04 * k / 380; pts.push([gX(g, t), gY(g, capF04(sumF04(tNow04 + t, stims04, tc)))]); }
  stroke(...ORGC); strokeWeight(3); polyline(pts);
  stroke(...YELC); strokeWeight(2); for (let a of stims04) { let t = a - tNow04; if (t >= -SPAN04 && t <= 0) line(gX(g, t), g.y + g.h, gX(g, t), g.y + g.h - 10); }
  legend(g.x + 14, g.y + 16, [[ORGC, '力（和' + (sat04 ? 'を頭打ちにしたもの' : '') + '）'], [SKYC, '1 回ずつの単収縮'], [YELC, '刺激']]);
  // ---- 左下：いまの状態
  note(hz04 <= 0 ? '単収縮（1 回だけ）' : fused ? '融合した強縮：でこぼこが 5 % より小さい' : stats04(hz04, tc).rip > 1.5 ? '1 回ずつ離れた単収縮' : '不完全な強縮：重なっているが、まだ波打つ', 80, 566, YELC, 20);
  if (st) { note('平均の力 ' + fmtN(sat04 ? meanCap04(hz04, tc) : st.mean, 2) + '（単収縮の山の何倍か）', 80, 600, INK, 15); note('でこぼこ ' + fmtN(100 * (sat04 ? ripCap04(hz04, tc) : st.rip), 1) + ' %　（(最大 − 最小) ÷ 平均）', 80, 626, INK, 15); }
  note('この筋が融合する周波数（でこぼこ 5 %、足し算の模型）= ' + fmtN(fz, 1) + ' 回/s', 80, 660, GRNC, 15);
  note('はっきりした境目はない。「5 % より小さければ融合」と約束して決めた数字', 80, 684, DIMC, 13);
  if (!sat04) note('足し算だけの模型では、融合したあとも力が増えつづける。本物は頭打ちになる（Q で試す）', 80, 706, DIMC, 13);
  // ---- 右：周波数と、力・でこぼこ
  let top = sat04 ? 10 : 25, g2 = { x: 920, y: 150, w: 310, h: 210, x0: 0, x1: 60, y0: 0, y1: top }, g3 = { x: 920, y: 450, w: 310, h: 200, x0: 0, x1: 60, y0: 0, y1: 200 };
  plotAxes(g2, '刺激の周波数 [回/s]', '平均の力（単収縮の何倍か）', [0, 10, 20, 30, 40, 50, 60], sat04 ? [0, 2, 4, 6, 8, 10] : [0, 5, 10, 15, 20, 25]);
  plotAxes(g3, '刺激の周波数 [回/s]', 'でこぼこ [%]', [0, 10, 20, 30, 40, 50, 60], [0, 50, 100, 150, 200]);
  for (let k = 0; k < 3; k++) {
    let t = KINDS04[k].tc, c = k === kind04 ? ORGC : LINEC, w = k === kind04 ? 2.5 : 1.5;
    drawFn(g2, (f) => f < 1 ? NaN : sat04 ? meanCap04(f, t) : f * PK04 * Math.E * t, c, w, 60); drawFn(g3, (f) => f < 1 ? NaN : 100 * (sat04 ? ripCap04(f, t) : stats04(f, t).rip), c, w, 60);
  }
  stroke(...GRNC); strokeWeight(1); if (fz < 60) line(gX(g3, fz), g3.y, gX(g3, fz), g3.y + g3.h);
  if (hz04 > 0) { noStroke(); fill(...YELC); circle(gX(g2, hz04), gY(g2, sat04 ? meanCap04(hz04, tc) : st.mean), 11); circle(gX(g3, hz04), gY(g3, 100 * (sat04 ? ripCap04(hz04, tc) : st.rip)), 11); }
  note('緑の縦線 = 融合する周波数', 920, 712, DIMC, 13);
  toyNote(); drawSelfTest();
}
function meanCap04(hz, tc) { let s = 0; for (let k = 0; k < 24; k++) s += FMAX04 * (1 - Math.exp(-steady04((k + 0.5) / 24 / hz, hz, tc) / FMAX04)); return s / 24; }
function ripCap04(hz, tc) { let lo = 1e9, hi = -1e9, s = 0; for (let k = 0; k < 40; k++) { let f = FMAX04 * (1 - Math.exp(-steady04((k + 0.5) / 40 / hz, hz, tc) / FMAX04)); lo = Math.min(lo, f); hi = Math.max(hi, f); s += f; } return (hi - lo) / (s / 40); }

function keyPressed() {
  if (key === RIGHT_ARROW) { hz04 = Math.min(60, hz04 + (hz04 >= 20 ? 2 : 1)); nextS04 = Math.min(nextS04, tNow04 + 1 / hz04); }
  if (key === LEFT_ARROW) hz04 = Math.max(1, hz04 - (hz04 > 20 ? 2 : 1));
  if (key === '1' || key === '2' || key === '3') kind04 = +key - 1;
  if (key === 'q' || key === 'Q') sat04 = !sat04;
  if (key === 'r' || key === 'R') { hz04 = 0; stims04 = [tNow04 + 0.05]; }
  if (key === ' ') paused04 = !paused04;
  if (key === 's' || key === 'S') saveCanvas('twitch_and_tetanus', 'png');
  return false;
}

// やってみよう
// 1. R で単収縮を 1 回見てから、→ で周波数を上げよう。単収縮どうしが重なり始めるのは何回/s？
// 2. 1（遅い筋）と 3（速い筋）では、融合する周波数はどちらが低い？ T との関係は？（掛け算してみる）
// 3. 01 では 1 つの単位は 8〜35 回/s でしか発火しない。それなのに体の力がなめらかなのはなぜ？（単位ごとに時刻がずれている）
// 4. ★ RIPPLE04 を 0.01 にすると、融合する周波数はどれだけ上がる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let st = []; for (let k = 0; k < 60; k++) st.push(k / 10); let worst = 0; for (let k = 0; k <= 50; k++) { let d = k / 500; worst = Math.max(worst, Math.abs(sumF04(5.9 + d, st, 0.05) - steady04(d, 10, 0.05))); }
  check('単収縮を 60 回足した値 = 続けたときの式（差 ' + worst.toExponential(1) + ' < 1e-9）', worst < 1e-9);
  let a = stats04(50, 0.05), b = stats04(10, 0.05);
  check('50 回/s の平均の力 ' + fmtN(a.mean, 2) + ' は、単収縮の山の 3 倍より大きい', a.mean > 3 * PK04);
  check('平均の力 = 周波数 × 単収縮の面積 P·e·T（' + fmtN(50 * Math.E * 0.05, 2) + '、0.1 % 以内）', Math.abs(a.mean / (50 * Math.E * 0.05) - 1) < 1e-3 && Math.abs(b.mean / (10 * Math.E * 0.05) - 1) < 1e-3);
  check('でこぼこ：50 回/s（' + fmtN(a.rip * 100, 1) + ' %）< 10 回/s（' + fmtN(b.rip * 100, 0) + ' %）', a.rip < b.rip && a.rip < 0.05 && b.rip > 0.3);
  let mono = true, prev = 1e9; for (let f = 1; f <= 60; f++) { let r = stats04(f, 0.05).rip; if (!(r < prev)) mono = false; prev = r; }
  check('周波数を上げると、でこぼこは減りつづける（1〜60 回/s）', mono);
  let f1 = fusionHz(0.09), f3 = fusionHz(0.03);
  check('遅い筋のほうが低い周波数で融合する（' + fmtN(f1, 1) + ' < ' + fmtN(f3, 1) + ' 回/s）。周波数 × T は同じ', f1 < f3 && Math.abs(f1 * 0.09 / (f3 * 0.03) - 1) < 1e-3);
  check('頭打ちの模型では、力は Fmax = ' + FMAX04 + ' を超えない', meanCap04(60, 0.09) < FMAX04 && meanCap04(60, 0.09) > 0.75 * FMAX04 && meanCap04(5, 0.05) < 5 * Math.E * 0.05);
  reportSelfTest();
}

// ==================================================
// ここから下は「筋肉と運動の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館と黒板：深い緑がかった石板の地、チョークの白、あたたかいオレンジ = 筋・力、空色 = 電気・はかった値）
const BGC = [20, 34, 32];                // 背景（黒板）
const INK = [240, 240, 230];             // 文字（チョークの白）
const ORGC = [255, 164, 84], SKYC = [122, 204, 246], GRNC = [150, 226, 150], REDC = [255, 116, 104], YELC = [250, 222, 120], VIOC = [200, 176, 250];
const OKC = [150, 226, 150], BADC = [255, 116, 104];
const DIMC = [156, 176, 168], PANEL = [27, 45, 42], LINEC = [72, 98, 92], FAINT = [42, 64, 60];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function boardBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), 0, 1) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), 0, 1) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt の値）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(...FAINT);
  for (let v of xt || []) line(gX(g, v), g.y + 1, gX(g, v), g.y + g.h - 1);
  for (let v of yt || []) line(g.x + 1, gY(g, v), g.x + g.w - 1, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt || []) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt || []) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(RIGHT, BASELINE); fill(...DIMC); textSize(12);
  if (xl) text(xl, g.x + g.w, g.y + g.h + 32);
  textAlign(LEFT, BASELINE); if (yl) text(yl, g.x, g.y - 7);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。枠の外の x は描かない
  let pts = [];
  for (let i = 0; i < arr.length; i++) {
    let xv = xs ? xs[i] : i; if (!isFinite(arr[i]) || xv < g.x0 || xv > g.x1) continue;
    pts.push([gX(g, xv), gY(g, arr[i])]);
  }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawFn(g, fn, col, sw, n) {    // 関数 fn(x) を n 点で描く
  let pts = []; n = n || Math.round(g.w);
  for (let i = 0; i <= n; i++) { let xv = g.x0 + (g.x1 - g.x0) * i / n, yv = fn(xv); if (isFinite(yv)) pts.push([gX(g, xv), gY(g, yv)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawStrip(g, arr, fs, tNow, col, sw) {   // 流れる波形：記録 arr（fs Hz、くり返し）の、時刻 tNow までの (g.x1 − g.x0) 秒を描く
  let span = g.x1 - g.x0, n = arr.length, pts = [], stepN = Math.max(1, Math.floor(span * fs / (g.w * 1.5)));
  let i1 = Math.floor(tNow * fs), i0 = i1 - Math.floor(span * fs);
  for (let i = i0; i <= i1; i += stepN) { let v = arr[((i % n) + n) % n]; pts.push([g.x + (i - i0) / (span * fs) * g.w, gY(g, v)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function valHash(a) {                  // 数の列を 1e-6 に丸めて作る整数のハッシュ（同じ種 → 同じ値、を確かめる）
  let h = 0x811c9dc5;
  for (let v of a) { let q = Math.round(v * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 単収縮（1 回の発火で生まれる小さな力）：f(t) = P·(t/T)·e^(1 − t/T)。t = T で山 P になる（2 次の臨界減衰の応答）
function twitchF(t, pk, tc) { return t <= 0 ? 0 : pk * (t / tc) * Math.exp(1 - t / tc); }
function twStep(s, tc, h) {              // 発火がない h 秒ぶん進める（厳密な式。きざみによる誤差なし）。s = { x: 力, v: 力の変わる速さ }
  let e = Math.exp(-h / tc), c = s.v + s.x / tc; s.x = (s.x + c * h) * e; s.v = (s.v - c * h / tc) * e; return s;
}
function twKick(s, pk, tc) { s.v += pk * Math.E / tc; return s; }   // 発火 1 回：単収縮を 1 つ足す（力の速さがとぶ）
