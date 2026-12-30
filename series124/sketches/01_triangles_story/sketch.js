// ============================================
// 01 三角と丸のお話 ─ ただの三角と丸が、動くだけ。それなのに、追う・逃げる・かばう、という物語が見えてくる（ハイダーとジンメルの考え方。絵と規則は自作）。
// 「見える物語」は、動く向きが相手の方か、その反対かで計算する。でも、散歩する丸のあとをだれかがつけるだけで、丸は「逃げている」ように見える。
// 本当の規則は、動きを見るだけでは決まらない。「もしも相手がいなかったら」をためすと、はっきりする（うすい影 = 相手を消したときの動き）。
// 1〜4 お話　Z 形をえらぶ　← → その形の規則　↑↓ その形の速さ　M 別の日の動きとまぜる　T もしもの影　N 別のはじまり　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const ROOM01 = [10, 6.4], DT01 = 1 / 60, SHAPE01 = ['大きい三角', '小さい三角', '丸'], SIZE01 = [0.62, 0.36, 0.34];
const RULE01 = ['待つ', '散歩', '追う', '逃げる', '間に入る'], NEAR01 = 0.95;                  // 追いついたと見なす距離（m）
const STORY01 = [                         // ★ お話：形ごとに [規則, 相手, 速さ（m/秒）]
  ['追いかけっこ', [[2, 1, 1.5], [3, 0, 1.35], [0, 0, 0.8]]], ['かばう', [[2, 1, 1.0], [3, 0, 0.9], [4, 0, 1.9]]], ['ついていく', [[0, 1, 1], [2, 2, 1.3], [1, 1, 1.1]]], ['てんでに散歩', [[1, 1, 0.9], [1, 0, 1.2], [1, 0, 1.0]]]];
let tale01 = 0, cast01 = null, seed01 = 1, pick01 = 1, mix01 = false, ghost01 = true, acc01 = 0, clock01 = 0, log01 = [], twin01 = null, other01 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { seed01 = 1; pick01 = 1; mix01 = false; ghost01 = true; clock01 = 0; open01(0); }
function open01(i) { tale01 = i; cast01 = begin01(STORY01[i][1], seed01); other01 = begin01(STORY01[i][1], seed01 + 500); log01 = []; twin01 = null; acc01 = 0; }

