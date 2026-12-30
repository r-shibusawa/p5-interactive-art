// ============================================
// 11 案をひろげる ─ 花びんの案が 90 こ。点の高い順に 6 こ選ぶと、似た案ばかりになる。1 つ選ぶたびに「まだ似た案がない所」を大事にすると、案がひろがる。
// よさ F(選んだ組)= 全部の案について「選んだ中でいちばん似ているものとの似かた」の平均 + λ × 点の平均。足すほど、得する量はへっていく（劣モジュラ）。そういう F では、1 つずつ欲ばりに選んでも、かならず最高の (1 − 1/e) ≒ 63 % 以上になる。
// 引きずられる模型（この教材で決めた模型）：合成の作り手 40 人の次の案は、見せられた案のうち近いものへ、強さ w だけ引きよせられる。
// 1〜3 選び方　← → 点の重み λ　↑↓ 見せる数　Z X 引きずられる強さ　N 別の案　花びんをクリック = はじめの 1 つに　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const MANY11 = 90, WAY11 = ['点の高い順', 'ひろがりも大事に', 'でたらめ'], NEAR11 = 0.16;   // ★ 案の数、似ているとみなす広さ
let way11 = 0, lam11 = 0.3, show11 = 6, pull11 = 0.6, seed11 = 1, clock11 = 0, idea11 = [], picks11 = [], first11 = -1, next11 = [], tile11 = [], wide11 = [], age11 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { way11 = 0; lam11 = 0.3; show11 = 6; pull11 = 0.6; seed11 = 1; clock11 = 0; fresh11(); }
function fresh11() { first11 = -1; idea11 = make11(MANY11, seed11); pick11(); }
function pick11() { picks11 = choose11(idea11, show11, way11, lam11, first11); next11 = ideas11(picks11.map((i) => idea11[i]), pull11, 5); wide11 = [0, 1, 2].map((k) => { let p = choose11(idea11, show11, k, lam11, first11); return { cover: cover11(idea11, p), good: meanOf(p.map((i) => idea11[i].q)), after: spread11(ideas11(p.map((i) => idea11[i]), pull11, 5)) }; }); age11 = 0; }

// ---- 案：u = 細い〜ふっくら、v = 口がせまい〜広い（0〜1）。q = 点（この教材で決めた、2 つの山）
function make11(n, seed) { rngPush(seed * 41 + 2); let r = rangeN(n).map(() => { let u = rnd(), v = rnd(), g = (a, b, s) => Math.exp(-((u - a) ** 2 + (v - b) ** 2) / (2 * s * s)); return { u, v, q: clampv(0.95 * g(0.72, 0.3, 0.17) + 0.72 * g(0.2, 0.75, 0.14) + 0.15 + 0.08 * randn(), 0, 1), ink: rndInt(3) }; }); rngPop(); return r; }
function like11(a, b) { return Math.exp(-((a.u - b.u) ** 2 + (a.v - b.v) ** 2) / (2 * NEAR11 * NEAR11)); }   // 似かた 0〜1
function cover11(A, S) { return S.length ? meanOf(A.map((a) => Math.max(...S.map((i) => like11(a, A[i]))))) : 0; }
function score11(A, S, lam) { return cover11(A, S) + (lam * sumOf(S.map((i) => A[i].q))) / Math.max(1, show11); }
function choose11(A, k, way, lam, first) {   // 選ぶ番号の列
  let S = first >= 0 ? [first] : []; if (way === 0) { for (let i of rangeN(A.length).sort((a, b) => A[b].q - A[a].q || a - b)) if (S.length < k && !S.includes(i)) S.push(i); return S; }
  if (way === 2) { rngPush(seed11 * 7 + 1); while (S.length < k) { let i = rndInt(A.length); if (!S.includes(i)) S.push(i); } rngPop(); return S; }
  let top = A.map((a) => (S.length ? like11(a, A[S[0]]) : 0)); while (S.length < k) { let b = -1, m = -1; for (let i = 0; i < A.length; i++) if (!S.includes(i)) { let g = 0; for (let j = 0; j < A.length; j++) g += Math.max(0, like11(A[j], A[i]) - top[j]); g = g / A.length + (lam * A[i].q) / Math.max(1, show11); if (g > m + 1e-12) { m = g; b = i; } } S.push(b); top = top.map((t, j) => Math.max(t, like11(A[j], A[b]))); } return S;
}
// ---- 合成の作り手：自分の案（一様なくじ）が、いちばん近い見本へ w だけ引きよせられる
function ideas11(shown, w, seed) { rngPush(seed * 1009); let r = rangeN(40).map(() => { let o = { u: rnd(), v: rnd() }, e = 0.03, b = shown.length ? shown[argMax(shown.map((s) => like11(o, s) + 1e-9 / (1e-9 + (s.u - o.u) ** 2 + (s.v - o.v) ** 2)))] : o; return { u: clampv(o.u + (b.u - o.u) * w + e * randn(), 0, 1), v: clampv(o.v + (b.v - o.v) * w + e * randn(), 0, 1), ink: 0 }; }); rngPop(); return r; }
function spread11(P) { let s = new Set(P.map((p) => Math.min(5, Math.floor(p.u * 6)) + 6 * Math.min(5, Math.floor(p.v * 6)))); return s.size / 36; }   // 6 × 6 の区画のうち、案のある区画の割合

