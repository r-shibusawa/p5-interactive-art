// ============================================
// 11 1 人で何台見られる？ ─ ロボットは、しばらく（NT 秒）放っておけるが、そのあと人の世話（IT 秒）がいる。世話を待つあいだは止まっている。
// よく使われる目安は「1 + NT / IT 台まで」。みんなが順番よく呼んでくれれば、そこまでは待ちが出ない。でも、呼ぶ時刻はばらつく。
// 重なると列ができて、目安の台数でも、いくつかは止まって待っている。NT と IT が指数分布のときの平均は、式で計算できる（待ち行列の「機械の修理」の形）。
// 時間の数字は、この教材で決めた模型。1 回に世話できるのは 1 台、来た順。
// ← → 台数　↑↓ 放っておける時間　Z X 世話の時間　V ばらつき　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const MAX11 = 14;
let many11 = 5, away11 = 24, care11 = 6, loose11 = true, shop11 = null, clock11 = 0, turn11 = 0, hand11 = { x: 0, y: 0 };

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { many11 = 5; away11 = 24; care11 = 6; loose11 = true; clock11 = 0; turn11 = 0; fresh11(); }
function fresh11() { seedRng(111); shop11 = open11(many11, away11, care11, loose11); pass11(shop11, 3000); }   // 先に 3000 秒ぶん進めておく

// ---- 工房：出来事から出来事へ、時間をとばして進める
function draw11(m, loose) { return loose ? -m * Math.log(1 - rnd()) : m; }   // 指数分布か、いつも同じ
function open11(n, nt, it, loose) { return { n, nt, it, loose, t: 0, st: rangeN(n).map(() => 0), end: rangeN(n).map((i) => (loose ? draw11(nt, true) : (nt * (i + 1)) / n + (it * i) / n)), line: [], sum: 0, wait: 0, nts: 0, its: 0, cares: 0, len: rangeN(n).map(() => nt) }; }   // st：0 = 働く、1 = 待つ、2 = 世話中
function pass11(s, T) {                  // 時刻 T まで進める
  while (s.t < T - 1e-12) { let e = T, who = -1; for (let i = 0; i < s.n; i++) if (s.st[i] !== 1 && s.end[i] < e) { e = s.end[i]; who = i; } let d = e - s.t; for (let i = 0; i < s.n; i++) { if (s.st[i] === 0) s.sum += d; if (s.st[i] === 1) s.wait += d; if (s.st[i] === 2) s.its += d; } s.t = e;
    if (who >= 0) { if (s.st[who] === 0) { s.st[who] = 1; s.line.push(who); } else { s.st[who] = 0; s.cares++; s.len[who] = Math.max(0.5, draw11(s.nt, s.loose)); s.end[who] = e + s.len[who]; } } if (s.line.length && !s.st.includes(2)) { let k = s.line.shift(); s.st[k] = 2; s.end[k] = e + draw11(s.it, s.loose); } }
}
function fan11(nt, it) { return 1 + nt / it; }                               // 目安の台数
function best11x(n, nt, it) { return Math.min((n * nt) / (nt + it), nt / it); }   // 待ちがなければ動ける台数と、世話の手がいっぱいのときの上限
function busy11(n, nt, it) { let r = it / nt, a = 1, s = 1; for (let k = 1; k <= n; k++) { a *= (n - k + 1) * r; s += a; } return ((1 - 1 / s) * nt) / it; }   // 指数分布のときの、動いている台数の平均

