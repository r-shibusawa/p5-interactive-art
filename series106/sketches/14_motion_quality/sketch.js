// ============================================
// 14 動きの質感 ─ 同じ道を、同じ 2.4 秒で動く 4 つの点。ちがうのは「いつ・どれだけ速いか」だけ。
//   ていねい = 速さ ∝ t²(1 − t)²（なめらかさが最大：躍度最小の動き）　　重い = ゆっくり動き出し、あとで加速　　軽い = すぐ速くなり、ふわっと止まる
//   いらいら = 速さが細かく上下する
// 躍度（ぎくしゃくの量）= 位置を時間で 3 回微分したもの。その 2 乗を足し合わせて、なめらかさをくらべる。
// ことばとの結びつけは、この教材で決めた模型。
// 1〜4 選ぶ　← → いらいらの強さ　↑↓ 速さ（表示だけ）　P 道を変える　A 自動　R 最初から　S 画像を保存
// （速さの形は式で決め、進みは 2000 等分の台形則で足し合わせている。動きの質感のつづきは series111）
// ============================================

const NAME14 = ['重い', '軽い', 'ていねい', 'いらいら'], EXP14 = [[4, 2], [2, 5], [2, 2], [2, 2]];   // ★ 速さ ∝ tᵃ(1 − t)ᵇ の a と b
const NT14 = 2000, DUR14 = 2.4;          // 時間の分け方と、動きの長さ [秒]
let shake14 = 0.75, pick14 = 2, slow14 = 1, road14 = 0, auto14 = true, tm14 = 0, clock14 = 0, prof14 = [], way14 = null, jerk14 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll14() { shake14 = 0.75; pick14 = 2; slow14 = 1; road14 = 0; auto14 = true; tm14 = 0; clock14 = 0; remake14(); }
function remake14() { prof14 = NAME14.map((n, k) => profile14(k, shake14)); jerk14 = prof14.map((p) => p.J); way14 = path14(road14); }
function speedRaw14(k, t, amp) { t = clampv(t, 0, 1); let v = Math.pow(t, EXP14[k][0]) * Math.pow(1 - t, EXP14[k][1]); return k === 3 ? v * (1 + amp * Math.cos(2 * Math.PI * 6 * t)) : v; }
function profile14(k, amp) {             // 速さの形 v（面積 1 にそろえる）、進み s（0 → 1）、躍度の 2 乗の合計 J（道の長さ 1、時間 1 のとき）
  let h = 1 / NT14, v = [], s = [0], J = 0; for (let i = 0; i <= NT14; i++) v.push(speedRaw14(k, i * h, amp));
  for (let i = 1; i <= NT14; i++) s.push(s[i - 1] + ((v[i] + v[i - 1]) / 2) * h); let Z = s[NT14]; v = v.map((q) => q / Z); s = s.map((q) => q / Z);
  for (let i = 1; i < NT14; i++) J += ((v[i + 1] - 2 * v[i] + v[i - 1]) / (h * h)) ** 2 * h * (i === 1 || i === NT14 - 1 ? 1.5 : 1); return { v, s, J, top: Math.max(...v) };
}
function peaks14(p) { let n = 0; for (let i = 1; i < NT14; i++) if (p.v[i] > p.v[i - 1] && p.v[i] >= p.v[i + 1] && p.v[i] > 0.02) n++; return n; }        // 速さの山の数
function curve14(k, u) {                 // 道（u = 0〜1、x は 0〜1、y は 0〜1）
  if (k === 0) return [0.12 + 0.76 * u - 0.16 * Math.sin(4 * Math.PI * u), 0.5 + 0.3 * Math.cos(4 * Math.PI * u)];
  if (k === 1) return [0.08 + 0.84 * u, 0.55 - 0.34 * Math.sin(3 * Math.PI * u)];
  let a = 2.2 * 2 * Math.PI * u, r = 0.4 * (1 - 0.8 * u); return [0.5 + r * 1.1 * Math.cos(a), 0.5 + r * Math.sin(a)];
}
function path14(k) { let p = [], L = [0], n = 800; for (let i = 0; i <= n; i++) { p.push(curve14(k, i / n)); if (i) L.push(L[i - 1] + Math.hypot(1.6 * (p[i][0] - p[i - 1][0]), p[i][1] - p[i - 1][1])); } return { p, L }; }   // 道にそった長さの表（横 1.6：たて 1）
function onPath14(w, s) {                // 道の長さの割合 s → 場所
  let g = clampv(s, 0, 1) * w.L[w.L.length - 1], a = 0, b = w.L.length - 1; while (b - a > 1) { let m = (a + b) >> 1; if (w.L[m] <= g) a = m; else b = m; } let f = w.L[b] > w.L[a] ? (g - w.L[a]) / (w.L[b] - w.L[a]) : 0; return [mixv(w.p[a][0], w.p[b][0], f), mixv(w.p[a][1], w.p[b][1], f)];
}
function prog14(p, t) { let x = clampv(t, 0, 1) * NT14, i = Math.min(NT14 - 1, Math.floor(x)); return mixv(p.s[i], p.s[i + 1], x - i); }

