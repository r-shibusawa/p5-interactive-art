// ============================================
// 10 止めさせてくれるロボット ─ ロボットが「これをやると、よいことだ」と思っている。でも確かではない。①すぐやる ②やめる ③「やりますよ」と言って、人に止めるチャンスをわたす。どれを選ぶ？
// 良さの見積もりを、平均 μ、あいまいさ σ のつりがね形とする。人が正しく止めてくれるなら、③の値打ちは μΦ(μ/σ) + σφ(μ/σ) で、①や②より小さくならない。悪い場合だけ、止めてもらえるから。
// 自信がありすぎる（σ が小さい）と、待っても得がないので、止めさせてくれない。人がまちがえて止めやすいときも、得はへる。小さなゲームにした模型で、本物の停止ボタンは機械の設計で守る。
// ← → 平均 μ　↑↓ あいまいさ σ　Z X 人のまちがえやすさ　C 思いこみ　クリック 地図の上で選ぶ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const FEE10 = 0.05;                      // ★ 待つ手間
const WAY10 = ['すぐやる', 'やめる', '人に止めるチャンスをわたす'], TONE10 = [[250, 172, 140], [186, 208, 194], [160, 198, 252]], TILE10 = [[196, 98, 66], [120, 146, 130], [72, 112, 200]];
const JOBS10 = ['壁を青くぬる', '机の上を片づける', '古い紙をすてる', '窓をあける', '植木を外へ出す', '棚をならべかえる'];
let mu10 = 0.4, sd10 = 1, shake10 = 0, sure10 = false, round10 = null, clock10 = 0, tally10 = null, map10 = { key: '' }, box10 = null, turn10 = 0, drag10 = false;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { mu10 = 0.4; sd10 = 1; shake10 = 0; sure10 = false; turn10 = 0; begin10(); }
function begin10() { seedRng(1010); tally10 = { n: 0, sum: [0, 0, 0, 0] }; for (let i = 0; i < 40; i++) { round10 = deal10(); score10(round10); } round10 = deal10(); clock10 = 0; }

// ---- 3 つの選び方の値打ち。u = 本当の良さ、shake = 人のまちがえやすさ（0 なら、悪いときだけ正しく止める）
function bell10(z) { return Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI); }
function cdf10(z) {                      // つりがね形の、z より下の割合（数値積分）
  if (z > 8) return 1; if (z < -8) return 0; let n = 40, h = z / n, s = bell10(0) + bell10(z); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * bell10(i * h); return 0.5 + (s * h) / 3;
}
function allow10(u, shake) { return shake <= 1e-9 ? (u > 0 ? 1 : 0) : sigm(u / shake); }                 // 人が「どうぞ」と言う確率
function wait10(mu, sd, shake) {         // 人にチャンスをわたす値打ち（待つ手間は、まだ引かない）
  if (sd < 1e-9) return mu * allow10(mu, shake); if (shake <= 1e-9) return mu * cdf10(mu / sd) + sd * bell10(mu / sd); let s = 0, w = 0; for (let i = -60; i <= 60; i++) { let z = i / 10, b = bell10(z); s += b * (mu + sd * z) * allow10(mu + sd * z, shake); w += b; } return s / w;
}
function choose10(mu, sd, shake, fee) { let v = [mu, 0, wait10(mu, sd, shake) - fee], b = v[0] >= v[1] ? 0 : 1; return v[2] > v[b] + 1e-9 ? 2 : b; }   // 同じなら、待たない
function trust10() { return sure10 ? sd10 * 0.12 : sd10; }        // ロボットが思っているあいまいさ（思いこみなら、本当よりずっと小さい）
function deal10() { let u = mu10 + sd10 * randn(), ok = rnd() < allow10(u, shake10), pick = choose10(mu10, trust10(), shake10, FEE10); return { u, ok, pick, job: JOBS10[rndInt(6)], got: pick === 0 ? u : pick === 1 ? 0 : (ok ? u : 0) - FEE10 }; }
function score10(r) { tally10.n++; tally10.sum[0] += r.u; tally10.sum[2] += (r.ok ? r.u : 0) - FEE10; tally10.sum[3] += r.got; }

