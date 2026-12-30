// ============================================
// 13 だれに合わせた？ ─ 「来て」と手をふると、ロボットが来る。手のふり方には癖があり、学習に使った例は、グループ A が多く、C が少ない。
// 全体の正しさだけで決めた境目は、例の多い A に合う。C は、よく見のがされる。例を足す・重みをそろえると、C の外れは大きくへり、A は少しふえる。
// 右下は、基準の選び方。「来て」をする割合がグループでちがうと、「出たときに当たる割合」と「外れ方の割合」を、両方そろえることはできない。
// （よけいな反応が 1 つもないか、1 つも当たらない、という特別な場合をのぞく。）グループは手の癖の集まりで、どんな人かは決めていない。グループの中のちがいも大きい。
// 1〜3 学び方　← → 足す C の例の数　Z 基準の選び方　N 別の例　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const GROUP13 = [['A', 210, [1.3, 0.1], [-1.3, -0.1]], ['B', 66, [0.9, 0.9], [-0.7, -0.8]], ['C', 24, [-0.1, 1.3], [0.1, -1.3]]];   // ★ [名前, 例の数, 「来て」のまん中, 「ちがう身ぶり」のまん中]。横 = 左右のふれ、たて = 上下のふれ
const SD13 = 0.75, WAY13 = ['そのまま', '重みをそろえる', 'C の例を足す'], HUE13 = [SORA, KARA, REN];
const BASE13 = [0.5, 0.35, 0.2], DP13 = 2.1, RULE13 = ['同じ境目（外れ方の割合がそろう）', '当たる割合をそろえる'];         // ★ 「来て」をする割合（グループごと）、読みとりのよさ
let way13 = 0, more13 = 120, rule13 = 0, seed13 = 1, data13 = null, fit13 = [], clock13 = 0, folk13 = [], turn13 = 1, hop13 = 0, tally13 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { way13 = 0; more13 = 120; rule13 = 0; seed13 = 1; clock13 = 0; learn13(); }
function learn13() { let keep = rngState; seedRng(1300 + seed13); data13 = draw13(GROUP13.map((g) => g[1])); let extra = draw13([0, 0, more13]); rngState = keep; let w = GROUP13.map((g) => 100 / g[1]); fit13 = [logit13(data13, [1, 1, 1]), logit13(data13, w), logit13(data13.concat(extra), [1, 1, 1])]; data13.extra = extra; crowd13(1); }

