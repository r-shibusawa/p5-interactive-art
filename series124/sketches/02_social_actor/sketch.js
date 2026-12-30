// ============================================
// 02 機械にもていねい？ ─ ロボット自身に「私の説明はどうでしたか？」と聞かれると、別の機械に聞かれるより、よい点をつける？
// 機械を人のように扱うか、という実験を、合成の参加者でする。24 の研究室が、同じ実験をくり返す。答えは世界ごとに植えてある。
// 効果がある世界でも、人数が少ないと、結果は研究室ごとに分かれる。効果がない世界でも、100 回に 5 回くらいは「あった」と出る。
// 1〜3 世界　← → 1 組の人数　↑↓ 植えた効果の大きさ　M うまくいった実験だけ見る　F 早送り　N 別のくじ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const WORLD02 = [['効果がある世界', 0.4, 0], ['効果がない世界', 0, 0], ['場面でちがう世界', 0.3, 0.35]];   // ★ [名前, 効果の平均, 研究室ごとのちがい]（1 = 点のばらつき 1 つぶん）
const LABS02 = 24, CRIT02 = 1.959964;     // 研究室の数、有意水準 5 %（両側）の境目
let world02 = 0, n02 = 20, eff02 = 0.4, var02 = 0, only02 = false, fast02 = false, seed02 = 1, labs02 = [], now02 = null, acc02 = 0, clock02 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { n02 = 20; only02 = false; fast02 = false; seed02 = 1; clock02 = 0; use02(0); }
function use02(i) { world02 = i; eff02 = WORLD02[i][1]; var02 = WORLD02[i][2]; again02(); }
function again02() { seedRng(2200 + seed02 * 31 + world02); labs02 = []; now02 = null; acc02 = 0; }

// ---- 模型と、ちょうどの計算（点のばらつきは 1 とわかっている、とする z 検定）
function lab02(n, eff, sd) { let d = eff + sd * randn(), a = [], b = []; for (let i = 0; i < n; i++) { a.push(d + randn()); b.push(randn()); } let m = meanOf(a) - meanOf(b), se = Math.sqrt(2 / n); return { d, a, b, m, se, z: m / se, hit: Math.abs(m / se) > CRIT02 }; }
function spread02(n, sd) { return Math.sqrt(1 + (sd * sd * n) / 2); }              // z のばらつき（研究室ごとのちがいの分だけ、ひろがる）
function power02(n, eff, sd) { let m = eff * Math.sqrt(n / 2), s = spread02(n, sd); return 1 - normCdf((CRIT02 - m) / s) + normCdf((-CRIT02 - m) / s); }
function shown02(n, eff) { let m = eff * Math.sqrt(n / 2), a = CRIT02 - m, ph = Math.exp((-a * a) / 2) / Math.sqrt(2 * Math.PI); return (m + ph / (1 - normCdf(a))) * Math.sqrt(2 / n); }   // 「ロボット自身のほうが高い」とはっきり出た実験だけを集めたときの、差の平均