// ---- 動きの規則（1/60 秒ずつ。場所 += 速さ × 向き × きざみ）
function begin01(rules, seed) { seedRng(3100 + seed); return { t: 0, off: -1, s: rules.map((r, i) => ({ rule: r[0], to: r[1], v: r[2], x: 1.6 + i * 3 + rndRange(-0.8, 0.8), y: rndRange(1.2, 5.2), vx: 0, vy: 0, th: rndRange(-3, 3), rush: 0, rng: (seed * 977 + i * 7919 + 13) >>> 0 })) }; }
function copy01(c, off) { return { t: c.t, off, s: c.s.map((q) => ({ ...q })) }; }        // off = 消しておく形の番号
function tick01(c) {
  let V = c.s.map((a, i) => {
    let o = c.s[a.to], gone = a.to === c.off, keep = rngState; rngState = a.rng; a.th += randn() * 0.09; a.rng = rngState; rngState = keep;   // 散歩の向きは、形ごとの乱数で少しずつ変わる
    let wall = [Math.max(0, 1 - a.x) - Math.max(0, a.x - ROOM01[0] + 1), Math.max(0, 1 - a.y) - Math.max(0, a.y - ROOM01[1] + 1)], d = Math.hypot(o.x - a.x, o.y - a.y) || 1e-9, u = [(o.x - a.x) / d, (o.y - a.y) / d], v = a.v, w = null;
    if (a.rule === 1) { if (wall[0] || wall[1]) a.th += 0.06 * Math.sign(angDiff(Math.atan2(wall[1], wall[0]), a.th)) * (1 + Math.abs(wall[0]) + Math.abs(wall[1])); w = [Math.cos(a.th), Math.sin(a.th)]; }
    if (a.rule === 2 && !gone && d > NEAR01 * 0.85) w = u;
    if (a.rule === 3 && !gone) { if (d < NEAR01 && a.rush <= 0) a.rush = 1.3; if (a.rush > 0) { a.rush -= DT01; v *= 2.3; } w = [-u[0] + 2.4 * wall[0], -u[1] + 2.4 * wall[1]]; if (wall[0] || wall[1]) { let side = (ROOM01[0] / 2 - a.x) * -u[1] + (ROOM01[1] / 2 - a.y) * u[0] > 0 ? 1 : -1; w[0] += -u[1] * side * 1.3; w[1] += u[0] * side * 1.3; } }   // 角に追いつめられないよう、広い側へ回りこむ
    if (a.rule === 4) { let [p, q] = c.s.filter((_, j) => j !== i), mx = (p.x + 1.6 * q.x) / 2.6 - a.x, my = (p.y + 1.6 * q.y) / 2.6 - a.y, m = Math.hypot(mx, my); if (m > 0.06) w = [mx / m, my / m]; v = Math.min(v, m / DT01 / 8); }
    let L = w ? Math.hypot(w[0], w[1]) : 0; return L > 1e-9 ? [(w[0] / L) * v, (w[1] / L) * v] : [0, 0];
  });
  c.s.forEach((a, i) => { let x = a.x, y = a.y, r = SIZE01[i]; a.x = clampv(x + V[i][0] * DT01, r, ROOM01[0] - r); a.y = clampv(y + V[i][1] * DT01, r, ROOM01[1] - r); a.vx = (a.x - x) / DT01; a.vy = (a.y - y) / DT01; }); c.t += DT01;
}
// ---- 見える物語：向かっていく度合い（+1 = まっすぐ相手へ、−1 = まっすぐ離れる）
function toward01(rows, i, j) { let s = 0, w = 0; for (let r of rows) { let a = r[i], o = r[j], d = Math.hypot(o[0] - a[0], o[1] - a[1]) || 1e-9, v = Math.hypot(a[2], a[3]); s += (a[2] * (o[0] - a[0]) + a[3] * (o[1] - a[1])) / d; w += v; } return w > rows.length * 0.02 ? s / w : 0; }
function seen01(a, b) { let f = (v) => (v > 0.4 ? 1 : v < -0.4 ? -1 : 0), p = f(a), q = f(b); return p === 1 && q === -1 ? 1 : p === -1 && q === 1 ? 2 : p === 1 && q === 1 ? 3 : p === 1 ? 4 : q === 1 ? 5 : p === -1 && q === -1 ? 6 : 0; }
function tell01(k, A, B) { return [A + 'と' + B + 'は、知らんぷり', A + 'が、' + B + 'を追いかける', B + 'が、' + A + 'を追いかける', A + 'と' + B + 'は、会いたい', A + 'が、' + B + 'に近づく', B + 'が、' + A + 'に近づく', A + 'と' + B + 'は、離れたい'][k]; }
function rowOf01(c, o) { return c.s.map((a, i) => { if (o && i === 1) { let q = o.s[1]; return [ROOM01[0] - q.x, q.y, -q.vx, q.vy]; } return [a.x, a.y, a.vx, a.vy]; }); }   // o があれば、小さい三角だけ「別の日」の動きに（左右さかさ）
function replies01(c, i, j) { let A = copy01(c, -1), B = copy01(c, j); for (let k = 0; k < 150; k++) { tick01(A); tick01(B); } return Math.hypot(A.s[i].x - B.s[i].x, A.s[i].y - B.s[i].y); }   // もしも j がいなかったら、2.5 秒後の i はどれだけずれる？