function crowd13(k) { let keep = rngState; seedRng(seed13 * 7777 + k); turn13 = k; hop13 = 0; if (k === 1) tally13 = WAY13.map(() => [0, 0, 0, 0]); folk13 = rangeN(30).map((i) => { let g = i % 3, m = GROUP13[g][2]; return { g, x: [m[0] + SD13 * randn(), m[1] + SD13 * randn()], py: rnd() }; }); rngState = keep; WAY13.forEach((_, w) => { if (!fit13[w]) return; tally13[w][3] += 10; folk13.forEach((p) => { if (!seen13(fit13[w], p.x)) tally13[w][p.g]++; }); }); }   // 広場に来た 30 人（10 人ずつ、みんな「来て」）
function seen13(b, x) { return b[0] + b[1] * x[0] + b[2] * x[1] > 0; }
// ---- 合成の例と、学び方（ロジスティック回帰。重みつき、ニュートン法）
function draw13(ns) { let D = []; ns.forEach((n, g) => { for (let i = 0; i < n; i++) { let y = i % 2, m = GROUP13[g][y ? 2 : 3]; D.push({ g, y, x: [m[0] + SD13 * randn(), m[1] + SD13 * randn()] }); } }); return D; }
function logit13(D, w) { let b = [0, 0, 0]; for (let it = 0; it < 12; it++) { let H = [[0.02, 0, 0], [0, 0.02, 0], [0, 0, 0.02]], v = b.map((q) => -0.02 * q); for (let d of D) { let X = [1, d.x[0], d.x[1]], p = 1 / (1 + Math.exp(-(b[0] + b[1] * X[1] + b[2] * X[2]))), k = w[d.g]; for (let i = 0; i < 3; i++) { v[i] += k * (d.y - p) * X[i]; for (let j = 0; j < 3; j++) H[i][j] += k * p * (1 - p) * X[i] * X[j]; } } let s = solveLin(H, v); b = b.map((q, i) => q + s[i]); } return b; }
function miss13(b, g) { let r = Math.hypot(b[1], b[2]) * SD13, at = (m) => (b[0] + b[1] * m[0] + b[2] * m[1]) / r; return { fn: normCdf(-at(GROUP13[g][2])), fp: normCdf(at(GROUP13[g][3])) }; }   // 見のがしと、よけいな反応の割合（正規分布から、ちょうどの計算）
function err13(b, g) { let m = miss13(b, g); return (m.fn + m.fp) / 2; }
function mean13(b) { let n = sumOf(GROUP13.map((g) => g[1])); return sumOf(GROUP13.map((g, i) => (g[1] / n) * err13(b, i))); }
// ---- 基準の選び方：境目 t。「来て」の点は平均 DP13、ちがう身ぶりは平均 0（ばらつき 1）
function table13(t, p) { let tp = 1 - normCdf(t - DP13), fp = 1 - normCdf(t); return { ppv: (p * tp) / (p * tp + (1 - p) * fp), fn: 1 - tp, fp }; }
function sameHit13(want, p) { let a = -4, b = 8; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (table13(m, p).ppv < want) a = m; else b = m; } return (a + b) / 2; }   // 当たる割合が want になる境目
function cuts13(rule) { let t = DP13 / 2; if (!rule) return BASE13.map(() => t); let want = table13(t, BASE13[0]).ppv; return BASE13.map((p) => sameHit13(want, p)); }