function draw() {
  let dt = frameSec(); clock02 += dt; if (autoOn) { let c = Math.floor(clock02 / 13) % 4, set = [[0, 20, false], [1, 20, false], [0, 100, false], [2, 60, false]][c]; if (set[0] !== world02 || set[1] !== n02) { n02 = set[1]; use02(set[0]); } only02 = clock02 % 13 > 10; }
  if (labs02.length < LABS02) { acc02 += dt * (fast02 ? 6 : 1) * (autoOn ? 1.6 : 1); if (!now02) now02 = lab02(n02, eff02, var02); if (acc02 > (labs02.length < 2 ? 1.6 : 0.5)) { acc02 = 0; labs02.push(now02); now02 = null; } }
  townBg(); hudTitle('機械にもていねい？', '1〜3 世界　← → 1 組の人数　↑↓ 植えた効果の大きさ　M うまくいった実験だけ見る　F 早送り　N 別のくじ　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.58, h = height - 124; street02(30, 84, lw, h); side02(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function street02(x, y, w, h) {           // 上：2 つの組のようす　下：24 の研究室（家の明かり = 結果）
  sheet(x, y, w, h); let q = now02 || labs02[labs02.length - 1], hh = h * 0.42, u = now02 ? clampv(acc02 / 0.5, 0, 1) : 1; clipBox(x + 8, y + 50, w - 16, hh, 8, () => {
    for (let g = 0; g < 2; g++) { let X = x + 8 + (g * (w - 16)) / 2, ww = (w - 16) / 2; noStroke(); fill(...(g ? [226, 232, 224] : [250, 228, 200])); rect(X, y + 50, ww, hh); fill(...mixCol([214, 180, 130], INK, 0.05)); rect(X, y + 50 + hh * 0.8, ww, hh * 0.2); robotSide(X + ww * 0.24, y + 50 + hh * 0.9, hh * 0.56, 1, 0.8); if (g) { fill(...INK); rect(X + ww * 0.62, y + 50 + hh * 0.36, 58, 42, 5); fill(...PALS); rect(X + ww * 0.62 + 5, y + 50 + hh * 0.36 + 5, 48, 28, 3); fill(...INK); rect(X + ww * 0.62 + 22, y + 50 + hh * 0.36 + 42, 14, hh * 0.44 - 42); } personSide(X + ww * (g ? 0.52 : 0.64), y + 50 + hh * 0.92, hh * 0.52, g ? SORA : BIN, g ? 1 : -1, null); }
  });
  for (let g = 0; g < 2; g++) { let X = x + 8 + (g * (w - 16)) / 2, ww = (w - 16) / 2; say(g ? '別の機械が聞く組' : 'ロボット自身が聞く組', X + 14, y + 72, INK, 15); if (u > 0.2) sayTag(g ? '「あのロボットの説明は？」' : '「私の説明は、どうでしたか？」', X + ww * (g ? 0.7 : 0.35), y + 50 + hh * (g ? 0.36 : 0.4), INK); let v = q ? (g ? q.b : q.a) : [], by = y + 50 + hh - 10; v.forEach((s, i) => { if (i / v.length > u) return; noStroke(); fill(...(g ? SORA : BIN), 150); ellipse(X + ww / 2 + clampv(s, -3, 3) * ww * 0.13, by - (i % 4) * 4, 7, 7); }); if (q && u >= 1) { let mm = meanOf(v); fill(...INK); triangle(X + ww / 2 + mm * ww * 0.13, by - 18, X + ww / 2 + mm * ww * 0.13 - 6, by - 28, X + ww / 2 + mm * ww * 0.13 + 6, by - 28); } }
  drawChips(WORLD02.map((s) => s[0]), world02, x + 14, y + 13); let y2 = y + 58 + hh, bh = h - hh - 66, cw = (w - 40) / 8, rh = (bh - 40) / 3; clipBox(x + 8, y2, w - 16, bh, 8, () => { noStroke(); fill(222, 234, 232); rect(x, y2, w, bh); for (let r = 0; r < 3; r++) hillBand(x, w, y2 + 22 + rh * (r + 0.84), 5, y2 + bh, [[204, 218, 184], [188, 206, 168], [172, 194, 154]][r], r * 2); for (let i = 0; i < LABS02; i++) { let r = Math.floor(i / 8), L = labs02[i], X = x + 20 + (i % 8) * cw + cw * 0.14, Y = y2 + 24 + rh * (r + 0.98), hide = only02 && L && !(L.hit && L.m > 0), wh = Math.min(rh * 0.98, cw * 0.95); if (!L) { fill(...INK, 30); rect(X, Y - 4, cw * 0.66, 4); continue; } if (hide) { fill(...INK, 26); rect(X, Y - wh * 0.5, cw * 0.66, wh * 0.5, 4); continue; } houseFront(X, Y, cw * 0.66, wh, L.hit ? (L.m > 0 ? [206, 226, 206] : PALR) : [240, 232, 214], L.hit ? (L.m > 0 ? BIN : REN) : [176, 162, 146], L.hit ? 1 : 0); } });
  let yes = labs02.filter((l) => l.hit && l.m > 0).length, no = labs02.filter((l) => l.hit && l.m < 0).length; say('24 の研究室　緑 = 「高い」とはっきり出た ' + yes + '　赤 = 逆に出た ' + no + '　灰 = どちらとも言えない ' + (labs02.length - yes - no), x + 20, y2 + 19, INK, 13);
}
function side02(x, y, w, h) {
  sheet(x, y, w, h, '差と、95 % の区間'); let gx = x + 24, gw = w - 48, S = (v) => gx + ((clampv(v, -1.6, 1.8) + 1.6) / 3.4) * gw, top = y + 40, rh = Math.min(11, (h * 0.46) / LABS02), L = only02 ? labs02.filter((l) => l.hit && l.m > 0) : labs02; stroke(...LINEC); strokeWeight(2); line(S(0), top, S(0), top + rh * LABS02); dashLine(S(eff02), top, S(eff02), top + rh * LABS02, REN, 2.5); L.forEach((l, i) => { let Y = top + (i + 0.5) * rh, c = l.hit ? (l.m > 0 ? BIN : REN) : [160, 146, 132]; stroke(...c); strokeWeight(2.5); line(S(l.m - CRIT02 * l.se), Y, S(l.m + CRIT02 * l.se), Y); noStroke(); fill(...c); ellipse(S(l.m), Y, 7, 7); });
  let yb = top + rh * LABS02; say('0', S(0), yb + 15, DIMC, 13, CENTER); say('植えた効果 ' + fmtN(eff02), S(eff02) + 8, yb + 15, REND, 13); let mm = meanOf(L.map((l) => l.m)); if (L.length) { noStroke(); fill(...INK); quad(S(mm) - 8, yb + 26, S(mm), yb + 20, S(mm) + 8, yb + 26, S(mm), yb + 32); } say((only02 ? '見えている実験だけの平均 ' : '全部の平均 ') + (L.length ? fmtN(mm) : '—') + (only02 && !var02 && eff02 > 0 ? '（計算では ' + fmtN(shown02(n02, eff02)) + '）' : ''), gx, yb + 48, only02 ? BADC : INK, 14);
  let g = { x: x + 46, y: yb + 84, w: w - 66, h: h - (yb - y) - 84 - 100, x0: 5, x1: 150, y0: 0, y1: 1 }; plotAxes(g, '1 組の人数', '「差があった」と出る確率', [20, 50, 100, 150], [0, 0.5, 1]); let xs = rangeN(59).map((i) => 5 + i * 2.5); drawCurve(g, xs.map((n) => power02(n, eff02, var02)), BIN, 3, xs); dashLine(g.x, gY(g, 0.05), g.x + g.w, gY(g, 0.05), REN, 1.5); noStroke(); fill(...KARA); stroke(...INK); strokeWeight(1.5); ellipse(gX(g, n02), gY(g, power02(n02, eff02, var02)), 13, 13);
  let p = power02(n02, eff02, var02); say('計算：' + fmtN(p * 100, 0) + ' %　いま ' + labs02.filter((l) => l.hit).length + ' / ' + labs02.length, x + 18, y + h - 44, INK, 14); sayFit('2 つの研究室の答えが分かれる確率 ' + fmtN(200 * p * (1 - p), 0) + ' %', x + 18, y + h - 20, w - 36, REND, 14);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; use02(i); } return false; }
