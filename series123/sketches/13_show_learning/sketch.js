// ============================================
// 13 分かったことを見せる ─ テーブルの用意を教わるロボット。8 つのうち 3 つを、まちがえて覚えている。でも先生には、どれか分からない。だから、もう知っていることまで何度も教えてしまう。
// ロボットが「いま、こう分かっています」と動いて見せれば、先生は足りない所だけを教えられる。教える回数の見こみは、見せないとき（でたらめな順）K/q ×(1 + 1/2 + 1/3)、見せるとき 3/q。
// ただし、見せるのにも時間がかかる。見せる手間が大きすぎると、だまって教わったほうが早いこともある（そのときも、「いつ終わってよいか」は分からない）。
// 1〜3 教わり方　← → まちがえている数　↑↓ 見せる手間　Z X 1 回で覚える割合　N 別のまちがい　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const THING13 = ['皿', 'コップ', 'スプーン', 'フォーク', 'ナプキン', '花', 'パン', '塩'], KINDS13 = 8;
const PLACE13 = [[0, 0.1], [0.42, -0.34], [0.46, 0.14], [-0.44, 0.14], [-0.7, 0.2], [0, -0.52], [-0.46, -0.32], [0.72, -0.26]];   // 正しい場所
const WAY13 = ['見せない（でたらめな順）', '見せない（順番に全部）', '分かったことを見せる'], TINT13 = [[250, 172, 140], [252, 222, 120], [172, 226, 160]];
let way13 = 2, lack13 = 3, show13 = 0.5, hit13 = 0.8, seed13 = 1, q13 = null, clock13 = 0, race13 = null, turn13 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { way13 = 2; lack13 = 3; show13 = 0.5; hit13 = 0.8; seed13 = 1; turn13 = 0; race13 = newRace13(); begin13(); }
function begin13() { seedRng(seed13 * 71 + 5); q13 = pupil13(lack13); q13.off = q13.off.map((p, i) => (q13.know[i] ? [0, 0] : p)); clock13 = 0; next13(); }
function newRace13() { return { n: 0, sum: [0, 0, 0], waste: [0, 0, 0] }; }

// ---- 生徒ロボット：know[i] = 覚えているか。先生は、見せてもらわないと知らない
function pupil13(m) { let p = rangeN(KINDS13); for (let i = KINDS13 - 1; i > 0; i--) { let j = rndInt(i + 1), t = p[i]; p[i] = p[j]; p[j] = t; } let know = new Array(KINDS13).fill(true), off = rangeN(KINDS13).map(() => { let a = 2 * Math.PI * rnd(); return [0.26 * Math.cos(a), 0.2 * Math.sin(a)]; }); for (let i = 0; i < m; i++) know[p[i]] = false; return { know, off, order: p.slice().sort((a, b) => ((a * 5 + 3) % 8) - ((b * 5 + 3) % 8)), n: 0, waste: 0, log: [] }; }
function choice13(q, way) { if (way === 0) return rndInt(KINDS13); if (way === 1) return q.order[q.n % KINDS13]; let L = rangeN(KINDS13).filter((i) => !q.know[i]); return L.length ? L[rndInt(L.length)] : -1; }   // 先生が次に教える物
function teach13(q, i, ok) { if (q.know[i]) q.waste++; else if (ok) q.know[i] = true; q.n++; }
function done13(q) { return q.know.every((v) => v); }
function whole13(way, m, hit) { let q = pupil13(m); while (!done13(q) && q.n < 2000) { let i = choice13(q, way); teach13(q, i, rnd() < hit); } return q; }   // 全部覚えるまで
function harmonic13(m) { let s = 0; for (let i = 1; i <= m; i++) s += 1 / i; return s; }
function expect13(way, m, hit) { return way === 0 ? (KINDS13 / hit) * harmonic13(m) : way === 2 ? m / hit : NaN; }   // 教える回数の見こみ（順番に全部、は下の実験で）
function minutes13(way, lessons, show) { return lessons * (way === 2 ? 1 + show : 1); }   // かかる時間（1 回教える = 1。見せるなら、その前に毎回 show）
function next13() { q13.now = done13(q13) ? -1 : choice13(q13, way13); q13.ok = rnd() < hit13; q13.t = 0; q13.was = q13.now >= 0 ? q13.know[q13.now] : true; q13.did = false; }
function lesson13() { return 0.9 + (way13 === 2 ? 0.5 + show13 * 0.9 : 0); }

