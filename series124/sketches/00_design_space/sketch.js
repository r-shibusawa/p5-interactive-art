// ============================================
// 00 ロボットの見た目を選ぶ ─ 人型・動物型・道具型、目の大きさ、動き。見た目は「こんなことができそう」という期待をつくる。
// 期待が、本当にできることより大きいと、がっかりする。小さすぎると、ためしてもらえない。差 = 期待 − できること。
// 右下の地図は、目の大きさと動きを全部ためしたとき、「つづけて使う人」の割合。期待のつくられ方も、がっかりの曲線も、この教材で決めた模型。
// 1〜3 形　← → 目の大きさ　↑↓ 動きの多さ　N 中身（できること）をかえる　B いちばんよい見た目に　地図をクリックでも選べる　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const CAN00 = ['話す', '見分ける', '手伝う', '合わせる'], FORM00 = ['人型', '動物型', '道具型'];
const BASE00 = [[0.55, 0.45, 0.45, 0.4], [0.15, 0.3, 0.1, 0.45], [0.1, 0.2, 0.45, 0.1]];   // ★ 形だけで生まれる期待（0〜1）
const EYE00 = [0.1, 0.35, 0, 0.2], MOVE00 = [0.1, 0, 0.3, 0.25];                            // ★ 大きな目と、よく動くことで足される期待
const INSIDE00 = [['配達係', [0.15, 0.4, 0.6, 0.15]], ['話し相手', [0.6, 0.5, 0.1, 0.45]], ['見守り役', [0.2, 0.6, 0.2, 0.4]]];   // ★ 本当にできること
const SAD00 = 6;                          // ★ がっかりの強さ（期待が大きすぎた分だけ、使う人がへる）
let look00 = { form: 0, eye: 0.9, mv: 0.8 }, in00 = 0, folk00 = [], tally00 = null, wait00 = 0, clock00 = 0, map00 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { look00 = { form: 0, eye: 0.9, mv: 0.8 }; in00 = 0; clock00 = 0; seedRng(124); clear00(); }
function clear00() { folk00 = []; tally00 = { come: 0, tried: 0, stay: 0 }; wait00 = 0; }

// ---- 模型：期待、差、つづけて使う割合
function hope00(k) { return CAN00.map((_, j) => clampv(BASE00[k.form][j] + EYE00[j] * k.eye + MOVE00[j] * k.mv, 0, 1)); }
function gap00(E, C) { return E.map((e, j) => e - C[j]); }                       // ＋ なら期待しすぎ、− なら気づかれていない
function tryRate00(E) { return 0.15 + 0.8 * meanOf(E); }                         // 期待が大きいほど、ためしてみる人がふえる
function keepRate00(E, C) { return Math.exp(-SAD00 * meanOf(gap00(E, C).map((g) => Math.max(0, g)))); }   // がっかりするほど、つづかない
function stay00(E, C) { return tryRate00(E) * keepRate00(E, C); }
function best00(form, C) { let b = null; for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) { let k = { form, eye: i / 20, mv: j / 20 }, v = stay00(hope00(k), C); if (!b || v > b.v + 1e-12) b = { ...k, v }; } return b; }