function keyPressed() {
  if (commonKey('social-actor', restart02)) return false; let hop = n02 < 40 ? 5 : 10;
  if (key >= '1' && key <= '3') use02(+key - 1); else if (key === RIGHT_ARROW) { n02 = Math.min(150, n02 + hop); again02(); } else if (key === LEFT_ARROW) { n02 = Math.max(5, n02 - (n02 <= 40 ? 5 : 10)); again02(); } else if (key === UP_ARROW) { eff02 = Math.min(1, Math.round(eff02 * 20 + 1) / 20); again02(); } else if (key === DOWN_ARROW) { eff02 = Math.max(0, Math.round(eff02 * 20 - 1) / 20); again02(); } else if (key === 'm' || key === 'M') only02 = !only02; else if (key === 'f' || key === 'F') fast02 = !fast02; else if (key === 'n' || key === 'N') { seed02++; again02(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 の世界、20 人ずつ。緑の家はいくつ？ → で 100 人にすると？
// 2. 2 の世界で、緑や赤の家が出るまで N を押そう。それを「発見」とよんでよい？
// 3. M で、うまくいった実験だけにすると、平均はどちらへずれる？
// 4. 3 の世界で「追試に失敗した」と言うとき、何がちがったのだろう。人？ 機械？ 時代？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(77); let rate = (n, e, s, N) => { let c = 0; for (let i = 0; i < N; i++) if (lab02(n, e, s).hit) c++; return c / N; }, tol = (p, N) => 4 * Math.sqrt((p * (1 - p)) / N), fits = (n, e, s, N) => near(rate(n, e, s, N), power02(n, e, s), tol(power02(n, e, s), N));
  check('植えた効果は、計算どおりの割合で見つかる', fits(20, 0.4, 0, 3000) && fits(60, 0.4, 0, 1500)); check('効果がない世界では、約 5 % だけ「あった」と出る', near(power02(20, 0, 0), 0.05, 1e-6) && fits(20, 0, 0, 4000)); check('場面でちがう世界の割合も、式に合う', fits(30, 0.3, 0.35, 3000));
  let up = true; for (let n = 5; n < 150; n += 5) if (power02(n + 5, 0.4, 0) <= power02(n, 0.4, 0)) up = false; check('人数をふやすほど、見つかりやすい', up); check('平均の効果が 0 でも、場面でちがえば「あった」がふえる', power02(60, 0, 0.35) > 0.2);
  let big = [], all = []; for (let i = 0; i < 6000; i++) { let l = lab02(20, 0.4, 0); all.push(l.m); if (l.z > CRIT02) big.push(l.m); } check('全部の平均は、植えた効果にもどる', near(meanOf(all), 0.4, 0.02)); check('うまくいった実験だけの平均は大きすぎ、式に合う', meanOf(big) > 0.6 && near(meanOf(big), shown02(20, 0.4), 0.03)); let p = 0.5; check('答えが分かれやすいのは、見つかる確率が半分のとき', rangeN(99).every((i) => 2 * ((i + 1) / 100) * (1 - (i + 1) / 100) <= 2 * p * (1 - p))); rngPop(); reportSelfTest();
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(250, 243, 228); rect(g.x, g.y, g.w, g.h, 4);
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
// ---- 点線と矢印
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
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? REND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
