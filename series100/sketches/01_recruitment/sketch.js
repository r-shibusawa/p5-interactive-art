// ============================================
// 01 小さい順に呼び出す ─ 力を強くするとき、脳と脊髄は 2 つのことをする。①参加する運動単位を増やす、②発火を速くする。
// 参加する順番は、いつも小さい単位から（サイズの原理）。だから弱い力は細かく、強い力は大きなきざみで調節される。
// 20 個の運動単位を 1000 Hz の時計で動かす模型。しきい値・単収縮の大きさは番号とともに指数関数で大きくなる（道具の makePool）
// マウスの高さ = 指令の強さ（上ほど強い。動かすまでは自動で上下）　A 自動にもどす　O 小さい順 ⇔ 大きい順（もし逆だったら）
// スペース 止める／動かす　S 画像を保存
// ============================================

const N01 = 20;                          // ★ 運動単位の数
const SPAN01 = 4;                        // 画面に出す時間 [s]
let pool01 = [], rev01 = false, auto01 = true, paused01 = false, e01 = 0, clock01 = 0, sim01 = null, hist01 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  pool01 = makePool(N01, 11); restart01();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function reversePool(p) { let t = p.map((u) => u.thr); return p.map((u, i) => Object.assign({}, u, { thr: t[t.length - 1 - i] })); }   // しきい値だけを逆の順に
function makeSim01(p, seed) { rngPush(seed); let s = p.map(() => ({ ph: rnd(), nxt: 1, x: 0, v: 0 })); rngPop(); return { p, s, rs: seed * 7919 + 1 }; }
function simStep01(sm, e) {              // 1 ms 進める。返り値 = { f: 力の合計 [mN], fired: 発火した番号 }
  rngPush(sm.rs); let f = 0, fired = [];
  for (let i = 0; i < sm.p.length; i++) {
    let u = sm.p[i], s = sm.s[i]; s.ph += rateOf(u, e) / FS;
    if (s.ph >= s.nxt) { s.ph -= s.nxt; s.nxt = 1 + ISI_CV * clampv(randn(), -3, 3); twKick(s, u.tw, u.tc); fired.push(i); }
    twStep(s, u.tc, 1 / FS); f += s.x;
  }
  sm.rs = rngState; rngPop(); return { f, fired };
}
function steadyForce(p, e) { return sumOf(p.map((u) => rateOf(u, e) * u.tw * Math.E * u.tc)); }   // 平均の力 = 発火の速さ × 単収縮の面積（P·e·T）
function autoDrive01(t) { let q = (t % 12) / 12; return q < 0.5 ? 2 * q : 2 - 2 * q; }            // 12 秒で 0 → 1 → 0
function restart01() { sim01 = makeSim01(rev01 ? reversePool(pool01) : pool01, 3); hist01 = []; clock01 = 0; for (let k = 0; k < SPAN01 * FS; k++) tick01(autoDrive01(clock01)); }
function tick01(e) { let r = simStep01(sim01, e); clock01 += 1 / FS; hist01.push({ e, f: r.f, fired: r.fired }); if (hist01.length > SPAN01 * FS) hist01.shift(); }

