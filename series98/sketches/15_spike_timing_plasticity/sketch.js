// ============================================
// 15 タイミングで変わるつながり（STDP）─ シナプスの強さ w は、入力側（前）と出力側（後）のスパイクの時間差 Δt = t後 − t前 で変わる。
//   Δt > 0（入力が先・出力が後）：強まる　Δw = +A₊·exp(−Δt / τ₊)
//   Δt < 0（出力が先・入力が後）：弱まる　Δw = −A₋·exp(+Δt / τ₋)
// 「出力を起こすのに役立った入力」だけが強くなる、という規則の模型。w は 0〜1 の中に切りそろえる。
// 計算は、スパイクのたびに 1 増えて時定数 τ で消えていく「あしあと」を前と後に 1 つずつ持つ方法（すべての組を足すのと同じ）。きざみ 1 ms。
// 1 ペアをくり返す（Δt 固定）　2 ばらばらに発火　3 入力が出力を起こす　← → Δt（5 ms ずつ）　グラフをクリック Δt を選ぶ　R 強さを 0.5 にもどす　スペース 止める　S 画像を保存
// ============================================

const APLUS15 = 0.010, AMINUS15 = 0.0105;   // ★ A₊, A₋（1 組あたりの変化の最大。A₋ を少し大きくしてある）
const TAUP15 = 20, TAUM15 = 20;          // ★ τ₊, τ₋ [ms]
const PERIOD15 = 200;                    // ★ モード 1：ペアをくり返す間隔 [ms]
const HZ15 = 20;                         // ★ モード 2：前と後のばらばらな発火の速さ [Hz]
const STEPS15 = 20;                      // ★ 1 フレームに進める時間 [ms]
let kind15 = 1, lag15 = 10, run15 = true, tMs15 = 0, syn15 = null, pending15 = [];
let preT15 = [], postT15 = [], hist15 = [];

function stdpWindow(dt) { return dt > 0 ? APLUS15 * Math.exp(-dt / TAUP15) : dt < 0 ? -AMINUS15 * Math.exp(dt / TAUM15) : 0; }   // 窓関数。Δt = 0 は変化なしとする
function newSynapse(w0) { return { w: w0, raw: 0, xPre: 0, yPost: 0 }; }   // raw = 切りそろえる前の変化の合計
function stdpAdvance(sy, preFired, postFired) {   // 1 ms 進める。あしあとを減らし、スパイクがあれば w を変える
  sy.xPre *= Math.exp(-1 / TAUP15); sy.yPost *= Math.exp(-1 / TAUM15);
  let dw = 0;
  if (preFired) dw -= AMINUS15 * sy.yPost;   // 後のスパイクのあしあとが残っている = 出力が先だった → 弱める
  if (postFired) dw += APLUS15 * sy.xPre;    // 前のスパイクのあしあとが残っている = 入力が先だった → 強める
  if (preFired) sy.xPre += 1;
  if (postFired) sy.yPost += 1;
  sy.raw += dw; sy.w = clampv(sy.w + dw, 0, 1);
  return dw;
}
function firing15(kind, t, lag, pend) {  // 時刻 t [ms] に前・後が発火するか。乱数を引く順番：前 → 後
  if (kind === 1) { let ph = t % PERIOD15; return [ph === 100, ph === 100 + lag]; }
  if (kind === 2) { let a = rnd() < HZ15 * 0.001, b = rnd() < HZ15 * 0.001; return [a, b]; }
  let pre = rnd() < 15 * 0.001, post = rnd() < 5 * 0.001;   // モード 3：前は 15 Hz。前のスパイクは 5 ms 後に確率 0.5 で後を発火させる。後は自発でも 5 Hz
  if (pend.length && pend[0] <= t) { pend.shift(); post = true; }
  if (pre && rnd() < 0.5) pend.push(t + 5);
  return [pre, post];
}
function simulate15(kind, lag, nMs, seed, w0) {   // 自己テスト用：nMs ミリ秒進めた結果
  rngPush(seed); let sy = newSynapse(w0), pend = [], path = [];
  for (let t = 0; t < nMs; t++) { let f = firing15(kind, t, lag, pend); if (stdpAdvance(sy, f[0], f[1]) !== 0) path.push(sy.w); }
  rngPop(); return { sy, path };
}
function reset15() { syn15 = newSynapse(0.5); tMs15 = 0; pending15 = []; preT15 = []; postT15 = []; hist15 = []; seedRng(1500 + kind15); }

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  reset15();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function winGraph() { return { x: 80, y: 130, w: width * 0.42 - 100, h: height * 0.4, x0: -100, x1: 100, y0: -0.012, y1: 0.012 }; }

