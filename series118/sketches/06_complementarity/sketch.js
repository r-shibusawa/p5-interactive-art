// ============================================
// 06 組むと良くなる条件 ─ 780 のますの絵を、人（だいだいの版）と、しくみ（青の版）が刷る。当たったますだけ、インクがのる。
// 得意がちがえば、2 つを重ねた絵は、どちらか 1 人よりずっとよくなれる。でも、それは「ますごとに、正しいほうへ任せられた」ときの話。
// 2 人の答えが割れたますで、正しいほうを選べる割合を q とすると、組の当たり = 両方当たり + q ×（人だけ当たり + しくみだけ当たり）。よいほうをこえるのは q ＞ max(人だけ, しくみだけ) ÷（人だけ + しくみだけ）のとき。
// 1〜4 つまみを選ぶ　← → 動かす（ドラッグでも）　N 別の得意・不得意　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const NX06 = 30, NY06 = 26, START06 = { hum: 0.68, mac: 0.74, like: -0.2, pick: 0.6 };   // ★ 人の当たり、しくみの当たり、得意の似かた、正しいほうを選べる割合 q
const KNOB06 = [['hum', '人だけの当たり', 0.3, 0.95], ['mac', 'しくみだけの当たり', 0.3, 0.95], ['like', '得意の似かた（−1 ちがう〜1 同じ）', -1, 1], ['pick', '割れたとき、正しいほうを選べる割合 q', 0, 1]];
let set06 = { ...START06 }, sel06 = 3, seed06 = 1, clock06 = 0, fld06 = null, lay06 = null, art06 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { set06 = { ...START06 }; sel06 = 3; seed06 = 1; clock06 = 0; field06(); }
function field06() { fld06 = [blur06(seed06 * 3 + 1), blur06(seed06 * 3 + 2)]; rngPush(seed06 * 3); fld06.push(rangeN(NX06 * NY06).map(() => rnd())); rngPop(); art06 = rangeN(NX06 * NY06).map((i) => tone06(((i % NX06) + 0.5) / NX06, (Math.floor(i / NX06) + 0.5) / NY06)); print06(); }

// ---- 得意な所：なめらかなでこぼこ（種つきの乱数を 4 回ならす）。高い順に「当たり」にするので、当たりの数はぴったり決まる
function blur06(seed) { rngPush(seed * 919); let a = rangeN(NX06 * NY06).map(() => randn()); for (let k = 0; k < 4; k++) a = a.map((_, i) => { let x = i % NX06, y = Math.floor(i / NX06), s = 0, n = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { let X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < NX06 && Y < NY06) { s += a[Y * NX06 + X]; n++; } } return s / n; }); rngPop(); let m = meanOf(a), d = Math.sqrt(varOf(a)); return a.map((v) => (v - m) / d); }
function tops06(f, share) { let n = Math.round(share * f.length), ord = rangeN(f.length).sort((a, b) => f[b] - f[a] || a - b), r = f.map(() => false); for (let i = 0; i < n; i++) r[ord[i]] = true; return r; }
function plates06(F, s) { let c = clampv(s.like, -1, 1), k = Math.sqrt(1 - c * c), H = tops06(F[0], s.hum), M = tops06(F[0].map((v, i) => c * v + k * F[1][i]), s.mac); return { H, M }; }
function parts06(H, M) { let n = H.length, b = 0, h = 0, m = 0; for (let i = 0; i < n; i++) { if (H[i] && M[i]) b++; else if (H[i]) h++; else if (M[i]) m++; } return { both: b / n, onlyH: h / n, onlyM: m / n, none: 1 - (b + h + m) / n }; }
function team06(p, q) { return p.both + q * (p.onlyH + p.onlyM); }
function need06(p) { let s = p.onlyH + p.onlyM; return s > 0 ? Math.max(p.onlyH, p.onlyM) / s : 1; }   // よいほうをこえるのに必要な q
function phi06(p) { let h = p.both + p.onlyH, m = p.both + p.onlyM, d = Math.sqrt(h * (1 - h) * m * (1 - m)); return d > 0 ? (p.both - h * m) / d : 0; }   // 当たり方の相関
function print06() { let { H, M } = plates06(fld06, set06), p = parts06(H, M); lay06 = { H, M, p, T: H.map((v, i) => (v && M[i]) || (v !== M[i] && fld06[2][i] < set06.pick)) }; }