function draw() {
  let dt = frameSec(); clock11 += dt; if (autoOn) { let k = Math.floor(clock11 / 9) % 4; if (k !== turn11) { turn11 = k; many11 = [5, 9, 3, 5][k]; loose11 = k !== 3; fresh11(); } } pass11(shop11, shop11.t + dt * 8);
  let h = height - 130, b = [30, 82, width * 0.62, h]; woodBg(); hudTitle('1 人で何台見られる？', '← → 台数　↑↓ 放っておける時間　Z X 世話の時間　V ばらつき　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene11(b, dt)); side11(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('時間の数字は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function scene11(b, dt) {
  let [x, y, w, h] = b, s = shop11, cx = x + w / 2, cy = y + h * 0.5, spot = (i) => { let a = -Math.PI / 2 + ((i + 0.5) / s.n) * 2 * Math.PI; return [cx + Math.cos(a) * w * 0.375, cy + Math.sin(a) * h * 0.34, a]; }; noStroke(); fill(236, 220, 192); rect(...b); fill(226, 206, 172); ellipse(cx, cy, w * 0.5, h * 0.42); stroke(210, 188, 152); strokeWeight(1); for (let i = 1; i < 12; i++) line(x, y + (i * h) / 12, x + w, y + (i * h) / 12);
  let sz = Math.min(58, 420 / Math.sqrt(s.n + 6) / 2.3), at = s.st.indexOf(2), goal = at >= 0 ? spot(at) : null, gx = goal ? cx + (goal[0] - cx) * 0.7 : cx, gy = goal ? cy + (goal[1] - cy) * 0.66 : cy, u = Math.min(1, dt * 6); if (!hand11.x || !inBox(hand11.x, hand11.y, b)) hand11 = { x: cx, y: cy, th: 0 }; hand11.x += (gx - hand11.x) * u; hand11.y += (gy - hand11.y) * u; if (goal) hand11.th = Math.atan2(goal[1] - hand11.y, goal[0] - hand11.x);
  s.line.forEach((i, k) => { let p = spot(i); dashLine(p[0], p[1], hand11.x, hand11.y, OUDO, 2.5); }); rangeN(s.n).forEach((i) => { let [X, Y, a] = spot(i), st = s.st[i], dx = Math.cos(a), dy = Math.sin(a); plank(X - sz * 0.75 + dx * sz * 0.6, Y - sz * 0.45 + dy * sz * 0.75, sz * 1.5, sz * 0.9, BUNA); if (st === 0) { noStroke(); fill(180, 140, 96); for (let k = 0; k < 4; k++) { let q = clock11 * 3 + k * 1.6 + i; ellipse(X + dx * sz * 0.8 + Math.cos(q * 2.3) * sz * 0.4, Y + dy * sz * 0.8 + Math.sin(q * 1.7) * sz * 0.25, 4, 3); } } robotTop(X + (st === 0 ? 3 * Math.sin(clock11 * 9 + i) : 0), Y, a, sz, st === 0 ? 1 : 0);
    let left = st === 0 ? clampv((s.end[i] - s.t) / s.len[i], 0, 1) : 0; noFill(); strokeWeight(5); stroke(...LINEC); ellipse(X, Y, sz * 1.5, sz * 1.5); if (st === 0 && left > 0.01) { stroke(...TETSU); arc(X, Y, sz * 1.5, sz * 1.5, -Math.PI / 2, -Math.PI / 2 + left * 2 * Math.PI); } else if (st === 2) { stroke(...AKA); ellipse(X, Y, sz * 1.5, sz * 1.5); } else if (st === 1) { stroke(...OUDO); ellipse(X, Y, sz * 1.5, sz * 1.5); sayTag('待っている', X, Y - sz * 0.68, OUDOD); } });
  personTop(hand11.x, hand11.y, hand11.th || 0, 52); let c = [0, 1, 2].map((k) => s.st.filter((q) => q === k).length); say('働いている ' + c[0] + '　待っている ' + c[1] + '　世話中 ' + c[2], cx, y + 26, INK, 15, CENTER); say('輪 = 放っておける残り時間', x + 16, y + h - 16, INK, 13); say(loose11 ? 'ばらつきあり（V）' : 'いつも同じ時間（V）', x + w - 16, y + h - 16, loose11 ? AKAD : TETSUD, 13, RIGHT);
}
function side11(x, y, w, h) {
  let s = shop11, F = fan11(away11, care11), act = s.t > 0 ? s.sum / s.t : 0; sheet(x, y, w, h, '働いているロボットの数（平均）'); let g = { x: x + 40, y: y + 56, w: w - 58, h: h * 0.33, x0: 1, x1: MAX11, y0: 0, y1: 4 * Math.ceil((away11 / care11 + 0.5) / 4) }, ns = rangeN(MAX11).map((i) => i + 1); plotAxes(g, '台数 N', '働いている台数', [1, 3, 5, 7, 9, 11, 13], rangeN(5).map((i) => (g.y1 * i) / 4));
  let fine = rangeN(131).map((i) => 1 + i / 10); drawCurve(g, fine.map((n) => best11x(n, away11, care11)), LINEC.map((v) => v - 50), 2.5, fine); drawCurve(g, ns.map((n) => busy11(n, away11, care11)), TETSU, 4, ns); if (F <= MAX11) { dashLine(gX(g, F), g.y, gX(g, F), g.y + g.h, OUDO, 2.5); say('目安 ' + fmtN(F, 1) + ' 台', gX(g, F) + 6, g.y + g.h - 10, OUDOD, 13); } noStroke(); fill(...AKA); ellipse(gX(g, many11), gY(g, act), 13, 13);
  legend(x + 18, g.y + g.h + 50, [[LINEC.map((v) => v - 50), '待ちがない場合（上限）'], [TETSU, 'ばらつくときの平均（式）'], [AKA, '今の工房（くじなので少しずれる）']]); let yy = g.y + g.h + 122; say('1 台あたり、待って止まっている割合', x + 16, yy, INK, 13); say(fmtN(s.t ? (s.wait / s.t / s.n) * 100 : 0, 0) + ' %', x + w - 16, yy, OUDOD, 15, RIGHT); yy += 26; say('人の手がふさがっている割合', x + 16, yy, INK, 13); say(fmtN(s.t ? (s.its / s.t) * 100 : 0, 0) + ' %', x + w - 16, yy, AKAD, 15, RIGHT);
  yy += 42; let k3 = (w - 60) / 2; drawKnob('many', x + 20, yy, w - 40, many11, 1, MAX11, '台数 N', many11 + ' 台'); drawKnob('away', x + 20, yy + 48, k3, away11, 4, 60, '放っておける NT', away11 + ' 秒'); drawKnob('care', x + 40 + k3, yy + 48, k3, care11, 2, 20, '世話 IT', care11 + ' 秒');
}
function mousePressed() { if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (!knobHeld) return false; let v = Math.round(knobValue(knobHeld)); if (knobHeld === 'many' && v !== many11) { many11 = v; fresh11(); } if (knobHeld === 'away' && v !== away11) { away11 = v; fresh11(); } if (knobHeld === 'care' && v !== care11) { care11 = v; fresh11(); } return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('one-human-many', restart11)) return false; if (key === RIGHT_ARROW) many11 = Math.min(MAX11, many11 + 1); else if (key === LEFT_ARROW) many11 = Math.max(1, many11 - 1); else if (key === UP_ARROW) away11 = Math.min(60, away11 + 4); else if (key === DOWN_ARROW) away11 = Math.max(4, away11 - 4); else if (key === 'x' || key === 'X') care11 = Math.min(20, care11 + 1); else if (key === 'z' || key === 'Z') care11 = Math.max(2, care11 - 1); else if (key === 'v' || key === 'V') loose11 = !loose11; else return false; fresh11(); autoOn = false; return false;
}

// やってみよう
// 1. 目安の台数で、V を押してばらつきを消そう。待ちはどうなる？
// 2. 台数を 2 倍にしても、働く台数がふえないのはなぜ？ 人の手がふさがっている割合を見よう
// 3. 世話の時間を半分にするのと、放っておける時間を 2 倍にするのと、どちらが効く？
// 4. 人の手が 100 % ふさがった職場で、1 日働けるだろうか？ 何 % くらいがよいと思う？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let P = [[24, 6], [30, 10], [12, 12], [50, 4]], run = (n, nt, it, l, T) => { let s = open11(n, nt, it, l); pass11(s, T); return s; }; rngPush(11);
  check('ばらつかず、順番よく呼ぶなら、目安の台数まで待ちは 0', P.every(([a, c]) => { let n = Math.min(12, Math.floor(fan11(a, c) + 1e-9)), s = run(n, a, c, false, 4000); return s.wait < 1e-6 && Math.abs(s.sum / s.t - (n * a) / (a + c)) < 0.12; })); check('ちょうど目安の台数で、2 つの上限が出会う', P.every(([a, c]) => near((fan11(a, c) * a) / (a + c), a / c, 1e-9)));
  check('ばらつくときのくじは、式の平均と合う', P.every(([a, c]) => [2, 5, 9].every((n) => { let s = run(n, a, c, true, 60000); return Math.abs(s.sum / s.t - busy11(n, a, c)) < 0.05 * n * 0.6 + 0.06; }))); check('式の平均は、いつも待ちがない場合の上限以下', P.every(([a, c]) => rangeN(MAX11).every((i) => busy11(i + 1, a, c) <= best11x(i + 1, a, c) + 1e-9))); check('台数をふやすと、働く台数はふえるが、1 台あたりはへる', P.every(([a, c]) => rangeN(12).every((i) => busy11(i + 2, a, c) >= busy11(i + 1, a, c) - 1e-9 && busy11(i + 2, a, c) / (i + 2) <= busy11(i + 1, a, c) / (i + 1) + 1e-9)));
  let s = run(7, 24, 6, true, 500); check('働く・待つ・世話の時間を足すと、台数 × 時間', near(s.sum + s.wait + s.its, 7 * s.t, 1e-6)); check('目安の台数でも、ばらつくと待ちが出る', busy11(5, 24, 6) < 0.85 * best11x(5, 24, 6)); rngPop(); reportSelfTest();
}

