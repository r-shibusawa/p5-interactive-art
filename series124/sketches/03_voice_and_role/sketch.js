// ============================================
// 03 役に合うふるまい ─ 受付・見守り・先生。同じロボットでも、役によって、ちょうどよい「話す量」と「近さ」はちがう。
// 合成の利用者 60 人が、それぞれのちょうどよさで評価する。役のまん中に合わせても、人によるちがいは残る。
// 声のほうは？ 「この役は、こういう声」という思いこみに合わせると、はじめは喜ぶ人がふえる。でも、そればかり置くと、思いこみが固まっていく。
// 1〜3 役　← → 話す量　↑↓ 近さ　B その役のまん中に　V 声の置き方（多いほうに合わせる → いまの割合で → 半分ずつ）　地図をクリック　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const ROLE03 = [['受付', 55, 1.3], ['見守り', 12, 2.4], ['先生', 80, 1.0]];                 // ★ 役ごとの、ちょうどよさのまん中 [名前, 話す量（語／分）, 近さ（m）]
const SDT03 = 16, SDD03 = 0.35, WT03 = 26, WD03 = 0.55;                                      // ★ 人によるちがいの幅と、ずれを許せる幅（模型）
const VOICE03 = ['多いほうに合わせる', 'いまの割合で置く', '半分ずつ置く'], PULL03 = 0.12, BELIEF03 = 0.68;   // ★ 声の置き方、見なれる速さ、はじめの思いこみ
let role03 = 0, talk03 = 55, near03 = 1.3, voice03 = 0, seed03 = 1, folk03 = [], map03 = null, clock03 = 0, month03 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { role03 = 0; talk03 = 55; near03 = 1.3; voice03 = 0; seed03 = 1; clock03 = 0; month03 = 0; meet03(); }
function meet03() { folk03 = ROLE03.map((_, r) => people03(r, 60, seed03)); }

// ---- 模型
function people03(r, n, seed) { let keep = rngState; seedRng(910 + seed * 17 + r); let a = rangeN(n).map(() => [clampv(ROLE03[r][1] + SDT03 * randn(), 0, 120), clampv(ROLE03[r][2] + SDD03 * randn(), 0.5, 3.5)]); rngState = keep; return a; }   // ひとりずつの、ちょうどよさ
function like03(p, talk, d) { return Math.exp(-0.5 * (((talk - p[0]) / WT03) ** 2 + ((d - p[1]) / WD03) ** 2)); }   // 心地よさ 0〜1（この教材で決めた模型）
function mean03(r, talk, d) { return meanOf(folk03[r].map((p) => like03(p, talk, d))); }
function best03(r) { let b = [-1, 0, 0]; for (let i = 0; i <= 48; i++) for (let j = 0; j <= 30; j++) { let v = mean03(r, i * 2.5, 0.5 + j * 0.1); if (v > b[0]) b = [v, i * 2.5, 0.5 + j * 0.1]; } return b; }
function placed03(way, b) { return way === 0 ? (b > 0.5 ? 1 : b < 0.5 ? 0 : 0.5) : way === 1 ? b : 0.5; }   // 「声ア」のロボットを置く割合
function belief03(way, b0, n) { let b = b0; for (let i = 0; i < n; i++) b += PULL03 * (placed03(way, b) - b); return b; }   // 見なれたものへ、思いこみが寄っていく
function joy03(x, b) { return x * b + (1 - x) * (1 - b); }                                    // 思いこみに合う声に出会う割合