function tone06(u, v) {                  // 刷る絵：くじらと波と月（0〜1 のこさ）
  let e = (x, y, a, b) => ((u - x) / a) ** 2 + ((v - y) / b) ** 2 < 1, t = 0.16 + 0.1 * (v > 0.5 ? 1 : 0); if (e(0.8, 0.2, 0.1, 0.15) && !e(0.76, 0.17, 0.085, 0.13)) t = 0.95; if (v > 0.52 + 0.03 * Math.sin(u * 20)) t = 0.42; if (e(0.42, 0.62, 0.3, 0.22) && v < 0.8) t = 0.95; if (e(0.43, 0.78, 0.24, 0.1)) t = 0.6; if (Math.abs(u - 0.78) < 0.1 && v > 0.32 && v < 0.6 && Math.abs(u - 0.78) > (0.56 - v) * 0.12 && v < 0.62 - Math.abs(u - 0.78) * 1.3) t = 0.95; if (e(0.22, 0.6, 0.02, 0.03)) t = 0.1; if (Math.abs(u - 0.4) < 0.015 && v > 0.2 && v < 0.38) t = 0.8; if (v > 0.18 && v < 0.24 && Math.abs(u - 0.4) < 0.07) t = 0.8; return t;
}
function draw() {
  if (autoOn) { clock06 += frameSec(); let t = clock06 % 30, s = { ...START06 }; if (t < 10) s.pick = 0.5 + 0.5 * smooth01((t - 1) / 7); else if (t < 20) { s.pick = 1; s.like = -0.2 + 1.2 * smooth01((t - 10) / 7); } else { s.pick = 0.5; s.like = 1 - 1.8 * smooth01((t - 20) / 6); } sel06 = t < 10 ? 3 : 2; if (Math.abs(s.pick - set06.pick) + Math.abs(s.like - set06.like) > 0.004) { set06 = s; print06(); } }
  printBg(); hudTitle('組むと良くなる条件', '1〜4 つまみを選ぶ　← → 動かす（ドラッグでも）　N 別の得意・不得意　A 自動　R はじめから　S 画像を保存'); let W = width - 60, lw = W * 0.62, h = height - 124, pw = (lw - 14) / 2, ph = (h - 14) / 2, p = lay06.p, pc = (v) => fmtN(v * 100, 0) + ' %';
  plate06(30, 84, pw, ph, '人の版　' + pc(p.both + p.onlyH), (i) => (lay06.H[i] ? 1 : 0)); plate06(44 + pw, 84, pw, ph, 'しくみの版　' + pc(p.both + p.onlyM), (i) => (lay06.M[i] ? 2 : 0)); plate06(30, 98 + ph, pw, ph, '重ね刷り：どちらかが当たり　' + pc(1 - p.none), (i) => (lay06.H[i] ? 1 : 0) + (lay06.M[i] ? 2 : 0)); plate06(44 + pw, 98 + ph, pw, ph, '組の仕上がり　' + pc(meanOf(lay06.T.map(Number))), (i) => (lay06.T[i] ? (lay06.H[i] ? 1 : 0) + (lay06.M[i] ? 2 : 0) : 0));
  side06(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function plate06(x, y, w, h, ttl, ink) { // 網点で刷る。0 なし、1 だいだい、2 青、3 両方（茶）
  sheet(x, y, w, h, ttl); let s = Math.min((w - 28) / NX06, (h - 50) / NY06), x0 = x + (w - s * NX06) / 2, y0 = y + 38, c = drawingContext; noStroke(); fill(247, 241, 226); rect(x0, y0, s * NX06, s * NY06); c.save(); for (let k = 1; k <= 3; k++) { c.fillStyle = css([[0, 0, 0], INKO, INKB, INKM][k]); c.beginPath(); for (let i = 0; i < art06.length; i++) if (ink(i) === k) { let X = x0 + ((i % NX06) + 0.5) * s, Y = y0 + (Math.floor(i / NX06) + 0.5) * s, r = s * 0.62 * Math.sqrt(art06[i]); c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 2 * Math.PI); } c.fill(); } c.restore();
}
function side06(x, y, w, h) {
  let p = lay06.p, hum = p.both + p.onlyH, mac = p.both + p.onlyM, best = Math.max(hum, mac), nd = need06(p), got = team06(p, set06.pick), g = { x: x + 48, y: y + 56, w: w - 68, h: h * 0.28, x0: 0, x1: 1, y0: 0.3, y1: 1 }; sheet(x, y, w, h, '選ぶ腕前 q と、組の当たり'); plotAxes(g, 'q', '', [0, 0.5, 1], [0.4, 0.6, 0.8, 1]);
  noStroke(); fill(...PALB); if (nd < 1) rect(gX(g, nd), g.y, gX(g, 1) - gX(g, nd), g.h); stroke(...INKO); strokeWeight(2); line(g.x, gY(g, hum), g.x + g.w, gY(g, hum)); stroke(...INKB); line(g.x, gY(g, mac), g.x + g.w, gY(g, mac)); stroke(...INKM); strokeWeight(3.5); line(gX(g, 0), gY(g, team06(p, 0)), gX(g, 1), gY(g, team06(p, 1))); fill(...INKM); noStroke(); ellipse(gX(g, set06.pick), gY(g, got), 13, 13);
  say('人だけ', g.x + 6, gY(g, hum) + (hum < mac ? 15 : -5), TXO, 12); say('しくみだけ', g.x + 6, gY(g, mac) + (hum < mac ? -5 : 15), INKB, 12); if (nd < 0.94) say('よいほうをこえる', (gX(g, nd) + g.x + g.w) / 2, g.y + g.h - 8, INKB, 12, CENTER);
  let Y = g.y + g.h + 50, X = x + 18, bw = w - 36, q = 0; say('780 のますの内わけ（当たり方の相関 ' + fmtN(phi06(p)) + '）', X, Y, INK, 13); [[p.onlyH, INKO, '人だけ'], [p.both, INKM, '両方'], [p.onlyM, INKB, 'しくみだけ'], [p.none, [232, 226, 210], 'なし']].forEach(([v, c, s], i) => { noStroke(); fill(...c); rect(X + q * bw, Y + 10, v * bw, 24); if (v > 0.13) say(s + ' ' + fmtN(v * 100, 0), X + (q + v / 2) * bw, Y + 27, i === 3 ? DIMC : i === 0 ? INK : KAMI, 12, CENTER); q += v; });
  let good = got > best + 1e-9; noStroke(); fill(...(good ? PALB : PALO)); rect(X - 4, Y + 48, bw + 8, 52, 8); say('組 ' + fmtN(got * 100, 1) + ' %　よいほうだけ ' + fmtN(best * 100, 1) + ' %', X + 8, Y + 69, INK, 15); sayFit(good ? 'q ＞ ' + fmtN(nd) + ' なので、組んだほうがよい' : 'q が ' + fmtN(nd) + ' をこえないので、よいほうだけに届かない', X + 8, Y + 90, bw - 16, good ? INKB : TXO, 14);
  KNOB06.forEach(([id, nm, lo, hi], i) => { let yy = Y + 146 + i * 44; if (i === sel06) { noStroke(); fill(...PALO); rect(x + 10, yy - 30, w - 20, 40, 8); } drawKnob(id, x + 24, yy, w - 48, set06[id], lo, hi, i + 1 + ' ' + nm, fmtN(set06[id])); }); sayBox('左下の絵は「あとから答えを見て選べたら」の上限。ほんとうの仕事では、どちらが正しいかは先にはわからない。', X, Y + 312, bw, DIMC, 13);
}
function move06(id, v) { let k = KNOB06.find((q) => q[0] === id); set06 = { ...set06, [id]: clampv(v, k[2], k[3]) }; print06(); }
function mousePressed() { let k = knobGrab(); if (k) { autoOn = false; sel06 = KNOB06.findIndex((q) => q[0] === k); move06(k, knobValue(k)); } return false; }
function mouseDragged() { if (knobHeld) move06(knobHeld, knobValue(knobHeld)); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('complementarity', restart06)) return false; let [id, , lo, hi] = KNOB06[sel06];
  if (key >= '1' && key <= '4') sel06 = +key - 1; else if (key === RIGHT_ARROW) move06(id, set06[id] + (hi - lo) / 40); else if (key === LEFT_ARROW) move06(id, set06[id] - (hi - lo) / 40); else if (key === 'n' || key === 'N') { seed06++; field06(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. q = 0.5（コインで選ぶ）のとき、組は、人としくみのどこに来る？
// 2. 得意の似かたを 1 にすると、q を上げても良くならない。なぜ？
// 3. しくみを 0.95、人を 0.6 にすると、必要な q はいくつ？ 強い相手と組むほど、むずかしい？
// 4. q を上げるには、何があるとよい？（04 の自信、05 の見分ける力、07 の説明）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(6); let F = [blur06(101), blur06(102)], sum = true, orc = true, th = true, rand = true, fre = true, cor = [], nWin = 0, nLose = 0;
  for (let t = 0; t < 60; t++) { let s = { hum: rndRange(0.3, 0.95), mac: rndRange(0.3, 0.95), like: rndRange(-1, 1) }, { H, M } = plates06(F, s), p = parts06(H, M), h = p.both + p.onlyH, m = p.both + p.onlyM, best = Math.max(h, m), q = rnd(); if (!near(p.both + p.onlyH + p.onlyM + p.none, 1, 1e-9) || Math.abs(h - s.hum) > 0.001 || Math.abs(m - s.mac) > 0.001) sum = false;
    if (team06(p, 1) < best - 1e-9 || !near(team06(p, 1), 1 - p.none, 1e-9)) orc = false; if (p.onlyH + p.onlyM > 0 && Math.abs(q - need06(p)) > 1e-6) { if (team06(p, q) > best !== q > need06(p)) th = false; if (q > need06(p)) nWin++; else nLose++; } if (!near(team06(p, 0.5), (h + m) / 2, 1e-9)) rand = false; let lo = Math.max(0, h + m - 1), hi = Math.min(h, m); if (p.both < lo - 1e-9 || p.both > hi + 1e-9) fre = false; let r = phi06(p); if (!near(p.both, h * m + r * Math.sqrt(h * (1 - h) * m * (1 - m)), 1e-9)) fre = false; }
  check('4 つの割合の和は 1 で、当たりの割合はつまみのとおり', sum); check('いつも正しいほうを選べるなら（q = 1）、組はよいほう以上', orc); check('よいほうをこえるのは、q が式の境目より大きいときだけ', th && nWin > 5 && nLose > 5); check('コインで選ぶと（q = 0.5）、人としくみの平均になる', rand); check('両方当たりは、当たり方の相関からの式と合い、ありえる範囲に入る', fre);
  let at = (like) => parts06(...Object.values(plates06(F, { hum: 0.7, mac: 0.7, like }))); check('得意がまったく同じなら、組む意味はない（上限もよいほうと同じ）', near(team06(at(1), 1), 0.7, 0.002)); cor = [-0.9, -0.3, 0.3, 0.9].map((v) => team06(at(v), 1)); check('得意がちがうほど、組の上限は高い', cor.every((v, i) => !i || v < cor[i - 1]));
  let p = at(-0.2), n = 0, N = 40000, { H, M } = plates06(F, { hum: 0.7, mac: 0.7, like: -0.2 }); for (let k = 0; k < N; k++) { let i = rndInt(H.length); if (H[i] && M[i]) n++; else if (H[i] !== M[i] && rnd() < 0.7) n++; } check('4 万回ためした組の当たりが、式と合う', near(n / N, team06(p, 0.7), 0.012)); rngPop(); reportSelfTest();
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
let bgPrint = null;
function printBg() {                    // 刷りものの紙：左下に青、右上にだいだいの網点（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); bgPrint.background(...PAPER); let c = bgPrint.drawingContext, D = Math.hypot(width, height);
    for (let [col, ox, oy, ang] of [[INKB, 0, height, 0.26], [INKO, width, 0, 1.31]]) { c.fillStyle = css(col, 0.2); let ca = Math.cos(ang), sa = Math.sin(ang), n = Math.ceil(D / 11); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { let x = ox + (i * ca - j * sa) * 11, y = oy + (i * sa + j * ca) * 11, r = 4.4 * (1 - Math.hypot(x - ox, y - oy) / (D * 0.34)); if (r > 0.3 && x > -6 && y > -6 && x < width + 6 && y < height + 6) { c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); } } }
  }
  image(bgPrint, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（2 色の版が少しずれて重なる）
  noStroke(); drawingContext.save(); drawingContext.globalCompositeOperation = 'multiply'; fill(130, 160, 216); rect(0, 15, 14, 30); fill(247, 172, 104); rect(5, 20, 14, 30); drawingContext.restore();
  textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(80, 60, 40, 46); rect(x + 3, y + 4, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...INKB); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? INK : INKB)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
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
// ---- 統計の小さな道具（相関、ばらつき、ハッシュ）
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
function normCdf(z) {                 // 標準正規分布の、z より下の確率（誤差関数の近似。誤差は 1e-7 くらい）
  let t = 1 / (1 + 0.5 * Math.abs(z) / Math.SQRT2), x = Math.abs(z) / Math.SQRT2;
  let e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? 1 - e / 2 : e / 2;
}
function normInv(p) { let a = -8, b = 8; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (normCdf(m) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(249, 245, 234); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TXO : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