function draw() {
  let dt = frameSec(); clock13 += dt; hop13 += dt; if (hop13 > 3.2) crowd13(turn13 + 1); if (autoOn) { way13 = Math.floor(clock13 / 6) % 3; rule13 = Math.floor(clock13 / 9) % 2; }
  townBg(); hudTitle('だれに合わせた？', '1〜3 学び方　← → 足す C の例の数　Z 基準の選び方　N 別の例　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.56, h = height - 124; plaza13(30, 84, lw, h); side13(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function plaza13(x, y, w, h) {
  sheet(x, y, w, h); drawChips(WAY13, way13, x + 14, y + 13); let hh = h * 0.42, Y = y + 50, b = fit13[way13], t = clock13; clipBox(x + 8, Y, w - 16, hh, 8, () => { noStroke(); fill(214, 230, 232); rect(x, Y, w, hh); hillBand(x, w, Y + hh * 0.3, 10, Y + hh, [198, 214, 180], 1); for (let i = 0; i < 8; i++) houseFront(x + w * (0.01 + i * 0.125), Y + hh * 0.4, w * 0.09, hh * 0.34, [[250, 232, 200], [240, 206, 180], [222, 226, 206]][i % 3], [REN, BIN, SORA][i % 3], 0.4); noStroke(); fill(236, 218, 184); rect(x, Y + hh * 0.4, w, hh); });
  folk13.map((p, i) => [p, i]).sort((a, b2) => a[0].py - b2[0].py).forEach(([p, i]) => { let c = i % 15, X = x + 34 + ((c + (i >= 15 ? 0.5 : 0)) * (w - 80)) / 15, YY = Y + hh * (i >= 15 ? 0.93 : 0.66) + p.py * 10, s = hh * 0.29, seen = seen13(b, p.x); if (Math.abs(X - (x + w / 2)) < 34 && i >= 15) return; personSide(X, YY, s, HUE13[p.g], X < x + w / 2 ? 1 : -1, null); let a = Math.sin(t * 5 + i) * 0.5, hx = X + s * 0.2 + p.x[0] * 5 * a, hy = YY - s * 0.78 - p.x[1] * 7 * a; stroke(240, 210, 180); strokeWeight(4); line(X + s * 0.1, YY - s * 0.6, hx, hy); noStroke(); fill(...(seen ? OKC : BADC)); ellipse(X, YY - s * 1.14, 13, 13); say(seen ? '○' : '×', X, YY - s * 1.14 + 4, PANEL, 12, CENTER); }); robotSide(x + w / 2, Y + hh * 0.96, hh * 0.42, Math.sin(t) > 0 ? 1 : -1, 0.9); let q = tally13[way13]; say('手をふる人（10 人ずつ）。赤 = 気づいてもらえない。これまで各 ' + q[3] + ' 人のうち　A ' + q[0] + '　B ' + q[1] + '　C ' + q[2], x + 20, Y + hh + 22, INK, 13);
  let sy = Y + hh + 36, sz = h - (sy - y) - 44, g = { x: x + 50, y: sy, w: w - 220, h: sz, x0: -3.4, x1: 3.4, y0: -3.2, y1: 3.2 }; noStroke(); fill(250, 243, 228); rect(g.x, g.y, g.w, g.h, 4); let D = way13 === 2 ? data13.concat(data13.extra) : data13; clipBox(g.x, g.y, g.w, g.h, 4, () => { let n = Math.hypot(b[1], b[2]), nx = b[1] / n, ny = b[2] / n, c = -b[0] / n, P = (s, o) => [gX2(g, nx * (c + o) - ny * s), gY2(g, ny * (c + o) + nx * s)]; noStroke(); fill(...PALG); let q = [P(-20, 0), P(20, 0), P(20, 20), P(-20, 20)]; quad(...q[0], ...q[1], ...q[2], ...q[3]); for (let d of D) { let X = gX2(g, d.x[0]), YY = gY2(g, d.x[1]), s = way13 === 1 ? [6, 9, 14][d.g] : 7; if (d.y) { noStroke(); fill(...HUE13[d.g], 210); ellipse(X, YY, s, s); } else { noFill(); stroke(...HUE13[d.g], 220); strokeWeight(1.6); ellipse(X, YY, s, s); } } stroke(...INK); strokeWeight(3); line(...P(-20, 0), ...P(20, 0)); });
  say('左右のふれ →', g.x + g.w, g.y + g.h + 20, DIMC, 13, RIGHT); push(); translate(g.x - 12, g.y + g.h); rotate(-Math.PI / 2); say('上下のふれ →', g.h, 0, DIMC, 13, RIGHT); pop(); let lx = g.x + g.w + 18; GROUP13.forEach((q, i) => { noStroke(); fill(...HUE13[i]); ellipse(lx + 6, sy + 14 + i * 24, 12, 12); say('グループ ' + q[0] + '　' + (q[1] + (way13 === 2 && i === 2 ? more13 : 0)) + ' 例', lx + 20, sy + 19 + i * 24, INK, 13); }); sayBox('ぬった丸 = 「来て」　白い丸 = ちがう身ぶり　緑の側 = ロボットが来る', lx, sy + 98, 138, DIMC, 12);
}
function gX2(g, v) { return g.x + ((v - g.x0) / (g.x1 - g.x0)) * g.w; }
function gY2(g, v) { return g.y + g.h - ((v - g.y0) / (g.y1 - g.y0)) * g.h; }
function side13(x, y, w, h) {
  sheet(x, y, w, h, 'グループごとの、外れの割合（計算）'); WAY13.forEach((n, i) => { let Y = y + 46 + i * 86, b = fit13[i]; if (i === way13) { noStroke(); fill(...PALK); rect(x + 10, Y - 2, w - 20, 82, 8); } say(n + (i === 2 ? '（＋' + more13 + '）' : ''), x + 18, Y + 15, INK, 14); say('例の割合でならすと ' + fmtN(100 * mean13(b), 1) + ' %', x + w - 18, Y + 15, DIMC, 13, RIGHT); for (let g = 0; g < 3; g++) { let e = err13(b, g); say(GROUP13[g][0], x + 24, Y + 35 + g * 18, INK, 13); hbar(x + 42, Y + 25 + g * 18, w - 110, 12, e / 0.5, HUE13[g]); say(fmtN(100 * e, 0) + ' %', x + w - 18, Y + 35 + g * 18, INK, 13, RIGHT); } });
  let y1 = y + 334; say('基準の選び方（Z）', x + 16, y1, INK, 15); sayFit(RULE13[rule13], x + 16, y1 + 24, w - 32, REND, 14); let T = cuts13(rule13), R = BASE13.map((p, g) => table13(T[g], p)), col = [x + 178, x + 178 + (w - 196) / 3, x + 178 + (2 * (w - 196)) / 3], bw = (w - 196) / 3 - 10; BASE13.forEach((p, g) => { say(GROUP13[g][0], col[g], y1 + 50, INK, 14); say('（来て ' + fmtN(100 * p, 0) + ' %）', col[g] + 14, y1 + 50, DIMC, 12); }); [['「来て」と出て、当たる', 'ppv'], ['見のがし', 'fn'], ['よけいな反応', 'fp']].forEach(([n, k], i) => { let Y = y1 + 82 + i * 44, v = R.map((r) => r[k]), eq = Math.max(...v) - Math.min(...v) < 0.005; sayFit(n, x + 16, Y, 156, INK, 13); say(eq ? 'そろう' : 'ちがう', x + 16, Y + 17, eq ? OKC : BADC, 13); v.forEach((q, g) => { say(fmtN(100 * q, 0) + ' %', col[g], Y, INK, 14); hbar(col[g], Y + 7, bw, 9, q, HUE13[g]); }); });
  sayBox('どちらをそろえるかは、計算では決まらない。使う場面と、困る人の声から決める。', x + 16, y1 + 228, w - 32, DIMC, 13);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; way13 = i; } return false; }
