// ============================================
// 02 5 人で足りる？ ─ 使ってもらうと、つまずく所が見つかる。1 人がその問題に出会う確率が p なら、n 人で見つかる確率は 1 − (1 − p)^n。
// p = 0.31 なら 5 人で 84 %（ニールセンとランダウアー 1993 の平均）。でも p は、作るものや仕事でちがう。5 人では足りない例も報告されている（スプールとシュローダー 2001）。
// p が問題ごとにばらつくと、平均の p で計算したより、見つかる割合は少なくなる（まれな問題が残る）。ばらつき方はベータ分布で、この教材で決めた模型。
// ← → 人数　↑↓ p の平均　Z p のばらつき　N 別の道　つまみ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const SPREAD02 = [1e6, 6, 1.6], SNAME02 = ['どれも同じ p', '少しばらつく', '大きくばらつく'], RARE02 = 0.05;   // ★ まれで重い問題に出会う確率
let many02 = 5, mean02 = 0.31, wide02 = 1, seed02 = 1, clock02 = 0, holes02 = [], fall02 = [], walk02 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { many02 = 5; mean02 = 0.31; wide02 = 1; seed02 = 1; clock02 = 0; fresh02(); }
function fresh02() {                     // 24 の落とし穴（0 番は、まれで重い）と、40 人が落ちるかどうか
  rngPush(300 + seed02); holes02 = rangeN(24).map((j) => ({ p: j ? drawP02(mean02, SPREAD02[wide02]) : RARE02, x: 0.05 + (0.9 * (((j * 7) % 24) + 0.5)) / 24, y: 0.1 + 0.8 * rnd() })); fall02 = rangeN(40).map(() => holes02.map((q) => rnd() < q.p)); rngPop(); walk02 = 0;
}
function drawP02(m, k) { return k > 1e5 ? m : rndBeta(m * k, (1 - m) * k); }   // 平均 m、k が小さいほどばらつく
function sameP02(p, n) { return 1 - Math.pow(1 - p, n); }
function mixP02(m, k, n) { let q = 1, b = (1 - m) * k; for (let i = 0; i < n; i++) q *= (b + i) / (k + i); return 1 - q; }   // p がベータ分布のときの平均（ぴったりの式）
function needN02(p, goal) { return Math.ceil(Math.log(1 - goal) / Math.log(1 - p) - 1e-9); }   // goal まで見つけるのに要る人数

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock02 / 6); clock02 += dt; let r = Math.floor(clock02 / 6); if (q !== r) { wide02 = [1, 2, 0][r % 3]; many02 = [5, 5, 5, 12][r % 4]; seed02++; fresh02(); } } walk02 = Math.min(many02 + 3, walk02 + dt * Math.max(1.6, many02 / 3)); let k = SPREAD02[wide02];
  noteBg(); hudTitle('5 人で足りる？', '← → 人数　↑↓ p の平均　Z p のばらつき　N 別の道　つまみをドラッグ　A 自動　R はじめから　S 画像を保存');
  let y = 84, h = (height - y - 52) * 0.52, w = width - 62, prog = (i) => clampv((walk02 - i) / 3, 0, 1); sheet(32, y, w, h, '使う道のりの、24 の落とし穴（大きいほど、よく落ちる）'); clipBox(48, y + 40, w - 32, h - 76, 8, () => { noStroke(); fill(...PALEG); rect(48, y + 40, w - 32, h - 76); fill(238, 226, 196); beginShape(); for (let q = 0; q <= 40; q++) vertex(48 + ((w - 32) * q) / 40, y + 52 + 8 * Math.sin(q * 0.5)); for (let q = 40; q >= 0; q--) vertex(48 + ((w - 32) * q) / 40, y + h - 50 + 8 * Math.sin(q * 0.4 + 1)); endShape(CLOSE); for (let q = 0; q < 9; q++) { sprig(90 + q * w * 0.115, y + (q % 2 ? h - 36 : 62), 30, q % 2 ? 0.3 : 2.9); } });
  let H = holes02.map((q) => [48 + q.x * (w - 32), y + 66 + q.y * (h - 132)]), seen = holes02.map((q, j) => rangeN(many02).some((i) => fall02[i][j] && prog(i) >= q.x)), cnt = seen.filter((v) => v).length;
  holes02.forEach((q, j) => { let [X, Y] = H[j], r = 9 + 34 * Math.sqrt(q.p); noStroke(); fill(70, 58, 60, 235); ellipse(X, Y, r * 1.5, r); fill(40, 32, 40); ellipse(X, Y + r * 0.07, r * 1.25, r * 0.72); if (!j) { noFill(); stroke(...AKA); strokeWeight(3); ellipse(X, Y, r * 1.5 + 12, r + 12); say('まれで重い（p = 0.05）', X, Y + 32, AKA, 13, CENTER); } if (seen[j]) { stroke(...INK); strokeWeight(2); line(X, Y, X, Y - 30); noStroke(); fill(...(j ? YUKA : AKA)); triangle(X, Y - 30, X + 18, Y - 24, X, Y - 17); } });
  for (let i = 0; i < many02; i++) { let u = prog(i); if (u <= 0 || u >= 1) continue; let X = 48 + u * (w - 32), base = y + 70 + ((h - 140) * ((i * 0.618) % 1)), Y = base, dip = 0; holes02.forEach((q, j) => { if (!fall02[i][j]) return; let d = Math.abs(u - q.x) * 26; if (d < 1) { Y += (H[j][1] - Y) * smooth01(1 - d); dip = Math.max(dip, 1 - d); } }); personPic(X, Y + 12 + dip * 9, 34, mixCol(AOI, AKA, dip)); if (dip > 0.4) say('あっ', X + 14, Y - 20, AKA, 14); }
  say('ためした人 ' + many02 + ' 人　旗 = 見つかった落とし穴 ' + cnt + ' / 24', 48, y + h - 13, INK, 15); say(seen[0] ? '赤い旗：重い問題も見つかった' : 'まれで重い問題は、まだ見つかっていない', w + 16, y + h - 13, seen[0] ? YUKA : AKA, 15, RIGHT);
  // ---- 下左：人数と割合の曲線
  let yy = y + h + 18, hh = height - yy - 34, bw = w * 0.56; sheet(32, yy, bw, hh, '人数と、見つかる割合'); let g = { x: 88, y: yy + 56, w: bw - 84, h: hh - 100, x0: 0, x1: 20, y0: 0, y1: 1 }; plotAxes(g, '人数 n', '見つかる割合', [0, 5, 10, 15, 20], [0, 0.25, 0.5, 0.75, 1]); let ns = rangeN(21);
  drawCurve(g, ns.map((n) => sameP02(mean02, n)), AOI, 3); drawCurve(g, ns.map((n) => mixP02(mean02, k, n)), YUKA, wide02 ? 4 : 2); drawCurve(g, ns.map((n) => sameP02(RARE02, n)), AKA, 2.5); stroke(...KARA); strokeWeight(2); line(gX(g, Math.min(20, many02)), g.y, gX(g, Math.min(20, many02)), g.y + g.h); legend(g.x + g.w * 0.44, g.y + g.h - 62, [[AOI, '全部が平均の p'], [YUKA, 'p がばらつくとき（平均）'], [AKA, 'まれな問題 p = 0.05']]);
  // ---- 下右：数字
  let sx = 32 + bw + 18, sw = width - sx - 30; sheet(sx, yy, sw, hh, many02 + ' 人で見つかる割合（計算）'); [['全部が平均の p', sameP02(mean02, many02), AOI], ['p がばらつくとき', mixP02(mean02, k, many02), YUKA], ['まれで重い問題', sameP02(RARE02, many02), AKA]].forEach(([s, v, c], q) => { let Y = yy + 54 + q * 27; say(s, sx + 16, Y, INK, 14); hbar(sx + 146, Y - 11, sw - 220, 12, v, c); say(fmtN(100 * v, 0) + ' %', sx + sw - 14, Y, INK, 15, RIGHT); });
  drawKnob('p', sx + 18, yy + 160, sw * 0.42, mean02, 0.05, 0.6, 'p の平均', fmtN(mean02, 2)); drawKnob('n', sx + sw * 0.53, yy + 160, sw * 0.42, many02, 1, 40, '人数', many02 + ' 人'); say('p のばらつき（Z）：' + SNAME02[wide02], sx + 16, yy + 192, YUKA, 14); sayBox('84 % に要る人数：p = ' + fmtN(mean02, 2) + ' なら ' + needN02(mean02, 0.84) + ' 人、まれな問題なら ' + needN02(RARE02, 0.84) + ' 人。1 回で終わりにせず、直してまた少人数で、とくり返す手もある。', sx + 16, yy + 216, sw - 32, INK, 13);
  say('参加者も落とし穴も合成。「5 人」は約束ではなく、p しだいの計算。どこまでで十分かは、いまも議論がある', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function pull02() { if (!knobHeld) return; autoOn = false; if (knobHeld === 'p') { mean02 = Math.round(knobValue('p') * 100) / 100; fresh02(); walk02 = 99; } else many02 = Math.round(knobValue('n')); }
function mousePressed() { knobGrab(); pull02(); return false; }
function mouseDragged() { pull02(); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('five-users', restart02)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) many02 = clampv(many02 + (key === RIGHT_ARROW ? 1 : -1), 1, 40); else if (key === UP_ARROW || key === DOWN_ARROW) { mean02 = clampv(Math.round(mean02 * 100 + (key === UP_ARROW ? 2 : -2)) / 100, 0.05, 0.6); fresh02(); } else if (key === 'z' || key === 'Z') { wide02 = (wide02 + 1) % 3; fresh02(); } else if (key === 'n' || key === 'N') { seed02++; fresh02(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 5 人のまま、Z でばらつきを大きくしよう。青と緑の線は、どれだけ離れる？
// 2. N を何度か押して、赤い旗が立った回数を数えよう。5 人なら、4〜5 回に 1 回くらい？
// 3. 15 人を 1 回と、5 人を 3 回（毎回直す）。どちらがよい？ 理由も話そう。
// 4. ★ RARE02 を 0.01 に。命にかかわる問題なら、人数だけにたよれる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; check('p = 0.31、5 人なら 84 %', near(sameP02(0.31, 5), 0.84, 0.005)); check('p が同じなら、ばらつきの式も 1 − (1 − p)^n にもどる', rangeN(20).every((n) => near(mixP02(0.31, 1e9, n + 1), sameP02(0.31, n + 1), 1e-6)));
  rngPush(21); let ps = rangeN(20000).map(() => drawP02(0.31, 1.6)), hit = 0; for (let p of ps) { let f = false; for (let i = 0; i < 5; i++) if (rnd() < p) f = true; if (f) hit++; } rngPop(); check('ばらつく p を 2 万回ためした割合も、式と合う', near(meanOf(ps), 0.31, 0.01) && near(hit / 20000, mixP02(0.31, 1.6, 5), 0.015));
  let ok = true; for (let m of [0.1, 0.31, 0.5]) for (let k of [1.6, 6, 40]) for (let n = 2; n <= 20; n++) if (!(mixP02(m, k, n) < sameP02(m, n))) ok = false; check('2 人以上なら、ばらつくほうがいつも少ない（1 人なら同じ）', ok && near(mixP02(0.31, 1.6, 1), 0.31, 1e-12)); check('ばらつきが大きいほど、見つからない', mixP02(0.31, 1.6, 5) < mixP02(0.31, 6, 5) - 0.02 && mixP02(0.31, 6, 5) < mixP02(0.31, 60, 5) - 0.02);
  check('要る人数：それより 1 人少ないと届かない', [0.05, 0.1, 0.31].every((p) => { let n = needN02(p, 0.84); return sameP02(p, n) >= 0.84 - 1e-9 && sameP02(p, n - 1) < 0.84; }) && needN02(0.05, 0.84) > 30); check('まれな問題（p = 0.05）は、5 人だと 4 回に 3 回以上、見のがす', 1 - sameP02(0.05, 5) > 0.75); reportSelfTest();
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
function noteBg() {                      // 実験ノートのページ：方眼と、赤い線と、とじ穴
  background(...KAMI); let c = drawingContext; c.save(); c.lineWidth = 1; c.beginPath(); for (let x = 32.5; x < width; x += 24) { c.moveTo(x, 0); c.lineTo(x, height); } for (let y = 8.5; y < height; y += 24) { c.moveTo(0, y); c.lineTo(width, y); }
  c.strokeStyle = 'rgba(88,128,190,0.13)'; c.stroke(); c.beginPath(); c.moveTo(20.5, 0); c.lineTo(20.5, height); c.strokeStyle = 'rgba(206,66,62,0.35)'; c.stroke(); c.fillStyle = 'rgba(70,60,50,0.22)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(10, (height * (k + 0.5)) / 6, 5, 0, 7); c.fill(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 38); let w = textWidth(t); stroke(...AKA); strokeWeight(2.5); line(30, 45, 30 + w, 44); noStroke();
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 63, width - 60);
}
function sheet(x, y, w, h, ttl) {        // ノートにはった 1 枚の紙（ttl = 見出し）
  noStroke(); fill(70, 60, 40, 34); rect(x + 3, y + 4, w, h, 5); fill(...PANEL); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 5); noStroke(); fill(...YUKA, 90); rect(x + w - 70, y - 6, 46, 13, 1);
  if (ttl) say(ttl, x + 16, y + 26, INK, 16);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
let wrapBox = new Map();                 // 折り返した行を覚えておく（同じ文字なら、もう一度はからない）
function wrapText(s, w, sz) {            // 幅 w で折り返す。「。」や「）」を行の頭に置かず、数と単位を離さない
  let id = sz + '|' + Math.round(w) + '|' + s, L = wrapBox.get(id); if (L) return L; textSize(sz); L = ['']; for (let t of s.match(/[「（]*[0-9A-Za-zρστ.,+−]+(?: ?[%秒人回日点倍個])?[、。」）]*|[「（]*.[、。」）！？…]*/gu) || []) { if (L[L.length - 1] && textWidth(L[L.length - 1] + t.replace(/[、。]+$/, '')) > w) L.push(t.trimStart()); else L[L.length - 1] += t; }
  if (wrapBox.size > 400) wrapBox.clear(); wrapBox.set(id, L); return L;
}
function sayBox(s, x, y, w, col, sz) { sz = sz || 14; wrapText(s, w, sz).forEach((t, i) => say(t, x, y + 5 + i * sz * 1.45, col, sz)); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...AOI); else fill(...PALEB); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...AOI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : AOI)); ellipse(x + w * u, y, 16, 16);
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
// ---- ベータ分布の乱数（ガンマ分布の乱数 2 つから。マルサリアとツァンの方法）
function rndGamma(a) { if (a < 1) return rndGamma(a + 1) * Math.pow(1 - rnd(), 1 / a); let d = a - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { let x = randn(), v = Math.pow(1 + c * x, 3); if (v > 0 && Math.log(1 - rnd()) < (x * x) / 2 + d - d * v + d * Math.log(v)) return d * v; } }
function rndBeta(a, b) { let x = rndGamma(a), y = rndGamma(b); return x / (x + y); }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(252, 250, 241); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(String(+v.toPrecision(4)).replace('-', '−'), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(String(+v.toPrecision(4)).replace('-', '−'), g.x - 5, gY(g, v));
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
// ---- 絵の道具：参加者と、ためす画面（「植物園のきっぷ」という、作りものの画面）
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function personPic(x, y, s, col, a) {    // 合成の参加者。(x, y) = 足もとのまん中、s = 高さ
  noStroke(); fill(...col, a === undefined ? 255 : a); ellipse(x, y - s * 0.8, s * 0.38, s * 0.38); beginShape(); for (let k = 0; k <= 12; k++) { let u = Math.PI + (Math.PI * k) / 12; vertex(x + Math.cos(u) * s * 0.33, y - s * 0.24 + Math.sin(u) * s * 0.32); } vertex(x + s * 0.33, y); vertex(x - s * 0.33, y); endShape(CLOSE);
}
function sprig(x, y, s, a, col) {        // ユーカリの小枝。(x, y) = 根もと、a = 向き
  push(); translate(x, y); rotate(a); noFill(); stroke(...(col || YUKA)); strokeWeight(Math.max(1, s * 0.02)); line(0, 0, 0, -s); noStroke(); for (let k = 1; k <= 5; k++) for (let q of [-1, 1]) { push(); translate(0, (-s * k) / 5.4); rotate(q * 0.95); fill(...mixCol(col || YUKA, PANEL, 0.1 + 0.07 * k)); ellipse(0, -s * 0.12, s * (0.17 - 0.014 * k), s * (0.25 - 0.018 * k)); pop(); } pop();
}
const SCR = ['入口', '日にち', '人数', '名前', '支払い', 'できた'];
function appPic(x, y, w, h, scr, tone, busy) {   // ためす画面 1 枚。scr = SCR の番号、tone = 色、busy = ごちゃごちゃさ 0〜1
  let u = w / 100, L = (a, b, c, d, r) => rect(x + a * u, y + b * u, c * u, d * u, (r === undefined ? 2 : r) * u), pale = mixCol(tone, PANEL, 0.78), mid = mixCol(tone, PANEL, 0.45), hh = h / u; noStroke(); fill(50, 54, 70); rect(x - 4, y - 4, w + 8, h + 8, 9); fill(255); rect(x, y, w, h, 6);
  clipBox(x, y, w, h, 6, () => {
    noStroke(); fill(...tone); L(0, 0, 100, 15, 0); fill(255); L(6, 6, 30, 3.4, 1.5); L(86, 4.5, 8, 1.6, 0.5); L(86, 7.5, 8, 1.6, 0.5); if (busy > 0) { fill(...KARA, 150); for (let k = 0; k < Math.round(busy * 4); k++) L(6 + k * 23, 17, 20, 7, 1); }
    let t = busy > 0 ? 28 : 22, go = () => { fill(...tone); L(18, hh - 19, 64, 11, 5); fill(255); L(38, hh - 15.2, 24, 3, 1); }; fill(...pale);
    if (scr === 0) { L(8, t, 84, 44, 4); push(); translate(x + 50 * u, y + (t + 42) * u); scale(u); sprig(0, 0, 36, -0.35, tone); sprig(0, 0, 38, 0.4, tone); pop(); fill(...mid); L(8, t + 50, 60, 4); L(8, t + 58, 74, 3); L(8, t + 64, 48, 3); go(); }
    if (scr === 1) { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { fill(...(r * 7 + c === 17 ? tone : (r * 5 + c * 3) % 7 < 2 ? [228, 226, 220] : pale)); L(8 + c * 12.2, t + 8 + r * 13, 10.4, 11); } fill(...mid); L(30, t, 40, 4); go(); }
    if (scr === 2) { for (let r = 0; r < 3; r++) { fill(...mid); L(8, t + 6 + r * 24, 30, 5); fill(...pale); ellipse(x + 54 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); ellipse(x + 86 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); fill(...tone); L(50.5, t + 7.2 + r * 24, 7, 1.7, 0); L(82.5, t + 7.2 + r * 24, 7, 1.7, 0); L(85.2, t + 4.5 + r * 24, 1.7, 7, 0); L(67, t + 3 + r * 24, 6, 10, 1); } go(); }
    if (scr === 3 || scr === 4) { let n = scr === 3 ? 4 : 3; if (scr === 4) { fill(...mid); L(14, t, 72, 32, 4); fill(...KARA); L(20, t + 8, 11, 8, 1); fill(255); L(20, t + 21, 46, 3); } let b = scr === 4 ? t + 38 : t; for (let r = 0; r < n; r++) { fill(...mid); L(8, b + r * 18, 26, 3); fill(...pale); L(8, b + 5 + r * 18, 84, 9); } go(); }
    if (scr === 5) { fill(...tone); ellipse(x + 50 * u, y + h * 0.42, 46 * u, 46 * u); noFill(); stroke(255); strokeWeight(5 * u); polyline([[x + 39 * u, y + h * 0.42], [x + 47 * u, y + h * 0.42 + 9 * u], [x + 62 * u, y + h * 0.42 - 9 * u]]); noStroke(); fill(...mid); L(20, hh * 0.42 + 32, 60, 5); L(30, hh * 0.42 + 42, 40, 3); }
  });
}
function handPic(x, y, s, col) { noStroke(); fill(...col, 70); ellipse(x, y, s * 1.7, s * 1.7); fill(...col); ellipse(x, y, s * 0.7, s * 0.7); }   // ゆびでさわっている所
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? YUKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
