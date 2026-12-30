// ============================================
// 00 1 つの望み、6 つの伝え方 ─ コップの運び方に、先生（合成）だけが知っている望みがある。お手本・手直し・比べる・点・止める・ことば。どれも、同じ望みの手がかりになる。
// 望み = 2 つの重み（手前／奥、高く／低く）の向き。6 つの伝え方それぞれに「この望みの人なら、こう答えやすい」という式を置き、ベイズの式で、輪の上の確からしさをしぼる。
// 答えには迷いがある（ロジスティックの形）。式の形も数も、この教材で決めた模型。
// 0 全部まぜる　1〜6 伝え方を 1 つに　← → 答えのはっきりさ　N 別の望み　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const KIND00 = ['お手本', '手直し', '比べる', '点', '止める', 'ことば'], NOTE00 = ['自分でやって見せる', '動きを押して直す', 'どちらがいい？に答える', '1〜5 点をつける', 'いやなら止める', '「もっと高く」など'];
const EASE00 = 3;                        // ★ 答えのはっきりさ（大きいほど、迷わない）
const TINT00 = [[204, 108, 70], [214, 150, 60], [112, 152, 92], [56, 92, 182], [186, 70, 90], [130, 96, 160]];
let ease00 = EASE00, only00 = -1, wish00 = 1, truth00 = 0, all00 = null, mine00 = [], used00 = [], now00 = null, clock00 = 0, turn00 = 0, gain00 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { ease00 = EASE00; only00 = -1; wish00 = 1; fresh00(); }
function fresh00() { seedRng(wish00 * 131 + 7); truth00 = 2 * Math.PI * rnd(); all00 = flatRing(); mine00 = KIND00.map(() => flatRing()); used00 = KIND00.map(() => 0); turn00 = 0; clock00 = 0; gain00 = KIND00.map((_, k) => typical00(k, ease00)); next00(); }

// ---- 伝え方ごとの場面と、答えの確率
function wayAt00(a, r) { return [r * Math.cos(a), r * Math.sin(a)]; }   // 動き = 2 つの特徴（手前、高さ）の点
const DEMO00 = Array.from({ length: 16 }, (_, i) => wayAt00((i * Math.PI) / 8, 1)), PUSH00 = Array.from({ length: 8 }, (_, i) => wayAt00((i * Math.PI) / 4, 0.8)), TALK00 = [[1, 0], [0, 1], [-1, 0], [0, -1]], SPOKEN00 = ['もっと手前', 'もっと高く', 'もっと奥', 'もっと低く'];
function scene00(k) { let a = 2 * Math.PI * rnd(), b = 2 * Math.PI * rnd(); return { a: wayAt00(a, 0.45 + 0.55 * rnd()), b: wayAt00(b, 0.45 + 0.55 * rnd()) }; }   // そのとき見せる動き
function table00(k, sc, ease, base) {    // [答え][望みの向き] の確率。base = どの動きにも足す一定の点
  let val = (w, f) => w[0] * f[0] + w[1] * f[1], soft = (list) => { let T = list.map(() => []); for (let w of RDIR) { let e = list.map((f) => Math.exp(ease * (val(w, f) + base))), s = sumOf(e); e.forEach((v, o) => T[o].push(v / s)); } return T; };
  if (k === 0) return soft(DEMO00); if (k === 1) return soft(PUSH00); if (k === 2) return soft([sc.a, sc.b]); if (k === 5) return soft(TALK00.map((f) => [f[0] * 0.7, f[1] * 0.7]));
  if (k === 3) { let cut = [-Infinity, -0.6, -0.2, 0.2, 0.6, Infinity]; return [0, 1, 2, 3, 4].map((o) => RDIR.map((w) => { let m = val(w, sc.a) + base, F = (c) => (c === Infinity ? 1 : c === -Infinity ? 0 : normCdf(((c - m) * ease) / 1.05)); return F(cut[o + 1]) - F(cut[o]); })); }
  let go = RDIR.map((w) => sigm(ease * 1.3 * (val(w, sc.a) + base))); return [go.map((v) => 1 - v), go];   // 止める、見まもる
}
function expectInfo00(p, T) { let s = 0; for (let L of T) { let q = sumOf(p.map((v, i) => v * L[i])); if (q > 1e-12) s += q * bitsOf(bayes(p, L)); } return bitsOf(p) - s; }   // 答えを聞く前に見こむ、へるビット数
function typical00(k, ease) { rngPush(500 + k); let s = 0, n = k === 2 || k === 3 || k === 4 ? 24 : 1; for (let i = 0; i < n; i++) s += expectInfo00(flatRing(), table00(k, scene00(k), ease, 0)); rngPop(); return s / n; }
function answer00(T, way) { let i = Math.round((way / (2 * Math.PI)) * RINGN) % RINGN, u = rnd(), o = 0; while (o < T.length - 1 && u > T[o][i]) { u -= T[o][i]; o++; } return o; }   // 植えた望みの人の答え
function next00() { let k = only00 < 0 ? turn00 % 6 : only00, sc = scene00(k), T = table00(k, sc, ease00, 0), o = answer00(T, truth00); now00 = { k, sc, o, t: 0, before: all00, like: T[o] }; }
function learn00() { let e = now00; all00 = bayes(all00, e.like); mine00[e.k] = bayes(mine00[e.k], e.like); used00[e.k]++; e.done = true; }