function keyPressed() {
  if (commonKey('who-benefits', restart13)) return false;
  if (key >= '1' && key <= '3') way13 = +key - 1; else if (key === RIGHT_ARROW) { more13 = Math.min(300, more13 + 20); way13 = 2; learn13(); } else if (key === LEFT_ARROW) { more13 = Math.max(0, more13 - 20); way13 = 2; learn13(); } else if (key === 'z' || key === 'Z') rule13 = 1 - rule13; else if (key === 'n' || key === 'N') { seed13++; learn13(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 のとき、全体の外れは小さいのに、C はどれくらい外れる？
// 2. ← → で C の例を足そう。C の外れが半分になるのは、何例から？
// 3. 線（まっすぐな境目）だけでは、3 つに同時に合わせきれない。ほかにできることは？
// 4. Z で基準をかえると、だれの何がふえる？ 呼んでも来ないのと、呼ばないのに来るのと、どちらが困る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let big = true, less = true, more = true, cost = true, keepM = more13; more13 = 120; for (let s = 1; s <= 5; s++) { seed13 = s; learn13(); let E = fit13.map((b) => [0, 1, 2].map((g) => err13(b, g))); if (!(E[0][2] > E[0][0] * 2 && E[0][2] > 0.12)) big = false; if (E[1][2] > E[0][2] * 0.8) less = false; if (E[2][2] > E[0][2] * 0.9) more = false; if (E[1][0] <= E[0][0]) cost = false; } seed13 = 1; learn13(); more13 = keepM; check('例の少ない C は、A の 2 倍より多く外れる', big); check('重みをそろえると、C の外れがへる', less); check('C の例を足しても、へる', more); check('引きかえ：重みをそろえると、A の外れは少しふえる', cost);
  rngPush(4); let b = fit13[0], n = 0, N = 12000; for (let i = 0; i < N; i++) { let y = i % 2, m = GROUP13[2][y ? 2 : 3], v = b[0] + b[1] * (m[0] + SD13 * randn()) + b[2] * (m[1] + SD13 * randn()); if (v > 0 !== !!y) n++; } rngPop(); check('ためした外れの割合が、ちょうどの計算に合う', near(n / N, err13(b, 2), 0.02)); let R0 = BASE13.map((p, g) => table13(cuts13(0)[g], p)), R1 = BASE13.map((p, g) => table13(cuts13(1)[g], p)), sp = (R, k) => Math.max(...R.map((r) => r[k])) - Math.min(...R.map((r) => r[k])); check('外れ方をそろえると当たる割合がちがい、当たる割合をそろえると外れ方がちがう', sp(R0, 'fn') < 1e-9 && sp(R0, 'fp') < 1e-9 && sp(R0, 'ppv') > 0.05 && sp(R1, 'ppv') < 1e-6 && sp(R1, 'fn') > 0.05);
  let bad = 0, both = 0, eq = (a, c, d, e) => a * e === c * d, P1 = 10, N1 = 10, P2 = 4, N2 = 16; for (let a = 0; a <= P1; a++) for (let f = 0; f <= N1; f++) for (let c = 0; c <= P2; c++) for (let e = 0; e <= N2; e++) { if (a + f === 0 || c + e === 0) continue; if (eq(a, a + f, c, c + e) && eq(a, P1, c, P2) && eq(f, N1, e, N2)) { both++; if (!((f === 0 && e === 0) || (a === 0 && c === 0))) bad++; } } check('人数の表を全部しらべても、3 つがそろうのは「よけいな反応 0」か「当たり 0」のときだけ', bad === 0 && both > 0); let id = true; for (let p of BASE13) for (let t of [0, 1, 2]) { let r = table13(t, p); if (!near(r.fp, ((p / (1 - p)) * (1 - r.ppv) * (1 - r.fn)) / r.ppv, 1e-9)) id = false; } check('4 つの割合をむすぶ式が成り立つ', id); reportSelfTest();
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
let townPic = null;
function townBg() {                      // 絵本の町のうしろ絵：空、丘、屋根の列（大きさが変わったときだけ描き直す）
  if (!townPic || townPic.width !== width || townPic.height !== height) {
    if (townPic) townPic.remove(); townPic = createGraphics(width, height); let g = townPic, c = g.drawingContext, W = width, H = height, sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, css([252, 246, 230])); sky.addColorStop(1, css([244, 226, 190])); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    g.noStroke(); g.fill(...KARA, 60); g.ellipse(W - 70, 34, 60, 60); for (let i = 0; i < 26; i++) { let x = W * 0.42 + i * W * 0.026, h = 14 + ((i * 7) % 5) * 5, w = W * 0.024; g.fill(...[REN, BIN, KARA, SORA][(i * 3) % 4], 24); g.rect(x, 60 - h, w, h); g.triangle(x - 3, 60 - h, x + w + 3, 60 - h, x + w / 2, 60 - h - 12); }
    g.fill(...BIN, 30); g.beginShape(); g.vertex(0, H); for (let x = 0; x <= W + 20; x += 20) g.vertex(x, H - 34 - 16 * Math.sin(x / 170) - 8 * Math.sin(x / 61)); g.vertex(W, H); g.endShape(CLOSE);
  }
  image(townPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな家の印）と、操作の説明
  noStroke(); fill(...KARA); rect(31, 31, 20, 15); fill(...REN); triangle(27, 32, 55, 32, 41, 18); fill(...BIN); rect(37, 37, 8, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 64, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 切り紙のような 1 枚の紙（ttl = 見出し）
  noStroke(); fill(...INK, 30); rect(x + 4, y + 5, w, h, 12); fill(...PANEL); rect(x, y, w, h, 12);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...BIN); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? REN : BIN)); ellipse(x + w * u, y, 16, 16);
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
// ---- 統計の小さな道具（相関、ばらつき、正規分布、ハッシュ）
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
// ---- 連立方程式
function solveLin(m0, b0) {              // 連立 1 次方程式（ガウスの消去法、行の入れかえつき）
  let n = b0.length, m = m0.map((r, i) => r.concat(b0[i]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r, i) => r[n] / r[i]);
}
// ---- 部屋を上から見る：v = { x, y, k }。(x, y) = 部屋の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 部屋（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
// ---- 絵の道具：町の人とロボット。Side = 横から（(x, y) = 足もと、s = 高さ）、Top = 上から（k = 1 m のピクセル数、th = 向き）
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。dir = −1 左向き、1 右向き、0 正面、gait = 足の動き
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.1, d = dir || 0; col = col || BIN; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.07); line(x - s * 0.045, y - s * 0.3, x - s * 0.055 - q, y - s * 0.03); line(x + s * 0.045, y - s * 0.3, x + s * 0.055 + q, y - s * 0.03);
  noStroke(); fill(...col); quad(x - s * 0.085, y - s * 0.7, x + s * 0.085, y - s * 0.7, x + s * 0.19, y - s * 0.24, x - s * 0.19, y - s * 0.24); fill(...mixCol(col, INK, 0.3)); rect(x - s * 0.1, y - s * 0.715, s * 0.2, s * 0.05, s * 0.02); stroke(...mixCol(col, INK, 0.3)); strokeWeight(s * 0.05); line(x + d * s * 0.03, y - s * 0.62, x + d * s * 0.1 + q * 0.5, y - s * 0.4); noStroke();
  fill(240, 210, 180); ellipse(x, y - s * 0.84, s * 0.25, s * 0.26); fill(84, 60, 50); arc(x - d * s * 0.015, y - s * 0.86, s * 0.28, s * 0.27, Math.PI, 2 * Math.PI); fill(...INK); ellipse(x + d * s * 0.05 - s * 0.035, y - s * 0.83, s * 0.022, s * 0.03); ellipse(x + d * s * 0.05 + s * 0.035, y - s * 0.83, s * 0.022, s * 0.03);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：からし色のポストのような形に、葉っぱのアンテナ。lit = むねの明かり 0〜1
  let d = dir || 0, w = s * 0.5; if (lit === undefined) lit = 0.6; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.62, s * 0.08); fill(...INK); ellipse(x - w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); ellipse(x + w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); stroke(...INK); strokeWeight(s * 0.022); line(x, y - s * 0.86, x, y - s * 0.96); noStroke(); fill(...BIN); push(); translate(x, y - s * 0.96); rotate(-0.5); ellipse(s * 0.05, 0, s * 0.12, s * 0.06); pop();
  fill(...KARA); rect(x - w / 2, y - s * 0.86, w, s * 0.76, w * 0.42, w * 0.42, s * 0.05, s * 0.05); fill(...mixCol(KARA, INK, 0.18)); rect(x - w / 2, y - s * 0.4, w, s * 0.035); fill(...PANEL); rect(x - w * 0.36 + d * w * 0.06, y - s * 0.74, w * 0.72, s * 0.27, s * 0.09); fill(...INK); ellipse(x + d * w * 0.14 - w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); ellipse(x + d * w * 0.14 + w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); fill(...mixCol(mixCol(KARA, INK, 0.45), [255, 246, 190], lit)); ellipse(x, y - s * 0.27, s * 0.1, s * 0.1); stroke(...mixCol(KARA, INK, 0.25)); strokeWeight(s * 0.05); line(x - w * 0.5, y - s * 0.36, x - w * 0.62, y - s * 0.22); line(x + w * 0.5, y - s * 0.36, x + w * 0.62, y - s * 0.22); noStroke();
}
function personTop(x, y, th, k, col, gait) {   // 上から見た人
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.5 * k, 0.5 * k); rotate(th); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(...INK); ellipse(q, -0.09 * k, 0.22 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.22 * k, 0.1 * k); } fill(...(col || BIN)); ellipse(0, 0, 0.3 * k, 0.52 * k); fill(84, 60, 50); ellipse(0, 0, 0.25 * k, 0.25 * k); fill(240, 210, 180); arc(0.02 * k, 0, 0.24 * k, 0.22 * k, -1.1, 1.1, CHORD); pop();
}
function robotTop(x, y, th, k) {         // 上から見たロボット
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.62 * k, 0.62 * k); rotate(th); fill(...INK); rect(-0.2 * k, -0.31 * k, 0.4 * k, 0.62 * k, 0.06 * k); fill(...KARA); rect(-0.26 * k, -0.25 * k, 0.52 * k, 0.5 * k, 0.16 * k); fill(...PANEL); rect(0.04 * k, -0.17 * k, 0.17 * k, 0.34 * k, 0.06 * k); fill(...INK); ellipse(0.14 * k, -0.08 * k, 0.05 * k, 0.07 * k); ellipse(0.14 * k, 0.08 * k, 0.05 * k, 0.07 * k); fill(...BIN); ellipse(-0.1 * k, 0, 0.14 * k, 0.08 * k); pop();
}
function sayTag(s, x, y, col, bgc) {      // ふきだし。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 20; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...INK, 26); rect(x - w / 2 + 2, y - 28, w, 24, 12); fill(...(bgc || [255, 255, 252])); rect(x - w / 2, y - 31, w, 25, 12); triangle(x - 6, y - 8, x + 6, y - 8, x, y); say(s, x, y - 14, col || INK, 13, CENTER);
}
// ---- 町の絵：家と木と丘
function houseFront(x, y, w, h, wall, roofC, lit) {   // (x, y) = 左下のかど。lit = 窓の明かり 0〜1
  noStroke(); fill(...INK, 24); rect(x + 4, y - h * 0.62 + 4, w, h * 0.62); fill(...mixCol(roofC, INK, 0.25)); rect(x + w * 0.7, y - h * 0.98, w * 0.12, h * 0.3); fill(...wall); rect(x, y - h * 0.64, w, h * 0.64); fill(...roofC); triangle(x - w * 0.08, y - h * 0.62, x + w * 1.08, y - h * 0.62, x + w / 2, y - h); fill(...mixCol(roofC, INK, 0.35)); rect(x + w * 0.39, y - h * 0.3, w * 0.22, h * 0.3, w * 0.1, w * 0.1, 0, 0); fill(...mixCol([92, 104, 118], [255, 222, 120], lit || 0)); rect(x + w * 0.1, y - h * 0.5, w * 0.2, h * 0.17, 2); rect(x + w * 0.7, y - h * 0.5, w * 0.2, h * 0.17, 2);
}
function treeAt(x, y, s, col) { noStroke(); fill(...INK, 24); ellipse(x, y, s * 0.6, s * 0.1); fill(122, 84, 58); rect(x - s * 0.05, y - s * 0.4, s * 0.1, s * 0.4); fill(...(col || BIN)); ellipse(x, y - s * 0.66, s * 0.56, s * 0.7); fill(255, 255, 255, 26); ellipse(x - s * 0.08, y - s * 0.74, s * 0.26, s * 0.36); }
function hillBand(x, w, y, amp, base, col, ph) { noStroke(); fill(...col); beginShape(); vertex(x, base); for (let i = 0; i <= 40; i++) vertex(x + (w * i) / 40, y - amp * Math.sin(i / 7 + (ph || 0)) - amp * 0.4 * Math.sin(i / 3.1 + 2 * (ph || 0))); vertex(x + w, base); endShape(CLOSE); }   // 丘
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? REND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
