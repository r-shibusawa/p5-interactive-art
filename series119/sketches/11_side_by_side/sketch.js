// ============================================
// 11 ならんで歩く ─ 人の横を、おしゃべりするように歩く。相手の後を追うだけだと、いつも少しおくれる。相手の速さを足せば、横にそろう。
// 曲がり角では、外側は長く、内側は短く歩くので、必要な速さが変わる。せまい門では横に並べない。先を読んで、早めにうしろへ下がる。
// 通路にそった長さ s と、横のずれ n で考える。固定きざみ 1/60 秒（オイラー法）。戻す強さ K と、先読みの長さは、この教材で決めた数。
// 1 追いかけるだけ　2 相手の速さを足す　3 せまい所を先読み　← → 人の速さ　V 内側／外側　T 人が立ち止まる　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const PULL11 = 1.5, SIDE11 = 0.45, BACK11 = 1.15;   // ★ 戻す強さ K（1/秒）、通路のまん中からの横のずれ（m）、うしろに下がる長さ（m）
const HALLW11 = 13, HALLH11 = 6.6, BEND11 = 1.7, MAXV11 = 1.9;   // 角のまるい 1 周の通路（まん中の線）と、ロボットの最高の速さ
const GATES11 = [[5.2, 1.6], [22.6, 2.2]], HALF11 = 1.25, GATEW11 = 0.6;   // せまい門 [まん中の場所, 長さ]、通路の半分の幅、門の半分の幅（m）
const WAY11 = ['追いかけるだけ', '相手の速さを足す', 'せまい所を先読み'];
let way11 = 0, walk11 = 1.1, in11 = false, sc11 = null, clock11 = 0, left11 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { way11 = 0; walk11 = 1.1; in11 = false; clock11 = 0; fresh11(); }
function fresh11() { sc11 = start11(); left11 = 0; }

// ---- 通路：4 つのまっすぐと 4 つの角。長さ s → まん中の線の点・向き・曲がり
const SEG11 = [[HALLW11 - 2 * BEND11, 0], [(Math.PI / 2) * BEND11, 1], [HALLH11 - 2 * BEND11, 0], [(Math.PI / 2) * BEND11, 1], [HALLW11 - 2 * BEND11, 0], [(Math.PI / 2) * BEND11, 1], [HALLH11 - 2 * BEND11, 0], [(Math.PI / 2) * BEND11, 1]];
const LAP11 = SEG11.reduce((a, q) => a + q[0], 0);
function mid11(s) {
  s = ((s % LAP11) + LAP11) % LAP11; let x = BEND11, y = 0, th = 0; for (let [L, c] of SEG11) { let u = Math.min(s, L); if (c) { let t = u / BEND11, cx = x - BEND11 * Math.sin(th), cy = y + BEND11 * Math.cos(th); x = cx + BEND11 * Math.sin(th + t); y = cy - BEND11 * Math.cos(th + t); th += t; } else { x += u * Math.cos(th); y += u * Math.sin(th); } if (s <= L) return { x, y, th, bend: c ? 1 / BEND11 : 0 }; s -= L; } return { x, y, th, bend: 0 };
}
function wide11(s) { s = ((s % LAP11) + LAP11) % LAP11; let w = HALF11; for (let [c, L] of GATES11) w = Math.min(w, GATEW11 + (HALF11 - GATEW11) * clampv((Math.abs(s - c) - L / 2) / 0.8, 0, 1)); return w; }   // 半分の幅
function place11(s, n) { let m = mid11(s); return [m.x - n * Math.sin(m.th), m.y + n * Math.cos(m.th), m.th]; }   // n > 0 が内側
function tight11(s, a, b) { for (let d = a; d <= b; d += 0.2) if (wide11(s + d) < 1.0) return true; return false; }