function draw() {
  darkBg();
  hudTitle('タイミングで変わるつながり（STDP）：入力が先なら強まり、後なら弱まる', '1 ペアをくり返す　2 ばらばらに発火　3 入力が出力を起こす　← → Δt　グラフをクリック Δt を選ぶ　R 強さを 0.5 に　スペース 止める／動かす　S 画像を保存');
  if (run15) {
    for (let k = 0; k < STEPS15; k++) {
      let f = firing15(kind15, tMs15, lag15, pending15); stdpAdvance(syn15, f[0], f[1]);
      if (f[0]) preT15.push(tMs15); if (f[1]) postT15.push(tMs15); tMs15++;
    }
    hist15.push(syn15.w); if (hist15.length > 3000) hist15.shift();
    while (preT15.length && preT15[0] < tMs15 - 1000) preT15.shift();
    while (postT15.length && postT15[0] < tMs15 - 1000) postT15.shift();
  }
  // ---- 左上：窓関数
  let g = winGraph();
  plotAxes(g, '時間差 Δt = t後 − t前 [ms]', '1 組あたりの変化 Δw', [-100, -50, 0, 50, 100], [-0.01, 0, 0.01]);
  let xa = [], ya = [], xb = [], yb = []; for (let d = 1; d <= 100; d++) { xa.push(d); ya.push(stdpWindow(d)); xb.push(-d); yb.push(stdpWindow(-d)); }
  xa.unshift(0.001); ya.unshift(APLUS15); xb.unshift(-0.001); yb.unshift(-AMINUS15);
  drawCurve(g, ya, YEL, 2.5, xa); drawCurve(g, yb, CYA, 2.5, xb);
  note('入力が先 → 強まる', gX(g, 28), gY(g, 0.0095), YEL, 13); note('出力が先 → 弱まる', gX(g, -92), gY(g, -0.0085), CYA, 13);
  if (kind15 === 1) { stroke(...MAG); strokeWeight(1.5); line(gX(g, lag15), g.y, gX(g, lag15), g.y + g.h); noStroke(); fill(...MAG); circle(gX(g, lag15), gY(g, stdpWindow(lag15)), 12); }
  // ---- 左下：2 つの細胞とシナプス（線の太さ = 強さ w）
  let cy = g.y + g.h + 120, x1 = g.x + 40, x2 = g.x + g.w - 40, now = tMs15, fp = preT15.length && now - preT15[preT15.length - 1] < 40, fq = postT15.length && now - postT15[postT15.length - 1] < 40;
  stroke(...YEL); strokeWeight(1 + 14 * syn15.w); line(x1 + 26, cy, x2 - 26, cy);
  stroke(...CYA); strokeWeight(2); fill(...(fp ? CYA : PANEL)); circle(x1, cy, 48); stroke(...MAG); fill(...(fq ? MAG : PANEL)); circle(x2, cy, 48);
  note('前（入力）', x1 - 30, cy + 46, CYA, 13); note('後（出力）', x2 - 30, cy + 46, MAG, 13);
  note('シナプスの強さ w = ' + fmtN(syn15.w, 3), (x1 + x2) / 2 - 90, cy - 22, YEL, 18);
  let names = ['', '1 ペアをくり返す：Δt = ' + (lag15 > 0 ? '+' : '') + lag15 + ' ms、1 組あたり Δw = ' + fmtN(stdpWindow(lag15), 4), '2 ばらばらに発火：前も後も ' + HZ15 + ' Hz、関係なし', '3 入力が出力を起こす：前のスパイクの 5 ms 後に、確率 0.5 で後が発火'];
  note(names[kind15], g.x, cy + 84, INK, 14);
  note('A+ = ' + APLUS15 + '、A− = ' + AMINUS15 + '、τ+ = ' + TAUP15 + ' ms、τ− = ' + TAUM15 + ' ms、きざみ 1 ms' + (run15 ? '' : '（止めています）'), g.x, cy + 108, DIMC, 13);
  // ---- 右上：スパイク（最新の 1 秒）
  let rx = width * 0.42 + 70, rw = width - rx - 50, ry = 130, rh = 110;
  panelBox(rx, ry, rw, rh); note('スパイク（最新の 1 秒）　上 = 前（入力）、下 = 後（出力）', rx, ry - 7, INK, 13);
  strokeWeight(2);
  stroke(...CYA); for (let t of preT15) { let x = rx + rw * (1 - (now - t) / 1000); line(x, ry + 10, x, ry + rh / 2 - 6); }
  stroke(...MAG); for (let t of postT15) { let x = rx + rw * (1 - (now - t) / 1000); line(x, ry + rh / 2 + 6, x, ry + rh - 10); }
  // ---- 右下：強さの移り変わり
  let span = 3000 * STEPS15 / 1000, tEnd = Math.max(span, now / 1000), g2 = { x: rx, y: ry + rh + 70, w: rw, h: height - (ry + rh + 70) - 120, x0: tEnd - span, x1: tEnd, y0: 0, y1: 1 };
  let ticks = []; for (let t = Math.ceil(g2.x0 / 10) * 10; t <= g2.x1; t += 10) ticks.push(t);
  plotAxes(g2, '時間 [s]', 'シナプスの強さ w（0〜1）', ticks, [0, 0.5, 1]);
  let hx = hist15.map((v, i) => now / 1000 - ((hist15.length - 1 - i) * STEPS15) / 1000);
  drawCurve(g2, hist15, YEL, 2.5, hx);
  let ny = g2.y + g2.h + 56;
  note(kind15 === 1 ? (lag15 > 0 ? '入力 → 出力の順のペアをくり返すと、w は上がりつづけて上限 1 で止まる' : lag15 < 0 ? '出力 → 入力の順のペアをくり返すと、w は下がりつづけて下限 0 で止まる' : 'Δt = 0 は変化なし（この模型の決まり）')
    : kind15 === 2 ? '関係のない発火では、強める組と弱める組がほぼ打ち消し合う（A−·τ− > A+·τ+ なので、少しずつ弱まる）' : '入力が出力の「原因」になっていると、入力 → 出力の順の組が多い → 強まる', rx, ny, INK, 14);
  note('切りそろえる前の変化の合計 ' + fmtN(syn15.raw, 3) + '　時刻 ' + fmtN(now / 1000, 1) + ' 秒', rx, ny + 24, DIMC, 13);
  drawSelfTest();
}
function setKind15(k) { kind15 = k; reset15(); }
function mousePressed() { let g = winGraph(); if (mouseX >= g.x && mouseX <= g.x + g.w && mouseY >= g.y && mouseY <= g.y + g.h) { kind15 = 1; lag15 = clampv(Math.round((g.x0 + ((mouseX - g.x) / g.w) * (g.x1 - g.x0)) / 5) * 5, -80, 80); } }
function keyPressed() {
  if (key >= '1' && key <= '3') setKind15(+key);
  if (key === RIGHT_ARROW) lag15 = clampv(lag15 + 5, -80, 80);
  if (key === LEFT_ARROW) lag15 = clampv(lag15 - 5, -80, 80);
  if (key === 'r' || key === 'R') { syn15.w = 0.5; syn15.raw = 0; }
  if (key === ' ') run15 = !run15;
  if (key === 's' || key === 'S') saveCanvas('spike_timing_plasticity', 'png');
  return false;
}