function draw() {
  let dt = frameSec(); clock01 += dt; if (autoOn) { let q = Math.floor(clock01 / 11) % 5, m = q === 1; if (q < 5 && ([0, 0, 1, 2, 3][q] !== tale01 || m !== mix01)) { mix01 = m; open01([0, 0, 1, 2, 3][q]); } pick01 = [1, 1, 2, 2, 0][q]; }
  acc01 += dt; while (acc01 >= DT01) { acc01 -= DT01; tick01(cast01); tick01(other01); if (Math.round(cast01.t / DT01) % 3 === 0) { log01.push(rowOf01(cast01, mix01 ? other01 : null)); if (log01.length > 160) log01.shift(); } }
  if (frameCount % 30 === 0 || !twin01) { twin01 = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 0 : replies01(cast01, i, j)))); }
  townBg(); hudTitle('三角と丸のお話', '1〜4 お話　Z 形をえらぶ　← → その形の規則　↑↓ 速さ　M 別の日の動きとまぜる　T もしもの影　N 別のはじまり　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.63, h = height - 124; stage01(30, 84, lw, h); side01(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function shape01(i, X, Y, k, vx, vy, a) { let r = SIZE01[i] * k, f = Math.atan2(vy, vx), mv = Math.hypot(vx, vy) > 0.05; noStroke(); if (a > 200) { fill(...INK, 26); ellipse(X + r * 0.12, Y + r * 0.2, r * 1.9, r * 1.8); } fill(...[REN, BIN, KARA][i], a); if (i === 2) ellipse(X, Y, r * 2, r * 2); else { push(); translate(X, Y); rotate(mv ? f + Math.PI / 2 : 0); triangle(0, -r * 1.15, r, r * 0.8, -r, r * 0.8); pop(); } }
function stage01(x, y, w, h) {            // 紙芝居の舞台
  sheet(x, y, w, h); let b = [x + 14, y + 60, w - 28, h - 132], v = fitView(b, ...ROOM01), k = v.k, bx = [mX(v, 0), mY(v, 0), ROOM01[0] * k, ROOM01[1] * k]; noStroke(); fill(...mixCol(REN, INK, 0.25)); rect(bx[0] - 9, bx[1] - 9, bx[2] + 18, bx[3] + 18, 8);
  clipBox(...bx, 4, () => { noStroke(); fill(248, 236, 208); rect(...bx); hillBand(bx[0], bx[2], bx[1] + bx[3] * 0.32, 14, bx[1] + bx[3], [232, 224, 186], 0.6); hillBand(bx[0], bx[2], bx[1] + bx[3] * 0.66, 11, bx[1] + bx[3], [222, 218, 178], 2.7);
    for (let i = 0; i < 5; i++) houseFront(bx[0] + bx[2] * (0.05 + i * 0.2), bx[1] + bx[3] * 0.3, bx[2] * 0.09, bx[3] * 0.2, [244, 228, 196], mixCol([REN, SORA, BIN][i % 3], [244, 228, 196], 0.55), 0); for (let i = 0; i < 7; i++) treeAt(bx[0] + bx[2] * (0.02 + i * 0.16), bx[1] + bx[3] * (i % 2 ? 1.04 : 0.34), bx[3] * 0.15, mixCol(BIN, [232, 224, 186], 0.6));
    [0, 1, 2].forEach((i) => log01.forEach((r, n) => { if (n % 4 || n < 40) return; noStroke(); fill(...[REN, BIN, KARA][i], (n / log01.length) * 70); ellipse(mX(v, r[i][0]), mY(v, r[i][1]), 7, 7); }));
    if (ghost01 && !mix01) { let i = pick01, a = cast01.s[i], j = a.rule === 4 ? 0 : a.to, B = copy01(cast01, j), pts = []; for (let q = 0; q < 90; q++) { tick01(B); if (q % 10 === 9) pts.push([mX(v, B.s[i].x), mY(v, B.s[i].y)]); } pts.forEach((p, q) => shape01(i, p[0], p[1], k * 0.8, B.s[i].vx, B.s[i].vy, 14 + q * 3)); } });
  let R = rowOf01(cast01, mix01 ? other01 : null); R.forEach((r, i) => { shape01(i, mX(v, r[0]), mY(v, r[1]), k, r[2], r[3], 255); if (i === pick01) { noFill(); stroke(...INK); strokeWeight(1.5); ellipse(mX(v, r[0]), mY(v, r[1]), SIZE01[i] * k * 2.9, SIZE01[i] * k * 2.9); } });
  drawChips(STORY01.map((s) => s[0]), tale01, x + 16, y + 14); let P = pairs01(), top = P.reduce((a, p) => (Math.abs(p[2]) + Math.abs(p[3]) > Math.abs(a[2]) + Math.abs(a[3]) ? p : a)), k2 = seen01(top[2], top[3]); say(k2 ? '「' + tell01(k2, SHAPE01[top[0]], SHAPE01[top[1]]) + '」' : '「…何のお話だろう」', x + w / 2, y + h - 34, INK, 20, CENTER); say(mix01 ? '小さい三角だけ、別の日の動きにさしかえ中（M）' : 'あなたには、どう見える？ ひとつの正解はありません', x + w / 2, y + h - 12, mix01 ? BADC : DIMC, 13, CENTER);
}
function pairs01() { return [[0, 1], [1, 2], [0, 2]].map(([i, j]) => [i, j, log01.length > 20 ? toward01(log01, i, j) : 0, log01.length > 20 ? toward01(log01, j, i) : 0]); }
function side01(x, y, w, h) {
  sheet(x, y, w, h, '見える物語（この 8 秒の動きから）'); let row = (i, j, v, Y) => { shape01(i, x + 34, Y, 20, 0, 0, 255); say('→', x + 50, Y + 5, DIMC, 14); shape01(j, x + 82, Y, 20, 0, 0, 255); let cx = x + 104 + (w - 170) / 2, bw = (w - 170) / 2; noStroke(); fill(...LINEC); rect(cx - bw, Y - 5, bw * 2, 10, 5); fill(...(v >= 0 ? BIN : REN)); rect(v >= 0 ? cx : cx + v * bw, Y - 5, Math.abs(v) * bw, 10, 3); fill(...INK); rect(cx - 1, Y - 8, 2, 16); say(fmtN(v), x + w - 16, Y + 5, INK, 14, RIGHT); };
  say('← 離れる', x + 104, y + 48, REND, 13); say('向かう →', x + w - 62, y + 48, BIND, 13, RIGHT); let Y = y + 66; pairs01().forEach((p) => { row(p[0], p[1], p[2], Y); row(p[1], p[0], p[3], Y + 26); Y += 68; });
  Y += 14; say('本当の規則と、「もしも」の答え', x + 16, Y, INK, 15); say('相手がいなかったら、2.5 秒後に何 m ずれる？', x + 16, Y + 20, DIMC, 13); cast01.s.forEach((a, i) => { let y1 = Y + 50 + i * 62, js = [0, 1, 2].filter((j) => j !== i); if (i === pick01) { noStroke(); fill(...PALK); rect(x + 10, y1 - 18, w - 20, 50, 8); } shape01(i, x + 34, y1 + 6, 24, 0, 0, 255); say(RULE01[a.rule] + (a.rule === 2 || a.rule === 3 ? '（' + SHAPE01[a.to] + '）' : '') + '　' + fmtN(a.v, 1) + ' m/秒', x + 60, y1 + 1, INK, 14); say(js.map((j) => SHAPE01[j] + ' ' + (twin01[i][j] > 0.02 ? fmtN(twin01[i][j], 1) + ' m' : '0')).join('　'), x + 60, y1 + 22, twin01[i][a.to] > 0.02 || a.rule === 4 ? OKC : DIMC, 13); });
  let e = Y + 246; if (e < y + h - 8) sayBox(mix01 ? '関係のない動きをならべると、向きのかたよりが消えて、物語もうすくなります。' : tale01 === 2 ? '丸は、ただの散歩。でも、うしろをつけられると「逃げている」ように見えます。もしもの答えは 0。' : '見える物語は、見る人がつくります。形は、何も思っていません。', x + 16, e, w - 32, DIMC, 13);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; mix01 = false; open01(i); } return false; }