function draw() {
  let dt = frameSec(); age11 += dt; if (autoOn) { clock11 += dt; let k = [0, 1, 1, 2][Math.floor(clock11 / 6) % 4], l = Math.floor(clock11 / 6) % 4 === 2 ? 1.5 : 0.3; if (k !== way11 || l !== lam11) { way11 = k; lam11 = l; pick11(); } }
  printBg(); hudTitle('案をひろげる', '1〜3 選び方　← → 点の重み λ　↑↓ 見せる数　Z X 引きずられる強さ　N 別の案　クリック = はじめの 1 つに　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.6, h = height - 124, gh = h * 0.44; drawChips(WAY11, way11, 30, 80); show11g(30, 118, lw, gh); all11(30, 118 + gh + 14, lw, h - gh - 48); side11(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function vase11(a, x, y, s, col) {       // 花びん。(x, y) = 底のまん中、s = 高さ。u と v から輪かくを作る
  let R = (t) => { let belly = 0.1 + 0.3 * a.u, mouth = 0.05 + 0.24 * a.v, base = 0.11 + 0.06 * a.u, b = Math.sin(Math.PI * Math.pow(t, 0.85)); return s * (base * (1 - t) ** 3 + belly * b * (1 - 0.35 * t) + mouth * t ** 5 + 0.045 * (1 - b)); }; noStroke(); fill(...col); beginShape(); for (let i = 0; i <= 24; i++) vertex(x + R(i / 24), y - (s * i) / 24); for (let i = 24; i >= 0; i--) vertex(x - R(i / 24), y - (s * i) / 24); endShape(CLOSE);
  if (s > 60) { fill(255, 255, 255, 70); for (let t of [0.3, 0.42, 0.72]) rect(x - R(t), y - s * t, 2 * R(t), s * 0.035); fill(...mixCol(col, INK, 0.35)); ellipse(x, y - s, 2 * R(1), s * 0.05); }
}
function show11g(x, y, w, h) {           // 上：見せる案
  sheet(x, y, w, h, '人に見せる ' + picks11.length + ' 案（' + WAY11[way11] + '）'); let n = picks11.length, cw = (w - 36) / n, s = Math.min(h - 96, cw * 1.25); noStroke(); fill(...PALM); rect(x + 14, y + h - 42, w - 28, 8, 3); picks11.forEach((i, k) => { let a = idea11[i], u = smooth01((age11 - k * 0.12) / 0.3), X = x + 18 + (k + 0.5) * cw; vase11(a, X, y + h - 42 - (1 - u) * 14, s * (0.7 + 0.3 * u), [INKO, INKB, INKM][a.ink]); say('点 ' + fmtN(a.q * 100, 0), X, y + h - 14, DIMC, 13, CENTER); if (i === first11) say('はじめ', X, y + 42, TXO, 12, CENTER); });
}
function all11(x, y, w, h) {             // 下：全部の案
  sheet(x, y, w, h, '全部の案（色つき = 見せた案、こいほど見せた案に似ている）'); let nx = 18, ny = 5, cw = (w - 28) / nx, ch = (h - 48) / ny; tile11 = []; idea11.forEach((a, i) => { let X = x + 14 + (i % nx) * cw, Y = y + 38 + Math.floor(i / nx) * ch, on = picks11.includes(i), c = Math.max(...picks11.map((j) => like11(a, idea11[j]))); tile11.push([X, Y, cw, ch]); if (on) { noStroke(); fill(...PALO); rect(X + 1, Y + 1, cw - 2, ch - 2, 5); } vase11(a, X + cw / 2, Y + ch - 5, Math.min(ch - 12, cw * 1.3), on ? [INKO, INKB, INKM][a.ink] : mixCol([228, 222, 208], [130, 150, 186], c)); });
}
function side11(x, y, w, h) {
  sheet(x, y, w, h, '案の地図と、次に出てくる案'); let s = Math.min(w - 70, h * 0.42), x0 = x + 44, y0 = y + 42, P = (p) => [x0 + p.u * s, y0 + s - p.v * s]; stroke(...LINEC); strokeWeight(1); fill(250, 246, 235); rect(x0, y0, s, s, 6); clipBox(x0, y0, s, s, 6, () => { noStroke(); for (let i of picks11) { let [X, Y] = P(idea11[i]); fill(...INKB, 34); ellipse(X, Y, NEAR11 * 2.6 * s, NEAR11 * 2.6 * s); } });
  for (let a of idea11) { let [X, Y] = P(a); noStroke(); fill(...mixCol([214, 208, 196], [110, 104, 110], a.q)); ellipse(X, Y, 5, 5); } for (let a of next11) { let [X, Y] = P(a); noFill(); stroke(...INKO); strokeWeight(1.6); ellipse(X, Y, 9, 9); } for (let i of picks11) { let [X, Y] = P(idea11[i]); noStroke(); fill(...INKB); ellipse(X, Y, 13, 13); } say('細い → ふっくら', x0 + s, y0 + s + 18, DIMC, 12, RIGHT); push(); translate(x0 - 8, y0 + s); rotate(-Math.PI / 2); say('口がせまい → 広い', 0, 0, DIMC, 12); pop(); say('● 見せた案', x0, y0 + s + 36, INKB, 13); say('○ 作り手 40 人の次の案', x0 + 92, y0 + s + 36, TXO, 13);
  let Y = y0 + s + 68; say('見せた案の点・ひろがり・次の案のひろがり', x + 18, Y, INK, 13); WAY11.forEach((n, k) => { let yy = Y + 26 + k * 48, r = wide11[k]; if (k === way11) { noStroke(); fill(...PALO); rect(x + 10, yy - 16, w - 20, 44, 8); } say(n, x + 18, yy, INK, 13); [[r.good, INKM], [r.cover, INKB], [r.after, INKO]].forEach(([v, c], j) => { let bx = x + 18 + (j * (w - 36)) / 3; hbar(bx, yy + 8, (w - 36) / 3 - 48, 11, v, c); say(fmtN(v * 100, 0), bx + (w - 36) / 3 - 42, yy + 18, INK, 13); }); });
  let y2 = Y + 190; say('点の重み λ ' + fmtN(lam11, 1) + '　見せる数 ' + show11 + '　引きずられる強さ ' + fmtN(pull11, 1), x + 18, y2, INK, 13); if (y2 + 60 < y + h) sayBox('最初に見た案は、次の案を引っぱる。だから、はじめに見せる案は、ひろげておく。', x + 18, y2 + 22, w - 36, DIMC, 13);
}
function mousePressed() { let k = chipHit(); if (k >= 0) { autoOn = false; way11 = k; pick11(); return false; } let i = tile11.findIndex((b) => inBox(mouseX, mouseY, b)); if (i >= 0) { autoOn = false; first11 = first11 === i ? -1 : i; pick11(); } return false; }
function keyPressed() {
  if (commonKey('variation-grid', restart11)) return false;
  if (key >= '1' && key <= '3') way11 = +key - 1; else if (key === RIGHT_ARROW) lam11 = Math.min(3, Math.round((lam11 + 0.3) * 10) / 10); else if (key === LEFT_ARROW) lam11 = Math.max(0, Math.round((lam11 - 0.3) * 10) / 10); else if (key === UP_ARROW) show11 = Math.min(10, show11 + 1); else if (key === DOWN_ARROW) show11 = Math.max(2, show11 - 1);
  else if (key === 'x' || key === 'X') pull11 = Math.min(1, Math.round((pull11 + 0.1) * 10) / 10); else if (key === 'z' || key === 'Z') pull11 = Math.max(0, Math.round((pull11 - 0.1) * 10) / 10); else if (key === 'n' || key === 'N') { seed11++; autoOn = false; fresh11(); return false; } else return false;
  autoOn = false; pick11(); return false;
}

// やってみよう
// 1. 1 と 2 を切りかえて、見せる 6 案の点とひろがりをくらべよう。点はどれだけ下がる？
// 2. λ を 3 まで上げると、2 は何に近づく？ 0 では？
// 3. X で引きずられる強さを 1 にすると、だいだいの輪はどこに集まる？
// 4. 自分の案を先に出してから、しくみの案を見る。順番を変えると、何がちがうだろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let keep = [show11, seed11], ok = true, sub = true, mono = true, worst = 1; show11 = 3; seed11 = 1; const E = 1 - 1 / Math.E;
  for (let t = 0; t < 12; t++) { let A = make11(13, 500 + t), lam = [0, 0.3, 2][t % 3], best = 0; for (let a = 0; a < 13; a++) for (let b = a + 1; b < 13; b++) for (let c = b + 1; c < 13; c++) best = Math.max(best, score11(A, [a, b, c], lam)); let g = score11(A, choose11(A, 3, 1, lam, -1), lam); if (g < E * best - 1e-9 || g > best + 1e-9) ok = false; worst = Math.min(worst, g / best); }
  check('1 つずつ欲ばりに選んだ F は、全部の組をためした最高の 63 % 以上で、最高はこえない（12 回）', ok); check('じっさいには、最高の 90 % 以上に届いている', worst > 0.9);
  let A = make11(7, 9), F = rangeN(128).map((m) => score11(A, rangeN(7).filter((i) => (m >> i) & 1), 0.5)); for (let s = 0; s < 128; s++) for (let t = 0; t < 128; t++) if ((s & t) === s) for (let i = 0; i < 7; i++) if (!((t >> i) & 1)) { let a = F[s | (1 << i)] - F[s], b = F[t | (1 << i)] - F[t]; if (b > a + 1e-9) sub = false; if (a < -1e-12) mono = false; } check('F は、足すほど増えるが、増え方はへっていく（7 案の部分の組を全部調べた）', sub && mono);
  show11 = 6; let W = [0, 0, 0], Q = [0, 0, 0]; for (let s = 1; s <= 10; s++) { seed11 = s; let B = make11(MANY11, s); for (let k = 0; k < 3; k++) { let p = choose11(B, 6, k, 0.3, -1); W[k] += cover11(B, p) / 10; Q[k] += meanOf(p.map((i) => B[i].q)) / 10; if (new Set(p).size !== 6) ok = false; } } check('ひろがりは「ひろがりも大事に」、点は「点の高い順」がいちばん', ok && W[1] > W[0] + 0.1 && W[1] > W[2] && Q[0] > Q[1] && Q[0] > Q[2]);
  let B = make11(MANY11, 3), hi = choose11(B, 6, 1, 1000, -1), tp = choose11(B, 6, 0, 0, -1), key6 = (a) => a.slice().sort((x, y) => x - y).join(); check('点の重みをとても大きくすると、点の高い順と同じ組になる', key6(hi) === key6(tp)); let s0 = tp.map((i) => B[i]), s1 = choose11(B, 6, 1, 0.3, -1).map((i) => B[i]), m = (s, w) => meanOf([1, 2, 3, 4, 5, 6].map((k) => spread11(ideas11(s, w, k)))); check('引きずられる強さが 0 なら、何を見せても次の案は同じ', JSON.stringify(ideas11(s0, 0, 4)) === JSON.stringify(ideas11(s1, 0, 4))); check('強く引きずられるほど次の案はせまく、ひろげて見せるとせばまりにくい', m(s0, 0.8) < m(s0, 0.2) - 0.1 && m(s1, 0.8) > m(s0, 0.8)); let p = choose11(B, 6, 1, 0.3, 17); check('はじめの 1 つを決めると、それは残り、似た案はよけられる', p[0] === 17 && p.slice(1).every((i) => like11(B[i], B[17]) < 0.9)); [show11, seed11] = keep; reportSelfTest();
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