function draw() {
  let dt = frameSec(); clock03 += dt; month03 = Math.min(40, month03 + dt * 4); if (autoOn) { let c = Math.floor(clock03 / 7) % 6, r = c >> 1, u = smooth01(((clock03 % 7) - 1) / 2.5); if (r !== role03) role03 = r; let from = ROLE03[(r + 2) % 3], to = ROLE03[r]; if (c % 2 === 0) { talk03 = from[1] + (to[1] - from[1]) * u; near03 = from[2] + (to[2] - from[2]) * u; } let v = Math.floor(clock03 / 14) % 3; if (v !== voice03) { voice03 = v; month03 = 0; } }
  townBg(); hudTitle('役に合うふるまい', '1〜3 役　← → 話す量　↑↓ 近さ　B その役のまん中に　V 声の置き方　地図をクリック　N 別の人たち　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.56, h = height - 124; room03(30, 84, lw, h); side03(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function room03(x, y, w, h) {             // 役ごとの舞台。間は 1 m = k ピクセル、話す量はふきだしの数
  sheet(x, y, w, h); let hh = h * 0.6, fy = y + 50 + hh * 0.84, night = role03 === 1, k = (w - 200) / 3.6, px = x + w - 110, rx = px - near03 * k; clipBox(x + 8, y + 50, w - 16, hh, 8, () => {
    noStroke(); fill(...[[250, 230, 204], [74, 88, 112], [224, 232, 212]][role03]); rect(x, y, w, h); fill(...[[222, 180, 132], [104, 92, 96], [206, 178, 134]][role03]); rect(x, fy - 26, w, h);
    if (role03 === 0) { fill(...REN); rect(x + 26, fy - 130, 190, 12, 4); fill(...mixCol(REN, INK, 0.2)); rect(x + 34, fy - 118, 174, 110); say('うけつけ', x + 121, fy - 150, REND, 20, CENTER); fill(...SORA); rect(x + w * 0.5, y + 86, 130, 96, 6); fill(255, 255, 255, 120); rect(x + w * 0.5 + 62, y + 86, 6, 96); treeAt(x + w * 0.88, fy - 24, 130); }
    if (role03 === 1) { fill(250, 236, 170); ellipse(x + w * 0.62, y + 106, 46, 46); fill(74, 88, 112); ellipse(x + w * 0.62 + 12, y + 100, 40, 40); noFill(); stroke(250, 240, 214, 90); strokeWeight(5); rect(x + w * 0.52, y + 74, 130, 100, 4); noStroke(); fill(255, 214, 120, 60); ellipse(x + 90, fy - 84, 190, 190); fill(...KARA); quad(x + 72, fy - 112, x + 108, fy - 112, x + 122, fy - 78, x + 58, fy - 78); fill(...INK); rect(x + 87, fy - 78, 5, 62); fill(...mixCol(REN, INK, 0.2)); rect(px - 66, fy - 34, 140, 26, 8); fill(...PALR); rect(px - 66, fy - 46, 140, 20, 8); }
    if (role03 === 2) { fill(...BIND); rect(x + 40, y + 78, w * 0.44, 122, 4); noFill(); stroke(...KARA); strokeWeight(6); rect(x + 40, y + 78, w * 0.44, 122, 4); say('3 × 4 = ?', x + 40 + w * 0.22, y + 148, PANEL, 26, CENTER); noStroke(); fill(214, 170, 110); rect(px - 84, fy - 56, 74, 9, 3); fill(...INK); rect(px - 78, fy - 47, 6, 40); }
  });
  let rs = hh * 0.52, n = Math.round(talk03 / 14); robotSide(rx, fy, rs, 1, 0.9); personSide(px, fy, hh * 0.5, [SORA, SUMI, BIN][role03], -1, null); for (let i = 0; i < n; i++) { let u = (clock03 * 0.5 + i / Math.max(1, n)) % 1; noStroke(); fill(255, 255, 252, 230 * (1 - u)); let X = rx + 34 + u * 60, Y = fy - rs * 0.8 - i * 17 - u * 12; rect(X, Y, 44 + ((i * 13) % 30), 12, 6); }
  stroke(...(night ? PANEL : INK)); strokeWeight(1.5); line(rx, fy + 16, px, fy + 16); line(rx, fy + 10, rx, fy + 22); line(px, fy + 10, px, fy + 22); noStroke(); say(fmtN(near03, 1) + ' m', (rx + px) / 2, fy + 34, night ? PANEL : INK, 14, CENTER);
  drawChips(ROLE03.map((r) => r[0]), role03, x + 14, y + 13); let y2 = y + 66 + hh, v = mean03(role03, talk03, near03), F = folk03[role03]; say('いまのふるまい：' + fmtN(talk03, 0) + ' 語／分、' + fmtN(near03, 1) + ' m　心地よさの平均 ' + fmtN(v), x + 20, y2 + 8, INK, 15); say('60 人、ひとりずつの心地よさ', x + 20, y2 + 32, DIMC, 13);
  let cw = (w - 40) / 20, rh = Math.min((h - hh - 124) / 3, 46); F.map((p) => like03(p, talk03, near03)).sort((a, b) => b - a).forEach((q, i) => { let X = x + 20 + ((i % 20) + 0.5) * cw, Y = y2 + 44 + Math.floor(i / 20) * rh; noStroke(); let c = mixCol(mixCol(REN, PALK, q * 2), BIN, q * 2 - 1); fill(...c); arc(X, Y + rh - 6, rh * 0.62, rh * 0.8, Math.PI, 2 * Math.PI); ellipse(X, Y + rh * 0.34, rh * 0.42, rh * 0.42); });
}
function side03(x, y, w, h) {
  sheet(x, y, w, h, 'ちょうどよさの地図（点 = 1 人）'); let b = (map03 = [x + 52, y + 40, w - 72, h * 0.4]), px = (t) => b[0] + (t / 120) * b[2], py = (d) => b[1] + b[3] - ((d - 0.5) / 3) * b[3]; noStroke(); fill(250, 243, 228); rect(...b, 4); folk03.forEach((F, r) => { let c = [SORA, SUMI, BIN][r]; F.forEach((p) => { noStroke(); fill(...c, r === role03 ? 200 : 70); ellipse(px(p[0]), py(p[1]), 7, 7); }); clipBox(...b, 4, () => { noFill(); stroke(...c, r === role03 ? 255 : 120); strokeWeight(2); ellipse(px(ROLE03[r][1]), py(ROLE03[r][2]), (4 * SDT03 * b[2]) / 120, (4 * SDD03 * b[3]) / 3); }); say(ROLE03[r][0], px(ROLE03[r][1]), clampv(py(ROLE03[r][2] + 2 * SDD03) - 6, b[1] + 12, b[1] + b[3]), c, 14, CENTER); });
  fill(...KARA); stroke(...INK); strokeWeight(2); ellipse(px(talk03), py(near03), 15, 15); say('話す量（語／分）→', b[0] + b[2], b[1] + b[3] + 36, DIMC, 13, RIGHT); for (let d of [1, 2, 3]) say(d + ' m', b[0] - 8, py(d) + 4, DIMC, 12, RIGHT); for (let t of [0, 40, 80, 120]) say(t, px(t), b[1] + b[3] + 18, DIMC, 12, CENTER);
  let y2 = b[1] + b[3] + 58; say('声の置き方：' + VOICE03[voice03] + '（V）', x + 16, y2, INK, 15); let g = { x: x + 52, y: y2 + 34, w: w - 72, h: h - (y2 - y) - 34 - 122, x0: 0, x1: 40, y0: 0, y1: 1 }; plotAxes(g, '月', '「この役は声ア」と思う人の割合', [0, 10, 20, 30, 40], [0, 0.5, 1]); let m = Math.floor(month03); for (let v = 0; v < 3; v++) { let c = [REN, SUMI, BIN][v], arr = rangeN(41).map((i) => belief03(v, BELIEF03, i)); drawCurve(g, v === voice03 ? arr.slice(0, m + 1) : arr, v === voice03 ? c : mixCol(c, PANEL, 0.65), v === voice03 ? 4 : 1.5); }
  let bn = belief03(voice03, BELIEF03, m), px3 = placed03(voice03, BELIEF03); sayFit('はじめ、思いこみに合う声に出会う人：' + fmtN(100 * joy03(px3, BELIEF03), 0) + ' %（半分ずつなら 50 %）', x + 16, y + h - 64, w - 32, INK, 13); sayFit(m + ' か月後の思いこみ：' + fmtN(100 * bn, 0) + ' %' + (voice03 === 0 ? ' … 型が、固まっていく' : voice03 === 1 ? ' … いまの型を、そのまま写す' : ' … 型が、ほどけていく'), x + 16, y + h - 42, w - 32, [BADC, DIMC, OKC][voice03], 14); sayFit('声ア・声イは、高さも性別も決めていない、ただの 2 種類', x + 16, y + h - 18, w - 32, DIMC, 12);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; role03 = i; } else pick03(); return false; }
