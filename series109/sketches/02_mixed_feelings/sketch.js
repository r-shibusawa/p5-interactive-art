// ============================================
// 02 うれしいのに、さびしい ─ 卒業式の日、引っこしの日。快と不快が、いっしょにある気持ち。
// 「快 ─ 不快」の 1 本のものさしは、差（快 − 不快）しか残さない。快と不快を別々の 2 本の灯りにする模型と比べる。
// ← → 時間を動かす　↑↓ ちがう 1 日　マウスを押す（右の平面） 気持ちを置く　F 止める　A 自動　R 最初から　S 画像を保存
// （入り混じった気持ちが「同時」なのか「すばやく入れかわる」のかは、研究でも議論がある）
// ============================================

const DAYS2 = [                          // ★ 1 日の出来事 [時刻 0〜1, できごと, 快を足す, 不快を足す]
  { nm: '卒業の日', ev: [[0.08, '朝の支度', 0.2, 0.05], [0.25, '友だちと写真', 0.6, 0.1], [0.45, '最後の歌', 0.45, 0.6], [0.66, '門で手をふる', 0.3, 0.7], [0.86, '夜の電話', 0.4, 0.15]] },
  { nm: '引っこしの日', ev: [[0.1, 'からの部屋', 0.05, 0.6], [0.32, '荷物を積む', 0.15, 0.2], [0.52, '新しい鍵', 0.75, 0.25], [0.74, '窓の夕日', 0.5, 0.5], [0.9, 'しずかな夜', 0.1, 0.35]] },
  { nm: 'ふつうの日', ev: [[0.15, '朝のパン', 0.15, 0], [0.4, '小さな忘れもの', 0, 0.15], [0.65, '帰り道', 0.1, 0.05], [0.85, 'お茶', 0.15, 0]] },
];
const FADE2 = 0.13;                      // ★ 1 つの出来事の余韻の長さ（1 日 = 1）
let day2 = 0, tt2 = 0, hold2 = null, frozen2 = false;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); reset2(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset2() { day2 = 0; tt2 = 0; hold2 = null; frozen2 = false; }
function feel2(d, t) {                   // 時刻 t の [快, 不快]（どちらも 0〜1）。出来事のあと、余韻が e^(−時間/FADE2) で消える
  let p = 0, q = 0; for (let e of DAYS2[d].ev) { let s = t - e[0]; if (s >= 0) { let k = Math.min(1, s / 0.03) * Math.exp(-s / FADE2); p += e[2] * k; q += e[3] * k; } } return [clampv(p, 0, 1), clampv(q, 0, 1)];
}
function oneScale2(m) { return m[0] - m[1]; }   // 1 本のものさし：差だけが残る
function mixed2(m) { return Math.min(m[0], m[1]); }   // 入り混じりの大きさ：小さいほうの灯り
function pairPanel2(seed, n) {           // 合成の評価者：「入り混じり」と「なんとも思わない」の 2 種類の状態を、1 本と 2 本のものさしで答える
  rngPush(seed); let o = [];
  for (let i = 0; i < n; i++) { let b = 0.3 * (rnd() - 0.5), kind = i % 2, base = kind ? 0.6 : 0.12, p = base + b / 2 + 0.07 * randn(), q = base - b / 2 + 0.07 * randn(); o.push({ kind, one: p - q, two: Math.min(p, q) }); }
  rngPop(); return o;
}
function auc2(o, f) { let a = o.filter((e) => e.kind), b = o.filter((e) => !e.kind), s = 0; for (let u of a) for (let v of b) s += f(u) > f(v) ? 1 : f(u) === f(v) ? 0.5 : 0; return s / (a.length * b.length); }   // でたらめに選んだ 1 組を、正しく見分ける割合

function flame2(x, y, s, v, col, nm, t) {   // 灯り：v が明るさ
  glowAt(x, y, s * (0.6 + 1.6 * v), col, 0.15 + 0.6 * v); noStroke(); fill(...mixCol(NIGHT, col, 0.25)); rect(x - s * 0.24, y + s * 0.2, s * 0.48, s * 0.75, 6);
  let h = s * (0.15 + 0.75 * v), w = s * (0.1 + 0.3 * v), sw = Math.sin(t * 2.1 + x) * w * 0.12; fill(...mixCol(col, [255, 255, 255], 0.25)); beginShape(); for (let i = 0; i <= 30; i++) { let a = (i / 30) * TWO_PI, k = Math.cos(a), u = (1 - k) / 2; vertex(x + Math.sin(a) * w * 0.5 * (0.3 + 0.7 * u) + sw * (1 - u), y + s * 0.2 - h * (1 - u)); } endShape(CLOSE);
  noteC(nm + '　' + fmtN(v, 2), x, y + s * 1.18, col, 17);
}
function draw() {
  duskBg(); let dt = frameDt(), t = millis() / 1000, D = DAYS2[day2];
  if (autoOn && !frozen2) { hold2 = null; tt2 += dt / 16; if (tt2 > 1.02) { tt2 = 0; day2 = (day2 + 1) % DAYS2.length; } }
  let m = hold2 || feel2(day2, tt2), one = oneScale2(m), cur = null; for (let e of D.ev) if (tt2 >= e[0]) cur = e;
  hudTitle('うれしいのに、さびしい：1 本のものさしと、2 本の灯り', '← → 時間を動かす　↑↓ 1 日をかえる（' + D.nm + '）　マウスを押す（右の平面） 気持ちを置く　F ' + (frozen2 ? '動かす' : '止める') + '　A 自動　R 最初から　S 保存');
  let w = width * 0.46, s = Math.min(130, height * 0.17), y0 = height * 0.36;
  flame2(40 + w * 0.3, y0, s, m[0], AMBERC, '快', t); flame2(40 + w * 0.7, y0, s, m[1], SKYC, '不快', t);
  noteC(hold2 ? 'マウスで置いた気持ち' : cur ? '「' + cur[1] + '」' : '（1 日のはじまり）', 40 + w / 2, 120, CREAM, 20);
  // ---- 1 本のものさし
  let yb = y0 + s * 1.18 + 70; noStroke(); fill(...LINEC); rect(40 + 30, yb - 3, w - 60, 6, 3); fill(...DIMC); rect(40 + w / 2 - 1, yb - 12, 2, 24);
  note('不快', 70, yb - 16, SKYC, 14); noteR('快', 40 + w - 30, yb - 16, AMBERC, 14); let px = 40 + w / 2 + (one * (w - 60)) / 2; glowAt(px, yb, 26, CREAM, 0.6); noStroke(); fill(...CREAM); circle(px, yb, 17);
  noteC('1 本のものさし：快 − 不快 = ' + fmtN(one, 2), 40 + w / 2, yb + 32, CREAM, 16);
  // ---- 1 日の流れ
  let g = { x: 70, y: yb + 78, w: w - 40, h: height - yb - 78 - 74, x0: 0, x1: 1, y0: 0, y1: 1 }; plotAxes(g, '1 日の時間 →', '2 本の灯り（こはく 快、空色 不快）', [], [0, 0.5, 1]);
  let xs = [], a = [], b = []; for (let i = 0; i <= 240; i++) { let f = feel2(day2, i / 240); xs.push(i / 240); a.push(f[0]); b.push(f[1]); } drawCurve(g, a, AMBERC, 3, xs); drawCurve(g, b, SKYC, 3, xs);
  if (!hold2) { stroke(...CREAM); strokeWeight(1.5); line(gX(g, tt2), g.y, gX(g, tt2), g.y + g.h); }
  // ---- 右：快 × 不快 の平面。同じ「差」の線
  let sz = Math.min(width * 0.36, height - 330), h = { x: width - 60 - sz, y: 122, w: sz, h: sz, x0: 0, x1: 1, y0: 0, y1: 1 }; plotAxes(h, '快の強さ →', '不快の強さ', [0, 0.5, 1], [0, 0.5, 1]);
  glowAt(gX(h, 0.85), gY(h, 0.85), sz * 0.3, LILAC, 0.25); noteC('入り混じった気持ち', gX(h, 0.76), gY(h, 0.93), LILAC, 14); noteC('なんとも思わない', gX(h, 0.2), gY(h, 0.035), DIMC, 13); note('不快だけ', gX(h, 0.03), gY(h, 0.93), SKYC, 13); noteR('快だけ', gX(h, 0.98), gY(h, 0.035), AMBERC, 13);
  noFill(); stroke(...LILAC, 150); strokeWeight(1.5); polyline(a.map((v, i) => [gX(h, v), gY(h, b[i])]));
  stroke(...CREAM, 200); strokeWeight(2); drawingContext.setLineDash([7, 6]); let lo = Math.max(0, one), hi = Math.min(1, 1 + one); line(gX(h, lo), gY(h, lo - one), gX(h, hi), gY(h, hi - one)); drawingContext.setLineDash([]);
  glowAt(gX(h, m[0]), gY(h, m[1]), 40, CREAM, 0.7); noStroke(); fill(...CREAM); circle(gX(h, m[0]), gY(h, m[1]), 15);
  let yy = h.y + sz + 62, xx = h.x - 30; note('点線の上は、どこでも「快 − 不快」が同じ ' + fmtN(one, 2), xx, yy, CREAM, 15);
  note('→ 1 本のものさしの答えだけでは、線のどこにいるか分からない', xx, yy + 23, DIMC, 14);
  note('入り混じりの大きさ（小さいほうの灯り）' + fmtN(mixed2(m), 2), xx, yy + 50, LILAC, 15);
  note('合成の評価者 400 人分で「入り混じり」と「なんとも思わない」を見分けると', xx, yy + 82, DIMC, 13);
  note('1 本のものさし ' + Math.round(100 * auc2a) + ' %（当てずっぽう = 50 %）　2 本 ' + Math.round(100 * auc2b) + ' %', xx, yy + 103, AMBERC, 15);
  autoBadge(); drawSelfTest();
}
let auc2a = 0.5, auc2b = 1;
function put2() { let sz = Math.min(width * 0.36, height - 330), x = (mouseX - (width - 60 - sz)) / sz, y = 1 - (mouseY - 122) / sz; if (x >= 0 && x <= 1 && y >= 0 && y <= 1) { hold2 = [x, y]; autoOn = false; } }
function mousePressed() { put2(); }
function mouseDragged() { put2(); }
function keyPressed() {
  if (commonKey('mixed_feelings', reset2)) return false;
  if (key === LEFT_ARROW) { tt2 = Math.max(0, tt2 - 0.02); hold2 = null; autoOn = false; }
  if (key === RIGHT_ARROW) { tt2 = Math.min(1, tt2 + 0.02); hold2 = null; autoOn = false; }
  if (key === UP_ARROW || key === DOWN_ARROW) { day2 = (day2 + (key === UP_ARROW ? DAYS2.length - 1 : 1)) % DAYS2.length; tt2 = 0; hold2 = null; }
  if (key === 'f' || key === 'F') frozen2 = !frozen2;
  return false;
}

// やってみよう
// 1. 「最後の歌」で F を押して止めよう。1 本のものさしは何と言っている？　2 本の灯りは？
// 2. 右の平面で、同じ点線の上の 2 か所をくらべよう。ことばにすると、どうちがう？
// 3. アンケートの「どちらでもない」に丸をつけた人には、どんな 2 種類の人がいそう？
// 4. ★ DAYS2 に「旅の最後の日」を作ろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let p = [0.8, 0.7], q = [0.15, 0.05]; check('ちがう 2 つの状態が、1 本のものさしでは同じ点になる', near(oneScale2(p), oneScale2(q), 1e-12) && Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.8);
  check('同じ 2 つの状態は、2 本の灯りなら見分けられる', mixed2(p) - mixed2(q) > 0.5);
  let ok = true, big = 0; for (let d = 0; d < 3; d++) for (let i = 0; i <= 200; i++) { let f = feel2(d, i / 200); if (!(f[0] >= 0 && f[0] <= 1 && f[1] >= 0 && f[1] <= 1)) ok = false; big = Math.max(big, mixed2(f)); }
  check('1 日のどの時刻でも、灯りの明るさは 0〜1', ok); check('卒業の日・引っこしの日には、両方が明るい時刻がある', big > 0.4);
  let mx = (d) => { let v = 0; for (let i = 0; i <= 200; i++) v = Math.max(v, mixed2(feel2(d, i / 200))); return v; }; check('ふつうの日は、入り混じりがずっと小さい', mx(2) < 0.1 && mx(0) > 4 * mx(2));
  let o = pairPanel2(77, 400); auc2a = auc2(o, (e) => e.one); auc2b = auc2(o, (e) => e.two);
  check('合成の評価 400 人分：1 本のものさしでは、当てずっぽう（50 %）と変わらない', o.length === 400 && Math.abs(auc2a - 0.5) < 0.09);
  check('2 本なら、95 % より多く見分けられる', auc2b > 0.95);
  let e = DAYS2[0].ev[4], a = feel2(0, 0.93), b = feel2(0, 0.99); check('余韻は e^(−時間/' + FADE2 + ') で消える', near(b[0] / a[0], Math.exp(-0.06 / FADE2), 1e-9) && e[0] < 0.93);
  reportSelfTest();
}

