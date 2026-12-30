// ============================================
// 02 動くメニュー ─ よく使うものを上に出せば、手は近くなる。でも、動かすたびに「あそこにある」という場所の記憶がこわれる。
// 同じ人が同じ順に使う 3 つのメニュー：動かない・よく使う順に並べ直す・上に写しを出して、もとの並びは動かさない。
// この教材で決めた模型：時間 = 手の動き（0.2 + 0.18·log2(行までの遠さ + 1)）+ 目でさがす時間（1 行 0.12 秒 ×(1 − 記憶)）。記憶ちがいの場所を見に行くと、さらに 0.35 秒 × 記憶。写しの 3 行は、ちらっと見る 0.15 秒で全部わかる。使うたびに、その場所の記憶が強くなる。
// ← → 使い方の片寄り　↑↓ 並べ直しの間　C 仕事が変わる　T 速さ　N 別の人　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const ITEM02 = ['切り取り', 'コピー', '貼りつけ', '元に戻す', '検索', '置きかえ', '印刷', '保存', '共有', '拡大', '色を変える', '並べ直す'];   // ★
const LOOK02 = 0.12, GLANCE02 = 0.15, LOST02 = 0.35, LEARN02 = 0.35, TOP02 = 3;   // ★ 1 行を見る秒、写しをちらっと見る秒、ない場所を見に行く秒、覚える速さ、写しの数
const WAY02 = ['動かない', 'よく使う順に並べ直す', '写しを上に、もとはそのまま'], GAPS02 = [1, 2, 5, 10, 20, 40];
let skew02 = 1.4, gap02 = 2, fast02 = false, seed02 = 1, clock02 = 0, world02 = null, hold02 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { skew02 = 1.4; gap02 = 2; fast02 = false; seed02 = 1; clock02 = 0; fresh02(); }
function fresh02() { world02 = newWorld02(seed02, skew02, gap02); for (let i = 0; i < 45; i++) use02(world02); hold02 = 0; }