// やってみよう
// 1. モード 1 で Δt = +10 ms のまま見る。w が 0.5 から 1 になるまで、ペアは何回くらい？
// 2. ← で Δt を −10 ms に（出力が先）。w はどうなる？ Δt = +60 ms では？（窓の外に近い）
// 3. 2 のばらばらな発火では、w は上がる？ 下がる？ 長く見てみよう
// 4. 3 では、なぜ w が上がる？ スパイクの図で「水色のすぐ後にピンク」の組をさがそう
// 5. ★ AMINUS15 を 0.008 にして（A₋ < A₊）モード 2 を見ると？ 関係のない入力まで強くなってしまう
// 6. ★ TAUP15 を 5 にすると、「先」と数えられる時間差はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('窓関数の符号：Δt > 0（入力が先）で強まり、Δt < 0 で弱まり、Δt = 0 は 0', stdpWindow(10) > 0 && stdpWindow(-10) < 0 && stdpWindow(0) === 0);
  let dec = true; for (let s of [1, -1]) for (let d = 1; d < 100; d++) if (!(Math.abs(stdpWindow(s * (d + 1))) < Math.abs(stdpWindow(s * d)))) dec = false;
  check('|Δw| は |Δt| が大きいほど小さい。Δt = τ₊ で A₊/e、Δt = −τ₋ で −A₋/e', dec && near(stdpWindow(TAUP15), APLUS15 / Math.E, 1e-12) && near(stdpWindow(-TAUM15), -AMINUS15 / Math.E, 1e-12));
  let one = (lag) => { let sy = newSynapse(0.5); for (let t = 0; t <= 60; t++) stdpAdvance(sy, t === 30, t === 30 + lag); return sy.raw; };
  check('「あしあと」の計算は、1 組だけなら窓関数と同じ値（Δt = +15、−15、+1 ms、差 1e-9 以内）、同時は 0', near(one(15), stdpWindow(15), 1e-9) && near(one(-15), stdpWindow(-15), 1e-9) && near(one(1), stdpWindow(1), 1e-9) && one(0) === 0);
  let perPair = (lag) => { let sy = newSynapse(0.5), p = []; for (let t = 0; t < PERIOD15 * 200; t++) { let f = firing15(1, t, lag, []); stdpAdvance(sy, f[0], f[1]); if (t % PERIOD15 === PERIOD15 - 1) p.push(sy.w); } return { sy, path: p }; };   // ペア 1 回ごとの w
  let up = perPair(10), dn = perPair(-10);
  let mono = (p, s) => p.length > 20 && p.every((v, i) => v >= 0 && v <= 1 && (i === 0 || s * (v - p[i - 1]) >= 0));
  check('Δt = +10 ms のペア 200 回：ペアごとの w は増えつづけて上限 1 で止まる。−10 ms なら減りつづけて 0 で止まる', up.path[0] > 0.5 && dn.path[0] < 0.5 && mono(up.path, 1) && up.sy.w > 0.999 && mono(dn.path, -1) && dn.sy.w < 0.001);
  let few = simulate15(1, 10, 200 * 10, 1, 0.5).sy.w;
  check('ペア 10 回ぶんの変化は 10 × 窓関数の値と 1% で合う（となりのペアの影響はごくわずか）', Math.abs((few - 0.5) / (10 * stdpWindow(10)) - 1) < 0.01);
  let rd = simulate15(2, 0, 2000000, 7, 0.5).sy.raw, expect = (APLUS15 * TAUP15 - AMINUS15 * TAUM15) * 0.001 * HZ15 * HZ15 * 2000;
  check('ばらばらな発火 2000 秒：変化の合計は負で、予想 (A₊τ₊ − A₋τ₋)·r²·T = ' + fmtN(expect, 1) + ' と ± 50% で合う（' + fmtN(rd, 2) + '）', rd < 0 && Math.abs(rd / expect - 1) < 0.5);
  let ca = simulate15(3, 0, 200000, 8, 0.5).sy.raw;
  check('入力が出力を起こす 200 秒：変化の合計は正（' + fmtN(ca, 2) + '）', ca > 1);
  let ha = intHash([simulate15(3, 0, 20000, 5, 0.5).path]), hb = intHash([simulate15(3, 0, 20000, 5, 0.5).path]), hc = intHash([simulate15(3, 0, 20000, 6, 0.5).path]);
  check('同じ種なら w の移り変わりは同じ、ちがう種ならちがう', ha === hb && ha !== hc);
  reportSelfTest();
}

