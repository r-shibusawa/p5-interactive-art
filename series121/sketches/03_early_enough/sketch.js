// ============================================
// 03 どれだけ早く当てる ─ 人は左の部屋へ？ 右の部屋へ？ 早く戸を開けると、まちがえる。よく見てからだと、待たせる。
// 1 歩ごとに、足は行き先の側へ確率 q で寄る。「右への歩数 − 左への歩数」が ±k になったら戸を開ける（逐次検定）。まちがいは 1 ÷（1 + (q ÷ (1 − q))^k）。
// 同じ確かさなら、歩数を決めて待つより、平均でずっと早い。はっきり歩く人には早く、迷う人にはゆっくり決めるから。待つ損とまちがいの損で、ちょうどよい k が決まる。
// ← → 決める差 k　↑↓ まちがいの損　Z X 歩きのはっきりさ q　B ちょうどよい k に　F 決まった歩数で待つやり方　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const LEAN03 = 0.65, LOSS03 = 60, K03 = 1;    // ★ 足が行き先の側へ寄る確率 q、まちがい 1 回の損（1 歩ぶん待つ損 = 1）、はじめの k
const FAR03 = 41, PACE03 = 0.13;           // 戸までの歩数（そこで必ず決める）、1 歩の時間（秒）
let lean03 = LEAN03, loss03 = LOSS03, k03 = K03, fixed03 = false, seed03 = 1, tick03 = 0, manB = null, tally03 = {}, clock03 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { lean03 = LEAN03; loss03 = LOSS03; k03 = K03; fixed03 = false; seed03 = 1; clock03 = 0; fresh03(); }
function fresh03() { seedRng(520 + seed03); tally03 = {}; begin03(); }
function begin03() { manB = { aim: rnd() < 0.5 ? -1 : 1, feet: [], sum: 0, n: 0, open: 0, at: 0, walk: 0, end: 0 }; tick03 = 0; }

// ---- ちょうどの計算（くじを使わない）
function wrong03(k, q) { return 1 / (1 + Math.pow(q / (1 - q), k)); }             // 逐次：戸までの長さに限りがないとき
function wait03(k, q) { return (k * (1 - 2 * wrong03(k, q))) / (2 * q - 1); }      // そのときの平均の歩数（くじの足し算の平均 = 歩数の平均 × 1 歩の平均）
function runDP03(k, q, T) {              // 限りがあるとき：差の分布を 1 歩ずつ進める（最後は多いほう、同じなら半々）
  let p = new Float64Array(2 * k + 1), err = 0, n = 0, left = 1; p[k] = 1; for (let t = 1; t <= T; t++) { let r = new Float64Array(2 * k + 1); for (let i = 1; i < 2 * k; i++) { r[i + 1] += p[i] * q; r[i - 1] += p[i] * (1 - q); } n += left; err += r[0]; left -= r[0] + r[2 * k]; r[0] = r[2 * k] = 0; p = r; }
  for (let i = 1; i < 2 * k; i++) err += i < k ? p[i] : i === k ? p[i] / 2 : 0; return { err, n };
}
function fixErr03(n, q) { let p = [1]; for (let t = 0; t < n; t++) { let r = new Array(p.length + 1).fill(0); p.forEach((v, i) => { r[i] += v * (1 - q); r[i + 1] += v * q; }); p = r; } let s = 0; p.forEach((v, i) => { if (2 * i < n) s += v; if (2 * i === n) s += v / 2; }); return s; }   // n 歩見て多いほう、のまちがい
function cost03(k, q, L) { let r = runDP03(k, q, FAR03); return r.n + L * r.err; }
function best03(q, L) { let c = rangeN(12).map((i) => -cost03(i + 1, q, L)); return argMax(c) + 1; }
function same03(k, q) { let e = runDP03(k, q, FAR03).err, n = 1; while (n < FAR03 && fixErr03(n, q) > e) n += 2; return n; }   // 同じ確かさに必要な、決まった歩数

