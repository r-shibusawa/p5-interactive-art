// ============================================
// 00 心筋の活動電位 ─ 神経の活動電位は約 1 ms で終わるが、心室の筋肉の細胞は 200〜300 ms も興奮したままになる（プラトー）。
// 2 変数の興奮モデル（ミッチェル–シェーファー型）：v = 膜電位（0 = 静止、1 = 興奮）、h = 内向き電流の「門」が開ける度合い
//   dv/dt = h·v²·(1 − v)/τin − v/τout + 刺激　　dh/dt = (1 − h)/τopen（v < vgate）、−h/τclose（v ≥ vgate）
// 興奮のあいだ h はゆっくり閉じ、興奮が終わってもすぐには戻らない。h が戻るまでは次の刺激に応えない（不応期）。
// 数値計算：古典的な 4 次のルンゲ–クッタ法、きざみ dt = 0.05 ms（固定）。mV の目盛りは v を −85〜+30 mV にあてはめた目安
// ← → 2 発目の刺激の時刻（10 ms ずつ）　クリック 2 発目をその時刻に　↑↓ 刺激の強さ　スペース 2 発目を出す／出さない　S 画像を保存
// ============================================

const TAU_IN = 0.3, TAU_OUT = 6, TAU_OPEN = 120, TAU_CLOSE = 150;   // ★ 4 つの時定数 [ms]。TAU_CLOSE を変えると興奮の長さが変わる
const V_GATE = 0.13;                     // 門が「閉じる向き」に切りかわる膜電位
const DT0 = 0.05;                        // きざみ [ms]（固定）
const STIM_DUR = 1;                      // 刺激の長さ [ms]
const T_S1 = 50, T_END0 = 1200;          // 1 発目の時刻、計算する長さ [ms]
let s2Gap0 = 220, s2On0 = true, stimAmp0 = 0.3;   // ★ 1 発目から 2 発目までの間隔 [ms]、刺激の強さ [1/ms]
let trace0 = null, erp0 = 0, sweep0 = 0;
const G0A = { x: 70, y: 140, w: 790, h: 300, x0: 0, x1: T_END0, y0: -100, y1: 45 };
const G0B = { x: 70, y: 545, w: 790, h: 160, x0: 0, x1: T_END0, y0: 0, y1: 1.05 };

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  erp0 = findRefractory(stimAmp0);
  trace0 = runCell(s2On0 ? [T_S1, T_S1 + s2Gap0] : [T_S1], stimAmp0, T_END0, 1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- モデル
function cellRhs(v, h, stim) { return [h * v * v * (1 - v) / TAU_IN - v / TAU_OUT + stim, v < V_GATE ? (1 - h) / TAU_OPEN : -h / TAU_CLOSE]; }
function cellStep(y, stim, dt) {         // RK4 で 1 きざみ進める（刺激は 1 きざみのあいだ一定）
  let k1 = cellRhs(y[0], y[1], stim), k2 = cellRhs(y[0] + 0.5 * dt * k1[0], y[1] + 0.5 * dt * k1[1], stim);
  let k3 = cellRhs(y[0] + 0.5 * dt * k2[0], y[1] + 0.5 * dt * k2[1], stim), k4 = cellRhs(y[0] + dt * k3[0], y[1] + dt * k3[1], stim);
  return [y[0] + dt * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6, y[1] + dt * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6];
}
function toMilliVolt(v) { return -85 + 115 * v; }
// 刺激の時刻の列 → 記録。keep = 1 なら 1 ms ごとに v と h を残す。aps = 活動電位のリスト（立ち上がりの時刻と長さ）
function runCell(stims, amp, tEnd, keep, dt) {
  dt = dt || DT0; let y = [0, 1], n = Math.round(tEnd / dt), per = Math.round(1 / dt), vs = [], hs = [], aps = [], up = -1, vmax = 0;
  for (let i = 0; i < n; i++) {
    let t = i * dt, stim = 0;
    for (let s of stims) if (t >= s && t < s + STIM_DUR) stim = amp;
    if (keep && i % per === 0) { vs.push(y[0]); hs.push(y[1]); }
    y = cellStep(y, stim, dt);
    if (!(y[0] === y[0])) y = [0, 1];
    if (up < 0 && y[0] > 0.5) up = t + dt;
    if (up >= 0 && y[0] < V_GATE) { aps.push({ t: up, apd: t + dt - up }); up = -1; }
    if (y[0] > vmax) vmax = y[0];
  }
  return { vs, hs, aps, vmax };
}
// 不応期：1 発目のあと、何 ms たてば 2 発目で新しい活動電位が出るか（5 ms きざみでさがす）
function findRefractory(amp) {
  for (let gap = 100; gap <= 700; gap += 5) if (runCell([T_S1, T_S1 + gap], amp, T_S1 + gap + 200, 0).aps.length >= 2) return gap;
  return 700;
}

function draw() {
  monitorBg();
  hudTitle('心筋の活動電位：長く続く興奮（プラトー）と、応えない時間（不応期）', '← → 2 発目の刺激の時刻　クリック その時刻に 2 発目　↑↓ 刺激の強さ　スペース 2 発目を出す／出さない　S 画像を保存');
  sweep0 = (sweep0 + Math.min(deltaTime, 50) * 0.24) % (T_END0 + 300);
  let tc = Math.min(sweep0, T_END0), ts = [], mv = trace0.vs.map(toMilliVolt);
  for (let i = 0; i < trace0.vs.length; i++) ts.push(i);
  // ---- 上：膜電位
  plotAxes(G0A, '時間 [ms]', '膜電位 [mV]（目安の目盛り）', [0, 200, 400, 600, 800, 1000, 1200], [-85, -50, 0, 30]);
  let a1 = trace0.aps[0];
  if (a1) {                              // 不応期の帯（1 発目の立ち上がりから erp0 まで）
    noStroke(); fill(REDC[0], REDC[1], REDC[2], 26); rect(gX(G0A, T_S1), G0A.y + 1, gX(G0A, T_S1 + erp0) - gX(G0A, T_S1), G0A.h - 2);
    note('不応期（この間の刺激には応えない）', gX(G0A, T_S1) + 8, G0A.y + G0A.h - 10, REDC, 12);
  }
  drawCurve(G0A, mv, LINEC, 2, ts);
  drawCurve(G0A, mv.slice(0, Math.floor(tc) + 1), GRNC, 2.5, ts);
  drawStim0(T_S1, '1 発目', AMBC);
  if (s2On0) drawStim0(T_S1 + s2Gap0, '2 発目', CYANC);
  // 神経の活動電位（約 1 ms）を、同じ時間の目盛りでくらべる（形だけの模式図）
  let xn = gX(G0A, T_S1), wn = Math.max(1.2, G0A.w / T_END0);
  stroke(...VIOC); strokeWeight(wn); line(xn - 14, gY(G0A, -70), xn - 14, gY(G0A, 30));
  note('神経の活動電位（約 1 ms）', xn - 8, G0A.y + 18, VIOC, 12);
  for (let k = 0; k < trace0.aps.length; k++) {   // 活動電位の長さ
    let a = trace0.aps[k], ya = gY(G0A, toMilliVolt(V_GATE)) + 16;
    stroke(...INK); strokeWeight(1); line(gX(G0A, a.t), ya, gX(G0A, a.t + a.apd), ya); line(gX(G0A, a.t), ya - 4, gX(G0A, a.t), ya + 4); line(gX(G0A, a.t + a.apd), ya - 4, gX(G0A, a.t + a.apd), ya + 4);
    noteC(fmtN(a.apd, 0) + ' ms', (gX(G0A, a.t) + gX(G0A, a.t + a.apd)) / 2, ya + 17, INK, 13);
  }
  // ---- 下：門 h
  plotAxes(G0B, '時間 [ms]', '門が開ける度合い h（1 = すっかり回復）', [0, 200, 400, 600, 800, 1000, 1200], [0, 0.5, 1]);
  drawCurve(G0B, trace0.hs, LINEC, 2, ts);
  drawCurve(G0B, trace0.hs.slice(0, Math.floor(tc) + 1), CYANC, 2.5, ts);
  stroke(...DIMC); strokeWeight(1); line(gX(G0A, tc), G0A.y, gX(G0A, tc), G0A.y + G0A.h); line(gX(G0B, tc), G0B.y, gX(G0B, tc), G0B.y + G0B.h);
  // ---- 右：数値
  let x0 = 900, y0 = 150, n2 = trace0.aps.length;
  panelBox(x0, y0 - 24, 350, 318);
  note('1 発目の活動電位の長さ', x0 + 16, y0 + 4, DIMC, 13); note(a1 ? fmtN(a1.apd, 0) + ' ms' : '（興奮しなかった）', x0 + 16, y0 + 32, GRNC, 24);
  note('1 発目から 2 発目までの間隔', x0 + 16, y0 + 68, DIMC, 13); note(s2On0 ? s2Gap0 + ' ms' : '（2 発目なし）', x0 + 16, y0 + 96, CYANC, 24);
  note('2 発目の結果', x0 + 16, y0 + 132, DIMC, 13);
  let msg = !s2On0 ? '―' : n2 >= 2 ? '応えた（長さ ' + fmtN(trace0.aps[1].apd, 0) + ' ms）' : '応えなかった（不応期）';
  note(msg, x0 + 16, y0 + 160, n2 >= 2 ? GRNC : REDC, 20);
  note('この刺激の強さでの不応期', x0 + 16, y0 + 196, DIMC, 13); note('約 ' + erp0 + ' ms', x0 + 16, y0 + 224, REDC, 24);
  note('刺激の強さ ' + fmtN(stimAmp0, 2) + ' /ms × ' + STIM_DUR + ' ms', x0 + 16, y0 + 262, DIMC, 13);
  note('RK4、dt = ' + DT0 + ' ms', x0 + 16, y0 + 282, DIMC, 13);
  note('プラトーのあいだ、心筋は縮みつづける。', x0, 500, INK, 14);
  note('不応期が長いので、骨格筋のように縮み', x0, 524, INK, 14);
  note('っぱなし（強縮）にはならない。', x0, 548, INK, 14);
  note('早い 2 発目で出た活動電位は、短い。', x0, 584, DIMC, 13);
  note('門 h がまだ十分に開いていないから。', x0, 604, DIMC, 13);
  note('神経の活動電位はシリーズ 98 で。', x0, 640, DIMC, 13);
  toyNote(); drawSelfTest();
}
function drawStim0(t, name, col) {       // 刺激の時刻に下から矢印
  let xv = gX(G0A, t); stroke(...col); strokeWeight(2); arrowLine(xv, G0A.y + G0A.h + 46, xv, G0A.y + G0A.h + 24, 8);
  noteC(name, xv, G0A.y + G0A.h + 62, col, 13);
}
function retrace0() { trace0 = runCell(s2On0 ? [T_S1, T_S1 + s2Gap0] : [T_S1], stimAmp0, T_END0, 1); }

function mousePressed() {
  if (mouseX > G0A.x && mouseX < G0A.x + G0A.w && mouseY > G0A.y && mouseY < G0B.y + G0B.h) {
    let t = G0A.x0 + (mouseX - G0A.x) / G0A.w * (G0A.x1 - G0A.x0);
    s2Gap0 = clampv(Math.round((t - T_S1) / 10) * 10, 20, 1000); s2On0 = true; retrace0();
  }
}
function keyPressed() {
  if (key === LEFT_ARROW) s2Gap0 = clampv(s2Gap0 - 10, 20, 1000);
  if (key === RIGHT_ARROW) s2Gap0 = clampv(s2Gap0 + 10, 20, 1000);
  if (key === UP_ARROW) stimAmp0 = clampv(+(stimAmp0 + 0.05).toFixed(2), 0.05, 1);
  if (key === DOWN_ARROW) stimAmp0 = clampv(+(stimAmp0 - 0.05).toFixed(2), 0.05, 1);
  if (key === ' ') s2On0 = !s2On0;
  if (key === 's' || key === 'S') { saveCanvas('cardiac_action_potential', 'png'); return false; }
  if (key === UP_ARROW || key === DOWN_ARROW) erp0 = findRefractory(stimAmp0);
  retrace0();
  return false;
}

// やってみよう
// 1. ← → で 2 発目を動かそう。何 ms から「応えた」に変わる？ そのとき門 h はいくつくらい？
// 2. 不応期のすぐあとの 2 発目で出た活動電位は、1 発目より短い。下の h のグラフで理由を説明しよう
// 3. ↓ で刺激を弱くしていくと、ある強さで急に興奮しなくなる（全か無か）。その境目は？
// 4. ★ TAU_CLOSE を 150 から 80 にすると、活動電位の長さと不応期はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let r0 = runCell([], 0.3, 400, 0);
  check('刺激がなければ静止のまま（v の最大 = 0）', r0.vmax === 0 && r0.aps.length === 0);
  let r1 = runCell([T_S1], 0.3, 700, 1), a = r1.aps[0] || { apd: 0 };
  let plateau = r1.vs.filter((v) => v > 0.5).length;
  check('刺激 1 発で活動電位が 1 つ：長さ ' + fmtN(a.apd, 0) + ' ms（200〜320 ms）、v > 0.5 の時間 ' + plateau + ' ms（150 ms 以上 = プラトー）', r1.aps.length === 1 && a.apd > 200 && a.apd < 320 && plateau > 150 && r1.vmax > 0.8);
  check('弱い刺激（0.05）では興奮しない（全か無か）', runCell([T_S1], 0.05, 400, 0).aps.length === 0 && runCell([T_S1], 0.05, 400, 0).vmax < V_GATE);
  let rIn = runCell([T_S1, T_S1 + 150], 0.3, 900, 0), rOut = runCell([T_S1, T_S1 + 450], 0.3, 900, 0);
  check('不応期の中（150 ms 後）の 2 発目では活動電位は 1 つのまま、外（450 ms 後）なら 2 つ', rIn.aps.length === 1 && rOut.aps.length === 2);
  let erp = findRefractory(0.3);
  check('不応期（約 ' + erp + ' ms）は活動電位の長さ（' + fmtN(a.apd, 0) + ' ms）と同じくらい（差 60 ms 以内）で、神経の約 1 ms よりずっと長い', erp > 200 && erp < 400 && Math.abs(erp - a.apd) < 60);
  let early = runCell([T_S1, T_S1 + erp + 20], 0.3, 1000, 0), late = runCell([T_S1, T_S1 + 700], 0.3, 1300, 0);
  check('早い 2 発目の活動電位は、十分に待った 2 発目より短い', early.aps.length === 2 && late.aps.length === 2 && early.aps[1].apd < late.aps[1].apd - 30);
  let fine = runCell([T_S1], 0.3, 700, 0, DT0 / 2).aps[0];
  check('きざみを半分にしても、活動電位の長さは 0.5 ms も変わらない（RK4、dt = 0.05 ms で十分）', !!fine && Math.abs(fine.apd - a.apd) < 0.5);
  reportSelfTest();
}

// ==================================================
// ここから下は「心臓と循環の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（心電図モニタの画面：濃い紺の地、赤 = 心臓・拍、水色 = 測った値、緑 = 波形）
const BGC = [9, 14, 26];                 // 背景（濃い紺）
const INK = [232, 236, 242];             // 文字（オフホワイト）
const REDC = [255, 98, 98], CYANC = [120, 220, 240], GRNC = [112, 232, 152], AMBC = [255, 198, 92], VIOC = [186, 160, 255];
const OKC = [112, 232, 152], BADC = [255, 98, 98];
const DIMC = [132, 148, 170], PANEL = [15, 23, 40], LINEC = [44, 60, 88], FAINT = [26, 38, 60];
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
function monitorBg() { background(...BGC); }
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