// ---- 人とロボットの 1 きざみ
function start11() { return { sp: 8, np: 0, vp: 0, sr: 6.4, nr: 0, t: 0, halt: 0, close: 0, beside: 0, log: [], rel: [] }; }
function step11(q, dt, way, pace, side) {   // side = +1 ロボットが内側、−1 外側
  q.t += dt; q.halt = Math.max(0, q.halt - dt); let goal = q.halt > 0 ? 0 : pace * (1 + 0.18 * Math.sin(q.t * 0.7)); q.vp += clampv(goal - q.vp, -1.2 * dt, 1.2 * dt); let mp = mid11(q.sp), slot = tight11(q.sp, -0.6, 1.6); q.np += clampv((slot ? 0 : -SIDE11 * side) - q.np, -0.5 * dt, 0.5 * dt); let dsp = q.vp / (1 - q.np * mp.bend); q.sp += dsp * dt;
  let back = way === 2 && tight11(q.sp, -1.4, 2.4), es = q.sp - (back ? BACK11 : 0) - q.sr, m = mid11(q.sr), want = PULL11 * es + (way >= 1 ? dsp : 0), top = MAXV11 / (1 - q.nr * m.bend); q.sr += clampv(want, 0, top) * dt; q.ground = clampv(want, 0, top) * (1 - q.nr * m.bend);   // 通路にそった速さ → 床の上の速さ
  let gn = back ? 0 : SIDE11 * side; q.nr += clampv(3 * (gn - q.nr), -0.6, 0.6) * dt; let lim = wide11(q.sr) - 0.28; q.nr = clampv(q.nr, -lim, lim); let a = place11(q.sp, q.np), b = place11(q.sr, q.nr); q.gap = Math.hypot(a[0] - b[0], a[1] - b[1]); q.back = back; q.lag = q.sp - q.sr; if (q.gap < 0.55) q.close += dt; if (Math.abs(q.lag) < 0.25 && !back) q.beside += dt;
}
function trial11(way, sec, side) { let q = start11(); for (let i = 0; i < sec * 60; i++) step11(q, 1 / 60, way, 1.1, side); return q; }