function draw() {
  glazeBg();
  let dt = Math.min(0.05, deltaTime / 1000); clock14 += (dt * slow14) / DUR14; if (clock14 > 1.35) { clock14 = 0; }
  if (auto14) { tm14 += dt; if (tm14 > 6.5) { tm14 = 0; pick14 = (pick14 + 1) % 4; if (pick14 === 2) { road14 = (road14 + 1) % 3; way14 = path14(road14); } } }
  let t = clampv(clock14, 0, 1), cs = [INK, CELADON, COBALT, IRON];
  hudTitle('動きの質感：同じ道・同じ時間、ちがうのは速さの形だけ', '1〜4 選ぶ（' + NAME14[pick14] + '）　← → いらいらの強さ ' + fmtN(shake14, 2) + '　↑↓ 再生の速さ ×' + fmtN(slow14, 2) + '　P 道を変える　A 自動' + (auto14 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  // ---- 左：4 つの窓（同じ道）
  let ww = width * 0.29, hh = (height - 178) / 2; NAME14.forEach((n, k) => {
    let x = 40 + (k % 2) * (ww + 16), y = 98 + Math.floor(k / 2) * (hh + 16), on = k === pick14, sc = Math.min(ww / 1.6, hh - 20), X = (q) => x + ww / 2 + (q - 0.5) * sc * 1.6, Y = (q) => y + 16 + (hh - 16) / 2 + (q - 0.5) * sc; noStroke(); fill(...PANEL); rect(x, y, ww, hh, 10); if (on) { noFill(); stroke(...cs[k]); strokeWeight(3); rect(x, y, ww, hh, 10); }
    stroke(...LINEC); strokeWeight(1.5); polyline(way14.p.filter((q, i) => i % 8 === 0).map((q) => [X(q[0]), Y(q[1])]));
    let p = prof14[k]; noStroke(); for (let i = 0; i <= 48; i++) { let u = i / 48; if (u > t) break; let q = onPath14(way14, prog14(p, u)), sp = p.v[Math.round(u * NT14)]; fill(...cs[k], 150); circle(X(q[0]), Y(q[1]), 15 / (1 + 0.8 * sp) + 3); }   // 1/20 秒ごとの跡：ゆっくりな所ほど太い
    let q = onPath14(way14, prog14(p, t)); fill(...cs[k]); circle(X(q[0]), Y(q[1]), 26); note((k + 1) + ' ' + n, x + 14, y + 26, cs[k], 18);
  });
  note('跡の点は同じ時間おき（1/20 秒）。すきまが広いほど速く、点が大きいほどゆっくり', 40, height - 44, DIMC, 14);
  // ---- 右上：速さの形
  let x0 = 40 + 2 * ww + 16 + 80, w = width - x0 - 44, g = { x: x0, y: 118, w, h: height * 0.27, x0: 0, x1: 1, y0: 0, y1: 4.2 }; plotAxes(g, '時間（0〜1）', '速さの形（面積はどれも 1）', [0, 0.5, 1], [0, 1, 2, 3, 4]);
  prof14.forEach((p, k) => { let a = []; for (let i = 0; i <= NT14; i += 10) a.push([gX(g, i / NT14), gY(g, p.v[i])]); stroke(...cs[k], k === pick14 ? 255 : 110); strokeWeight(k === pick14 ? 4 : 1.8); polyline(a); }); stroke(...DIMC); strokeWeight(1); line(gX(g, t), g.y, gX(g, t), g.y + g.h); noStroke(); fill(...cs[pick14]); circle(gX(g, t), gY(g, prof14[pick14].v[Math.round(t * NT14)]), 12);
  // ---- 右中：躍度
  let y1 = g.y + g.h + 74; note('ぎくしゃくの量（躍度の 2 乗の合計、対数めもり）', x0, y1, INK, 14); note('小さいほどなめらか。最小は「ていねい」の 720', x0, y1 + 19, DIMC, 13);
  prof14.forEach((p, k) => { let y = y1 + 48 + k * 32, l = clampv((Math.log10(p.J) - 2.5) / 4, 0, 1); note(NAME14[k], x0, y, k === pick14 ? INK : DIMC, 14); noStroke(); fill(...LINEC); rect(x0 + 70, y - 12, w - 150, 14, 7); fill(...cs[k], k === pick14 ? 255 : 140); rect(x0 + 70, y - 12, Math.max(4, (w - 150) * l), 14, 7); noteR(fmtN(p.J, 0), x0 + w, y, INK, 14); });
  // ---- 右下：数でみた動き
  let y2 = y1 + 48 + 4 * 32 + 20, P = prof14[pick14], half = 0; while (P.s[half] < 0.5) half++; note('「' + NAME14[pick14] + '」の動き', x0, y2, cs[pick14], 17); note('いちばん速いときは、平均の ' + fmtN(P.top, 1) + ' 倍', x0, y2 + 26, INK, 14); note('半分まで来る時刻 ' + fmtN(half / NT14, 2) + '　速さの山 ' + peaks14(P) + ' 個', x0, y2 + 48, INK, 14);
  if (y2 + 90 < height - 30) { note('動きに「重い」「いらいら」と名づけたのは、', x0, y2 + 76); note('この教材の模型。ほかのことばも合うかもしれない', x0, y2 + 95); }
  drawSelfTest();
}
function mousePressed() { auto14 = false; pick14 = (pick14 + 1) % 4; clock14 = 0; }
function keyPressed() {
  if (key >= '1' && key <= '4') { pick14 = +key - 1; auto14 = false; clock14 = 0; }
  if (key === LEFT_ARROW) { shake14 = Math.max(0.1, shake14 - 0.05); remake14(); }
  if (key === RIGHT_ARROW) { shake14 = Math.min(0.95, shake14 + 0.05); remake14(); }
  if (key === UP_ARROW) slow14 = Math.min(2, slow14 + 0.25);
  if (key === DOWN_ARROW) slow14 = Math.max(0.25, slow14 - 0.25);
  if (key === 'p' || key === 'P') { road14 = (road14 + 1) % 3; way14 = path14(road14); clock14 = 0; auto14 = false; }
  if (key === 'a' || key === 'A') { auto14 = !auto14; tm14 = 0; }
  if (key === 'r' || key === 'R') resetAll14();
  if (key === 's' || key === 'S') saveCanvas('motion_quality', 'png');
  return false;
}

// やってみよう
// 1. 右のグラフをかくして、4 つの窓だけを見よう。名前をつけるなら、どんなことば？
// 2. 重いと軽いは、道も時間も同じ。グラフのどこがちがう？　本当に「重さ」は関係している？
// 3. 指で同じ道をなぞってみよう。「ていねいに」と「いらいらと」で、指の速さはどう変わる？
// 4. ★ EXP14 の [4, 2] を [2, 4] に変えると、重いはどう見える？　躍度の値は変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let P = NAME14.map((n, k) => profile14(k, 0.75)), w = path14(0);
  check('4 つとも進みは 0 から 1 まで、とちゅうで戻らない', P.every((p) => p.s[0] === 0 && near(p.s[NT14], 1, 1e-9) && p.s.every((v, i) => i === 0 || v >= p.s[i - 1])));
  let dev = 0, ends = 0; for (let p of P) for (let i = 0; i <= 60; i++) { let q = onPath14(w, prog14(p, i / 60)), m = 1e9; for (let r of w.p) m = Math.min(m, Math.hypot(r[0] - q[0], r[1] - q[1])); dev = Math.max(dev, m); if (i === 60) ends = Math.max(ends, Math.hypot(q[0] - w.p[800][0], q[1] - w.p[800][1])); }
  check('4 つとも同じ道の上を動き（ずれ 0.005 以内）、同じ時刻に同じ終点に着く', dev < 0.005 && ends < 1e-6);
  let diff = 1e9; for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) { let m = 0; for (let t = 0; t <= NT14; t += 20) m = Math.max(m, Math.abs(P[i].v[t] - P[j].v[t])); diff = Math.min(diff, m); } check('速さの形は、どの 2 つをくらべてもはっきりちがう', diff > 0.4);
  check('「ていねい」は 10t³ − 15t⁴ + 6t⁵ と同じ進み方で、躍度は 720', near(P[2].J, 720, 1) && [0.2, 0.5, 0.8].every((t) => near(prog14(P[2], t), 10 * t ** 3 - 15 * t ** 4 + 6 * t ** 5, 1e-5)));
  check('ぎくしゃくの順：ていねい < 重い < 軽い < いらいら', P[2].J < P[0].J && P[0].J < P[1].J && P[1].J < P[3].J);
  check('速さの山：いらいらは 4 個以上、ほかは 1 個ずつ', peaks14(P[3]) >= 4 && [0, 1, 2].every((k) => peaks14(P[k]) === 1)); let hf = P.map((p) => p.s[NT14 / 2]); check('時間が半分のとき、軽いは半分より先、重いは半分より手前', hf[1] > 0.7 && hf[0] < 0.35 && near(hf[2], 0.5, 1e-6));
  reportSelfTest();
}

// ==================================================
// ここから下は「印象の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（釉薬：灰白の地、鉄の茶色の文字、青磁とコバルト）
const ASHW = [238, 234, 224];            // 背景（灰白の釉薬）
const INK = [58, 42, 34];                // 文字（濃い鉄の茶色）
const CELADON = [92, 142, 124], COBALT = [40, 82, 150], IRON = [166, 88, 48], AMBERC = [196, 148, 62], OKC = [46, 118, 86], BADC = [190, 40, 40];
const DIMC = [112, 97, 85], PANEL = [249, 246, 239], LINEC = [208, 200, 185];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function glazeBg() { background(...ASHW); }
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