// ==================================================
// ここから下は「画面の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function rangeN(n) { return Array.from({ length: n }, (_, i) => i); }            // 0, 1, …, n − 1
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function frameSec() { return Math.min(deltaTime || 16, 100) / 1000; }            // 前のコマからの秒（長くても 0.1 秒）
let bgWood = null;
function woodBg() {                      // 作業台：ブナの板を横に並べる（大きさが変わったときだけ描き直す）
  if (!bgWood || bgWood.width !== width || bgWood.height !== height) {
    if (bgWood) bgWood.remove(); bgWood = createGraphics(width, height); let c = bgWood.drawingContext, q = 7; const nx = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < height; y += 92) { c.fillStyle = css(mixCol([238, 222, 196], [230, 210, 180], nx())); c.fillRect(0, y, width, 92); c.strokeStyle = 'rgba(176,136,92,0.13)'; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { let h = y + 6 + nx() * 80, a = 2 + nx() * 5, p = nx() * 7; c.beginPath(); for (let x = 0; x <= width; x += 24) c.lineTo(x, h + a * Math.sin(x / 170 + p)); c.stroke(); } c.fillStyle = 'rgba(120,86,50,0.22)'; c.fillRect(0, y + 90.5, width, 1.5); }
  }
  image(bgWood, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（木のだぼ 2 本 = 人とロボット）と、操作の説明
  noStroke(); fill(...AKA); rect(28, 20, 10, 25, 4); fill(...TETSU); rect(40, 20, 10, 25, 4); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(90, 60, 30, 50); rect(x + 3, y + 4, w, h, 7); fill(...CHALK); rect(x, y, w, h, 7);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
  stroke(...LINEC); strokeWeight(1); fill(247, 242, 230); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...CHALK); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...TETSU); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : TETSU)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 上から見る床：v = { x, y, k }。(x, y) = 床の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 床（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function personTop(x, y, th, s, col) {   // 人を上から：肩（エプロンの赤）と頭。明るい三角が前。s = 肩はば（画素）
  push(); translate(x, y); rotate(th); noStroke(); fill(90, 60, 30, 40); ellipse(4, 5, s * 0.62, s * 1.06); fill(...(col || AKA)); ellipse(0, 0, s * 0.56, s); fill(86, 62, 50); ellipse(0, 0, s * 0.46, s * 0.44); fill(255, 238, 212); triangle(s * 0.42, 0, s * 0.2, -s * 0.12, s * 0.2, s * 0.12); pop();
}
function robotTop(x, y, th, s, lit) {    // ロボットを上から：四角い台と、前の灯り
  push(); translate(x, y); rotate(th); noStroke(); fill(90, 60, 30, 40); rect(-s * 0.42, -s * 0.42, s, s, s * 0.16); fill(...TETSUD); rect(-s * 0.5, -s * 0.5, s, s, s * 0.16); fill(...TETSU); rect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8, s * 0.12); fill(...TETSUL); ellipse(0, 0, s * 0.42, s * 0.42); fill(...(lit === 0 ? [120, 130, 140] : OUDO)); rect(s * 0.28, -s * 0.2, s * 0.12, s * 0.4, 3); pop();
}
// ---- 絵の道具：人・ロボット・板・矢印
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function wallBg(b, floorY) {             // 工房の壁と床。b = 窓、floorY = 床の高さ
  noStroke(); fill(246, 238, 222); rect(b[0], b[1], b[2], b[3]); stroke(228, 214, 190); strokeWeight(1); for (let x = b[0] + 46; x < b[0] + b[2]; x += 46) line(x, b[1], x, floorY); noStroke(); fill(...BUNA); rect(b[0], floorY, b[2], b[1] + b[3] - floorY); fill(...BUNAD, 120); rect(b[0], floorY, b[2], 3);
}
function elbowOf(x0, y0, x1, y1, a, bend) {   // 同じ長さ a の 2 本の腕で (x0, y0) と (x1, y1) をつなぐ、ひじの位置（bend = 曲がる向き ±1）
  let dx = x1 - x0, dy = y1 - y0, d = Math.max(1e-6, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, a * a - (d * d) / 4)); return [(x0 + x1) / 2 - (dy / d) * h * bend, (y0 + y1) / 2 + (dx / d) * h * bend];
}
function limb(x0, y0, x1, y1, a, bend, sw, col) { let e = elbowOf(x0, y0, x1, y1, a, bend); noFill(); stroke(...col); strokeWeight(sw); strokeJoin(ROUND); strokeCap(ROUND); beginShape(); vertex(x0, y0); vertex(e[0], e[1]); vertex(x1, y1); endShape(); return e; }
function personSide(x, y, s, hx, hy, dir, lean) {   // 人を横から。(x, y) = 足もと、s = 背の高さ、(hx, hy) = 手、dir = 向き ±1、lean = 前かがみ（ラジアン）
  lean = (lean || 0) * dir; let px = x, py = y - s * 0.47, sx = px + Math.sin(lean) * s * 0.33, sy = py - Math.cos(lean) * s * 0.33, qx = px + Math.sin(lean) * s * 0.46, qy = py - Math.cos(lean) * s * 0.46;
  stroke(92, 78, 72); strokeWeight(s * 0.075); strokeCap(ROUND); line(px, py, x - s * 0.06, y - 4); line(px, py, x + s * 0.06, y - 4); stroke(...AKA); strokeWeight(s * 0.15); line(px, py, sx, sy); noStroke(); fill(236, 196, 160); ellipse(qx, qy, s * 0.14, s * 0.15); fill(86, 62, 50); arc(qx, qy - s * 0.015, s * 0.155, s * 0.15, Math.PI, 2 * Math.PI);
  limb(sx, sy, hx, hy, Math.max(s * 0.2, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.055, AKAD); noStroke(); fill(236, 196, 160); ellipse(hx, hy, s * 0.065, s * 0.065);
}
function robotSide(x, y, s, hx, hy, dir, lit) {     // ロボットを横から：台・柱・2 本の腕・灯り。(x, y) = 床の上のまん中、dir = 腕の曲がる向き
  noStroke(); fill(...TETSUD); rect(x - s * 0.17, y - s * 0.12, s * 0.34, s * 0.12, s * 0.03); fill(...TETSU); rect(x - s * 0.075, y - s * 0.62, s * 0.15, s * 0.52, s * 0.03); let sx = x, sy = y - s * 0.6, e = limb(sx, sy, hx, hy, Math.max(s * 0.34, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.07, TETSU);
  noStroke(); fill(...TETSUD); rect(x - s * 0.11, y - s * 0.76, s * 0.22, s * 0.17, s * 0.04); fill(...(lit === 0 ? [150, 160, 168] : OUDO)); ellipse(x + (hx > x ? 1 : -1) * s * 0.04, y - s * 0.675, s * 0.07, s * 0.07); fill(...TETSUL); for (let q of [[sx, sy], e]) ellipse(q[0], q[1], s * 0.05, s * 0.05); fill(...TETSUD); rect(hx - s * 0.045, hy - s * 0.03, s * 0.09, s * 0.06, 3);
}
function plank(x, y, w, h, col) {        // 1 枚の木の板（木目つき）
  noStroke(); fill(90, 60, 30, 40); rect(x + 2, y + 3, w, h, 3); fill(...(col || BUNA)); rect(x, y, w, h, 3); let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = 'rgba(140,98,56,0.32)'; c.lineWidth = 1; let v = w < h, L = v ? h : w, D = v ? w : h, n = Math.max(1, Math.round(D / 9)); for (let i = 0; i < n; i++) { let q = ((i + 0.5) / n) * D; c.beginPath(); for (let u = 0; u <= L; u += 10) { let a = q + 1.6 * Math.sin(u / 28 + i * 1.7); if (v) c.lineTo(x + a, y + u); else c.lineTo(x + u, y + a); } c.stroke(); } c.restore();
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || CHALK)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKAD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