function draw() {
  let dt = frameSec(), t = millis() / 1000; clock00 += dt;
  if (autoOn) { let c = Math.floor(clock00 / 8) % 6, u = (clock00 % 8) / 8, f = c >> 1; if (look00.form !== f || in00 !== 0) { look00.form = f; in00 = 0; clear00(); } let b = best00(f, INSIDE00[0][1]), g = c % 2 ? smooth01(u * 3) : 0; look00.eye = 0.9 + (b.eye - 0.9) * g; look00.mv = 0.8 + (b.mv - 0.8) * g; }
  wait00 -= dt; if (wait00 <= 0) { wait00 = 1.5; come00(); } for (let p of folk00) p.t += dt; folk00 = folk00.filter((p) => p.t < 7);
  townBg(); hudTitle('ロボットの見た目を選ぶ', '1〜3 形　← → 目の大きさ　↑↓ 動きの多さ　N 中身（できること）をかえる　B いちばんよい見た目に　地図をクリックでも選べる　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.6, h = height - 124; street00(30, 84, lw, h, t); side00(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function come00() {                       // 合成の通行人が 1 人：期待に応じてためし、がっかりに応じて去る
  let E = hope00(look00), C = INSIDE00[in00][1], tried = rnd() < tryRate00(E), stay = tried && rnd() < keepRate00(E, C), g = gap00(E, C), j = argMax(g), w = argMax(C);
  tally00.come++; if (tried) tally00.tried++; if (stay) tally00.stay++; folk00.push({ t: 0, tried, stay, col: FIVE[rndInt(4)], s: rndRange(0.9, 1.12), lane: tally00.come % 3, say: !tried ? '…（通りすぎる）' : stay ? CAN00[w] + 'の、助かる' : 'もっと' + CAN00[j] + 'と思った' });
}
function street00(x, y, w, h, t) {
  sheet(x, y, w, h); let gy = y + h * 0.8, rx = x + w * 0.5, s = h * 0.46; clipBox(x + 8, y + 8, w - 16, h - 16, 8, () => {
    noStroke(); fill(214, 230, 232); rect(x, y, w, h); hillBand(x, w, y + h * 0.42, 18, y + h, [196, 212, 178], 1); hillBand(x, w, y + h * 0.5, 12, y + h, [172, 196, 160], 3.4); for (let i = 0; i < 6; i++) houseFront(x + w * (0.02 + i * 0.165), y + h * 0.66, w * 0.13, h * (0.3 + 0.05 * ((i * 2) % 3)), [[250, 232, 200], [240, 206, 180], [222, 226, 206]][i % 3], [REN, BIN, SORA][(i * 2) % 3], (i % 2) * 0.8);
    noStroke(); fill(234, 214, 176); rect(x, y + h * 0.66, w, h * 0.4); fill(222, 198, 156); for (let i = 0; i < 40; i++) ellipse(x + ((i * 97) % 100) / 100 * w, y + h * (0.69 + ((i * 53) % 30) / 100), 16, 5);
    treeAt(x + w * 0.05, gy - 26, h * 0.3); treeAt(x + w * 0.96, gy - 30, h * 0.34, mixCol(BIN, KARA, 0.3));
  });
  art00(rx, gy, s, look00, t);
  for (let p of folk00) { let u = p.t, ps = h * 0.2 * p.s, stop = rx - w * 0.2 - p.lane * 62, X = u < 1.6 ? x + 30 + (stop - x - 30) * smooth01(u / 1.6) : u < 4 ? stop : p.stay ? stop + (x + w - 40 - stop) * smooth01((u - 4) / 3) : stop - (stop - x - 30) * smooth01((u - 4) / 2.4), Y = gy + 26 + p.lane * 14, walk = u < 1.6 || u > 4; if (!p.tried) X = x + 30 + ((w - 60) * Math.min(1, u / 5)); if (u > 6.4 || (!p.tried && u > 5) || (!p.stay && u > 6.2 && p.tried)) continue; personSide(X, Y, ps, p.col, u < 4 || p.stay || !p.tried ? 1 : -1, walk || !p.tried ? u * 9 : null); if ((u > 1.8 && u < 4.4 && p.tried) || (!p.tried && u > 1 && u < 2.6)) sayTag(p.say, X, Y - ps - 2 - p.lane * 26, p.stay ? OKC : p.tried ? BADC : DIMC); }
  drawChips(FORM00, look00.form, x + 22, y + 22); let q = tally00; say('来た ' + q.come + ' 人　ためした ' + q.tried + ' 人　つづけて使う ' + q.stay + ' 人（合成の通行人）', x + 24, y + h - 20, INK, 14); say('中身：' + INSIDE00[in00][0] + '（N）', x + w - 24, y + 41, INK, 15, RIGHT);
}
function art00(x, y, s, k, t) {           // 3 つの形のロボットを、目の大きさと動きつきで描く
  let m = k.mv, b = Math.sin(t * 2.2) * m, bob = Math.abs(Math.sin(t * 2.2)) * m * s * 0.03, e = s * (0.022 + 0.055 * k.eye), dark = mixCol(KARA, INK, 0.22); noStroke(); fill(...INK, 34); ellipse(x, y, s * 0.8, s * 0.09); let Y = y - bob;
  let eyes = (ex, ey, dx) => { let bl = (t % 3.4) < 0.13 ? 0.15 : 1; for (let q of [-1, 1]) { fill(255); ellipse(ex + q * dx, ey, e * 2.1, e * 2.3 * bl); fill(...INK); ellipse(ex + q * dx + b * e * 0.35, ey, e * 1.15, e * 1.35 * bl); fill(255); ellipse(ex + q * dx + b * e * 0.35 + e * 0.2, ey - e * 0.25, e * 0.32, e * 0.32 * bl); } };
  if (k.form === 0) { stroke(...dark); strokeWeight(s * 0.07); line(x - s * 0.09, Y - s * 0.3, x - s * 0.1, y - s * 0.03); line(x + s * 0.09, Y - s * 0.3, x + s * 0.1, y - s * 0.03); line(x - s * 0.18, Y - s * 0.6, x - s * (0.3 + 0.04 * b), Y - s * (0.38 + 0.12 * Math.max(0, b))); line(x + s * 0.18, Y - s * 0.6, x + s * 0.32, Y - s * (0.4 + 0.4 * m * (0.5 + 0.5 * Math.sin(t * 5)))); noStroke(); fill(...KARA); rect(x - s * 0.19, Y - s * 0.66, s * 0.38, s * 0.4, s * 0.09); fill(...PANEL); ellipse(x, Y - s * 0.46, s * 0.14, s * 0.14); fill(...REN); ellipse(x, Y - s * 0.46, s * 0.07, s * 0.07); push(); translate(x, Y - s * 0.68); rotate(b * 0.07); noStroke(); fill(...KARA); rect(-s * 0.19, -s * 0.33, s * 0.38, s * 0.33, s * 0.13); fill(...PANEL); rect(-s * 0.15, -s * 0.26, s * 0.3, s * 0.2, s * 0.08); eyes(0, -s * 0.17, s * 0.07); noFill(); stroke(...INK); strokeWeight(s * 0.01); arc(0, -s * 0.095, s * 0.07, s * 0.035, 0, Math.PI); pop(); }
  if (k.form === 1) { stroke(...dark); strokeWeight(s * 0.075); for (let q of [-0.2, -0.1, 0.12, 0.22]) line(x + q * s, Y - s * 0.2, x + q * s + b * s * 0.015, y - s * 0.03); strokeWeight(s * 0.045); noFill(); arc(x + s * 0.32, Y - s * 0.38, s * 0.2, s * 0.2, -1.4 + b * 0.5, 1.9 + b * 0.5); noStroke(); fill(...KARA); ellipse(x + s * 0.03, Y - s * 0.3, s * 0.62, s * 0.34); push(); translate(x - s * 0.24, Y - s * 0.47); rotate(b * 0.1); noStroke(); fill(...KARA); triangle(-s * 0.17, -s * 0.06, -s * 0.05, -s * 0.14, -s * 0.17, -s * 0.27); triangle(s * 0.17, -s * 0.06, s * 0.05, -s * 0.14, s * 0.17, -s * 0.27); ellipse(0, 0, s * 0.4, s * 0.36); fill(...PANEL); ellipse(0, s * 0.02, s * 0.31, s * 0.25); eyes(0, -s * 0.005, s * 0.075); fill(...REN); ellipse(0, s * 0.075, s * 0.035, s * 0.025); pop(); }
  if (k.form === 2) { fill(...INK); for (let q of [-0.2, 0.2]) ellipse(x + q * s, y - s * 0.07, s * 0.15, s * 0.15); fill(...KARA); rect(x - s * 0.3, Y - s * 0.3, s * 0.6, s * 0.2, s * 0.03); fill(...dark); rect(x - s * 0.3, Y - s * 0.16, s * 0.6, s * 0.03); fill(...BIN); rect(x - s * 0.24, Y - s * 0.46, s * 0.27, s * 0.16, 4); fill(...REN); rect(x - s * 0.18, Y - s * 0.58, s * 0.18, s * 0.12, 4); stroke(...dark); strokeWeight(s * 0.035); line(x + s * 0.22, Y - s * 0.3, x + s * 0.22, Y - s * 0.66); noStroke(); push(); translate(x + s * 0.2, Y - s * 0.72); rotate(b * 0.12); fill(...KARA); rect(-s * 0.15, -s * 0.09, s * 0.3, s * 0.18, s * 0.03); fill(...PANEL); rect(-s * 0.13, -s * 0.07, s * 0.26, s * 0.14, s * 0.02); if (k.eye > 0.08) eyes(0, 0, s * 0.06); else { fill(...BIN); triangle(-s * 0.03, -s * 0.03, -s * 0.03, s * 0.03, s * 0.035, 0); } pop(); }
}
function side00(x, y, w, h) {
  sheet(x, y, w, h, '期待と、できること'); let E = hope00(look00), C = INSIDE00[in00][1], G = gap00(E, C), bw = w - 226; CAN00.forEach((n, j) => { let Y = y + 50 + j * 42; say(n, x + 20, Y + 16, INK, 14); hbar(x + 92, Y, bw, 12, E[j], KARA); hbar(x + 92, Y + 15, bw, 12, C[j], BIN); say((G[j] > 0.005 ? '期待しすぎ +' : G[j] < -0.005 ? '気づかれない ' : 'ぴったり ') + fmtN(G[j]), x + w - 14, Y + 17, G[j] > 0.005 ? BADC : OKC, 12, RIGHT); });
  let y1 = y + 232; legend(x + 24, y1, [[KARA, '見た目がつくる期待']]); legend(x + 210, y1, [[BIN, '本当にできること']]); say('ためす ' + fmtN(100 * tryRate00(E), 0) + ' %　×　がっかりしない ' + fmtN(100 * keepRate00(E, C), 0) + ' %　=　つづく ' + fmtN(100 * stay00(E, C), 0) + ' %', x + 20, y1 + 30, INK, 14);
  let sz = Math.min(w - 120, h - 232 - 122), bx = map00 = [x + 58, y1 + 68, sz * 1.2 < w - 90 ? sz * 1.2 : w - 90, sz], k = { form: look00.form }, lo = 0, hi = 0.6; heatMap('m', bx, 24, 24, (i, j) => { let v = stay00(hope00({ form: k.form, eye: (i + 0.5) / 24, mv: 1 - (j + 0.5) / 24 }), C), c = mixCol(mixCol(REN, PALK, clampv(v / 0.25, 0, 1)), BIN, clampv((v - 0.25) / 0.35, 0, 1)); return [...c, 255]; });
  let b = best00(k.form, C), px = (e) => bx[0] + e * bx[2], py = (m) => bx[1] + (1 - m) * bx[3]; noFill(); stroke(255); strokeWeight(3); ellipse(px(b.eye), py(b.mv), 20, 20); fill(...KARA); stroke(...INK); strokeWeight(2); ellipse(px(look00.eye), py(look00.mv), 13, 13); say('目の大きさ →', bx[0] + bx[2], bx[1] + bx[3] + 20, DIMC, 13, RIGHT); push(); translate(bx[0] - 12, bx[1] + bx[3]); rotate(-Math.PI / 2); say('動きの多さ →', bx[3], 0, DIMC, 13, RIGHT); pop(); say('つづく割合の地図（緑 = 多い、白い輪 = いちばん ' + fmtN(b.v * 100, 0) + ' %）', bx[0] - 36, bx[1] - 10, INK, 13);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; look00.form = i; clear00(); } else pick00(); return false; }