// ---- 合成の利用者：項目ごとの使う割合（ジップ型：k 番目が 1/k^片寄り に比例）
function shares02(skew) { let w = ITEM02.map((_, i) => 1 / Math.pow(i + 1, skew)), s = sumOf(w); return w.map((v) => v / s); }
function shuffle02(n) { let a = rangeN(n); for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function newMenu02(kind) { return { kind, order: rangeN(ITEM02.length), mem: ITEM02.map(() => ({ at: -1, m: 0 })), top: [], cnt: ITEM02.map(() => 0), n: 0, log: [], last: null }; }
function newWorld02(seed, skew, gap) { rngPush(seed * 77 + 5); let w = { skew, gap: GAPS02[gap], rank: shuffle02(ITEM02.length), menus: [0, 1, 2].map(newMenu02), item: 0, changed: [], n: 0 }; w.rng = rngState; rngPop(); return w; }
function change02(w) { rngPush(w.rng); w.rank = shuffle02(ITEM02.length); w.rng = rngState; rngPop(); w.changed.push(w.n); }
function use02(w) { rngPush(w.rng); let p = shares02(w.skew), u = rnd(), k = 0; while (k < p.length - 1 && (u -= p[k]) > 0) k++; w.rng = rngState; rngPop(); w.item = w.rank[k]; w.n++; for (let m of w.menus) pick02(m, w.item, w.gap); return w.item; }

// ---- 1 回使う：かかる時間を出し、記憶と並びを直す
function reach02(row) { return 0.2 + 0.18 * Math.log2(row + 1.5); }   // 行までの手の動き（距離 ÷ 行の高さ = 行 + 0.5）
function pick02(m, item, gap) {
  let c = m.kind === 2 ? m.top.indexOf(item) : -1, off = m.kind === 2 ? TOP02 : 0, pos = m.order.indexOf(item), q = m.mem[item], t;
  if (c >= 0) t = GLANCE02 + reach02(c);     // 写しは 3 つだけなので、ちらっと見れば見つかる。もとの場所の記憶は、そのまま
  else { t = (off ? GLANCE02 : 0) + reach02(pos + off) + (q.at === pos ? LOOK02 * (1 - q.m) * (pos + 1) : LOST02 * q.m + LOOK02 * (pos + 1)); if (q.at === pos) q.m += (1 - q.m) * LEARN02; else m.mem[item] = { at: pos, m: LEARN02 }; }
  m.last = { row: c >= 0 ? c : pos + off, was: q.at >= 0 && q.at !== pos ? q.at + off : -1, copy: c >= 0, t }; m.log.push(t); if (m.log.length > 400) m.log.shift(); m.cnt = m.cnt.map((v, i) => v * 0.97 + (i === item ? 1 : 0)); m.n++;
  if (m.kind && m.n % gap === 0) { let by = rangeN(ITEM02.length).sort((a, b) => m.cnt[b] - m.cnt[a] || m.order.indexOf(a) - m.order.indexOf(b)); if (m.kind === 1) m.order = by; else m.top = by.filter((i) => m.cnt[i] > 0).slice(0, TOP02); }
  return t;
}

function draw() {
  let dt = frameSec(); if (autoOn) { clock02 += dt; if (clock02 > 26 && !world02.changed.length) change02(world02); if (clock02 > 60) { clock02 = 0; seed02++; fresh02(); } } hold02 += dt; if (hold02 > (fast02 ? 0.05 : 1.5)) { use02(world02); hold02 = 0; }
  printBg(); hudTitle('動くメニュー', '← → 使い方の片寄り　↑↓ 並べ直しの間　C 仕事が変わる　T 速さ　N 別の人　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, h = height - 124, mh = h * 0.68, mw = (W - 36) / 3; for (let k = 0; k < 3; k++) menu02(30 + k * (mw + 18), 84, mw, mh, world02.menus[k], k); graph02(30, 84 + mh + 14, W, h - mh - 14); autoBadge(); drawSelfTest();
}
function menu02(x, y, w, h, m, k) {
  sheet(x, y, w, h, WAY02[k]); let off = k === 2 ? TOP02 : 0, n = ITEM02.length + TOP02, rh = (h - 78) / n, mx = x + 24, mw = w - 48, y0 = y + 40, u = fast02 ? 1 : smooth01((hold02 - 0.1) / 0.7), last = m.last, share = shares02(world02.skew);
  noStroke(); fill(80, 60, 40, 40); rect(mx + 3, y0 + 4, mw, rh * (ITEM02.length + off), 6); fill(255, 254, 249); stroke(...LINEC); strokeWeight(1); rect(mx, y0, mw, rh * (ITEM02.length + off), 6); let rows = (off ? rangeN(TOP02).map((i) => m.top[i]) : []).concat(m.order);
  rows.forEach((it, r) => {
    let Y = y0 + r * rh, copy = r < off, on = last && r === last.row; noStroke(); if (copy) { fill(...PALB); rect(mx + 2, Y + 1, mw - 4, rh - 2, 3); } if (on) { fill(...INKB); rect(mx + 2, Y + 1, mw - 4, rh - 2, 3); } if (it === undefined) return;
    say(ITEM02[it], mx + 34, Y + rh * 0.5 + 5, on ? KAMI : INK, 14); let f = share[world02.rank.indexOf(it)]; noStroke(); fill(...(on ? [150, 178, 222] : LINEC)); rect(mx + mw - 12 - 66 * f, Y + rh * 0.5 - 3, 66 * f, 6, 3);
    if (!copy) { let q = m.mem[it]; if (q.at === r - off && q.m > 0.02) { noStroke(); fill(...INKO, 60 + 195 * q.m); ellipse(mx + 18, Y + rh / 2, 6 + 9 * q.m, 6 + 9 * q.m); } else if (q.at >= 0) { noFill(); stroke(...INKO); strokeWeight(1.3); ellipse(mx + 18, Y + rh / 2, 9, 9); } }
  });
  if (off) { stroke(...INKB); strokeWeight(1.5); line(mx, y0 + off * rh, mx + mw, y0 + off * rh); } if (last) { let ty = y0 + (last.row + 0.55) * rh, wy = last.was >= 0 ? y0 + (last.was + 0.55) * rh : ty, Y = last.was >= 0 ? (u < 0.5 ? y0 + (wy - y0) * u * 2 : wy + (ty - wy) * (u - 0.5) * 2) : y0 + (ty - y0) * u; if (last.was >= 0) { noStroke(); fill(...PALO); rect(mx + mw * 0.45, wy - 11, 96, 22, 11); say('前はここ', mx + mw * 0.45 + 48, wy + 5, TXO, 13, CENTER); } handMark(mx + mw * 0.72, Y - 6, 17, INKO); }
  let r = m.log.slice(-40); say('いまの 1 回 ' + (last ? fmtN(last.t) : '') + ' 秒', x + 24, y + h - 14, INK, 14); say('最近 40 回の平均 ' + fmtN(meanOf(r)) + ' 秒', x + w - 24, y + h - 14, TXO, 14, RIGHT);
}
function graph02(x, y, w, h) {
  sheet(x, y, w, h); let g = { x: x + 52, y: y + 24, w: w * 0.6, h: h - 62, x0: 0, x1: Math.max(60, world02.menus[0].log.length), y0: 0, y1: 2 }, cols = [INKM, INKO, INKB]; plotAxes(g, '使った回数', '', [], [0, 1, 2]); say('1 回の秒（前後 20 回の平均）', g.x + 8, g.y + 18, DIMC, 13);
  world02.menus.forEach((m, k) => { let s = 0, a = m.log.map((v, i) => { s += v; if (i >= 20) s -= m.log[i - 20]; return s / Math.min(20, i + 1); }); drawCurve(g, a, cols[k], 2.5); }); for (let c of world02.changed) { let q = c - (world02.n - world02.menus[0].log.length); if (q > 0) { stroke(...DIMC); strokeWeight(1); line(gX(g, q), g.y, gX(g, q), g.y + g.h); say('仕事が変わった', Math.min(gX(g, q) + 5, g.x + g.w - 96), g.y + g.h - 8, DIMC, 13); } }
  let X = g.x + g.w + 28, R = x + w - 20; legend(X, y + 26, [[cols[0], WAY02[0]], [cols[1], WAY02[1]], [cols[2], WAY02[2]]]); say('使い方の片寄り ' + fmtN(skew02, 1) + '　並べ直し ' + GAPS02[gap02] + ' 回ごと', X, y + 94, INK, 14); sayBox('● 場所の記憶（大きいほど強い）　○ 記憶ちがい　右の棒：使う割合。人により、使い方により、勝つ並びは変わる。', X, y + 116, R - X, DIMC, 13);
}
function keyPressed() {
  if (commonKey('adaptive-menu', restart02)) return false;
  if (key === 'c' || key === 'C') change02(world02); else if (key === 't' || key === 'T') fast02 = !fast02;
  else if (key === RIGHT_ARROW || key === LEFT_ARROW) { skew02 = clampv(skew02 + (key === RIGHT_ARROW ? 0.2 : -0.2), 0, 2.4); fresh02(); } else if (key === UP_ARROW || key === DOWN_ARROW) { gap02 = clampv(gap02 + (key === UP_ARROW ? 1 : -1), 0, GAPS02.length - 1); fresh02(); } else if (key === 'n' || key === 'N') { seed02++; fresh02(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. T で速くして、3 本の線がどこで入れかわるかを見よう。C で仕事が変わると？
// 2. ← で片寄りを 0（どれも同じだけ使う）にすると、並べ直しに意味はある？
// 3. ↑ で並べ直しの間をあけると、「前はここ」はどれだけ減る？
// 4. ★ LEARN02（覚える速さ）を 0.1 と 0.8 に変えて、どのメニューが得をするかをくらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(3); let keep = true, grow = true, bound = true, same = true, late = [[], [], []], flat = [[], [], []];
  for (let s = 1; s <= 12; s++) {
    let w = newWorld02(s, 1.4, 1), f = w.menus[0], c = w.menus[2]; for (let i = 0; i < 240; i++) { if (i === 120) change02(w); let old = c.mem.map((q) => ({ ...q })), t0 = f.log.length; use02(w); if (c.order.some((v, j) => v !== j)) keep = false; c.mem.forEach((q, j) => { if (q.m < old[j].m - 1e-12 || (old[j].at >= 0 && q.at !== old[j].at)) grow = false; }); if (c.last.copy && c.mem.some((q, j) => q.m !== old[j].m)) same = false; if (c.last.t > GLANCE02 + (c.last.copy ? reach02(TOP02 - 1) : reach02(c.last.row) + LOOK02 * (c.last.row - TOP02 + 1)) + 1e-9) bound = false; }
    let v = newWorld02(s, 1.8, 2), z = newWorld02(s, 0, 0); for (let i = 0; i < 400; i++) { use02(v); use02(z); } for (let k = 0; k < 3; k++) { late[k].push(meanOf(v.menus[k].log.slice(-150))); flat[k].push(meanOf(z.menus[k].log.slice(-150))); }
  }
  check('写しのメニューでは、もとの並びは 1 度も動かない', keep); check('写しのメニューでは、覚えた場所の記憶がこわれない（弱くもならない）', grow); check('写しから選んだときは、もとの場所の記憶に手をつけない', same); check('写しから選べば「ちらっと見る + 3 行目まで」の時間より長くならない', bound);
  check('どれも同じだけ使うなら、並べ直しは、動かないメニューより遅い', meanOf(flat[1]) > meanOf(flat[0]) + 0.2); let still = newMenu02(0), it = 7, a = pick02(still, it, 1), b = 0; for (let i = 0; i < 20; i++) b = pick02(still, it, 1); check('同じ場所を使いつづけると、手の動きだけの時間に近づく', near(b, reach02(7), 0.01) && a > b + 0.5);
  let mv = newMenu02(1), t1 = pick02(mv, 11, 999); mv.order = [11].concat(rangeN(11)); let t2 = pick02(mv, 11, 999), nv = newMenu02(1); nv.order = [11].concat(rangeN(11)); check('動かした直後は、はじめて見る人より「見に行って、ない」分だけ遅い', near(t2 - pick02(nv, 11, 999), LOST02 * LEARN02, 1e-9) && t1 > t2); check('使う割合の合計は 1 で、片寄りが大きいほど 1 位の割合が大きい', near(sumOf(shares02(1.4)), 1) && shares02(2)[0] > shares02(1)[0] && near(shares02(0)[0], 1 / 12)); let A = newWorld02(4, 1.4, 1), B = newWorld02(4, 1.4, 1); for (let i = 0; i < 50; i++) { use02(A); use02(B); } check('同じ種なら、同じ記録になる', intHash([A.menus[1].log]) === intHash([B.menus[1].log]));
  selfTestInfo02 = late.map(meanOf).concat(flat.map(meanOf)); rngPop(); reportSelfTest();
}
let selfTestInfo02 = [];                 // 終わりごろの平均の秒（片寄り 1.8 の 3 つ、片寄り 0 の 3 つ）。コンソールで見られる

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
// ---- 絵の道具：人・しくみ・ふきだし・網点
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function inkOver(f) { let c = drawingContext; c.save(); c.globalCompositeOperation = 'multiply'; f(); c.restore(); }   // 重なりがこくなる刷り方（かけ算）
function personMark(x, y, s, col) {      // 人（合成の利用者）。(x, y) = 足もと、s = 高さ
  noStroke(); fill(...(col || INKO)); ellipse(x, y - s * 0.79, s * 0.36, s * 0.36); beginShape(); for (let i = 0; i <= 12; i++) { let a = Math.PI + (Math.PI * i) / 12; vertex(x + s * 0.31 * Math.cos(a), y - s * 0.22 + s * 0.34 * Math.sin(a)); } vertex(x + s * 0.31, y); vertex(x - s * 0.31, y); endShape(CLOSE);
}
function machineMark(x, y, s, col) {     // しくみ（機械）。(x, y) = 下のまん中、s = 高さ
  col = col || INKB; stroke(...col); strokeWeight(Math.max(1.5, s * 0.05)); line(x, y - s * 0.7, x, y - s * 0.9); noStroke(); fill(...INKO); ellipse(x, y - s * 0.93, s * 0.13, s * 0.13); fill(...col); rect(x - s * 0.38, y - s * 0.72, s * 0.76, s * 0.72, s * 0.14); fill(...KAMI); rect(x - s * 0.26, y - s * 0.58, s * 0.52, s * 0.28, s * 0.06); fill(...col); rect(x - s * 0.16, y - s * 0.5, s * 0.08, s * 0.12); rect(x + s * 0.08, y - s * 0.5, s * 0.08, s * 0.12);
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + 2, y + h * 0.4, x + 2, y + h * 0.75, x - 11, y + h * 0.62); if (side > 0) triangle(x + w - 2, y + h * 0.4, x + w - 2, y + h * 0.75, x + w + 11, y + h * 0.62); }   // ふきだし（side = しっぽの向き −1 左、1 右）
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function dotFill(x, y, w, h, col, r, gap) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(col); c.beginPath(); for (let j = 0, Y = y; Y < y + h + gap; j++, Y += gap * 0.8) for (let X = x + (j % 2 ? gap / 2 : 0); X < x + w + gap; X += gap) { c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 2 * Math.PI); } c.fill(); c.restore(); }   // 網点でぬる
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