// ==================================================
// ここから下は「感情の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夕暮れと灯り：すみれ色の空、こはく・さんご・うすい空色）
const NIGHT = [30, 24, 54], DUSK = [74, 48, 92];         // 背景の上と下
const CREAM = [250, 241, 228];           // 文字
const AMBERC = [255, 192, 96], CORAL = [255, 134, 116], SKYC = [150, 204, 242], LILAC = [190, 160, 232], OKC = [150, 224, 180], BADC = [255, 110, 110];
const DIMC = [196, 184, 210], PANEL = [44, 35, 72], LINEC = [100, 86, 130];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(p, q, t) { t = clampv(t, 0, 1); return [0, 1, 2].map((i) => mixv(p[i], q[i], t)); }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...CREAM); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(x, y, w, h, 10); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function duskBg() {                      // 夕暮れの空（たてのグラデーション）
  let c = drawingContext, g = c.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, 'rgb(' + NIGHT + ')'); g.addColorStop(1, 'rgb(' + DUSK + ')'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function glowAt(x, y, r, col, a) {       // ぼんやり光る円（a は 0〜1）
  if (!(r > 0.5) || !(a > 0)) return; let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r), s = col.map((v) => Math.round(v)).join(',');
  g.addColorStop(0, 'rgba(' + s + ',' + clampv(a, 0, 1).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + s + ',0)'); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();   // save / restore：p5 の塗りの設定をこわさない
}
function moodCol(v) { return v >= 0 ? mixCol([222, 210, 226], AMBERC, v) : mixCol([222, 210, 226], SKYC, -v); }   // −1（空色）〜 +1（こはく色）。色の意味は、この教材の決めごと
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { note(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', 30, height - 14, autoOn ? AMBERC : DIMC, 13); }
function frameDt() { return Math.min(0.05, deltaTime / 1000); }                    // 1 コマの時間 [秒]
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...CREAM); textSize(13);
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
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...CREAM); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
