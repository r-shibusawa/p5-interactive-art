// ============================================
// 04 同じ出来事、違う気持ち ─ 2 匹の灯りの生きものに同じことが起きる。気持ちを決めるのは、出来事そのものではなく「3 つの問い」への答え。
//   ① のぞみ：かなう？ じゃま？　② 責任：自分？ ほかのだれか？ だれでもない？　③ 見こみ：もう起きた？ これから？
// ← → 出来事　1 A ののぞみをかえる　2 B ののぞみをかえる　T 規則の表の並び　A 自動　R 最初から　S 画像を保存
// （オートニー、クロア、コリンズの OCC モデル（1988）の考え方を、とても簡単にした、この教材の規則）
// ============================================

const WISH4 = [                          // ★ のぞみ [ことば, [庭がぬれる, にぎやかになる] への向き]
  ['雨がほしい', [1, 0]], ['晴れがほしい', [-1, 0]], ['にぎやかがいい', [0, 1]], ['しずかがいい', [0, -1]],
];
const EVENT4 = [                         // ★ 出来事 [ことば, 効き目, だれがした（A・B・x ほかのだれか・− だれでもない）, これからの見こみ（0 なら、もう起きた）]
  ['雨がふってきた', [1, 0], '-', 0], ['あしたは雨になりそう', [1, 0], '-', 0.7], ['A が大きな声で歌った', [0, 1], 'A', 0], ['B が庭に水をまいた', [0.8, 0], 'B', 0],
  ['旅の灯りが太鼓を鳴らした', [0, 1], 'x', 0], ['もうすぐお祭りがはじまる', [0, 0.9], '-', 0.9], ['雲がきえて晴れた', [-1, 0], '-', 0], ['A がお祭りの灯りを消した', [0, -1], 'A', 0],
];
const RULE4 = [                          // ★ 規則 [のぞみ（+ かなう、− じゃま、0 関係なし）, 責任（self・other・none・* どれでも）, 時（past・future・*）, 気持ち, [快・不快, 覚醒]]
  ['+', 'none', 'past', 'うれしい', [0.8, 0.3]], ['+', 'self', 'past', 'ほこらしい', [0.8, 0.5]], ['+', 'other', 'past', 'ありがたい', [0.7, 0]], ['+', '*', 'future', '楽しみ', [0.6, 0.7]],
  ['-', 'none', 'past', 'かなしい', [-0.7, -0.5]], ['-', 'self', 'past', 'くやむ', [-0.6, 0]], ['-', 'other', 'past', '腹が立つ', [-0.8, 0.8]], ['-', '*', 'future', '心配', [-0.5, 0.6]],
  ['0', '*', '*', '気にならない', [0, -0.2]],
];
let ev4 = 0, wish4 = [0, 1], tm4 = 0, show4 = [[0, 0], [0, 0]], sort4 = false, drops4 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); seedRng(4); for (let i = 0; i < 90; i++) drops4.push([rnd(), rnd(), 0.6 + 0.8 * rnd()]); reset4(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset4() { ev4 = 0; wish4 = [0, 1]; tm4 = 0; sort4 = false; }
function appraise4(who, w, e) {          // 3 つの問いに答える
  let d = w[1][0] * e[1][0] + w[1][1] * e[1][1];   // のぞみの向き × 効き目
  return { d, want: d > 1e-9 ? '+' : d < -1e-9 ? '-' : '0', resp: e[2] === '-' ? 'none' : e[2] === who ? 'self' : 'other', time: e[3] > 0 ? 'future' : 'past', power: Math.abs(d) * (e[3] > 0 ? e[3] : 1) };   // 強さ = のぞみへの効き目 × 見こみ
}
function rulesFor4(q) { let o = []; RULE4.forEach((r, i) => { if (r[0] === q.want && (r[1] === '*' || r[1] === q.resp) && (r[2] === '*' || r[2] === q.time)) o.push(i); }); return o; }

function draw() {
  duskBg(); let dt = frameDt(), t = millis() / 1000;
  if (autoOn) { tm4 += dt; if (tm4 > 4.5) { tm4 = 0; ev4 = (ev4 + 1) % EVENT4.length; if (ev4 === 0) wish4 = [(wish4[0] + 2) % 4, (wish4[1] + 2) % 4]; } }
  let e = EVENT4[ev4], top = 100, sh = height * 0.36, gy = top + sh;
  hudTitle('同じ出来事、違う気持ち：3 つの問いが気持ちを決める', '← → 出来事　1 A ののぞみ　2 B ののぞみ　T 表の並び　A 自動　R 最初から　S 保存');
  // ---- 庭
  drawingContext.save(); drawingContext.beginPath(); drawingContext.roundRect(40, top, width - 80, sh, 14); drawingContext.clip();
  let wet = e[1][0], loud = e[1][1], far = e[3] > 0, al = far ? 0.45 : 1; noStroke(); fill(...mixCol(NIGHT, wet < 0 ? [120, 80, 120] : DUSK, 0.5)); rect(40, top, width - 80, sh);
  if (wet < 0) glowAt(width / 2, top + 40, sh * 0.9, AMBERC, 0.8); if (loud < 0) for (let d of drops4) { fill(...CREAM, 160); circle(40 + d[0] * (width - 80), top + d[1] * sh * 0.7, d[2] * 2.4); }
  fill(38, 30, 60); ellipse(width / 2, gy + sh * 0.28, width * 1.1, sh * 0.8);
  if (wet > 0) { stroke(...SKYC, 170 * al); strokeWeight(2); for (let d of drops4) { let y = (d[1] + t * 0.7 * d[2]) % 1, x = 40 + d[0] * (width - 80); line(x, top + y * sh, x - 3, top + y * sh + 13); } }
  if (loud > 0) for (let i = 0; i < 14; i++) { let d = drops4[i], u = (d[1] + t * 0.18 * d[2]) % 1; fill(...[AMBERC, CORAL, LILAC][i % 3], 230 * al * (1 - u)); let x = width / 2 + (d[0] - 0.5) * width * 0.5, y = gy - 20 - u * sh * 0.8; ellipse(x, y, 13, 10); rect(x + 4, y - 24, 2.5, 24); }
  drawingContext.restore();
  noStroke(); fill(22, 16, 42, 200); textSize(24); let tw = textWidth(e[0]) + 60; rect(width / 2 - tw / 2, top + 16, tw, 44, 22); noteC(e[0], width / 2, top + 46, CREAM, 24); if (far) noteC('（まだ起きていない。見こみ ' + Math.round(100 * e[3]) + ' %）', width / 2, top + 82, DIMC, 14);
  let hit = []; ['A', 'B'].forEach((nm, i) => {
    let q = appraise4(nm, WISH4[wish4[i]], e), id = rulesFor4(q)[0], r = RULE4[id], x = i ? width * 0.78 : width * 0.22; hit.push(id);
    for (let k = 0; k < 2; k++) show4[i][k] += (r[4][k] * Math.max(0.35, q.power) - show4[i][k]) * Math.min(1, dt * 4);
    lampCritter(x, gy - 62, 92, show4[i][0], show4[i][1], t + i); note(nm, x + (i ? 58 : -74), gy - 60, CREAM, 24);
    noStroke(); fill(250, 244, 232); let bw = 178, bx = x + (i ? -70 - bw : 70), by = gy - 128; rect(bx, by, bw, 38, 19); noteC('「' + WISH4[wish4[i]][0] + '」', bx + bw / 2, by + 26, [60, 40, 80], 16);
    // ---- 3 つの問いの答え
    let cx = i ? width / 2 + 170 : 40, cw = width / 2 - 210, y0 = gy + 20, col = i ? SKYC : AMBERC; panelBox(cx, y0, cw, height - y0 - 44);
    note(nm + ' の答え', cx + 18, y0 + 28, col, 15);
    [['① のぞみは？', { '+': 'かなう', '-': 'じゃまされる', 0: '関係ない' }[q.want]], ['② だれがした？', { self: '自分', other: 'ほかのだれか', none: 'だれでもない' }[q.resp]], ['③ いつ？', { past: 'もう起きた', future: 'これから（見こみ ' + Math.round(100 * e[3]) + ' %）' }[q.time]]].forEach((s, k) => { note(s[0], cx + 18, y0 + 62 + k * 34, DIMC, 14); note(s[1], cx + 150, y0 + 62 + k * 34, CREAM, 17); });
    let yy = y0 + 180; stroke(...LINEC); strokeWeight(1); line(cx + 18, yy - 22, cx + cw - 18, yy - 22); note('↓ 規則', cx + 18, yy + 2, DIMC, 13); noteC(r[3], cx + cw / 2, yy + 34, moodCol(r[4][0]), 32);
    note('強さ', cx + 18, yy + 70, DIMC, 13); noStroke(); fill(...LINEC); rect(cx + 60, yy + 59, cw - 130, 12, 6); fill(...col); rect(cx + 60, yy + 59, Math.max(1, (cw - 130) * q.power), 12, 6); noteR(fmtN(q.power, 2), cx + cw - 18, yy + 70, CREAM, 14);
    note('強さ = のぞみへの効き目 × 見こみ', cx + 18, yy + 94, DIMC, 12);
  });
  // ---- まん中：規則の表
  let tx = width / 2 - 150, ty = gy + 20, idx = RULE4.map((_, i) => i); if (sort4) idx.sort((a, b) => RULE4[b][4][0] - RULE4[a][4][0]); noteC('規則はこの 9 つだけ', width / 2, ty + 18, CREAM, 15); let rh = Math.min(33, (height - ty - 90) / 9);
  idx.forEach((id, k) => {
    let r = RULE4[id], y = ty + 32 + k * rh, a = hit[0] === id, b = hit[1] === id; noStroke(); fill(...(a || b ? mixCol(PANEL, a ? AMBERC : SKYC, 0.35) : PANEL), 230); rect(tx, y, 300, rh - 4, 6);
    note({ '+': 'かなう', '-': 'じゃま', 0: '関係なし' }[r[0]] + (r[0] === '0' ? '（いつでも）' : '・' + { self: '自分', other: 'ほかの人', none: 'だれでもない', '*': 'だれでも' }[r[1]] + '・' + { past: '起きた', future: 'これから', '*': 'いつでも' }[r[2]]), tx + 10, y + rh * 0.6, a || b ? CREAM : DIMC, 12); noteR(r[3], tx + 262, y + rh * 0.62, moodCol(r[4][0]), 14); if (a) note('A', tx + 268, y + rh * 0.62, AMBERC, 14); if (b) note('B', tx + 283, y + rh * 0.62, SKYC, 14);
  });
  autoBadge(); drawSelfTest();
}
function mousePressed() { ev4 = (ev4 + 1) % EVENT4.length; autoOn = false; }
function keyPressed() {
  if (commonKey('appraisal', reset4)) return false;
  if (key === LEFT_ARROW) { ev4 = (ev4 + EVENT4.length - 1) % EVENT4.length; autoOn = false; }
  if (key === RIGHT_ARROW) { ev4 = (ev4 + 1) % EVENT4.length; autoOn = false; }
  if (key === '1') { wish4[0] = (wish4[0] + 1) % 4; autoOn = false; }
  if (key === '2') { wish4[1] = (wish4[1] + 1) % 4; autoOn = false; }
  if (key === 't' || key === 'T') sort4 = !sort4;
  return false;
}

// やってみよう
// 1. 出来事はそのままで、1 を押して A ののぞみだけをかえよう。気持ちはどう変わる？
// 2. 「A が大きな声で歌った」では、同じ「かなう」でも A と B でことばがちがう。どの問いの答えがちがう？
// 3. ★ EVENT4 に自分の出来事を足そう。効き目が 0.3 のように小さいと、強さはどうなる？
// 4. 「うらやましい」「ほっとする」を作るには、4 つ目の問いに何が必要だろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let n = 0, once = true;
  for (let want of ['+', '-', '0']) for (let resp of ['self', 'other', 'none']) for (let time of ['past', 'future']) { n++; if (rulesFor4({ want, resp, time }).length !== 1) once = false; }
  check('3 × 3 × 2 = 18 通りの答えに、規則がちょうど 1 つずつ当てはまる', n === 18 && once);
  let nm = (who, w, e) => RULE4[rulesFor4(appraise4(who, WISH4[w], EVENT4[e]))[0]][3];
  check('のぞみを反対にすると、うれしい ↔ かなしい が入れかわる', nm('A', 0, 0) === 'うれしい' && nm('A', 1, 0) === 'かなしい');
  check('まだ起きていないことなら、楽しみ ↔ 心配 が入れかわる', nm('A', 0, 1) === '楽しみ' && nm('A', 1, 1) === '心配');
  check('同じ出来事・同じのぞみでも、したのが自分かどうかでことばが変わる', nm('A', 3, 2) === 'くやむ' && nm('B', 3, 2) === '腹が立つ' && nm('A', 2, 2) === 'ほこらしい' && nm('B', 2, 2) === 'ありがたい');
  let flip = true, cnt = 0; for (let e of EVENT4) for (let w = 0; w < 4; w += 2) for (let who of ['A', 'B']) { let p = appraise4(who, WISH4[w], e), q = appraise4(who, WISH4[w + 1], e); if (p.want === '0') continue; cnt++; let a = RULE4[rulesFor4(p)[0]][4][0], b = RULE4[rulesFor4(q)[0]][4][0]; if (!(a * b < 0 && near(p.power, q.power, 1e-12))) flip = false; }
  check('どの出来事でも、反対ののぞみは快と不快を入れかえ、強さは変えない', flip && cnt === 16);
  check('のぞみと関係ない出来事は「気にならない」（強さ 0）', nm('A', 2, 0) === '気にならない' && appraise4('A', WISH4[2], EVENT4[0]).power === 0);
  check('まだ起きていないことの強さは、見こみに比例する', near(appraise4('A', WISH4[0], EVENT4[1]).power, 0.7, 1e-12) && near(appraise4('A', WISH4[2], EVENT4[5]).power, 0.81, 1e-12));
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
// ---- 灯りの生きもの（ちょうちんのような体。顔の表情ではなく、灯りの色・明るさ・体ののびで気分を表す：この教材の決めごと）
function lampCritter(x, y, s, v, a, t, col) {   // s 大きさ、v 快・不快（−1〜1）、a 覚醒（−1〜1）、t 時刻
  let k = 0.5 + 0.5 * clampv(a, -1, 1), hop = Math.abs(Math.sin(t * (1.5 + 2 * k))) * s * 0.16 * k, st = 1 + 0.12 * (k - 0.5) + 0.03 * Math.sin(t * (1.5 + 3 * k)), c = col || moodCol(clampv(v, -1, 1));
  let yy = y - hop; glowAt(x, yy, s * (1.1 + 0.7 * k), c, 0.25 + 0.35 * k);
  noStroke(); fill(16, 12, 34, 90); ellipse(x, y + s * 0.56, s * (0.8 - 0.2 * (hop / s)), s * 0.12);
  fill(...mixCol(c, [255, 255, 255], 0.15)); ellipse(x, yy, s * 0.86 / st, s * st);
  stroke(...mixCol(c, NIGHT, 0.35)); strokeWeight(Math.max(1, s * 0.012)); noFill();
  for (let i = -1; i <= 1; i++) ellipse(x, yy, (s * 0.86 / st) * Math.abs(i * 0.5 + 0.001), s * st * 0.98);
  noStroke(); fill(...mixCol(c, NIGHT, 0.6)); rect(x - s * 0.17, yy - s * st * 0.55, s * 0.34, s * 0.09, 3); rect(x - s * 0.15, yy + s * st * 0.46, s * 0.3, s * 0.08, 3);
  fill(40, 28, 56); circle(x - s * 0.14, yy - s * 0.02, s * 0.075); circle(x + s * 0.14, yy - s * 0.02, s * 0.075);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