function mouseDragged() { pick00(); return false; }
function pick00() { if (map00 && inBox(mouseX, mouseY, map00)) { autoOn = false; look00.eye = (mouseX - map00[0]) / map00[2]; look00.mv = 1 - (mouseY - map00[1]) / map00[3]; clear00(); } }
function keyPressed() {
  if (commonKey('design-space', restart00)) return false; let k = look00;
  if (key >= '1' && key <= '3') k.form = +key - 1; else if (key === RIGHT_ARROW) k.eye = Math.min(1, k.eye + 0.1); else if (key === LEFT_ARROW) k.eye = Math.max(0, k.eye - 0.1); else if (key === UP_ARROW) k.mv = Math.min(1, k.mv + 0.1); else if (key === DOWN_ARROW) k.mv = Math.max(0, k.mv - 0.1); else if (key === 'n' || key === 'N') in00 = (in00 + 1) % INSIDE00.length; else if (key === 'b' || key === 'B') { let b = best00(k.form, INSIDE00[in00][1]); k.eye = b.eye; k.mv = b.mv; } else return false;
  autoOn = false; clear00(); return false;
}

// やってみよう
// 1. 人型・大きな目・よく動く「配達係」。どの期待が、いちばん外れている？
// 2. 道具型のまま、「つづく」をいちばん大きくしよう。どうして、期待が小さすぎてもだめ？
// 3. N で中身を「話し相手」にすると、いちばんよい形はどれになる？
// 4. 見た目をかえずに期待を合わせる方法は？ 名前、最初のひとこと、説明の札…

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(3); let zero = true, sign = true, one = true, top = true, bound = true, mono = true;
  for (let r = 0; r < 200; r++) { let C = CAN00.map(() => rnd()), E = C.map((c) => clampv(c + rndRange(-0.3, 0.3), 0, 1)), g = gap00(E, C); if (gap00(C, C).some((v) => v !== 0) || keepRate00(C, C) !== 1) zero = false; g.forEach((v, j) => { if ((v > 0) !== E[j] > C[j]) sign = false; }); let low = C.map((c) => c * 0.7); if (keepRate00(low, C) !== 1) one = false; let v = stay00(E, C); if (!(v >= 0 && v <= 1)) bound = false; }
  for (let i = 1; i < 20; i++) { let a = i / 20, f = rangeN(101).map((e) => stay00([1, 1, 1, 1].map(() => e / 100), [a, a, a, a])); if (Math.abs(argMax(f) / 100 - a) > 0.0101) top = false; }
  for (let f = 0; f < 3; f++) for (let j = 0; j < 4; j++) if (hope00({ form: f, eye: 1, mv: 0.5 })[j] < hope00({ form: f, eye: 0, mv: 0.5 })[j] || hope00({ form: f, eye: 0.5, mv: 1 })[j] < hope00({ form: f, eye: 0.5, mv: 0 })[j]) mono = false;
  check('期待とできることが同じなら、差は 0、がっかりも 0', zero); check('差の正負は、期待しすぎ／気づかれない、に合う', sign); check('期待が小さいだけなら、がっかりはしない', one); check('4 つがそろった期待なら、いちばんつづくのは、期待 = できること', top); check('つづく割合は、いつも 0〜1', bound); check('目も動きも、大きくすると期待はへらない', mono);
  let k = { form: 0, eye: 0.9, mv: 0.8 }, C = INSIDE00[0][1], E = hope00(k), n = 20000, c = 0; for (let i = 0; i < n; i++) if (rnd() < tryRate00(E) && rnd() < keepRate00(E, C)) c++; check('合成の通行人 2 万人の割合が、式に合う', near(c / n, stay00(E, C), 0.012)); check('配達係には、道具型の一番が、人型の一番よりよい（この模型）', best00(2, C).v > best00(0, C).v); rngPop(); reportSelfTest();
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
// ---- 地図の色ぬり：小さな画像に計算して、なめらかに引きのばす
let heatImgs = {};
function heatMap(id, b, nx, ny, colAt) {  // 窓 b を nx × ny に分け、colAt(i, j) = [赤, 緑, 青, こさ 0〜255] でぬる
  let im = heatImgs[id]; if (!im || im.width !== nx || im.height !== ny) im = heatImgs[id] = createImage(nx, ny); im.loadPixels(); let p = im.pixels;
  for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q += 4) { let c = colAt(i, j); p[q] = c[0]; p[q + 1] = c[1]; p[q + 2] = c[2]; p[q + 3] = c[3]; } im.updatePixels(); image(im, b[0], b[1], b[2], b[3]);
}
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
