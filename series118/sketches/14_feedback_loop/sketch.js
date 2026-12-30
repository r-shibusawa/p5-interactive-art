// ============================================
// 14 使うほど片寄る ─ パン屋の窓には 4 つしか並ばない。並べたものだけが買われ、買われたものがまた並ぶ。はじめのたまたまが、ずっと残る。
// 学び方をくらべる：回数（買われた数の多い順）か、割合（買われた数 ÷ 並べた数）か。ときどき 1 つだけ「ためし見せ」をするか。
// ためし見せをしても、「回数」で学ぶと、たくさん並べたものが勝ちつづける。「割合」で学んではじめて、ほんとうの人気の順がもどる。片寄りはなくならないが、正しいほうへ片寄る。
// お客さんは合成：並んだパンを、それぞれ決まった確率で買う（植えた人気。並ぶ場所の影響は入れていない）。
// 1〜4 学び方　← → ためし見せの割合　T 速さ　N 別の始まり　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const BREAD14 = ['まるパン', '長いパン', '三日月', '食パン', '輪のパン', 'ねじり', 'あんパン', 'メロン', '星のパン', '豆パン', 'うず巻き', '小舟'], LIKE14 = [0.62, 0.56, 0.5, 0.45, 0.4, 0.35, 0.3, 0.26, 0.22, 0.18, 0.14, 0.1];   // ★ パンと、植えた人気（並べたとき買われる確率。下でまぜる）
const WAY14 = ['回数で学ぶ', '回数 + ためし見せ', '割合で学ぶ', '割合 + ためし見せ'], SLOT14 = 4;
let way14 = 0, eps14 = 0.2, seed14 = 1, fast14 = false, clock14 = 0, like14 = [], shop14 = [], walk14 = [], beat14 = 0, track14 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { way14 = 0; eps14 = 0.2; seed14 = 1; fast14 = false; clock14 = 0; fresh14(); }
function fresh14() { like14 = mix14(seed14); shop14 = [0, 1, 2, 3].map((k) => newShop14(k, seed14)); track14 = [[], [], [], []]; walk14 = []; beat14 = 0; for (let i = 0; i < 300; i++) day14(); for (let i = 0; i < 5; i++) walk14.push({ x: 0.1 + i * 0.2, buy: [], v: 0.9 + 0.05 * i }); }
function mix14(seed) { rngPush(seed * 31 + 4); let o = rangeN(12); for (let i = 11; i > 0; i--) { let j = rndInt(i + 1); [o[i], o[j]] = [o[j], o[i]]; } rngPop(); return o.map((i) => LIKE14[i]); }

// ---- 店：E = 並べた回数、C = 買われた回数
function newShop14(kind, seed) { rngPush(seed * 1000 + 17); let r = rngState; rngPop(); return { kind, E: rangeN(12).map(() => 0), C: rangeN(12).map(() => 0), late: rangeN(12).map(() => 0), n: 0, sold: 0, show: [], buy: [], tryIt: -1, rng: r }; }
function point14(s, i) { return s.kind < 2 ? s.C[i] : (s.C[i] + 1) / (s.E[i] + 2); }   // 学んだ点（割合は、はじめに「2 回中 1 回」を足しておく）
function visit14(s, like, eps) {         // お客さん 1 人
  rngPush(s.rng); let go = rnd() < eps, o = rangeN(12).sort((a, b) => point14(s, b) - point14(s, a) || a - b), show = o.slice(0, SLOT14); s.tryIt = -1; if (s.n < 3) show = rangeN(4).map((k) => (s.n * 4 + k) % 12); else if (s.kind % 2 && go) { s.tryIt = SLOT14 - 1; show[s.tryIt] = o[SLOT14 + rndInt(12 - SLOT14)]; }
  s.buy = show.map((i) => rnd() < like[i]); show.forEach((i, k) => { s.E[i]++; s.late[i] = s.late[i] * 0.995 + 1; if (s.buy[k]) { s.C[i]++; s.sold++; } }); for (let i = 0; i < 12; i++) if (!show.includes(i)) s.late[i] *= 0.995; s.show = show; s.n++; s.rng = rngState; rngPop(); return s;
}
function lump14(v) { let t = sumOf(v); return t > 0 ? sumOf(v.map((q) => (q / t) ** 2)) : 0; }   // 片寄り：ばらばらなら 1/12、4 つだけなら 1/4
function hits14(s, like) { let top = rangeN(12).sort((a, b) => like[b] - like[a]).slice(0, SLOT14), now = rangeN(12).sort((a, b) => point14(s, b) - point14(s, a) || a - b).slice(0, SLOT14); return now.filter((i) => top.includes(i)).length; }   // 学んだ上の 4 つに、ほんとうの上の 4 つがいくつ入っているか
function day14() { for (let s of shop14) visit14(s, like14, eps14); if (shop14[0].n % 25 === 0) shop14.forEach((s, k) => { track14[k].push(sumOf(s.show.map((i) => like14[i])) / 4); if (track14[k].length > 400) track14[k].shift(); }); }