function keyPressed() {
  if (commonKey('triangles-story', restart01)) return false; let a = cast01.s[pick01], js = [0, 1, 2].filter((j) => j !== pick01), opts = [[0, js[0]], [1, js[0]], [2, js[0]], [2, js[1]], [3, js[0]], [3, js[1]], [4, js[0]]], at = Math.max(0, opts.findIndex((o) => o[0] === a.rule && (a.rule < 2 || a.rule > 3 || o[1] === a.to)));
  if (key >= '1' && key <= '4') { mix01 = false; open01(+key - 1); } else if (key === 'z' || key === 'Z') pick01 = (pick01 + 1) % 3; else if (key === RIGHT_ARROW || key === LEFT_ARROW) { let o = opts[(at + (key === RIGHT_ARROW ? 1 : opts.length - 1)) % opts.length]; a.rule = o[0]; a.to = o[1]; log01 = []; twin01 = null; } else if (key === UP_ARROW) a.v = Math.min(3, a.v + 0.2); else if (key === DOWN_ARROW) a.v = Math.max(0.2, a.v - 0.2); else if (key === 'm' || key === 'M') { mix01 = !mix01; log01 = []; } else if (key === 't' || key === 'T') ghost01 = !ghost01; else if (key === 'n' || key === 'N') { seed01++; open01(tale01); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 のお話を見て、3 つの形に名前をつけよう。どの動きが、その名前を思いつかせた？
// 2. 3 で、丸は本当に逃げている？ 「もしも」の数字でたしかめよう
// 3. M で別の日の動きとまぜると、物語はどうなる？
// 4. Z と ← → で、「けんかして、仲直り」に見える規則をつくれる？ ロボットの動きにも、同じことが起きる

// ---- 自己テスト
function run01(rules, seed, sec, sh) { let c = begin01(rules, seed), o = sh ? begin01(rules, seed + 500) : null, rows = []; for (let k = 0; k < sec * 60; k++) { tick01(c); if (o) tick01(o); if (k % 6 === 0) rows.push(rowOf01(c, o)); } return { c, rows }; }
function selfTest() {
  selfTestResults = []; let inside = true, chase = 0, trail = 0, mixN = 0, cause = 0, walk = 0, mid = 0, nn = 0, n = 20;
  for (let s = 1; s <= n; s++) {
    let a = run01(STORY01[0][1], s, 20), g = run01(STORY01[2][1], s, 20), m = run01(STORY01[0][1], s, 20, true), w = run01(STORY01[3][1], s, 20), b = run01(STORY01[1][1], s, 12); for (let r of [a, g, w, b]) for (let q of r.rows) q.forEach((p, i) => { if (!(p[0] >= SIZE01[i] - 1e-9 && p[0] <= ROOM01[0] - SIZE01[i] + 1e-9 && p[1] >= SIZE01[i] - 1e-9 && p[1] <= ROOM01[1] - SIZE01[i] + 1e-9)) inside = false; });
    if (seen01(toward01(a.rows, 0, 1), toward01(a.rows, 1, 0)) === 1) chase++; if (toward01(g.rows, 1, 2) > 0.4 && toward01(g.rows, 2, 1) < -0.4) trail++; if (seen01(toward01(m.rows, 0, 1), toward01(m.rows, 1, 0)) === 1) mixN++; if (seen01(toward01(w.rows, 0, 1), toward01(w.rows, 1, 0)) === 1) walk++;
    if (replies01(a.c, 1, 0) > 0.05 && replies01(g.c, 2, 1) === 0 && replies01(w.c, 0, 1) === 0) cause++; for (let q of b.rows.slice(40)) { let [p, r, c] = q, dx = r[0] - p[0], dy = r[1] - p[1], u = ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / (dx * dx + dy * dy); nn++; if (u > 0 && u < 1) mid++; }
  }
  check('形は、いつも舞台の中にいる', inside); check('植えた「追う・逃げる」が、物語として読みとれる（20 回中 18 回より多い）', chase >= 18); check('散歩する丸も、つけられると「逃げている」ように見える（20 回中 18 回より多い）', trail >= 18); check('別の日の動きとまぜると、追いかけっこはほとんど読みとれない', mixN <= 1 && walk <= 5); check('もしもの答え：逃げる形は変わり、散歩の形は少しも変わらない', cause === n); check('間に入る形は、ほとんどの時間、2 つの間にいる', mid / nn > 0.8);
  let far = true, c = begin01([[2, 1, 1.5], [1, 0, 1.2], [0, 0, 1]], 4), d = 9; c.s[0].x = 1; c.s[0].y = 1; c.s[1].x = 8; c.s[1].y = 5; for (let k = 0; k < 900; k++) { let e = Math.hypot(c.s[0].x - c.s[1].x, c.s[0].y - c.s[1].y); if (e < NEAR01 + 0.1) break; if (k && e > d - 0.3 * DT01 * 0.9) far = false; d = e; tick01(c); } check('追う方が速ければ、間は毎回ちぢみ、追いつく', far && d < 1.2);
  let f = (s) => intHash(run01(STORY01[1][1], s, 5).rows.map((r) => r.flat())); check('同じはじまりなら、同じ動き', f(3) === f(3) && f(3) !== f(4)); reportSelfTest();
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
// ---- 部屋を上から見る：v = { x, y, k }。(x, y) = 部屋の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 部屋（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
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