function draw() {
  let dt = frameSec(); now00.t += dt; if (now00.t > 1.3 && !now00.done) learn00(); if (now00.t > 2.1) { turn00++; if (turn00 >= 48) { wish00++; fresh00(); } else next00(); }
  roomBg(); hudTitle('1 つの望み、6 つの伝え方', '0 全部まぜる　1〜6 伝え方を 1 つに　← → 答えのはっきりさ　N 別の望み　A 自動　R はじめから　S 画像を保存');
  let ch = 178, h = height - 122 - ch, w = width - 60, wl = w * 0.6; desk00(30, 84, wl, h); belief00(30 + wl + 16, 84, w - wl - 16, h); let cw = (w - 50) / 6; for (let k = 0; k < 6; k++) card00(k, 30 + k * (cw + 10), 84 + h + 12, cw, ch - 16);
  say('先生も望みも合成。答えやすさの式は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function trace00(b, f, u) { let x = b.x0 + (b.x1 - b.x0) * u, a = Math.sin(Math.PI * u); return { x, y: b.y + f[0] * a * b.dy, z: (0.3 + 0.7 * (f[1] + 1) / 2) * a * b.dz + 4 }; }   // 動きの線（奥行きと高さ）
function path00(b, f, col, sw, upto) { let P = [], Q = []; for (let i = 0; i <= 40; i++) { let u = (i / 40) * (upto === undefined ? 1 : upto), p = trace00(b, f, u); P.push([p.x, p.y - p.z]); Q.push([p.x, p.y]); } stroke(70, 44, 24, 60); strokeWeight(3); polyline(Q); stroke(...col); strokeWeight(sw); polyline(P); return P[P.length - 1]; }
function desk00(x, y, w, h) {
  let e = now00, k = e.k, b = { x0: x + w * 0.3, x1: x + w * 0.76, y: y + h * 0.66, dy: h * 0.17, dz: h * 0.42 }; sheet(x, y, w, h); let top = y + h * 0.44; noStroke(); fill(...DESK); beginShape(); vertex(x + w * 0.13, top); vertex(x + w * 0.9, top); vertex(x + w * 0.97, y + h * 0.9); vertex(x + w * 0.05, y + h * 0.9); endShape(CLOSE); fill(...DESKD); rect(x + w * 0.05, y + h * 0.9, w * 0.92, 10, 0, 0, 8, 8);
  say('奥', x + w * 0.53, top + 18, MUSTD, 13, CENTER); say('手前', x + w * 0.53, y + h * 0.9 - 8, MUSTD, 13, CENTER); noStroke(); fill(255, 251, 241); ellipse(b.x1, b.y, 62, 26); stroke(...COB); strokeWeight(2); noFill(); ellipse(b.x1, b.y, 50, 20); clayMan(x + w * 0.9, y + h * 0.66, h * 0.52, NENDO[0], { l: e.t > 0.4 ? 1.1 : 0.4 });
  let u = clampv(e.t / 1.3, 0, 1), col = TINT00[k], end, say1 = '', cut = 1; if (k === 0) { path00(b, DEMO00[e.o], col, 5); end = trace00(b, DEMO00[e.o], u); say1 = 'こうやって運んでね'; }
  else if (k === 2) { path00(b, e.sc.a, e.o === 0 ? CLAY : [214, 190, 176], e.o === 0 ? 6 : 3); path00(b, e.sc.b, e.o === 1 ? COB : [180, 190, 214], e.o === 1 ? 6 : 3); for (let [q, s, c, uu] of [[e.sc.a, 'A', CLAYD, 0.36], [e.sc.b, 'B', COBD, 0.64]]) { let p = trace00(b, q, uu); noStroke(); fill(...PAPER); ellipse(p.x, p.y - p.z, 24, 24); say(s, p.x, p.y - p.z + 6, c, 16, CENTER); } end = trace00(b, e.o ? e.sc.b : e.sc.a, u); say1 = (e.o ? 'B' : 'A') + ' のほうがいい'; }
  else { let f = k === 5 ? [0, 0] : k === 1 ? [e.sc.a[0] * 0.5, e.sc.a[1] * 0.5] : e.sc.a; cut = k === 4 && e.o === 0 ? 0.55 : 1; path00(b, f, COB, 4, cut); end = trace00(b, f, Math.min(u, cut)); let m = trace00(b, f, 0.5); if (k === 1 || k === 5) { let d = k === 1 ? PUSH00[e.o] : TALK00[e.o], g = [clampv(f[0] + d[0] * 0.8, -1.1, 1.1), clampv(f[1] + d[1] * 0.8, -1.1, 1.1)]; path00(b, g, col, 5); let n = trace00(b, g, 0.5); arrowTo(m.x, m.y - m.z, n.x, n.y - n.z + 0.01, col, 5, 16); } say1 = k === 1 ? 'ここを、こっちへ' : k === 5 ? SPOKEN00[e.o] : k === 3 ? '★'.repeat(e.o + 1) + '☆'.repeat(4 - e.o) + ' ' + (e.o + 1) + ' 点' : e.o === 0 ? 'ストップ！' : '（見まもる）'; }
  clayBot(x + w * 0.16, y + h * 0.72, h * 0.46, { r: 1, l: 0.3, look: 0.8 }); noStroke(); fill(70, 44, 24, 50); ellipse(end.x, end.y, 26, 10); blob(end.x, end.y - end.z - 12, 24, 26, MUST, 6); fill(120, 70, 40); ellipse(end.x, end.y - end.z - 23, 18, 6);
  if (e.t > 0.35) bubble(say1, x + w * 0.88, y + h * 0.2, INK, k === 4 && e.o === 0 ? [250, 210, 204] : [255, 240, 206], 17, -0.7); say(KIND00[k] + '：' + NOTE00[k], x + 18, y + 30, INK, 18);
}
function belief00(x, y, w, h) {
  board(x, y, w, h, 'ロボットが思う「先生の望み」'); let r = Math.min(w * 0.22, h * 0.21), cx = x + w / 2, cy = y + h * 0.45; drawRing(cx, cy, r, all00, CHB, truth00, true); say('高く', cx, cy - r * 1.68, CHALKD, 13, CENTER); say('低く', cx, cy + r * 1.8, CHALKD, 13, CENTER); say('手前', cx + r * 1.66, cy + 5, CHALKD, 13); say('奥', cx - r * 1.66, cy + 5, CHALKD, 13, RIGHT);
  let H = bitsOf(all00), Y = y + h - 54; say('のこりのあいまいさ ' + fmtN(H, 1) + ' ビット（はじめ ' + fmtN(Math.log2(RINGN), 1) + '）', x + 20, Y, CHALK, 14); hbar(x + 20, Y + 9, w - 40, 9, H / Math.log2(RINGN), CHB, BOARDL); say('黄の星 = 植えた望み　向きのずれ ' + fmtN((turnGap(ringWay(all00), truth00) * 180) / Math.PI, 0) + '°　' + sumOf(used00) + ' 回', x + 20, Y + 36, CHALKD, 13);
}
function card00(k, x, y, w, h) {
  let on = now00.k === k; sheet(x, y, w, h); if (on) { noFill(); stroke(...TINT00[k]); strokeWeight(3); rect(x, y, w, h, 10); } say((k + 1) + ' ' + KIND00[k], x + 12, y + 24, INK, 15); say(used00[k] + ' 回', x + w - 12, y + 24, DIMC, 13, RIGHT); drawRing(x + w / 2, y + 86, 30, mine00[k], TINT00[k], truth00); say('1 回で平均 ' + fmtN(gain00[k], 2) + ' ビット', x + w / 2, y + h - 10, DIMC, 12, CENTER);
}
function mousePressed() { let cw = (width - 110) / 6; if (mouseY > height - 206 && mouseY < height - 40) { let k = Math.floor((mouseX - 30) / (cw + 10)); if (k >= 0 && k < 6) { only00 = k; autoOn = false; fresh00(); } } return false; }
function keyPressed() {
  if (commonKey('feedback-types', restart00)) { if (autoOn && only00 >= 0) { only00 = -1; fresh00(); } return false; } if (key >= '0' && key <= '6') only00 = +key - 1; else if (key === RIGHT_ARROW) ease00 = Math.min(8, ease00 + 1); else if (key === LEFT_ARROW) ease00 = Math.max(0, ease00 - 1); else if (key === 'n' || key === 'N') wish00++; else return false; autoOn = false; fresh00(); return false;
}

// やってみよう
// 1. 5（止める）だけで 20 回と、1（お手本）だけで 20 回。輪のしぼられ方は、どうちがう？
// 2. ← で「はっきりさ」を 0 に。どの伝え方も、手がかりにならなくなる
// 3. → で 8 にして、6（ことば）だけ。4 つのことばしかないと、細かい向きはわかる？
// 4. あなたなら、どの伝え方がいちばん楽？ 楽さと、伝わる量は同じ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; seedRng(5); let ks = rangeN(6), flat = flatRing(), scs = ks.map((k) => scene00(k)), Ts = ks.map((k) => table00(k, scs[k], 3, 0));
  check('どの伝え方も、答えの確率の合計は 1（どの望みでも）', Ts.every((T) => RDIR.every((_, i) => near(sumOf(T.map((L) => L[i])), 1, 1e-9)))); check('ベイズの式のあとも、輪の合計は 1', Ts.every((T) => T.every((L) => near(sumOf(bayes(flat, L)), 1, 1e-9))));
  let pk = bayes(flat, Ts[0][3]), good = true; for (let p of [flat, pk]) Ts.forEach((T) => { let g = expectInfo00(p, T); if (!(g > 1e-4 && g <= Math.log2(T.length) + 1e-9)) good = false; }); check('6 つとも、平均ではあいまいさがへる（答えの種類の数のビットまで）', good);
  let sharp = bayes(flat, table00(5, null, 8, 0)[1]), T2 = table00(2, { a: [0, -1], b: [0, 1] }, 3, 0); check('でも、思いがけない答え 1 回では、あいまいさがふえることもある', bitsOf(bayes(sharp, T2[0])) > bitsOf(sharp) + 0.05);
  let bad = 0; for (let k of ks) for (let t of [0.7, 2.6, 4.4]) { let p = flat; for (let i = 0; i < 80; i++) { let T = table00(k, scene00(k), 3, 0); p = bayes(p, T[answer00(T, t)]); } if (turnGap(ringWay(p), t) > 0.45) bad++; } check('80 回教えると、どの伝え方でも、植えた望みの向きにもどる', bad === 0);
  let gap = (k) => { let U = table00(k, scs[k], 3, 0.4); return Math.max(...U.map((L, o) => Math.max(...L.map((v, i) => Math.abs(v - Ts[k][o][i]))))); }; check('全部の動きに同じ点を足しても、えらぶ形（お手本・手直し・比べる・ことば）は変わらず、点と止めるは変わる', [0, 1, 2, 5].every((k) => gap(k) < 1e-9) && [3, 4].every((k) => gap(k) > 0.05));
  check('はっきりさ 0 なら、何も学べない', [0, 1, 2, 4, 5].every((k) => Math.abs(expectInfo00(flat, table00(k, scs[k], 0, 0))) < 1e-9)); let run = () => { seedRng(9); let p = flat; for (let i = 0; i < 12; i++) { let T = table00(i % 6, scene00(i % 6), 3, 0); p = bayes(p, T[answer00(T, 1)]); } return intHash([p]); }; check('同じ種なら、同じ結果', run() === run()); reportSelfTest();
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
function roomBg() {                      // 教室：クリーム色の壁に、窓からの光
  background(...CREAM); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.7, height); g.addColorStop(0, 'rgba(255,252,240,0.9)'); g.addColorStop(1, 'rgba(228,206,170,0.55)'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと、操作の説明
  noStroke(); fill(...CLAY); ellipse(37, 33, 19, 17); fill(...COB); ellipse(43, 28, 9, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 58, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 白い画用紙（ttl = 見出し）
  noStroke(); fill(90, 66, 40, 34); rect(x + 3, y + 4, w, h, 10); fill(...PAPER); rect(x, y, w, h, 10); if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function board(x, y, w, h, ttl) {        // 黒板（木のわくつき）。上の文字はチョークの色で
  noStroke(); fill(90, 66, 40, 40); rect(x + 3, y + 4, w, h, 8); fill(...WOOD); rect(x, y, w, h, 8); fill(...BOARD); rect(x + 7, y + 7, w - 14, h - 14, 4);
  let c = drawingContext; c.save(); c.strokeStyle = 'rgba(255,255,255,0.035)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 5; i++) { let q = y + 34 + ((h - 64) * i) / 4; c.moveTo(x + 30, q); c.lineTo(x + w - 36, q - 9); } c.stroke(); c.restore(); if (ttl) say(ttl, x + 20, y + 31, CHALK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) {   // 折り返す文字（行のはじめに 。や 、を置かない）
  let L = [''], z = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(z); textAlign(LEFT, BASELINE);
  for (let c of s) { let k = L.length - 1; if (c === '\n') L.push(''); else if (L[k] && textWidth(L[k] + c) > w && !'、。）」！？'.includes(c)) L.push(c); else L[k] += c; }
  L.forEach((t, i) => text(t, x, y + z * (0.9 + i * 1.5)));
}
function hbar(x, y, w, h, frac, col, back) { noStroke(); fill(...(back || LINEC)); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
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
// ---- 黒板のグラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  noStroke(); fill(255, 255, 255, 14); rect(g.x, g.y, g.w, g.h, 3); stroke(...CHALKD, 60); strokeWeight(1); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v)); stroke(...CHALKD); strokeWeight(1.5); line(g.x, g.y, g.x, g.y + g.h); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h);
  noStroke(); fill(...CHALKD); textSize(12); textAlign(CENTER, TOP); for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 5); textAlign(RIGHT, CENTER); for (let v of yt) text(+v.toPrecision(4), g.x - 6, gY(g, v));
  say(xl, g.x + g.w, g.y + g.h + 33, CHALK, 13, RIGHT); say(yl, g.x, g.y - 9, CHALK, 13);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }   // 点が 2 つ以上あるときだけ折れ線を描く
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = []; for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items, ink) { textAlign(LEFT, CENTER); for (let [c, s] of items) { stroke(...c); strokeWeight(4); line(x, y, x + 18, y); noStroke(); fill(...(ink || CHALK)); textSize(13); text(s, x + 26, y); y += 20; } textAlign(LEFT, BASELINE); }   // items = [[色, 名前], …]
// ---- 粘土の絵：人とロボット（前から・上から）、ふきだし、机
const NENDO = [[204, 108, 70], [214, 150, 84], [150, 120, 96], [176, 126, 138], [130, 142, 104], [190, 170, 130]];   // 粘土の色（色に意味はない）
function blob(x, y, w, h, col, r) {       // 粘土のかたまり：影の側と、光の当たる側
  let c = drawingContext, g = c.createRadialGradient(x - w * 0.18, y - h * 0.24, Math.max(1, w * 0.05), x, y, Math.max(w, h) * 0.72), d = mixCol(col, [40, 24, 24], 0.28), l = mixCol(col, [255, 250, 235], 0.34); g.addColorStop(0, css(l)); g.addColorStop(0.55, css(col)); g.addColorStop(1, css(d)); c.save(); c.fillStyle = g; c.beginPath(); if (r === undefined) c.ellipse(x, y, w / 2, h / 2, 0, 0, 7); else c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); c.restore();
}
function limb(pts, sw, col) { let c = drawingContext; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (let [q, k] of [[1, mixCol(col, [40, 24, 24], 0.25)], [0.62, mixCol(col, [255, 250, 235], 0.1)]]) { c.strokeStyle = css(k); c.lineWidth = sw * q; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } c.restore(); }   // 粘土のひも（うでなど）
function softShade(x, y, w, h) { noStroke(); fill(70, 44, 24, 26); ellipse(x, y, w * 1.15, h * 1.2); fill(70, 44, 24, 30); ellipse(x, y, w * 0.8, h * 0.8); }
function clayBot(x, y, s, o) {            // ロボット（前から）。(x, y) = 足もと、s = 高さ。o = { l, r（うで：0 = 下、1 = 横、2 = 上）, look（目の向き −1〜1）, lit, tilt }
  o = o || {}; let u = s / 100, L = o.l === undefined ? 0.35 : o.l, Q = o.r === undefined ? 0.35 : o.r, k = o.look || 0; softShade(x, y, 62 * u, 13 * u); push(); translate(x, y); rotate(o.tilt || 0);
  let arm = (d, v) => { let a = Math.PI / 2 - v * Math.PI / 2, ex = d * (22 + 14 * Math.cos(a)) * u, ey = (-48 + 14 * Math.sin(a)) * u; limb([[d * 20 * u, -48 * u], [ex, ey], [ex + d * 13 * Math.cos(a - 0.25) * u, ey + 13 * Math.sin(a - 0.25) * u]], 9 * u, COB); return [x + ex + d * 13 * Math.cos(a - 0.25) * u, y + ey + 13 * Math.sin(a - 0.25) * u]; };
  blob(0, -7 * u, 40 * u, 14 * u, [70, 66, 70], 7 * u); let hl = arm(-1, L), hr = arm(1, Q); blob(0, -34 * u, 44 * u, 46 * u, COB, 15 * u); blob(0, -73 * u, 50 * u, 32 * u, mixCol(COB, [255, 255, 255], 0.12), 13 * u); limb([[0, -88 * u], [0, -96 * u]], 3.5 * u, COB); blob(0, -98 * u, 8 * u, 8 * u, CLAY);
  noStroke(); fill(28, 34, 52); rect(-19 * u, -82 * u, 38 * u, 18 * u, 8 * u); fill(...mixCol([110, 130, 150], [255, 236, 160], o.lit === undefined ? 1 : o.lit)); ellipse((-8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); ellipse((8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); fill(...CREAM, 190); ellipse(0, -36 * u, 13 * u, 13 * u); pop(); return { hl, hr };   // 手の先の場所
}
function clayMan(x, y, s, col, o) {       // 粘土の人（前から。顔は描かない）。o は clayBot と同じ
  o = o || {}; col = col || NENDO[0]; let u = s / 100, h = {}; softShade(x, y, 52 * u, 12 * u); for (let [d, v, n] of [[-1, o.l === undefined ? 0.3 : o.l, 'hl'], [1, o.r === undefined ? 0.3 : o.r, 'hr']]) { let a = Math.PI / 2 - (v * Math.PI) / 2, ex = x + d * (15 + 15 * Math.cos(a)) * u, ey = y + (-54 + 15 * Math.sin(a)) * u, fx = ex + d * 12 * Math.cos(a - 0.2) * u, fy = ey + 12 * Math.sin(a - 0.2) * u; limb([[x + d * 13 * u, y - 54 * u], [ex, ey], [fx, fy]], 9 * u, mixCol(col, [40, 24, 24], 0.08)); h[n] = [fx, fy]; }
  noStroke(); blob(x, y - 32 * u, 38 * u, 62 * u, col, 18 * u); blob(x, y - 78 * u, 33 * u, 34 * u, mixCol(col, [255, 240, 220], 0.45)); return h;
}
function botTop(x, y, th, s, lit) {       // ロボット（上から）。s = 直径、三角の灯りが前
  noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s * 1.06, s); push(); translate(x, y); rotate(th); fill(60, 58, 64); rect(-s * 0.26, -s * 0.55, s * 0.52, s * 1.1, s * 0.1); pop(); blob(x, y, s, s, COB); push(); translate(x, y); rotate(th); noStroke(); fill(28, 34, 52); rect(s * 0.1, -s * 0.28, s * 0.22, s * 0.56, s * 0.1); fill(...mixCol([110, 130, 150], [255, 236, 160], lit === undefined ? 1 : lit)); ellipse(s * 0.21, -s * 0.13, s * 0.12, s * 0.12); ellipse(s * 0.21, s * 0.13, s * 0.12, s * 0.12); pop();
}
function manTop(x, y, th, s, col) { col = col || NENDO[0]; noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s, s); push(); translate(x, y); rotate(th); blob(0, 0, s * 0.56, s, col); blob(0, 0, s * 0.5, s * 0.5, mixCol(col, [255, 240, 220], 0.45)); noStroke(); fill(...mixCol(col, [40, 24, 24], 0.2)); triangle(s * 0.4, 0, s * 0.27, -s * 0.1, s * 0.27, s * 0.1); pop(); }   // 人（上から）
function bubble(s, x, y, col, bgc, sz, side) {   // ふきだし。(x, y) = 先。side = 1 なら右へ、−1 なら左へよせる
  sz = sz || 15; textSize(sz); let w = textWidth(s) + 24, h = sz + 18, bx = x - w / 2 + (side || 0) * (w / 2 - 18); noStroke(); fill(90, 66, 40, 30); rect(bx + 2, y - h - 7, w, h, 13); fill(...(bgc && bgc !== PAPER ? bgc : [255, 243, 212])); rect(bx, y - h - 9, w, h, 13); triangle(x - 6, y - 10, x + 6, y - 10, x, y); say(s, bx + 12, y - 9 - h / 2 + sz * 0.36, col || INK, sz);
}
function deskTop(x, y, w, h) { noStroke(); fill(90, 66, 40, 40); rect(x + 4, y + 6, w, h, 12); fill(...DESKD); rect(x, y, w, h, 12); fill(...DESK); rect(x, y, w, h - 7, 12); let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h - 7, 12); c.clip(); c.strokeStyle = 'rgba(150,110,66,0.17)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < h / 26; i++) { let q = y + 14 + i * 26; c.moveTo(x, q); c.bezierCurveTo(x + w * 0.3, q + 9, x + w * 0.6, q - 9, x + w, q + 4); } c.stroke(); c.restore(); }   // 木の机（上から）
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 望みの輪：望み = 2 つの重みの向き（長さは 1 に決める）。輪の上の RINGN 個の向きに、確からしさを置く
const RINGN = 120;
const RDIR = Array.from({ length: RINGN }, (_, i) => [Math.cos((2 * Math.PI * i) / RINGN), Math.sin((2 * Math.PI * i) / RINGN)]);   // 向き i の重み（横、たて）
function sigm(z) { return 1 / (1 + Math.exp(-clampv(z, -500, 500))); }   // ロジスティック関数
function flatRing() { return new Array(RINGN).fill(1 / RINGN); }           // 何も知らないとき
function bayes(p, like) { let q = p.map((v, i) => v * like[i]), s = sumOf(q); return s > 1e-300 ? q.map((v) => v / s) : p.slice(); }   // ベイズの式：かけて、合計を 1 に
function bitsOf(p) { let h = 0; for (let v of p) if (v > 0) h -= v * Math.log2(v); return h; }   // あいまいさ（エントロピー、ビット）
function ringMean(p) { let x = 0, y = 0; for (let i = 0; i < p.length; i++) { x += p[i] * RDIR[i][0]; y += p[i] * RDIR[i][1]; } return [x, y]; }   // 望みの平均（長さ ≤ 1。長いほど、はっきり）
function ringWay(p) { let m = ringMean(p); return Math.atan2(m[1], m[0]); }
function turnGap(a, b) { return Math.abs(angDiff(a, b)); }
function drawRing(cx, cy, r, p, col, truth, dark) {   // 輪の外へのびる棒 = 確からしさ。旗 = 植えた望み。矢印 = 見積もり
  let top = Math.max(...p), m = ringMean(p), c = drawingContext; noFill(); stroke(...(dark ? CHALKD : ASH)); strokeWeight(1.2); ellipse(cx, cy, 2 * r, 2 * r); c.save(); c.strokeStyle = css(col, 0.95); c.lineWidth = Math.max(1.5, (2 * Math.PI * r) / RINGN * 0.8); c.beginPath(); for (let i = 0; i < p.length; i++) { let h = r * 0.55 * Math.min(1, p[i] / Math.max(top, 0.02)), [a, b] = RDIR[i]; c.moveTo(cx + a * r, cy - b * r); c.lineTo(cx + a * (r + h), cy - b * (r + h)); } c.stroke(); c.restore();
  if (truth !== undefined && truth !== null) { let x = cx + Math.cos(truth) * r * 0.86, y = cy - Math.sin(truth) * r * 0.86; noStroke(); fill(...(dark ? CHY : MUSTD)); starAt(x, y, Math.max(6, r * 0.13)); } if (Math.hypot(...m) > 0.02) arrowTo(cx, cy, cx + m[0] * r * 0.74, cy - m[1] * r * 0.74, col, Math.max(2, r * 0.035), Math.max(8, r * 0.13));
}
function starAt(x, y, r) { beginShape(); for (let i = 0; i < 10; i++) { let a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; vertex(x + q * Math.cos(a), y + q * Math.sin(a)); } endShape(CLOSE); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? CLAYD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