function draw() {
  let dt = frameSec(); if (autoOn) { clock14 += dt; way14 = Math.floor(clock14 / 7) % 4; if (clock14 > 56) { clock14 = 0; seed14++; fresh14(); } } let n = shop14[0].n < 30000 ? (fast14 ? 12 : 2) : 0; for (let i = 0; i < n; i++) day14(); beat14 += dt; let s = shop14[way14]; if (beat14 > 0.8) { beat14 = 0; walk14.push({ x: -0.05, buy: s.buy.map((b, k) => (b ? s.show[k] : -1)).filter((i) => i >= 0), v: 0.85 + 0.3 * ((shop14[0].n * 7) % 10) / 10 }); } for (let w of walk14) w.x += dt * 0.13 * w.v; walk14 = walk14.filter((w) => w.x < 1.06);
  printBg(); hudTitle('使うほど片寄る', '1〜4 学び方　← → ためし見せの割合　T 速さ　N 別の始まり　A 自動　R はじめから　S 画像を保存'); let W = width - 60, lw = W * 0.6, h = height - 124; drawChips(WAY14, way14, 30, 80); store14(30, 118, lw, h * 0.52, s); rank14(30, 118 + h * 0.52 + 14, lw, h * 0.48 - 48, s); side14(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function bread14(i, x, y, s, a) {        // パンの絵。(x, y) = まん中
  let c = [INKO, [214, 128, 66], INKM][i % 3], d = mixCol(c, INK, 0.35); push(); translate(x, y); noStroke(); drawingContext.globalAlpha = a === undefined ? 1 : a; fill(...c); if (i === 1 || i === 11) { rotate(-0.35); rect(-s * 0.5, -s * 0.17, s, s * 0.34, s * 0.17); fill(...PALO); for (let k = -1; k <= 1; k++) { push(); translate(k * s * 0.24, 0); rotate(0.5); rect(-s * 0.03, -s * 0.13, s * 0.06, s * 0.26, 2); pop(); } if (i === 11) { fill(...INKB); ellipse(0, 0, s * 0.5, s * 0.16); } } else if (i === 2) { arc(0, s * 0.12, s, s * 0.95, Math.PI, 2 * Math.PI); fill(...KAMI); ellipse(0, s * 0.18, s * 0.42, s * 0.42); stroke(...d); strokeWeight(1.5); for (let k = 1; k < 6; k++) { let t = Math.PI + (k * Math.PI) / 6; line(Math.cos(t) * s * 0.26, s * 0.12 + Math.sin(t) * s * 0.24, Math.cos(t) * s * 0.47, s * 0.12 + Math.sin(t) * s * 0.44); } }
  else if (i === 3) { rect(-s * 0.36, -s * 0.24, s * 0.72, s * 0.6, 4); ellipse(-s * 0.18, -s * 0.22, s * 0.42, s * 0.32); ellipse(s * 0.18, -s * 0.22, s * 0.42, s * 0.32); fill(...PALO); rect(-s * 0.27, -s * 0.2, s * 0.54, s * 0.48, 4); } else if (i === 4) { ellipse(0, 0, s * 0.88, s * 0.72); fill(...KAMI); ellipse(0, 0, s * 0.3, s * 0.22); } else if (i === 5) { for (let k = -2; k <= 2; k++) { fill(...(k % 2 ? d : c)); ellipse(k * s * 0.18, 0, s * 0.3, s * 0.42); } } else if (i === 8) { beginShape(); for (let k = 0; k < 10; k++) { let r = k % 2 ? 0.26 : 0.5, t = -Math.PI / 2 + (k * Math.PI) / 5; vertex(Math.cos(t) * r * s, Math.sin(t) * r * s); } endShape(CLOSE); fill(...PALO); ellipse(0, 0, s * 0.2, s * 0.2); }
  else { ellipse(0, 0, s * 0.86, s * 0.68); if (i === 0) { fill(255, 255, 255, 80); ellipse(-s * 0.14, -s * 0.12, s * 0.3, s * 0.16); } if (i === 6) { fill(...INK); ellipse(0, -s * 0.04, s * 0.16, s * 0.12); } if (i === 7) { stroke(...PALO); strokeWeight(1.5); for (let k = -1; k <= 1; k++) { line(k * s * 0.2 - s * 0.12, -s * 0.24, k * s * 0.2 + s * 0.12, s * 0.24); line(k * s * 0.2 + s * 0.12, -s * 0.24, k * s * 0.2 - s * 0.12, s * 0.24); } } if (i === 9) { fill(...INKB); for (let k = 0; k < 6; k++) ellipse(Math.cos(k * 2.4) * s * 0.22, Math.sin(k * 2.4) * s * 0.16, s * 0.1, s * 0.08); } if (i === 10) { noFill(); stroke(...PALO); strokeWeight(s * 0.05); let p = []; for (let k = 0; k < 40; k++) p.push([Math.cos(k * 0.36) * s * 0.009 * k, Math.sin(k * 0.36) * s * 0.007 * k]); polyline(p); } } drawingContext.globalAlpha = 1; pop();
}
function store14(x, y, w, h, s) {        // 上：パン屋の窓と、通るお客さん
  sheet(x, y, w, h); clipBox(x, y, w, h, 8, () => { noStroke(); fill(...PALB); rect(x, y, w, h); dotFill(x, y, w, h, [180, 200, 232], 1.6, 12); fill(...PALM); rect(x, y + h - 58, w, 58); fill(...INKB); rect(x + w * 0.08, y + 18, w * 0.84, h - 76, 6); fill(255, 248, 226); rect(x + w * 0.11, y + 78, w * 0.78, h - 170, 4); for (let k = 0; k < 14; k++) { fill(...(k % 2 ? KAMI : INKO)); let q = (w * 0.88) / 14; rect(x + w * 0.06 + k * q, y + 42, q, 24, 0, 0, 10, 10); } }); say('パ ン', x + w / 2, y + 36, KAMI, 17, CENTER);
  let cw = (w * 0.78) / 4, wy = y + 78, wh = h - 170; s.show.forEach((i, k) => { let X = x + w * 0.11 + (k + 0.5) * cw; if (k === s.tryIt) { noStroke(); fill(...PALB); rect(X - cw / 2 + 5, wy + 5, cw - 10, wh - 10, 6); say('ためし', X, wy + 21, INKB, 13, CENTER); } bread14(i, X, wy + wh * 0.5, Math.min(cw * 0.66, wh * 0.56)); say(BREAD14[i], X, wy + wh - 12, INK, 13, CENTER); }); noStroke(); fill(...INKM); rect(x + w * 0.09, wy + wh, w * 0.82, 10, 3);
  clipBox(x, y, w, h, 8, () => { for (let q of walk14) { let X = x + q.x * w; personMark(X, y + h - 12, 58); if (q.x > 0.5) q.buy.slice(0, 3).forEach((i, k) => bread14(i, X + 20 + k * 13, y + h - 34 - k * 7, 22)); } });
}
function rank14(x, y, w, h, s) {         // 下：12 このパン。青 = 並べた割合、だいだい = ほんとうの人気、黒い印 = 学んだ割合
  sheet(x, y, w, h, 'この店が学んだこと（' + fmtN(s.n, 0) + ' 人）'); say('青い棒 = 最近並べた割合　だいだいの線 = ほんとうの人気', x + w - 16, y + 25, DIMC, 13, RIGHT); let o = rangeN(12).sort((a, b) => like14[b] - like14[a]), cw = (w - 32) / 12, by = y + h - 44, H = h - 118, t = sumOf(s.late) / 4; o.forEach((i, k) => { let X = x + 16 + k * cw; if (k === 4) { stroke(...LINEC); strokeWeight(1.5); line(X, y + 44, X, y + h - 10); } noStroke(); fill(236, 230, 216); rect(X + 7, by - H, cw - 14, H, 3); fill(...INKB); rect(X + 7, by - (H * s.late[i]) / t, cw - 14, (H * s.late[i]) / t, 3); stroke(...INKO); strokeWeight(4); line(X + 4, by - H * like14[i], X + cw - 4, by - H * like14[i]); bread14(i, X + cw / 2, by - H - 16, Math.min(32, cw * 0.7), 0.95); say(BREAD14[i], X + cw / 2, by + 17, DIMC, 12, CENTER); }); say('← ほんとうの人気の上位 4 つ', x + 20, y + h - 10, TXO, 13);
}
function side14(x, y, w, h) {
  sheet(x, y, w, h, '4 つの学び方をくらべる'); let cols = [INKM, [196, 150, 120], [130, 160, 214], INKB], g = { x: x + 48, y: y + 48, w: w - 68, h: h * 0.26, x0: 0, x1: Math.max(40, track14[0].length), y0: 0.2, y1: 0.6 }; plotAxes(g, 'お客さんの数 →', '', [], [0.2, 0.3, 0.4, 0.5, 0.6]); track14.forEach((a, k) => { let c = 0, v = a.map((q, i) => (c = i ? c * 0.85 + 0.15 * q : q)); drawCurve(g, v, cols[k], k === way14 ? 4 : 2); }); say('並んだパンのほんとうの人気（平均）', g.x + 8, g.y + 18, DIMC, 12);
  let Y = g.y + g.h + 60; say('上位 4 の当たり', x + w - 142, Y, DIMC, 12, RIGHT); say('片寄り', x + w - 86, Y, DIMC, 12, RIGHT); say('買う数', x + w - 16, Y, DIMC, 12, RIGHT); shop14.forEach((s, k) => { let yy = Y + 28 + k * 32; if (k === way14) { noStroke(); fill(...PALO); rect(x + 10, yy - 20, w - 20, 29, 7); } noStroke(); fill(...cols[k]); rect(x + 18, yy - 11, 12, 12, 3); say(WAY14[k], x + 38, yy, INK, 14); say(hits14(s, like14) + ' / 4', x + w - 156, yy, INKB, 15, RIGHT); say(fmtN(lump14(s.late)), x + w - 84, yy, INK, 14, RIGHT); say(fmtN(s.sold / Math.max(1, s.n)), x + w - 18, yy, INK, 14, RIGHT); });
  let y2 = Y + 168; say('ためし見せの割合 ' + fmtN(eps14 * 100, 0) + ' %（1 枠だけ）', x + 18, y2, INK, 14); sayBox('片寄り：どれも同じだけ並べば 0.08、同じ 4 つだけなら 0.25。', x + 18, y2 + 24, w - 36, DIMC, 13); sayBox('回数で学ぶ店では、並べた回数の多さが、人気に見えてしまう。ためし見せをしても、割った数で見ないと直らない。', x + 18, y2 + 74, w - 36, INK, 14); sayBox('人気がないのではなく、見られていないだけかもしれない。', x + 18, y2 + 158, w - 36, TXO, 14);
}
function mousePressed() { let k = chipHit(); if (k >= 0) { autoOn = false; way14 = k; } return false; }
function keyPressed() {
  if (commonKey('feedback-loop', restart14)) return false;
  if (key >= '1' && key <= '4') way14 = +key - 1; else if (key === RIGHT_ARROW) { eps14 = Math.min(1, Math.round(eps14 * 20 + 1) / 20); fresh14(); } else if (key === LEFT_ARROW) { eps14 = Math.max(0, Math.round(eps14 * 20 - 1) / 20); fresh14(); } else if (key === 't' || key === 'T') fast14 = !fast14; else if (key === 'n' || key === 'N') { seed14++; fresh14(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 番の店で N を何度か押そう。残る 4 つは、毎回同じ？
// 2. 2 番の店で、ためし見せを 100 % にしても上位が直らないことがあるのは、なぜ？
// 3. 4 番の店で、ためし見せを 5 % と 50 % にすると、「上位の当たり」と「買う数」はどう変わる？
// 4. おすすめに出てこないものを、自分はどうやって見つけている？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let run = (kind, eps, seed, n) => { let s = newShop14(kind, seed), L = mix14(seed), early = 0; for (let i = 0; i < n; i++) { visit14(s, L, eps); if (i === 20) early = lump14(s.E); } return { s, L, early }; }, R = [0, 1, 2, 3].map((k) => rangeN(8).map((q) => run(k, 0.2, q + 1, 3000))), hit = R.map((r) => meanOf(r.map((q) => hits14(q.s, q.L))));
  check('回数だけで学ぶと、同じ 4 つに固まる（片寄りがふえて、上限の 0.25 へ）', R[0].every((q) => lump14(q.s.late) > 0.24 && lump14(q.s.late) > q.early + 0.02)); check('固まった 4 つは、ほんとうの上位 4 つとはかぎらない', hit[0] < 3.2 && new Set(R[0].map((q) => q.s.show.map((i) => q.L[i]).sort().join())).size > 3); check('割合で学び、ためし見せもすると、ほんとうの上位がもどる', hit[3] > 3.6); check('ためし見せをしても、回数で学ぶと、割合で学ぶほどは直らない', hit[1] < hit[3] - 0.3);
  let conc = meanOf(R[3].map((q) => { let c = 0, n = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) { n++; if ((q.L[i] - q.L[j]) * (point14(q.s, i) - point14(q.s, j)) > 0) c++; } return c / n; })); check('12 この順番も、9 割以上の組で、植えた順番と同じになる', conc > 0.9); check('ためし見せの割合が 0 なら、ためす店とためさない店は、まったく同じ記録になる', [1, 2, 3].every((q) => { let a = run(2, 0, q, 800), b = run(3, 0, q, 800); return a.s.E.join() === b.s.E.join() && a.s.C.join() === b.s.C.join() && a.s.E.join() !== run(3, 0.3, q, 800).s.E.join(); }));
  check('並べた数の合計 = 4 × お客さん、買われた数は並べた数をこえない', R.every((r) => r.every((q) => sumOf(q.s.E) === 12000 && q.s.C.every((c, i) => c <= q.s.E[i])))); let sold = [0, 3].map((k) => meanOf(R[k].map((q) => q.s.sold / q.s.n))); check('片寄りのものさし：ばらばらで 1/12、4 つだけで 1/4。直した店のほうが、1 人の買う数も多い', near(lump14(rangeN(12).map(() => 5)), 1 / 12) && near(lump14([1, 1, 1, 1, 0, 0]), 0.25) && sold[1] > sold[0] + 0.2); reportSelfTest();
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