function draw() {
  boardBg();
  if (!paused01) { let n = Math.min(40, Math.round(deltaTime)); for (let k = 0; k < n; k++) { e01 = auto01 ? autoDrive01(clock01) : clampv((660 - mouseY) / 510, 0, 1); tick01(e01); } }
  let p = sim01.p, act = p.filter((u) => rateOf(u, e01) > 0).length;
  hudTitle('小さい順に呼び出す：弱い力は小さな単位だけ、強い力で大きな単位が加わる', 'マウスの高さ 指令の強さ（上ほど強い）　A 自動 ' + (auto01 ? 'ON' : 'OFF') + '　O 順番：' + (rev01 ? '大きい順（もし逆だったら）' : '小さい順（サイズの原理）') + '　スペース 止める／動かす　S 画像を保存');
  // ---- 左：単位の列（丸の大きさ = 単収縮の力）
  let gx = 130, y0 = 150, dy = 25.5;
  note('単位', 40, 134, DIMC, 13); note('発火の列（1 本の縦線 = 1 回の発火）', gx + 40, 134, DIMC, 13); note('発火 [回/s]', 800, 134, DIMC, 13);
  panelBox(gx + 40, y0 - 6, 610, N01 * dy + 6);
  for (let i = 0; i < N01; i++) {
    let y = y0 + (N01 - 1 - i) * dy + 10, r = rateOf(p[i], e01), on = r > 0;
    note(String(i + 1), 44, y + 5, on ? INK : DIMC, 13);
    noStroke(); fill(...(on ? ORGC : LINEC)); circle(110, y, 6 + 18 * Math.sqrt(p[i].tw / 200));
    fill(...(on ? SKYC : LINEC)); rect(800, y - 5, r / RATE_MAX * 70, 10, 3); if (on) note(fmtN(r, 0), 876, y + 5, INK, 12);
  }
  stroke(...SKYC); strokeWeight(1.5);
  for (let k = 0; k < hist01.length; k++) for (let i of hist01[k].fired) { let x = gx + 40 + 610 * k / (SPAN01 * FS), y = y0 + (N01 - 1 - i) * dy + 10; line(x, y - 8, x, y + 8); }
  // ---- 左の下：指令の棒
  note('指令の強さ ' + fmtN(e01 * 100, 0) + ' %　働いている単位 ' + act + ' / ' + N01, 130, 700, YELC, 16);
  noStroke(); fill(...LINEC); rect(130, 712, 650, 10, 4); fill(...YELC); rect(130, 712, 650 * e01, 10, 4);
  // ---- 右上：力の時間変化
  let g = { x: 975, y: 150, w: 265, h: 200, x0: -SPAN01, x1: 0, y0: 0, y1: 5 }, pts = [];
  plotAxes(g, '時間 [s]（右が今）', '力の合計 [N]', [-4, -2, 0], [0, 1, 2, 3, 4, 5]);
  for (let k = 0; k < hist01.length; k += 8) pts.push([gX(g, (k - hist01.length) / FS), gY(g, hist01[k].f / 1000)]);
  stroke(...ORGC); strokeWeight(2); polyline(pts);
  // ---- 右下：指令と力の関係
  let g2 = { x: 975, y: 440, w: 265, h: 210, x0: 0, x1: 100, y0: 0, y1: 5 };
  plotAxes(g2, '指令の強さ [%]', '平均の力 [N]（式の値）', [0, 25, 50, 75, 100], [0, 1, 2, 3, 4, 5]);
  if (rev01) drawFn(g2, (x) => steadyForce(pool01, x / 100) / 1000, DIMC, 1.5, 200);
  drawFn(g2, (x) => steadyForce(p, x / 100) / 1000, ORGC, 2.5, 200);
  noStroke(); fill(...YELC); circle(gX(g2, e01 * 100), gY(g2, steadyForce(p, e01) / 1000), 11);
  let nx = p.filter((u) => u.thr > e01).sort((a, b) => a.thr - b.thr)[0];
  note(nx ? '次に加わる単位の単収縮 ' + fmtN(nx.tw, 0) + ' mN' : '全部の単位が参加している', 975, 712, DIMC, 13);
  if (rev01) note('灰色 = 小さい順のとき。大きい順だと弱い力が粗くなる', 975, 732, DIMC, 11);
  toyNote(); drawSelfTest();
}

function mouseMoved() { auto01 = false; }
function mouseDragged() { auto01 = false; }
function keyPressed() {
  if (key === 'a' || key === 'A') { auto01 = true; }
  if (key === 'o' || key === 'O') { rev01 = !rev01; restart01(); }
  if (key === ' ') paused01 = !paused01;
  if (key === 's' || key === 'S') saveCanvas('recruitment', 'png');
  return false;
}