function draw() {
  let dt = frameSec(); if (autoOn) { clock03 += dt; let c = Math.floor(clock03 / 14) % 4; k03 = [1, 9, best03(lean03, loss03), best03(lean03, loss03)][c]; fixed03 = c === 3; } tick03 += dt; let m = manB;
  while (tick03 >= PACE03) { tick03 -= PACE03; if (m.n < FAR03 && !m.end) { let f = rnd() < lean03 ? m.aim : -m.aim; m.feet.push(f); m.sum += f; m.n++; if (!m.open && (fixed03 ? m.n >= same03(k03, lean03) : Math.abs(m.sum) >= k03 || m.n >= FAR03)) { m.open = m.sum === 0 ? (rnd() < 0.5 ? -1 : 1) : Math.sign(m.sum); m.at = m.n; let key3 = (fixed03 ? 'f' : 's') + k03, t = (tally03[key3] = tally03[key3] || { n: 0, bad: 0, sum: 0 }); t.n++; t.sum += m.at; if (m.open !== m.aim) t.bad++; } if (m.open) m.end = 1; } else if (m.end) { m.end++; if (m.end > 9) begin03(), (m = manB); } }
  shojiBg(); hudTitle('どれだけ早く当てる', '← → 決める差 k　↑↓ まちがいの損　Z X 歩きのはっきりさ q　B ちょうどよい k に　F 決まった歩数で待つやり方　N 別の人たち　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.55, h = height - 124; hall03(30, 84, lw, h); side03(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function hall03(x, y, w, h) {             // 正面から見た廊下：奥の 2 つのふすまへ、人が歩いていく足あと
  sheet(x, y, w, h); let m = manB, cx = x + w / 2, dy = y + h * 0.30, fw = w * 0.36, slide = m.open ? Math.min(1, (m.end - 1) / 5) : 0;
  clipBox(x + 10, y + 10, w - 20, h - 20, 4, () => {
    noStroke(); fill(226, 219, 203); rect(x, y, w, h); fill(...KIR); rect(x, dy, w, h); fill(...mixCol(KIR, INK, 0.12)); for (let i = -7; i <= 7; i++) quad(cx + i * w * 0.075, dy, cx + i * w * 0.075 + 2, dy, cx + i * w * 0.17 + 4, y + h, cx + i * w * 0.17, y + h);
    for (let s of [-1, 1]) { let X = cx + s * w * 0.25, open = m.open === s ? slide : 0; fill(...(open ? [255, 224, 168] : INK)); rect(X - fw / 2, y + 26, fw, dy - y - 26); fill(...INK); rect(X - fw / 2 - 6, y + 20, fw + 12, 8); for (let q of [0, 1]) { let px = X - fw / 2 + (q ? fw / 2 : 0) + (q ? open * 0.46 * fw : -open * 0.46 * fw); clipBox(X - fw / 2, y + 28, fw, dy - y - 28, 0, () => { fill(...PANEL); rect(px + 2, y + 28, fw / 2 - 4, dy - y - 28); fill(...(s < 0 ? AOI : KOKE), 70); for (let r = 0; r < 4; r++) ellipse(px + fw * (0.1 + 0.1 * r), dy - 6, fw * 0.3, fw * (0.2 + 0.07 * ((r + q) % 3))); noFill(); stroke(...INK); strokeWeight(2); rect(px + 2, y + 28, fw / 2 - 4, dy - y - 30); noStroke(); fill(...INK); ellipse(px + (q ? 14 : fw / 2 - 14), y + 28 + (dy - y) * 0.45, 9, 9); }); } }
    let u = m.end ? 0 : clampv(tick03 / PACE03, 0, 1), at = (i) => { let t = i / FAR03, z = 1 / (1 + 3.4 * t); return [z, (dy + 26) + (y + h - 40 - dy - 26) * ((z - 1 / 4.4) / (1 - 1 / 4.4))]; }, off = 0; m.feet.forEach((f, i) => { off = off * 0.94 + f * 0.085; let [z, Y] = at(i), X = cx + off * w * 0.42 * z * 1.2; fill(...(f < 0 ? AOI : KOKE), 235); ellipse(X + (i % 2 ? 1 : -1) * 12 * z, Y, 15 * z, 26 * z); }); let [z, Y] = at(m.n + u - (m.n ? 1 : 0)); personSide(cx + off * w * 0.5 * z, Y, h * 0.42 * z + 14, AOI, 2, m.end ? null : (m.n + u) * 1.6);
  });
  robotSide(cx, dy + 34, h * 0.19, m.open, m.open ? 1 : 0.4); say('左の部屋', cx - w * 0.25, dy + 24, INK, 14, CENTER); say('右の部屋', cx + w * 0.25, dy + 24, INK, 14, CENTER); let ty = y + h * 0.60; say('左への 1 歩 ' + m.feet.filter((f) => f < 0).length, x + 26, ty, INK, 14); say('右への 1 歩 ' + m.feet.filter((f) => f > 0).length, x + w - 26, ty, INK, 14, RIGHT);
  if (m.open) { let good = m.open === m.aim; sayTag((good ? '正解！ ' : 'こちらではなかった… ') + m.at + ' 歩目で開けた', cx, dy + 34 - h * 0.185, good ? OKC : BADC); }
  let bx = x + 24, by = y + h - 58, bw = 180; noStroke(); fill(...PANEL, 230); rect(bx - 10, by - 26, bw + 20, 66, 4); say(fixed03 ? '待つ歩数 ' + m.n + ' / ' + same03(k03, lean03) : 'いまの差 ' + fmtN(m.sum, 0) + '（±' + k03 + ' で開ける）', bx, by - 6, INK, 14); stroke(...LINEC); strokeWeight(5); line(bx, by + 16, bx + bw, by + 16); if (fixed03) { stroke(...KAKI); line(bx, by + 16, bx + bw * clampv(m.n / same03(k03, lean03), 0, 1), by + 16); } else { stroke(...KAKI); line(bx + bw / 2, by + 16, bx + bw / 2 + (clampv(m.sum / k03, -1, 1) * bw) / 2, by + 16); } noStroke();
}
function side03(x, y, w, h) {
  sheet(x, y, w, h, '早さと正しさ（ちょうどの計算）'); let q = lean03, R = rangeN(12).map((i) => runDP03(i + 1, q, FAR03)), F = rangeN(20).map((i) => [2 * i + 1, fixErr03(2 * i + 1, q)]), g = { x: x + 50, y: y + 56, w: w - 72, h: h * 0.27, x0: 0, x1: 42, y0: 0, y1: 0.45 }; plotAxes(g, '戸を開けるまでの平均の歩数', 'まちがいの割合', [0, 10, 20, 30, 40], [0, 0.2, 0.4]);
  drawCurve(g, F.map((f) => f[1]), DIMC, 2.5, F.map((f) => f[0])); drawCurve(g, R.map((r) => r.err), KAKI, 3, R.map((r) => r.n)); for (let r of R) { noStroke(); fill(...KAKI); ellipse(gX(g, r.n), gY(g, r.err), 7, 7); } for (let k in tally03) { let t = tally03[k]; if (t.n < 4) continue; noFill(); stroke(...(k[0] === 'f' ? DIMC : KAKID)); strokeWeight(1.5); ellipse(gX(g, t.sum / t.n), gY(g, t.bad / t.n), 16, 16); }
  let nf = same03(k03, q), cur = fixed03 ? { n: nf, err: fixErr03(nf, q) } : R[k03 - 1]; noStroke(); fill(...INK); ellipse(gX(g, cur.n), gY(g, cur.err), 13, 13); legend(g.x + g.w - 190, g.y + 18, [[KAKI, '差が k になったら（逐次）'], [DIMC, '歩数を決めて待つ']]);
  let g2 = { x: x + 50, y: g.y + g.h + 78, w: w - 72, h: h * 0.18, x0: 0.5, x1: 12.5, y0: 0, y1: Math.max(...R.map((r) => r.n + loss03 * r.err)) * 1.1 }, b = best03(q, loss03); plotAxes(g2, '決める差 k', '損 = 待った歩数 + まちがいの損 × 割合', [1, 3, 5, 7, 9, 11], []); let bw = g2.w / 12; R.forEach((r, i) => { let X = g2.x + i * bw + 3, H = (r.n / g2.y1) * g2.h, E = ((loss03 * r.err) / g2.y1) * g2.h; noStroke(); fill(...(i + 1 === k03 ? AOI : PALA)); rect(X, g2.y + g2.h - H, bw - 6, H); fill(...(i + 1 === k03 ? KAKI : PALK)); rect(X, g2.y + g2.h - H - E, bw - 6, E); if (i + 1 === b) say('▼', X + bw / 2 - 3, g2.y + g2.h - H - E - 4, INK, 12, CENTER); }); legend(g2.x, g2.y + g2.h + 26, [[AOI, '待つ損']]); legend(g2.x + 90, g2.y + g2.h + 26, [[KAKI, 'まちがいの損']]);
  let y3 = g2.y + g2.h + 78; drawKnob('k', x + 22, y3, w - 44, k03, 1, 12, '決める差 k（▼ = 損がいちばん小さい ' + b + '）', k03); drawKnob('loss', x + 22, y3 + 42, w - 44, loss03, 5, 300, 'まちがい 1 回の損（待つ 1 歩 = 1）', fmtN(loss03, 0)); drawKnob('lean', x + 22, y3 + 84, w - 44, lean03, 0.55, 0.9, '足が行き先へ寄る確率 q', fmtN(lean03));
  let t = tally03[(fixed03 ? 'f' : 's') + k03]; if (y3 + 108 < y + h) sayFit('いま：平均 ' + fmtN(cur.n, 1) + ' 歩、まちがい ' + fmtN(cur.err * 100, 1) + ' %' + (t ? '（見た ' + t.n + ' 人で ' + t.bad + ' 回）' : ''), x + 20, y3 + 112, w - 40, INK, 14);
}
function mousePressed() { let k = knobGrab(); if (k) { autoOn = false; slide03(k); } return false; }
function mouseDragged() { if (knobHeld) slide03(knobHeld); return false; }
function mouseReleased() { knobHeld = null; }
function slide03(id) { let v = knobValue(id); if (id === 'k') setK03(Math.round(v)); else if (id === 'loss') loss03 = v; else { lean03 = v; fresh03(); } }
function setK03(k) { k = clampv(k, 1, 12); if (k !== k03) { k03 = k; begin03(); } }
function keyPressed() {
  if (commonKey('early-enough', restart03)) return false;
  if (key === RIGHT_ARROW) setK03(k03 + 1); else if (key === LEFT_ARROW) setK03(k03 - 1); else if (key === UP_ARROW) loss03 = Math.min(300, loss03 * 1.25); else if (key === DOWN_ARROW) loss03 = Math.max(5, loss03 / 1.25); else if (key === 'z' || key === 'Z') { lean03 = Math.max(0.55, lean03 - 0.02); fresh03(); } else if (key === 'x' || key === 'X') { lean03 = Math.min(0.9, lean03 + 0.02); fresh03(); } else if (key === 'b' || key === 'B') setK03(best03(lean03, loss03)); else if (key === 'f' || key === 'F') { fixed03 = !fixed03; begin03(); } else if (key === 'n' || key === 'N') { seed03++; fresh03(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. k = 1 だと、何歩で開く？ まちがいは？ k = 9 では？
// 2. まちがいの損を 5 と 300 にして、▼ がどう動くかを見よう
// 3. X で q を 0.9 にすると、▼ の k は大きくなる？ 小さくなる？
// 4. 「待たせる損」と「まちがいの損」は、だれが決めるとよい？ 自動ドア、病院の案内、エレベーターで考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(8); let ok = true, wald = true; for (let q of [0.6, 0.65, 0.8]) for (let k = 1; k <= 6; k++) { let r = runDP03(k, q, 3000); if (!near(r.err, wrong03(k, q), 1e-9) || !near(r.n, wait03(k, q), 1e-6)) ok = false; let A = Math.pow(q / (1 - q), k); if (r.err > (1 - r.err) / A + 1e-9) wald = false; }
  check('1 歩ずつ進めた計算が、まちがいと平均歩数の式に合う（限りなし）', ok); check('まちがいは、逐次検定の上限（証拠の比から決まる）をこえない', wald);
  let mono = true, early = true; for (let k = 1; k < 9; k++) { let a = runDP03(k, 0.65, FAR03), b = runDP03(k + 1, 0.65, FAR03); if (b.err >= a.err || b.n <= a.n) mono = false; if (k >= 2 && k <= 5 && same03(k, 0.65) < a.n * 1.4) early = false; } check('k を大きくすると、まちがいはへり、待つ歩数はふえる', mono); check('同じ確かさなら、逐次のほうが平均で早い（k = 2〜5 で 1.4 倍より）', early);
  let q = 0.65, bad = 0, n = 0; for (let i = 0; i < 4000; i++) { let s = 0; while (Math.abs(s) < 3) { s += rnd() < q ? 1 : -1; n++; } if (s < 0) bad++; } check('4000 人を歩かせた割合と平均が、計算に合う', near(bad / 4000, wrong03(3, q), 0.025) && near(n / 4000, wait03(3, q), 0.35)); check('まちがいの損が大きいほど、ちょうどよい k は大きい', best03(0.65, 10) < best03(0.65, 60) && best03(0.65, 60) <= best03(0.65, 300));
  check('決まった歩数のまちがいも、多いほど小さい', [1, 3, 5, 11, 21].every((v, i, a) => !i || fixErr03(v, 0.65) < fixErr03(a[i - 1], 0.65))); rngPop(); reportSelfTest();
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
let shojiPic = null;
function shojiBg() {                     // 障子ごしの光：紙、組子の影、枝の影（大きさが変わったときだけ描き直す）
  if (!shojiPic || shojiPic.width !== width || shojiPic.height !== height) {
    if (shojiPic) shojiPic.remove(); shojiPic = createGraphics(width, height); shojiPic.background(...WASHI); let c = shojiPic.drawingContext, W = width, H = height, g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,252,242,0.9)'); g.addColorStop(1, 'rgba(196,200,210,0.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(66,72,94,0.075)'; for (let x = W * 0.045; x < W; x += W / 11) c.fillRect(x, 0, 7, H); for (let y = 24; y < H; y += H / 5.6) c.fillRect(0, y, W, 6);
    let twig = (x, y, a, L, w) => { if (L < 24) return; let X = x + L * Math.cos(a), Y = y + L * Math.sin(a); c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (L < 30) { c.beginPath(); c.ellipse(X, Y, 17, 6, a + 0.5, 0, 7); c.fill(); } twig(X, Y, a + 0.5, L * 0.66, w * 0.66); twig(X, Y, a - 0.32, L * 0.8, w * 0.66); };
    c.strokeStyle = c.fillStyle = 'rgba(66,72,94,0.055)'; c.lineCap = 'round'; twig(W + 10, H * 0.02, 2.75, W * 0.12, 13);
  }
  image(shojiPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな障子の印）と、操作の説明
  noStroke(); fill(...INK); rect(28, 20, 22, 26, 2); fill(...PANEL); for (let i = 0; i < 4; i++) rect(30.5 + (i % 2) * 9, 22.5 + (i >> 1) * 11, 8, 10); fill(...KAKI); rect(39.5, 33.5, 8, 10); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い紙と、やわらかい影（ttl = 見出し）
  noStroke(); fill(...KAGE, 22); rect(x + 7, y + 8, w, h, 4); fill(...KAGE, 26); rect(x + 3, y + 4, w, h, 4); fill(...PANEL); rect(x, y, w, h, 4);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 4); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...AOI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? KAKI : AOI)); ellipse(x + w * u, y, 16, 16);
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
  stroke(...LINEC); strokeWeight(1); fill(246, 244, 237); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 部屋を上から見る：v = { x, y, k }。(x, y) = 部屋の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 部屋（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function tatami(b, v, wm, hm) {          // たたみの部屋（広さ wm × hm メートル、1 枚は 2 × 1 m）
  noStroke(); fill(214, 214, 186); rect(mX(v, 0), mY(v, 0), wm * v.k, hm * v.k); let c = drawingContext; c.save(); c.beginPath(); c.rect(mX(v, 0), mY(v, 0), wm * v.k, hm * v.k); c.clip();
  for (let j = 0; j < hm; j++) for (let i = -1; i < wm / 2 + 1; i++) { let x = i * 2 + (j % 2), X = mX(v, x), Y = mY(v, j); c.fillStyle = (i + j) % 2 ? 'rgba(255,255,240,0.16)' : 'rgba(120,128,90,0.05)'; c.fillRect(X, Y, 2 * v.k, v.k); c.fillStyle = 'rgba(70,84,84,0.42)'; c.fillRect(X, Y, 2 * v.k, 0.045 * v.k); c.fillRect(X, Y + 0.955 * v.k, 2 * v.k, 0.045 * v.k); } c.restore();
}
function lightGrid(v, wm, hm) { noStroke(); fill(255, 250, 232, 46); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) quad(mX(v, wm * (0.12 + 0.13 * i) + j * hm * 0.1), mY(v, hm * (0.08 + 0.2 * j)), mX(v, wm * (0.235 + 0.13 * i) + j * hm * 0.1), mY(v, hm * (0.08 + 0.2 * j)), mX(v, wm * (0.235 + 0.13 * i) + (j + 0.9) * hm * 0.1), mY(v, hm * (0.26 + 0.2 * j)), mX(v, wm * (0.12 + 0.13 * i) + (j + 0.9) * hm * 0.1), mY(v, hm * (0.26 + 0.2 * j))); }   // 床に落ちる、障子ごしの光
// ---- 絵の道具：人（青ねずみ）とロボット（あんどんの形）。Top = 上から、Side = 横から。th = 向き（ラジアン）
function castShade(x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = css(KAGE, 0.2); c.lineCap = 'round'; c.lineWidth = r * 1.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 2.6, y + r * 1.8); c.stroke(); c.restore(); }
function personTop(x, y, th, k, col, gait) {   // 上から見た人。(x, y) = 画面の場所、k = 1 m のピクセル数、gait = 足の動き
  castShade(x, y, 0.18 * k); push(); translate(x, y); rotate(th); noStroke(); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.14 * k; fill(...INK); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || AOI)); ellipse(0, 0, 0.29 * k, 0.54 * k); fill(56, 52, 56); ellipse(0.01 * k, 0, 0.25 * k, 0.24 * k); fill(...PANEL); triangle(0.22 * k, 0, 0.1 * k, -0.06 * k, 0.1 * k, 0.06 * k); pop();
}
function robotTop(x, y, th, k, lit) {    // 上から見たロボット：四角いあんどん。lit = 明かりの強さ 0〜1
  castShade(x, y, 0.25 * k); if (lit === undefined) lit = 0.7; let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y, 0.1 * k, x, y, 0.62 * k); g.addColorStop(0, 'rgba(255,190,110,' + 0.6 * lit + ')'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 0.62 * k, 0, 7); c.fill(); c.restore();
  push(); translate(x, y); rotate(th); noStroke(); fill(...INK); rect(-0.27 * k, -0.27 * k, 0.54 * k, 0.54 * k, 0.09 * k); fill(...mixCol(KAKI, [255, 214, 150], lit * 0.5)); rect(-0.22 * k, -0.22 * k, 0.44 * k, 0.44 * k, 0.05 * k); fill(...INK); rect(-0.22 * k, -0.02 * k, 0.3 * k, 0.04 * k); rect(0.08 * k, -0.22 * k, 0.05 * k, 0.44 * k); fill(255, 250, 230); ellipse(0.17 * k, -0.1 * k, 0.07 * k, 0.1 * k); ellipse(0.17 * k, 0.1 * k, 0.07 * k, 0.1 * k); pop();
}
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。(x, y) = 足もと、s = 高さ、dir = −1 左向き、1 右向き、0 正面、2 うしろ姿
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.11, back = dir === 2, d = back ? 0 : dir || 0; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.075); line(x - s * 0.03, y - s * 0.36, x - s * 0.05 - q, y - s * 0.03); line(x + s * 0.03, y - s * 0.36, x + s * 0.05 + q, y - s * 0.03); noStroke();
  fill(...(col || AOI)); beginShape(); vertex(x - s * 0.1, y - s * 0.76); vertex(x + s * 0.1, y - s * 0.76); vertex(x + s * 0.16, y - s * 0.28); vertex(x - s * 0.16, y - s * 0.28); endShape(CLOSE); stroke(...mixCol(col || AOI, INK, 0.25)); strokeWeight(s * 0.06); line(x + d * s * 0.02, y - s * 0.68, x + d * s * 0.09 + q * 0.6, y - s * 0.4); noStroke();
  fill(238, 208, 182); ellipse(x, y - s * 0.87, s * 0.2, s * 0.23); fill(56, 52, 56); if (back) ellipse(x, y - s * 0.88, s * 0.22, s * 0.23); arc(x - d * s * 0.012, y - s * 0.885, s * 0.22, s * 0.23, Math.PI, 2 * Math.PI); if (d) triangle(x - d * s * 0.108, y - s * 0.885, x - d * s * 0.108, y - s * 0.78, x - d * s * 0.01, y - s * 0.885);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：車のついた、あんどん
  let d = dir || 0, w = s * 0.46; if (lit === undefined) lit = 0.7; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.6, s * 0.08); let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y - s * 0.5, s * 0.1, x, y - s * 0.5, s * 0.75); g.addColorStop(0, 'rgba(255,186,104,' + 0.5 * lit + ')'); g.addColorStop(1, 'rgba(255,186,104,0)'); c.fillStyle = g; c.fillRect(x - s, y - s * 1.3, s * 2, s * 1.4); c.restore();
  fill(...INK); ellipse(x - w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); ellipse(x + w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); rect(x - w * 0.56, y - s * 0.16, w * 1.12, s * 0.08, 3); rect(x - w * 0.5, y - s * 0.86, w, s * 0.72, 4); rect(x - w * 0.6, y - s * 0.9, w * 1.2, s * 0.07, 3); fill(...mixCol(KAKI, [255, 216, 156], lit * 0.75)); rect(x - w * 0.42, y - s * 0.81, w * 0.84, s * 0.62, 2);
  stroke(...INK, 120); strokeWeight(1.2); line(x - w * 0.42, y - s * 0.4, x + w * 0.42, y - s * 0.4); line(x - w * 0.14, y - s * 0.4, x - w * 0.14, y - s * 0.19); line(x + w * 0.14, y - s * 0.4, x + w * 0.14, y - s * 0.19); noStroke(); fill(...INK); ellipse(x + d * w * 0.16 - w * 0.16, y - s * 0.6, s * 0.05, s * 0.1); ellipse(x + d * w * 0.16 + w * 0.16, y - s * 0.6, s * 0.05, s * 0.1);
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 4); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function beliefBars(x, y, w, h, b, names, cols, mark) {   // 推定（確率）を影の柱で。mark = 本当の番号
  let n = b.length, bw = w / n; for (let i = 0; i < n; i++) { noStroke(); fill(...KAGE, 20); rect(x + i * bw + 3, y, bw - 6, h, 2); fill(...cols[i % cols.length]); let hh = Math.max(2, h * b[i]); rect(x + i * bw + 3, y + h - hh, bw - 6, hh, 2); say(names[i], x + (i + 0.5) * bw, y + h + 16, i === mark ? INK : DIMC, 12, CENTER); if (i === mark) { noFill(); stroke(...INK); strokeWeight(1.6); rect(x + i * bw + 3, y, bw - 6, h, 2); } }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKID : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