function draw() {
  let dt = frameSec(), q = sc11; clock11 += dt; left11 = Math.min(left11 + dt, 0.1); while (left11 >= 1 / 60) { step11(q, 1 / 60, way11, walk11, in11 ? 1 : -1); left11 -= 1 / 60; if (Math.round(q.t * 60) % 6 === 0) { q.log.push([q.lag, q.ground, q.gap]); q.rel.push([q.nr - q.np, q.sr - q.sp]); if (q.log.length > 300) q.log.shift(); if (q.rel.length > 90) q.rel.shift(); } } if (autoOn && q.t > 27) { way11 = (way11 + 1) % 3; if (way11 === 0) in11 = !in11; fresh11(); }
  asaBg(); hudTitle('ならんで歩く', '1〜3 歩き方　← → 人の速さ　V 内側／外側　T 人が立ち止まる　A 自動　R はじめから　S 画像を保存'); drawChips(WAY11, way11, 30, 80); let w = width - 60, h1 = (height - 166) * 0.62, b = [30, 120, w, h1], k = Math.min(w / (HALLW11 + 3), h1 / (HALLH11 + 2.9)), v = { k, x: 30 + (w - HALLW11 * k) / 2, y: 120 + (h1 - HALLH11 * k) / 2 }; clipBox(...b, 10, () => street11(b, v));
  let y2 = 134 + h1, h2 = height - 44 - y2; rel11(30, y2, 236, h2); graph11(280, y2, w - 250 - 330, h2); sums11(width - 346, y2, 316, h2); say('人の歩き方も、戻す強さも、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function street11(b, v) {
  noStroke(); fill(198, 214, 194); rect(b[0], b[1], b[2], b[3]); for (let i = 0; i < 9; i++) treeTop(v, 2.6 + i * 1.0 + 0.3 * (i % 2), 2.7 + 1.3 * ((i * 0.6) % 1), 0.5); let N = 220, A = [], B = []; for (let i = 0; i <= N; i++) { let s = (i / N) * LAP11, w = wide11(s), p = place11(s, -w), q = place11(s, w); A.push([mX(v, p[0]), mY(v, p[1])]); B.push([mX(v, q[0]), mY(v, q[1])]); }
  let c = drawingContext; c.save(); c.beginPath(); A.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); B.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fillStyle = css([240, 240, 234]); c.fill('evenodd'); c.restore(); stroke(150, 160, 164); strokeWeight(4); polyline(A); polyline(B); for (let [g] of GATES11) { let p = place11(g, 0); say('せまい門', mX(v, p[0]), mY(v, p[1]) + (p[1] < 3 ? 1.02 : -0.86) * v.k, DIMC, 13, CENTER); }
  let q = sc11, m = place11(q.sp, q.np), r = place11(q.sr, q.nr), r2 = place11(q.sr + 0.2, q.nr); stroke(...(Math.abs(q.lag) < 0.25 && !q.back ? LEAF : UME), 170); strokeWeight(3); line(mX(v, m[0]), mY(v, m[1]), mX(v, r[0]), mY(v, r[1])); personTop(v, m[0], m[1], m[2], FUKU[1], q.vp > 0.05 ? q.sp * 5.5 : null); robotTop(v, r[0], r[1], Math.atan2(r2[1] - r[1], r2[0] - r[0])); sayTag(q.gap < 0.55 ? '近すぎる' : q.back ? 'せまいので、うしろへ' : Math.abs(q.lag) < 0.25 ? 'ならんでいる' : 'おくれている', mX(v, r[0]), mY(v, r[1]) - 0.36 * v.k, q.gap < 0.55 ? BADC : q.back ? SORAD : Math.abs(q.lag) < 0.25 ? OKC : ORND);
}
function rel11(x, y, w, h) {
  sheet(x, y, w, h, '人から見たロボット'); let k = (h - 60) / 2.6, cx = x + w / 2, cy = y + 46 + 0.75 * k; stroke(...LINEC); strokeWeight(1); line(x + 14, cy, x + w - 14, cy); line(cx, y + 36, cx, y + h - 12); let v = { x: cx, y: cy, k }; stroke(...ORNG, 90); strokeWeight(3); let R = sc11.rel; polyline(R.map((p) => [cx - p[0] * k, cy - p[1] * k])); personTop(v, 0, 0, -Math.PI / 2, FUKU[1]); if (R.length) { let p = R[R.length - 1]; robotTop(v, -p[0], clampv(-p[1], -0.7, 1.7), -Math.PI / 2); } say('前', cx + 6, y + 46, DIMC, 13);
}
function graph11(x, y, w, h) {
  sheet(x, y, w, h, 'おくれと、ロボットの床の上の速さ'); let g = { x: x + 44, y: y + 54, w: w - 62, h: h - 104, x0: 0, x1: 30, y0: -0.5, y1: 2 }; plotAxes(g, '時間（秒。左が 30 秒前）', '', [], [0, 1, 2]); let L = sc11.log, ts = L.map((_, i) => 30 - (L.length - 1 - i) * 0.1); drawCurve(g, L.map((q) => q[1]), SORA, 2, ts); drawCurve(g, L.map((q) => q[0]), ORNG, 3.5, ts); if (way11 === 0) dashLine(g.x, gY(g, walk11 / PULL11), g.x + g.w, gY(g, walk11 / PULL11), UMED, 1.5); say('だいだい = おくれ（m）　青 = 速さ（m/秒）' + (way11 === 0 ? '　点線 = 速さ ÷ K' : ''), x + 16, y + 45, DIMC, 12);
}
let memo11 = {};
function sums11(x, y, w, h) {
  sheet(x, y, w, h, '1 周ほど（35 秒）歩くと'); let id = in11 ? 1 : -1; if (!memo11[id]) memo11[id] = [0, 1, 2].map((k) => trial11(k, 35, id)); ['', '横にいた', '近すぎた'].forEach((s, i) => say(s, x + 16 + [0, 150, 226][i], y + 48, DIMC, 12)); memo11[id].forEach((q, i) => { let Y = y + 74 + i * 25; say(WAY11[i], x + 16, Y, i === way11 ? ORND : INK, 13); say(Math.round((q.beside / 35) * 100) + ' %', x + 166, Y, INK, 14); say(fmtN(q.close, 1) + ' 秒', x + 242, Y, q.close > 0.1 ? BADC : INK, 14); }); say('ロボットは' + (in11 ? '内側' : '外側') + '（V）　人の速さ ' + fmtN(walk11, 1) + ' m/秒', x + 16, y + 154, INK, 13); if (h > 190) sayBox('角の外側は、内側より速く動かないと、ならべない。', x + 16, y + 162, w - 32, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way11 = c; autoOn = false; fresh11(); } return false; }