// やってみよう
// 1. 指令を 0 からゆっくり上げよう。何番の単位から働き始める？ 発火の速さはどう変わる？
// 2. 指令 20 % のとき働いている単位は何個？ そのとき力は最大の何 %？（数と力が比例しない理由は？）
// 3. O で大きい順にすると、右下の曲線の左のほうはどうなる？ 卵をそっとつまむなら、どちらの順がいい？
// 4. ★ 道具の RATE_MAX を 60 にすると、最大の力はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let p = makePool(20, 11), up = true; for (let i = 1; i < 20; i++) if (!(p[i].thr > p[i - 1].thr && p[i].tw > p[i - 1].tw)) up = false;
  check('しきい値の低い順 = 単収縮の小さい順（20 個）', up);
  let prev = -1, ok = true, order = true, c0 = 0, c1 = 0;
  for (let k = 0; k <= 100; k++) { let on = p.map((u) => rateOf(u, k / 100) > 0), c = on.filter((v) => v).length; if (c < prev) ok = false; for (let i = 1; i < 20; i++) if (on[i] && !on[i - 1]) order = false; if (k === 0) c0 = c; c1 = c; prev = c; }
  check('指令を上げると、働く単位の数は減らない（0 → 20 個）。いつも番号の順に加わる', ok && order && c0 === 0 && c1 === 20);
  let runF = (e, seed) => { let s = makeSim01(p, seed), cnt = new Array(20).fill(0), last = [], isi = [], f = 0, n = 0; for (let k = 0; k < 12000; k++) { let r = simStep01(s, e); for (let i of r.fired) { cnt[i]++; if (i === 0) { if (last.length) isi.push(k - last[0]); last = [k]; } } if (k >= 2000) { f += r.f; n++; } } return { cnt, isi, f: f / n }; };
  let a = runF(0.5, 5), worst = 0, quiet = true; for (let i = 0; i < 20; i++) { let r = rateOf(p[i], 0.5); if (r > 0) worst = Math.max(worst, Math.abs(a.cnt[i] / 12 / r - 1)); else if (a.cnt[i] > 0) quiet = false; }
  check('発火の回数 = 決めた速さ（12 秒で、ずれ最大 ' + fmtN(worst * 100, 1) + ' % < 6 %）。しきい値の前の単位は発火 0 回', worst < 0.06 && quiet && a.cnt[19] === 0);
  let m = meanOf(a.isi), sd = Math.sqrt(meanOf(a.isi.map((v) => (v - m) * (v - m))));
  check('発火の間隔のばらつき（標準偏差 ÷ 平均）= ' + fmtN(sd / m, 3) + '（設定 0.15 ± 0.03、' + a.isi.length + ' 回ぶん）', a.isi.length > 200 && near(sd / m, 0.15, 0.03));
  check('平均の力 = 発火の速さ × 単収縮の面積の和（' + fmtN(a.f / 1000, 2) + ' と ' + fmtN(steadyForce(p, 0.5) / 1000, 2) + ' N、5 % 以内）', Math.abs(a.f / steadyForce(p, 0.5) - 1) < 0.05);
  let mono = true; for (let k = 1; k <= 100; k++) if (steadyForce(p, k / 100) < steadyForce(p, (k - 1) / 100)) mono = false;
  check('平均の力は指令とともに増える。小さい順なら、指令 10 % の力は大きい順より小さい（細かく調節できる）', mono && steadyForce(p, 0.1) > 0 && steadyForce(p, 0.1) < 0.5 * steadyForce(reversePool(p), 0.1));
  check('同じ種 → 同じ発火、ちがう種 → ちがう発火', runF(0.5, 5).isi.join() === a.isi.join() && runF(0.5, 6).isi.join() !== a.isi.join());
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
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
// ---- 運動単位の道具（模型）：番号 i = 0（小さい）〜 n − 1（大きい）。指令の強さ e は 0〜1
// 参加するしきい値、単収縮の大きさ、MUAP の大きさは、番号とともに指数関数で大きくなる。大きい単位ほど数が少ない、を表す決まった形
const FS = 1000;                         // 標本化周波数 [Hz]
const THR_LO = 0.02, THR_HI = 0.60;      // ★ いちばん小さい／大きい単位が参加する指令の強さ
const RATE_MIN = 8, RATE_MAX = 35, RATE_GAIN = 45;   // ★ 参加した直後の発火 [回/s]、上限、指令 1 あたりの増え方
const ISI_CV = 0.15;                     // ★ 発火の間隔のばらつき（標準偏差 ÷ 平均）
function makePool(n, seed) {             // n 個の運動単位の表
  rngPush(seed); let out = [];
  for (let i = 0; i < n; i++) {
    let q = n > 1 ? i / (n - 1) : 0;
    out.push({
      thr: THR_LO * Math.pow(THR_HI / THR_LO, q),              // 参加する指令の強さ
      tw: 5 * Math.pow(40, q),                                 // 単収縮の山の力 [mN]（5〜200）
      tc: 0.090 * Math.pow(1 / 3, q),                          // 山までの時間 [s]（小さい単位は遅い 90 ms、大きい単位は速い 30 ms）
      amp: 0.03 * Math.pow(12, q) * (0.8 + 0.4 * rnd()),       // MUAP の高さ [mV]（電極までの距離のちがいで ± 20 %）
      wid: 0.0016 + 0.0010 * rnd(),                            // MUAP の幅 [s]（山と谷が ± wid の位置）
      sgn: rnd() < 0.5 ? 1 : -1,                               // 山が先か、谷が先か
    });
  }
  rngPop(); return out;
}
function rateOf(u, e) { return e < u.thr ? 0 : Math.min(RATE_MAX, RATE_MIN + RATE_GAIN * (e - u.thr)); }   // 指令 e での発火 [回/s]
function muap(u, t) {                    // MUAP の形 [mV]：山と谷が 1 つずつの二相性の波（ガウス関数の微分）。面積は 0
  let z = t / u.wid; return -u.sgn * u.amp * z * Math.exp(0.5 - 0.5 * z * z);
}
function muapTable(u) { let m = Math.ceil(5 * u.wid * FS), a = []; for (let k = -m; k <= m; k++) a.push(muap(u, k / FS)); return a; }   // まん中が t = 0
function spikeTrain(u, driveFn, nSamp) { // 発火した標本の番号の列。「発火の速さ」を足していき、1（± ばらつき）に届いたら発火
  let out = [], ph = rnd(), nxt = 1;
  for (let i = 0; i < nSamp; i++) {
    let r = rateOf(u, driveFn(i / FS)); ph += r / FS;
    if (ph >= nxt) { out.push(i); ph -= nxt; nxt = 1 + ISI_CV * clampv(randn(), -3, 3); }
  }
  return out;
}
function trainWave(u, spikes, nSamp) {   // 1 つの単位の MUAP の列 [mV]
  let y = new Float64Array(nSamp), tb = muapTable(u), m = (tb.length - 1) / 2;
  for (let s of spikes) for (let k = 0; k < tb.length; k++) { let i = s + k - m; if (i >= 0 && i < nSamp) y[i] += tb[k]; }
  return y;
}
function rmsOf(a, i0, i1) { i0 = i0 || 0; i1 = i1 === undefined ? a.length : i1; let s = 0; for (let i = i0; i < i1; i++) s += a[i] * a[i]; return i1 > i0 ? Math.sqrt(s / (i1 - i0)) : 0; }
// ---- 単収縮（1 回の発火で生まれる小さな力）：f(t) = P·(t/T)·e^(1 − t/T)。t = T で山 P になる（2 次の臨界減衰の応答）
function twitchF(t, pk, tc) { return t <= 0 ? 0 : pk * (t / tc) * Math.exp(1 - t / tc); }
function twStep(s, tc, h) {              // 発火がない h 秒ぶん進める（厳密な式。きざみによる誤差なし）。s = { x: 力, v: 力の変わる速さ }
  let e = Math.exp(-h / tc), c = s.v + s.x / tc; s.x = (s.x + c * h) * e; s.v = (s.v - c * h / tc) * e; return s;
}
function twKick(s, pk, tc) { s.v += pk * Math.E / tc; return s; }   // 発火 1 回：単収縮を 1 つ足す（力の速さがとぶ）