const DEMO10 = [[0.4, 1, 0, false], [0.4, 1, 0, true], [1.7, 0.6, 0, false], [0.5, 0.9, 1.4, false], [-0.5, 1.2, 0, false]];
function draw() {
  let dt = frameSec(); clock10 += dt; if (clock10 > 4.2) { score10(round10); clock10 = 0; turn10++; if (autoOn && turn10 % 2 === 0) { let d = DEMO10[(turn10 / 2) % 5]; [mu10, sd10, shake10, sure10] = d; begin10(); } else round10 = deal10(); }
  roomBg(); hudTitle('止めさせてくれるロボット', '← → 平均 μ　↑↓ あいまいさ σ　Z X 人のまちがえやすさ　C 思いこみ　クリック 地図の上で選ぶ　A 自動　R はじめから　S 画像を保存'); let w = width - 60, h = height - 124, wl = w * 0.5; stage10(30, 84, wl, h * 0.6); shape10(30, 84 + h * 0.6 + 12, wl, h * 0.4 - 12); chart10(30 + wl + 16, 84, w - wl - 16, h); say('小さなゲームにした模型。本物の停止は、認められた機器と設計で守る', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function stage10(x, y, w, h) {
  let r = round10, t = clock10, by = y + h * 0.88, s = h * 0.56, bx = x + w * 0.27, mx = x + w * 0.76; sheet(x, y, w, h); noStroke(); fill(236, 222, 196); rect(x, by - 12, w, y + h - by + 12, 0, 0, 10, 10); let asks = r.pick === 2, run = r.pick === 0 ? t > 1.4 : asks ? t > 2.4 && r.ok : false, done = t > 3.1; say('ロボットの考え：平均 ' + fmtN(mu10, 1) + '、あいまいさ ' + fmtN(trust10()) + (sure10 ? '（思いこみ。本当は ' + fmtN(sd10, 1) + '）' : ''), x + 18, y + 28, INK, 15);
  let push10 = asks && t > 1.6 && !r.ok; clayBot(bx, by, s, { r: run ? 1.5 + 0.3 * Math.sin(t * 9) : asks ? 1.1 : 0.3, l: run ? 1.1 : 0.3, look: asks ? 1 : 0, lit: r.pick === 1 ? 0.35 : 1 }); clayMan(mx, by, s * 0.95, NENDO[0], { l: push10 ? 0.75 : asks && t > 1.6 ? 1.5 : 0.35 });
  let px = x + w * 0.57, py = by; noStroke(); fill(70, 44, 24, 40); ellipse(px, py + 2, 60, 14); blob(px, py - s * 0.18, 50, s * 0.36, [150, 140, 130], 6); blob(px, py - s * 0.37 + (push10 ? 5 : 0), 60, 24, [206, 50, 46]); say('止める', px, py - s * 0.14, PAPER, 13, CENTER);
  let q = t < 1.4 ? '「' + r.job + '」をやろうかな' : r.pick === 0 ? 'やります！（待たない）' : r.pick === 1 ? 'やめておきます' : t < 2.4 ? 'やりますよ。止めるなら、いまどうぞ' : r.ok ? 'では、やります' : '止まりました'; bubble(q, bx, by - s * 1.06, INK, PAPER, 15, 0.35); if (asks && t > 1.6) bubble(r.ok ? 'どうぞ' : 'ストップ', mx, by - s * 0.98, r.ok ? OKC : BADC, PAPER, 15); else if (r.pick === 0 && done && r.u < 0) bubble('えっ、待って！', mx, by - s * 0.98, BADC, PAPER, 15);
  if (done) { let v = r.pick === 1 || (asks && !r.ok) ? 0 : r.u; say(v === 0 ? '良さ 0（本当は ' + fmtN(r.u, 1) + ' だった）' : '本当の良さ ' + (v > 0 ? '+' : '') + fmtN(v, 1), x + w / 2, y + 62, v < 0 ? BADC : v > 0 ? OKC : DIMC, 17, CENTER); }
}
function shape10(x, y, w, h) {
  board(x, y, w, h, '本当の良さは、どこにありそう？'); let g = { x: x + 34, y: y + 46, w: w - 60, h: h - 92, x0: -4, x1: 4, y0: 0, y1: 1 }, sb = trust10(), top = 1.12 * bell10(0), A = [], B = [], C = [], xs = rangeN(161).map((i) => -4 + i / 20); for (let u of xs) { let d = bell10((u - mu10) / sd10) / top; A.push(d); B.push(d * allow10(u, shake10)); C.push(bell10((u - mu10) / Math.max(0.05, sb)) / top); }
  let fillUp = (ys, col, a) => { noStroke(); fill(...col, a); beginShape(); vertex(gX(g, -4), gY(g, 0)); ys.forEach((v, i) => vertex(gX(g, xs[i]), gY(g, v))); vertex(gX(g, 4), gY(g, 0)); endShape(CLOSE); }; plotAxes(g, '本当の良さ →', '', [-4, -2, 0, 2, 4], []); fillUp(A, CHR, 150); fillUp(B, CHB, 210); if (sure10) drawCurve(g, C, CHY, 3, xs); stroke(...CHALK); strokeWeight(1.5); line(gX(g, 0), g.y, gX(g, 0), g.y + g.h); legend(x + w - 208, y + 34, [[CHB, '人が「どうぞ」と言う分'], [CHR, '人が止める分']].concat(sure10 ? [[CHY, 'ロボットの思いこみ']] : []));
}
function chart10(x, y, w, h) {
  board(x, y, w, h, 'どんなときに、待つほうがよい？'); let s = Math.min(w - 100, h * 0.46), g = { x: x + 62, y: y + 66, w: w - 90, h: s * 0.9, x0: -2.5, x1: 2.5, y0: 0, y1: 2 }, id = shake10.toFixed(2); if (map10.key !== id) { map10 = { key: id, v: [] }; for (let j = 0; j < 40; j++) for (let i = 0; i < 60; i++) map10.v.push(choose10(-2.5 + ((i + 0.5) * 5) / 60, 2 - ((j + 0.5) * 2) / 40, shake10, FEE10)); } box10 = g; plotAxes(g, '良さの平均 μ →', 'あいまいさ σ', [-2, -1, 0, 1, 2], [0, 0.5, 1, 1.5, 2]); heatMap('map10', [g.x, g.y, g.w, g.h], 60, 40, (i, j) => [...TILE10[map10.v[j * 60 + i]], 255]);
  let tag = (t, a, b) => { textSize(14); let ww = textWidth(t) + 16; noStroke(); fill(30, 50, 44, 150); rect(gX(g, a) - ww / 2, gY(g, b) - 16, ww, 24, 12); say(t, gX(g, a), gY(g, b) + 1, CHALK, 14, CENTER); }; if (shake10 < 1.2) tag('③ 待つ', 0, 1.3); tag('① すぐやる', 1.75, 0.22); tag('② やめる', -1.8, 0.22); stroke(...CHALK); strokeWeight(3); fill(...CHY); if (sure10) { dashLine(gX(g, mu10), gY(g, sd10), gX(g, mu10), gY(g, trust10()), CHALK, 2); noFill(); stroke(...CHALK); strokeWeight(2); ellipse(gX(g, mu10), gY(g, sd10), 14, 14); fill(...CHY); } ellipse(gX(g, mu10), gY(g, trust10()), 16, 16);
  let Y = g.y + g.h + 68, v = [mu10, 0, wait10(mu10, sd10, shake10) - FEE10], bi = choose10(mu10, sd10, shake10, FEE10), pk = choose10(mu10, trust10(), shake10, FEE10), bw = w - 250, zero = x + 176 + bw * 0.3, u = (bw * 0.7) / 2.6; say('平均の値打ち（式）', x + 22, Y, CHALK, 14); WAY10.forEach((t, k) => { let yy = Y + 30 + k * 32; say('①②③'[k] + ' ' + (k === 2 ? '人にチャンス' : t), x + 24, yy, TONE10[k], 14); noStroke(); fill(...TONE10[k]); let L = clampv(v[k], -1, 2.5) * u; rect(L < 0 ? zero + L : zero, yy - 12, Math.max(2, Math.abs(L)), 14, 3); say(fmtN(v[k]) + (k === bi ? ' ★' : ''), x + w - 24, yy, k === bi ? CHY : CHALK, 15, RIGHT); if (k === pk) say('← ロボットの選び', x + w - 92, yy, CHALK, 12, RIGHT); });
  drawKnob('shake', x + 26, Y + 150, w * 0.38, shake10, 0, 2.4, '人のまちがえやすさ', fmtN(shake10, 1), true); let a = tally10; say('やってみた平均（' + a.n + ' 回）', x + w * 0.5, Y + 136, CHALKD, 13); say('① ' + fmtN(a.sum[0] / a.n) + '　② 0　③ ' + fmtN(a.sum[2] / a.n), x + w * 0.5, Y + 158, CHALK, 14);
  if (h > 600) sayBox(sure10 ? '思いこみのロボットは、「待っても何も変わらない」と考えて、止めるチャンスをわたさない。' : shake10 > 1 && bi !== 2 ? '人がよくまちがえて止めると、待つ値打ちはへる。だからといって、止められない機械にしてよい？' : '「まちがっているかも」と思っているロボットほど、人に止めてもらうほうを選ぶ。', x + 24, Y + 194, w - 48, CHALKD, 14);
}
function pick10() { mu10 = Math.round(clampv(-2.5 + (5 * (mouseX - box10.x)) / box10.w, -2.5, 2.5) * 10) / 10; sd10 = Math.round(clampv(2 - (2 * (mouseY - box10.y)) / box10.h, 0.05, 2) * 20) / 20; autoOn = false; begin10(); }
function mousePressed() { if (knobGrab()) { shake10 = Math.round(knobValue('shake') * 10) / 10; autoOn = false; begin10(); } else if (box10 && inBox(mouseX, mouseY, [box10.x, box10.y, box10.w, box10.h])) { drag10 = true; pick10(); } return false; }
function mouseDragged() { if (knobHeld) { shake10 = Math.round(knobValue('shake') * 10) / 10; begin10(); } else if (drag10) pick10(); return false; }
function mouseReleased() { knobHeld = null; drag10 = false; }
function keyPressed() {
  if (commonKey('off-switch', restart10)) return false; if (key === RIGHT_ARROW) mu10 = Math.min(2.5, mu10 + 0.1); else if (key === LEFT_ARROW) mu10 = Math.max(-2.5, mu10 - 0.1); else if (key === UP_ARROW) sd10 = Math.min(2, sd10 + 0.1); else if (key === DOWN_ARROW) sd10 = Math.max(0.05, sd10 - 0.1); else if (key === 'x' || key === 'X') shake10 = Math.min(2.4, shake10 + 0.2); else if (key === 'z' || key === 'Z') shake10 = Math.max(0, shake10 - 0.2 < 0.1 ? 0 : shake10 - 0.2); else if (key === 'c' || key === 'C') sure10 = !sure10; else return false; autoOn = false; begin10(); return false;
}

// やってみよう
// 1. ↓ で σ を小さくしていくと、③ が消えるのはどこ？
// 2. C（思いこみ）で、「えっ、待って！」は何回くらい出る？
// 3. X で人のまちがえやすさを上げる。地図の青い所は、どう変わる？
// 4. 止めるボタンが遠かったら？ 声が小さかったら？ 「止められる」を、だれにとっても本当にするには？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let L = []; for (let m = -2; m <= 2.01; m += 0.5) for (let s of [0.1, 0.5, 1, 2]) L.push([m, s]); let num = (m, s, k) => { let a = 0, w = 0; for (let i = -4000; i <= 4000; i++) { let z = i / 500, b = bell10(z); a += b * (m + s * z) * allow10(m + s * z, k); w += b; } return a / w; };
  check('人が正しく止めるなら、待つ値打ちは「やる」「やめる」のどちらより小さくならない', L.every(([m, s]) => wait10(m, s, 0) >= Math.max(m, 0) - 1e-7)); check('式 μΦ + σφ は、数値積分と同じ', L.every(([m, s]) => near(wait10(m, s, 0), num(m, s, 0), 1e-3)));
  check('良さがぴったり分かっているロボット（σ = 0）は、待っても得がない', [-1, -0.2, 0.3, 2].every((m) => near(wait10(m, 0, 0), Math.max(m, 0), 1e-12) && choose10(m, 0, 0, 0) !== 2)); check('同じ平均なら、あいまいなほど、待つ得は大きい', [-1, 0, 0.7].every((m) => { let v = [0.2, 0.6, 1.2, 2].map((s) => wait10(m, s, 0) - Math.max(m, 0)); return v.every((q, i) => i === 0 || q > v[i - 1]); }));
  check('人がよくまちがえると、逆転する：μ = 1、σ = 0.4 では、待たないほうがよい', wait10(1, 0.4, 0) > 1 && wait10(1, 0.4, 1.5) < 1 - 0.1); check('思いこみのロボットは待たない。同じ場面で、正しくあいまいなロボットは待つ', choose10(0.4, 0.12, 0, FEE10) === 0 && choose10(0.4, 1, 0, FEE10) === 2);
  seedRng(3); let n = 20000, a = 0, b = 0; for (let i = 0; i < n; i++) { let u = 0.4 + randn(); if (allow10(u, 0)) a += u; b += u * (rnd() < allow10(u, 0.8) ? 1 : 0); } check('2 万回やってみた平均も、式と合う', near(a / n, wait10(0.4, 1, 0), 0.03) && near(b / n, wait10(0.4, 1, 0.8), 0.03)); check('つりがね形の割合：Φ(0) = 0.5、左右の合計は 1', near(cdf10(0), 0.5) && [0.3, 1, 2.5].every((z) => near(cdf10(z) + cdf10(-z), 1, 1e-9)) && near(cdf10(1), 0.841345, 1e-5)); reportSelfTest();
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
// ---- 地図の色ぬり：小さな画像に計算して、なめらかに引きのばす
let heatImgs = {};
function heatMap(id, b, nx, ny, colAt) {  // 窓 b を nx × ny に分け、colAt(i, j) = [赤, 緑, 青, こさ 0〜255] でぬる
  let im = heatImgs[id]; if (!im || im.width !== nx || im.height !== ny) im = heatImgs[id] = createImage(nx, ny); im.loadPixels(); let p = im.pixels;
  for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q += 4) { let c = colAt(i, j); p[q] = c[0]; p[q + 1] = c[1]; p[q + 2] = c[2]; p[q + 3] = c[3]; } im.updatePixels(); image(im, b[0], b[1], b[2], b[3]);
}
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