function mouseDragged() { pick03(); return false; }
function pick03() { if (map03 && inBox(mouseX, mouseY, map03)) { autoOn = false; talk03 = ((mouseX - map03[0]) / map03[2]) * 120; near03 = 0.5 + (1 - (mouseY - map03[1]) / map03[3]) * 3; } }
function keyPressed() {
  if (commonKey('voice-and-role', restart03)) return false;
  if (key >= '1' && key <= '3') role03 = +key - 1; else if (key === RIGHT_ARROW) talk03 = Math.min(120, talk03 + 6); else if (key === LEFT_ARROW) talk03 = Math.max(0, talk03 - 6); else if (key === UP_ARROW) near03 = Math.max(0.5, near03 - 0.1); else if (key === DOWN_ARROW) near03 = Math.min(3.5, near03 + 0.1); else if (key === 'b' || key === 'B') { let b = best03(role03); talk03 = b[1]; near03 = b[2]; } else if (key === 'v' || key === 'V') { voice03 = (voice03 + 1) % 3; month03 = 0; } else if (key === 'n' || key === 'N') { seed03++; meet03(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 先生にちょうどよいまま、2 の見守りへ。何色の人がふえる？
// 2. 3 つの役を、1 つの設定ですませるなら、どこ？ だれが損をする？
// 3. B でまん中に合わせても、赤い人が残る。その人のために、何ができる？
// 4. V の 3 つで、はじめの月と、40 か月後をくらべよう。身のまわりで「この役はこの見た目」と決まっているものは？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; seed03 = 1; meet03(); let bound = folk03.every((F) => F.every((p) => p[0] >= 0 && p[0] <= 120 && p[1] >= 0.5 && p[1] <= 3.5)), B = [0, 1, 2].map(best03); check('ちょうどよさは、いつも決めた範囲の中', bound && B.every((b) => b[1] >= 0 && b[1] <= 120 && b[2] >= 0.5 && b[2] <= 3.5));
  check('さがした一番は、植えたまん中の近く', B.every((b, r) => Math.abs(b[1] - ROLE03[r][1]) <= 8 && Math.abs(b[2] - ROLE03[r][2]) <= 0.25)); check('どの役でも、ほかの役の一番より、その役の一番がよい', B.every((b, r) => B.every((c, q) => q === r || mean03(r, b[1], b[2]) > mean03(r, c[1], c[2]) + 0.05))); check('まん中に合わせても、心地よさは 1 に届かない（人によるちがいが残る）', B.every((b) => b[0] < 0.9 && b[0] > 0.5)); check('ずれがなければ、心地よさはちょうど 1', like03([50, 1.5], 50, 1.5) === 1 && like03([50, 1.5], 60, 1.5) < 1);
  let cf = true; for (let n = 0; n <= 40; n += 5) { let q = Math.pow(1 - PULL03, n); if (!near(belief03(0, BELIEF03, n), 1 - (1 - BELIEF03) * q, 1e-12) || !near(belief03(2, BELIEF03, n), 0.5 + (BELIEF03 - 0.5) * q, 1e-12) || !near(belief03(1, BELIEF03, n), BELIEF03, 1e-12)) cf = false; } check('思いこみの進み方が、式に合う（固まる・そのまま・ほどける）', cf); check('はじめだけ見ると、多いほうに合わせるのが一番よく見える', joy03(placed03(0, 0.68), 0.68) > joy03(placed03(1, 0.68), 0.68) && joy03(placed03(1, 0.68), 0.68) > joy03(0.5, 0.68)); reportSelfTest();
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