function keyPressed() {
  if (commonKey('side-by-side', restart11)) return false; if (key >= '1' && key <= '3') { way11 = +key - 1; fresh11(); } else if (key === RIGHT_ARROW) walk11 = Math.min(1.5, walk11 + 0.1); else if (key === LEFT_ARROW) walk11 = Math.max(0.4, walk11 - 0.1); else if (key === 'v' || key === 'V') { in11 = !in11; fresh11(); } else if (key === 't' || key === 'T') sc11.halt = 2.5; else return false; autoOn = false; return false;
}

// やってみよう
// 1. 1 のおくれは、人の速さを変えるとどう変わる？ 点線（速さ ÷ K）と合う？
// 2. V で内側と外側を入れかえ、角での青い線をくらべよう
// 3. 2 で門に入ると何が起きる？ 3 では、門の何 m 手前から下がる？
// 4. T で立ち止まると、3 はどうする？ 人とならぶとき、あなたは何を見ている？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let e = mid11(LAP11 - 1e-9), o = mid11(0); check('通路は 1 周してつながり、s は床の上の長さ', near(e.x, o.x, 1e-6) && near(e.y, o.y, 1e-6) && rangeN(200).every((i) => { let a = mid11(i * 0.17), b = mid11(i * 0.17 + 1e-4); return near(Math.hypot(a.x - b.x, a.y - b.y), 1e-4, 1e-8); }));
  let lag = (way, v) => { let es = 1.5; for (let i = 0; i < 60 * 12; i++) es += (v - (PULL11 * es + (way ? v : 0))) / 60; return es; }; check('まっすぐな道で：追うだけなら、おくれ = 速さ ÷ K が残る。速さを足せば 0 になる', [0.6, 1.1].every((v) => near(lag(0, v), v / PULL11, 1e-6) && near(lag(1, v), 0, 1e-6)));
  let es = 1, dt = 1 / 60; for (let i = 0; i < 60; i++) es += -PULL11 * es * dt; check('ずれは、およそ exp(−K × 時間) で小さくなる', Math.abs(es - Math.exp(-PULL11)) < 0.01); let P = (n) => { let c = SEG11[0][0] + 1, a = place11(c, n), b = place11(c + 1e-4, n); return Math.hypot(a[0] - b[0], a[1] - b[1]) / 1e-4; }; check('角の速さの倍率は 1 − n ÷ 半径（外側は速く、内側はおそく）', near(P(-SIDE11), 1 + SIDE11 / BEND11, 1e-4) && near(P(SIDE11), 1 - SIDE11 / BEND11, 1e-4));
  let ok = true, R = []; for (let side of [1, -1]) for (let w of [0, 1, 2]) { let q = start11(); for (let i = 0; i < 60 * 35; i++) { if (i === 700) q.halt = 2; step11(q, 1 / 60, w, 1.1, side); if (Math.abs(q.nr) > wide11(q.sr) - 0.28 + 1e-9 || Math.abs(q.np) > wide11(q.sp) - 0.2) ok = false; } R.push(q); } check('壁の中には入らない（どの歩き方でも）', ok); check('先読みなら、近すぎる時間は 0。先読みなしでは、門で近すぎる', [2, 5].every((i) => R[i].close === 0) && [1, 4].every((i) => R[i].close > 0.3)); check('横にいた時間は、追うだけより、速さを足したほうが長い', R[1].beside > 3 * R[0].beside + 1 && R[4].beside > 3 * R[3].beside + 1); reportSelfTest();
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
function angDiff(a, b) { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d <= -Math.PI) d += 2 * Math.PI; return d; }   // 向きの差（−π〜π）
function asaBg() {                       // 朝の広場：左上から空の色がうすくかかる
  background(...CONC); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.5, height * 0.8); g.addColorStop(0, css(SKYW, 1)); g.addColorStop(1, css(SKYW, 0)); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出し（駅の案内板のように）と、操作の説明
  noStroke(); fill(...ORNG); ellipse(38, 32, 18, 18); fill(...PANEL); ellipse(38, 32, 8, 8); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 56, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(60, 80, 100, 34); rect(x + 3, y + 4, w, h, 10); fill(...PANEL); rect(x, y, w, h, 10);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
  stroke(...LINEC); strokeWeight(1); fill(244, 246, 244); rect(g.x, g.y, g.w, g.h, 6);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...SORA); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ORNG : SORA)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 広場を上から見る：v = { x, y, k }。(x, y) = 広場の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 広場（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function floorTiles(b, v, col) {         // 1 m ごとの敷石
  noStroke(); fill(...(col || [238, 238, 232])); rect(b[0], b[1], b[2], b[3]); let c = drawingContext; c.save(); c.strokeStyle = 'rgba(120,130,135,0.16)'; c.lineWidth = 1; c.beginPath();
  for (let i = Math.ceil(unX(v, b[0])); mX(v, i) < b[0] + b[2]; i++) { c.moveTo(mX(v, i), b[1]); c.lineTo(mX(v, i), b[1] + b[3]); }
  for (let j = Math.ceil(unY(v, b[1])); mY(v, j) < b[1] + b[3]; j++) { c.moveTo(b[0], mY(v, j)); c.lineTo(b[0] + b[2], mY(v, j)); } c.stroke(); c.restore();
}
// ---- 絵の道具：人・ロボット・木（上から見た形）。th = 向き（ラジアン）
const FUKU = [[92, 126, 160], [150, 120, 160], [196, 150, 96], [108, 150, 134], [172, 108, 104], [120, 128, 140], [206, 180, 110], [88, 110, 118]];   // 服の色（色に意味はない）
function dropShade(v, x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = 'rgba(52,76,108,0.17)'; c.lineCap = 'round'; c.lineWidth = r * 1.7 * v.k; c.beginPath(); c.moveTo(mX(v, x), mY(v, y)); c.lineTo(mX(v, x) + r * 2.6 * v.k, mY(v, y) + r * 1.7 * v.k); c.stroke(); c.restore(); }   // 朝の長い影
function personTop(v, x, y, th, col, gait, sz) {   // 人：足・肩・頭。明るい三角が前
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.17 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke();
  if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(70, 76, 86); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || FUKU[0])); ellipse(0, 0, 0.27 * k, 0.5 * k); fill(74, 62, 58); ellipse(0.01 * k, 0, 0.23 * k, 0.22 * k); fill(255, 240, 214); triangle(0.2 * k, 0, 0.09 * k, -0.06 * k, 0.09 * k, 0.06 * k); pop();
}
function robotTop(v, x, y, th, lit, sz) { // ロボット：まるい体と、前の 2 つの灯り。lit = 灯りの明るさ 0〜1
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.24 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke(); fill(60, 66, 76); rect(-0.14 * k, -0.31 * k, 0.28 * k, 0.62 * k, 0.05 * k);
  fill(...ORNG); ellipse(0, 0, 0.56 * k, 0.56 * k); fill(255, 246, 232); ellipse(-0.03 * k, 0, 0.36 * k, 0.36 * k); fill(...INK); rect(0.06 * k, -0.15 * k, 0.12 * k, 0.3 * k, 0.05 * k); fill(...mixCol([120, 160, 170], [150, 240, 255], lit === undefined ? 1 : lit)); ellipse(0.12 * k, -0.075 * k, 0.07 * k, 0.07 * k); ellipse(0.12 * k, 0.075 * k, 0.07 * k, 0.07 * k); pop();
}
function treeTop(v, x, y, r) {            // 街路樹
  let k = v.k; dropShade(v, x, y, r * 0.6); noStroke(); for (let i = 0; i < 9; i++) { let a = i * 2.4 + x * 3, q = r * (0.25 + 0.5 * ((i * 0.37 + y) % 1)); fill(...mixCol(LEAF, i % 2 ? [150, 188, 110] : LEAFD, 0.35), 225); ellipse(mX(v, x + q * Math.cos(a)), mY(v, y + q * Math.sin(a)), r * 1.05 * k, r * 1.0 * k); }
}
function benchTop(v, x, y, w, h) { noStroke(); fill(52, 76, 108, 40); rect(mX(v, x) + 5, mY(v, y) + 4, w * v.k, h * v.k, 4); fill(188, 152, 108); rect(mX(v, x), mY(v, y), w * v.k, h * v.k, 4); stroke(150, 116, 78); strokeWeight(1); if (w > h) line(mX(v, x), mY(v, y + h / 2), mX(v, x + w), mY(v, y + h / 2)); else line(mX(v, x + w / 2), mY(v, y), mX(v, x + w / 2), mY(v, y + h)); noStroke(); }
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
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
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ORND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