function draw() {
  let dt = frameSec(); clock13 += dt; if (race13.n < 3000) for (let k = 0; k < 40; k++) { for (let w of [0, 1, 2]) { rngPush(race13.n * 7 + 40000); let q = whole13(w, lack13, hit13); race13.sum[w] += q.n; race13.waste[w] += q.waste; rngPop(); } race13.n++; } q13.t += dt; let D = lesson13(); if (q13.now >= 0) { if (q13.t > D * 0.8 && !q13.did) { q13.did = true; q13.log.push([q13.now, q13.was, q13.ok]); teach13(q13, q13.now, q13.ok); } if (q13.t > D) next13(); } else if (q13.t > 3) { if (autoOn) { turn13++; way13 = [2, 0, 1][turn13 % 3]; if (turn13 % 3 === 0) seed13++; } begin13(); }
  roomBg(); hudTitle('分かったことを見せる', '1〜3 教わり方　← → まちがえている数　↑↓ 見せる手間　Z X 1 回で覚える割合　N 別のまちがい　A 自動　R はじめから　S 画像を保存'); drawChips(WAY13, way13, 30, 84); let w = width - 60, h = height - 164, wl = w * 0.58; table13(30, 122, wl, h); board13(30 + wl + 16, 122, w - wl - 16, h); say('先生も生徒も合成。「1 回で覚える割合」は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function item13(i, x, y, s, a) { let c = drawingContext; c.save(); c.globalAlpha = a; noStroke(); fill(70, 44, 24, 36); ellipse(x + 3, y + 5, s * (i === 0 ? 1.7 : 0.8), s * (i === 0 ? 1.7 : 0.8)); if (i === 0) { fill(...PAPER); ellipse(x, y, s * 1.7, s * 1.7); noFill(); stroke(...COB); strokeWeight(3); ellipse(x, y, s * 1.3, s * 1.3); } else if (i === 1) { blob(x, y, s * 0.8, s * 0.8, [150, 190, 214]); noStroke(); fill(90, 130, 160); ellipse(x, y, s * 0.5, s * 0.5); } else if (i === 2) { limb([[x, y - s * 0.1], [x, y + s * 0.5]], 7, [170, 172, 180]); blob(x, y - s * 0.32, s * 0.32, s * 0.46, [190, 192, 200]); } else if (i === 3) { limb([[x, y - s * 0.1], [x, y + s * 0.5]], 7, [170, 172, 180]); for (let k of [-1, 0, 1]) limb([[x + k * 6, y - s * 0.12], [x + k * 6, y - s * 0.5]], 4, [180, 182, 190]); } else if (i === 4) { push(); translate(x, y); rotate(0.1); noStroke(); fill(...CLAY); rect(-s * 0.26, -s * 0.42, s * 0.52, s * 0.84, 4); fill(...mixCol(CLAY, [255, 255, 255], 0.35)); rect(-s * 0.26, -s * 0.06, s * 0.52, s * 0.1); pop(); } else if (i === 5) { for (let k = 0; k < 6; k++) blob(x + s * 0.24 * Math.cos(k * 1.05), y + s * 0.24 * Math.sin(k * 1.05), s * 0.32, s * 0.32, [236, 150, 160]); blob(x, y, s * 0.28, s * 0.28, MUST); } else if (i === 6) { blob(x, y, s * 1.0, s * 0.62, [214, 158, 92]); stroke(150, 100, 50); strokeWeight(2); for (let k of [-1, 0, 1]) line(x + k * s * 0.22 - 4, y - s * 0.14, x + k * s * 0.22 + 4, y + s * 0.12); } else { blob(x, y, s * 0.42, s * 0.5, [240, 240, 236], 5); noStroke(); fill(120); for (let k of [-1, 0, 1]) ellipse(x + k * 5, y - s * 0.1, 3, 3); } c.restore(); }
function table13(x, y, w, h) {
  let q = q13, cx = x + w * 0.5, cy = y + h * 0.4, sx = w * 0.42, sy = h * 0.44, s = Math.min(w * 0.12, h * 0.15), D = lesson13(), u = clampv(q.t / D, 0, 1), i0 = q.now, shows = way13 === 2 && i0 >= 0 && u < 0.45, i, by = y + h * 0.99, L = i0 >= 0 && !q.was; sheet(x, y, w, h); deskTop(x + 20, y + 16, w - 40, h * 0.76); let at = (i, o) => [cx + (PLACE13[i][0] + o[0]) * sx, cy + (PLACE13[i][1] + o[1]) * sy];
  for (i = 0; i < 8; i++) { let p = at(i, [0, 0]); noFill(); stroke(255, 251, 241, 130); strokeWeight(2); drawingContext.setLineDash([4, 5]); ellipse(p[0], p[1], s * (i === 0 ? 1.85 : 1.15), s * (i === 0 ? 1.85 : 1.15)); drawingContext.setLineDash([]); } let seen = way13 === 2 || i0 < 0; for (i = 0; i < 8; i++) { let ok = q.know[i], v = i === i0 && !q.was ? smooth01((u - 0.55) / 0.25) * (q.ok ? 1 : 0.55 * (1 - smooth01((u - 0.82) / 0.16))) : ok ? 1 : 0, o = q.off[i].map((d) => d * (1 - v)), p = at(i, o); item13(i, p[0], p[1], s, seen || i === i0 ? 1 : 0.3); if (seen && !ok && v < 0.5) { noFill(); stroke(...BADC); strokeWeight(2.5); ellipse(p[0], p[1], s * 1.4, s * 1.4); } if (i === i0) { noFill(); stroke(...MUST); strokeWeight(4); ellipse(p[0], p[1], s * (i === 0 ? 2 : 1.55), s * (i === 0 ? 2 : 1.55)); } }
  let bh = h * 0.34; clayBot(x + w * 0.24, by, bh, { r: shows ? 1.4 : 0.4, l: shows ? 1.4 : 0.4, look: 0.5 }); clayMan(x + w * 0.76, by, bh * 0.95, NENDO[0], { l: i0 >= 0 && !shows ? 1.3 : 0.3 }); if (shows) bubble('いま、こう分かっています', x + w * 0.24, by - bh * 1.04, COBD, [226, 234, 250], 15); else if (i0 >= 0) bubble(THING13[i0] + 'は、ここだよ', x + w * 0.76, by - bh * 0.95, INK, PAPER, 15); if (i0 >= 0 && u > 0.6 && !shows) bubble(q.was ? 'それは、もう知っています' : q.ok ? '分かりました' : 'もう一度おねがいします', x + w * 0.24, by - bh * 1.04, q.was ? BADC : OKC, PAPER, 15); if (i0 < 0) bubble('全部できました！ ' + q.n + ' 回', x + w * 0.5, by - bh * 0.7, OKC, PAPER, 18); if (!seen) say('うすい物 = 先生には、覚えているか見えない', x + 34, y + 38, CLAYD, 14); else say('赤い輪 = まだ、ちがう場所', x + 34, y + 38, BADC, 14);
}
function board13(x, y, w, h) {
  board(x, y, w, h, 'この生徒に教えた記録'); let q = q13; q.log.slice(-24).forEach((e, k) => { let X = x + 26 + (k % 12) * ((w - 44) / 12), Y = y + 50 + Math.floor(k / 12) * 34; noStroke(); fill(...(e[1] ? CHR : e[2] ? CHG : CHY)); rect(X, Y, (w - 44) / 12 - 5, 27, 5); say(THING13[e[0]].slice(0, 2), X + ((w - 44) / 12 - 5) / 2, Y + 18, BOARD, 12, CENTER); }); let Y1 = y + 134; let lx = x + 24; for (let [c, t] of [[CHG, '覚えた'], [CHY, 'もう一度'], [CHR, 'もう知っていた']]) { noStroke(); fill(...c); rect(lx, Y1 - 11, 13, 13, 3); say(t, lx + 19, Y1, CHALKD, 13); lx += 104; } say('教えた ' + q.n + ' 回　むだ ' + q.waste + ' 回', x + w - 24, Y1 + 24, CHALK, 14, RIGHT);
  let Y = Y1 + 58, n = Math.max(1, race13.n), top = Math.max(4, expect13(0, lack13, hit13) * 1.1, minutes13(2, expect13(2, lack13, hit13), show13)); say('全部覚えるまで（' + race13.n + ' 人の平均）', x + 20, Y, CHALK, 15); WAY13.forEach((t, k) => { let yy = Y + 32 + k * 66, m = race13.sum[k] / n, c = TINT13[k], bw = w - 122; say(t, x + 22, yy, c, 14); hbar(x + 22, yy + 9, bw, 11, m / top, c, BOARDL); say(fmtN(m, 1) + ' 回', x + w - 22, yy + 19, CHALK, 14, RIGHT); let min = minutes13(k, m, show13); hbar(x + 22, yy + 27, bw, 7, min / top, mixCol(c, BOARD, 0.35), BOARDL); say('時間 ' + fmtN(min, 1), x + w - 22, yy + 36, CHALKD, 13, RIGHT); });
  let Z = Y + 250, sb = (KINDS13 * harmonic13(lack13)) / Math.max(1, lack13) - 1; drawKnob('show', x + 24, Z, w * 0.4, show13, 0, 6, '見せる手間（教える = 1）', fmtN(show13, 1), true); say('1 回で覚える割合 ' + fmtN(hit13, 1), x + w * 0.52, Z - 11, CHALKD, 13); say('まちがえている数 ' + lack13, x + w * 0.52, Z + 9, CHALKD, 13); if (h > 600) sayBox('式：でたらめな順は ' + fmtN(expect13(0, lack13, hit13), 1) + ' 回、見せると ' + fmtN(expect13(2, lack13, hit13), 1) + ' 回。見せる手間が ' + fmtN(sb, 1) + ' をこえると、時間では、でたらめな順のほうが短くなる。', x + 22, Z + 40, w - 44, CHALKD, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way13 = c; autoOn = false; begin13(); } else if (knobGrab()) { show13 = Math.round(knobValue('show') * 10) / 10; autoOn = false; } return false; }
function mouseDragged() { if (knobHeld) show13 = Math.round(knobValue('show') * 10) / 10; return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('show-learning', restart13)) return false; if (key >= '1' && key <= '3') way13 = +key - 1; else if (key === RIGHT_ARROW) lack13 = Math.min(8, lack13 + 1); else if (key === LEFT_ARROW) lack13 = Math.max(1, lack13 - 1); else if (key === UP_ARROW) show13 = Math.min(6, Math.round(show13 * 2 + 1) / 2); else if (key === DOWN_ARROW) show13 = Math.max(0, Math.round(show13 * 2 - 1) / 2); else if (key === 'x' || key === 'X') hit13 = Math.min(1, Math.round(hit13 * 10 + 1) / 10); else if (key === 'z' || key === 'Z') hit13 = Math.max(0.2, Math.round(hit13 * 10 - 1) / 10); else if (key === 'n' || key === 'N') seed13++; else return false; autoOn = false; race13 = newRace13(); begin13(); return false;
}

// やってみよう
// 1. 1 と 3 で、赤い札（もう知っていた）の数をくらべよう
// 2. ← → で、まちがえている数を 1 と 8 に。見せる得が大きいのは、どちら？
// 3. ↑ で見せる手間をふやす。どこで逆転する？
// 4. あなたが人に教わるとき、「どこまで分かったか」をどうやって見せる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; seedRng(13); let N = 5000, M = (w, m, hit) => { let s = 0; for (let i = 0; i < N; i++) s += whole13(w, m, hit).n; return s / N; }, a = M(0, 3, 0.8), b = M(1, 3, 0.8), c = M(2, 3, 0.8); check('見せると、教える回数がへる（でたらめ ＞ 順番に全部 ＞ 見せる）', a > b + 1 && b > c + 1); check('でたらめな順の回数は、式 K/q ×(1 + 1/2 + 1/3) と合う', near(a / expect13(0, 3, 0.8), 1, 0.05)); check('見せるときの回数は、式 m/q と合う', near(c / expect13(2, 3, 0.8), 1, 0.05));
  let q = whole13(2, 4, 0.6), p = whole13(0, 3, 0.8); check('見せれば、もう知っていることを教えるむだは 0', q.waste === 0 && done13(q) && done13(p)); check('覚えたことの数は、へらない', (() => { let r = pupil13(5), n = 3, ok = true; for (let i = 0; i < 60; i++) { teach13(r, choice13(r, 0), rnd() < 0.5); let k = r.know.filter((v) => v).length; if (k < n) ok = false; n = k; } return ok && n > 3; })()); let s = (KINDS13 * harmonic13(3)) / 3 - 1; check('見せる手間には境目があり、こえると、でたらめな順のほうが短い', near(minutes13(2, expect13(2, 3, 0.8), s), expect13(0, 3, 0.8), 1e-9) && minutes13(2, expect13(2, 3, 0.8), s + 0.5) > expect13(0, 3, 0.8));
  check('原因を消す（全部まちがい、1 回で必ず覚える、順番に全部）と、見せても見せなくても 8 回', near(M(1, 8, 1), 8) && near(M(2, 8, 1), 8)); let run = () => { seedRng(4); return intHash13([rangeN(20).map(() => whole13(0, 3, 0.8).n)]); }; check('同じ種なら、同じ結果', run() === run()); reportSelfTest();
}
function intHash13(a) { return a.map((v) => v.join(',')).join('|'); }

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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { textSize(14); let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BOARD); else fill(...PAPER); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし。dark = 黒板の上
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? CHALKD : DIMC, 13); say(shown, x + w, y - 13, dark ? CHALK : INK, 14, RIGHT);
  stroke(...(dark ? BOARDL : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...(dark ? CHB : COB)); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CLAY : dark ? CHB : COB)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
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