// ==================================================
// ここから下は「神経の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（暗室のオシロスコープ：黄色の波形、水色の補助線、白っぽい文字）
const BGC = [17, 13, 27];                // 背景（暗室）
const INK = [238, 234, 224];             // 文字
const YEL = [255, 214, 64], CYA = [104, 218, 232], MAG = [244, 114, 168], OKC = [126, 224, 150], BADC = [255, 112, 92];
const DIMC = [158, 152, 182], PANEL = [27, 22, 41], LINEC = [66, 58, 92], VIO = [168, 140, 255];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function darkBg() { background(...BGC); }
function meanOf(a) { let s = 0; for (let v of a) s += v; return a.length ? s / a.length : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let v of a) s += (v - m) * (v - m); return a.length ? s / a.length : 0; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー）
function rndExp(lam) { return -Math.log(1 - rnd()) / lam; }   // 指数分布（平均 1/lam）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.01, 1.01) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.01, 1.01) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 110);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtTick(v), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(fmtTick(v), g.x - 5, gY(g, v));
  textAlign(RIGHT, TOP); fill(...INK); textSize(13); text(xl, g.x + g.w, g.y + g.h + 20);
  textAlign(LEFT, BASELINE); text(yl, g.x, g.y - 7);
}
function fmtTick(v) { return String(+v.toPrecision(4)).replace('-', '−'); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function hLine(g, v, col, txt) {       // 横の点線（しきい値など）と名前
  stroke(...col); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(g.x, gY(g, v), g.x + g.w, gY(g, v)); drawingContext.setLineDash([]);
  if (txt) { noStroke(); fill(...col); textSize(12); textAlign(RIGHT, BOTTOM); text(txt, g.x + g.w - 4, gY(g, v) - 2); textAlign(LEFT, BASELINE); }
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
