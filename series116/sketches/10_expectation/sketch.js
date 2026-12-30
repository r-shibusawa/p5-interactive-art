// ============================================
// 10 期待と実際 ─ 使う前に「楽にできそう？」、使ったあとに「楽にできた？」を、機能ごとに 7 段階で答えてもらう。2 つの差で、直す順番を決める。
// ななめの線より下 = 期待はずれ。右下（楽だと思ったのに、むずかしかった）は、がっかりが大きいので先に直す。左上（むずかしいと思ったのに、楽だった）は、知らせると良い。
// 人数が少ないと、順番はたまたまで入れかわる。参加者をくじ引きし直して（ブートストラップ）、「上位 3 つに入る割合」を見る。
// 1〜3 ならべ方の決まり　← → 参加者の数　↑↓ 機能をえらぶ　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const RULE10 = ['期待 − 実際', '実際が低い順', '差 × 使う人の割合'];
const FEAT10 = [['検索', 6.1, 5.2, 0.9], ['地図', 5.4, 5.6, 0.6], ['予約', 5.8, 3.4, 0.7], ['支払い', 4.2, 4.6, 0.7], ['取り消し', 5.0, 2.9, 0.12], ['音声案内', 3.0, 4.9, 0.2], ['文字の大きさ', 5.9, 4.4, 0.35], ['お知らせ', 3.6, 3.1, 0.5], ['写真', 6.0, 6.1, 0.8], ['会員証', 2.6, 2.4, 0.3], ['言葉の切りかえ', 4.8, 4.0, 0.25], ['問い合わせ', 2.9, 2.5, 0.15]];   // [名前, 本当の期待, 本当の実際, 使う人の割合]（植えつけた答え）
let rule10 = 0, many10 = 16, sel10 = 2, seed10 = 1, clock10 = 0, data10 = [], sure10 = [], pos10 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { rule10 = 0; many10 = 16; sel10 = 2; seed10 = 1; clock10 = 0; pos10 = []; fresh10(); }
function fresh10() { data10 = asked10(1000 + seed10, many10); sure10 = topShare10(data10, rule10, 300, 5); }

// ---- 合成の答え：人ごとの甘さ・辛さ（期待と実際に同じだけのる）+ 1 回ごとのゆれ。1〜7 に丸める
function asked10(s, n) { rngPush(s); let out = rangeN(n).map(() => { let b = 0.5 * randn(); return FEAT10.map((f) => [f[1], f[2]].map((m) => clampv(Math.round(m + b + 1.0 * randn()), 1, 7))); }); rngPop(); return out; }
function means10(d, who) { let n = who.length; return FEAT10.map((_, k) => { let e = 0, a = 0; for (let i of who) { e += d[i][k][0]; a += d[i][k][1]; } return [e / n, a / n]; }); }
function need10(m, rule) { return m.map((v, k) => (rule === 0 ? v[0] - v[1] : rule === 1 ? 7 - v[1] : (v[0] - v[1]) * FEAT10[k][3])); }   // 大きいほど、先に直す
function order10(v) { return rangeN(v.length).sort((a, b) => v[b] - v[a] || a - b); }
function topShare10(d, rule, B, s) { rngPush(s); let c = FEAT10.map(() => 0); for (let i = 0; i < B; i++) { let who = d.map(() => rndInt(d.length)); order10(need10(means10(d, who), rule)).slice(0, 3).forEach((k) => c[k]++); } rngPop(); return c.map((v) => v / B); }

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock10 / 2.4); clock10 += dt; let r = Math.floor(clock10 / 2.4); if (q !== r) { let k = Math.floor(r / 3); rule10 = k % 3; many10 = [16, 16, 16, 6][Math.floor(k / 3) % 4]; if (r % 9 === 0) seed10++; fresh10(); sel10 = order10(need10(means10(data10, rangeN(many10)), rule10))[r % 3]; } }
  let m = means10(data10, rangeN(many10)), v = need10(m, rule10), ord = order10(v), e = 1 - Math.exp(-dt / 0.2);
  noteBg(); hudTitle('期待と実際', '1〜3 ならべ方の決まり　← → 参加者の数　↑↓ 機能をえらぶ　N 別の人たち　A 自動　R はじめから　S 画像を保存'); drawChips(RULE10, rule10, 32, 80);
  let y = 122, h = height - y - 34, bw = (width - 62) * 0.58; noStroke(); fill(70, 60, 40, 34); rect(35, y + 4, bw, h, 5); fill(222, 196, 156); rect(32, y, bw, h, 5); fill(206, 176, 132); for (let k = 0; k < 160; k++) ellipse(40 + ((k * 137.5) % (bw - 16)), y + 8 + ((k * 89.3) % (h - 16)), 3, 2); let g = { x: 84, y: y + 46, w: bw - 78, h: h - 98, x0: 1, x1: 7, y0: 1, y1: 7 }, c = drawingContext;
  fill(...PANEL); rect(g.x, g.y, g.w, g.h, 4); fill(...PALER); triangle(gX(g, 1), gY(g, 1), gX(g, 7), gY(g, 7), gX(g, 7), gY(g, 1)); fill(...PALEG); triangle(gX(g, 1), gY(g, 1), gX(g, 7), gY(g, 7), gX(g, 1), gY(g, 7)); stroke(...INK); strokeWeight(2); line(gX(g, 1), gY(g, 1), gX(g, 7), gY(g, 7)); stroke(255, 255, 255, 150); strokeWeight(1); for (let t = 2; t < 7; t++) { line(gX(g, t), g.y, gX(g, t), g.y + g.h); line(g.x, gY(g, t), g.x + g.w, gY(g, t)); }
  for (let t = 1; t <= 7; t++) { say(t, gX(g, t), g.y + g.h + 18, INK, 13, CENTER); say(t, g.x - 12, gY(g, t) + 4, INK, 13, RIGHT); } say('使う前：楽にできそう →', g.x + g.w, g.y + g.h + 38, INK, 15, RIGHT); say('↑ 使ったあと：楽にできた', 48, y + 28, INK, 15); say('先に直す', gX(g, 6.9), gY(g, 1.2), AKA, 26, RIGHT); say('もっと知らせる', gX(g, 1.15), gY(g, 6.55), OKC, 24); say('このまま守る', gX(g, 6.35), gY(g, 6.55), DIMC, 18, RIGHT); say('急がない', gX(g, 1.5), gY(g, 1.15), DIMC, 18);
  let sm = data10.map((r) => r[sel10]); sm.forEach((q, i) => { let j = (i * 0.618) % 1, w = (i * 0.381) % 1; noStroke(); fill(...SUMI, 90); ellipse(gX(g, q[0] + (j - 0.5) * 0.6), gY(g, q[1] + (w - 0.5) * 0.6), 9, 9); });
  let put = ord.slice().reverse().filter((k) => k !== sel10).concat(sel10); for (let k of put) {
    let X = gX(g, m[k][0]), Y = gY(g, m[k][1]); if (!pos10[k]) pos10[k] = [X, Y]; pos10[k][0] += (X - pos10[k][0]) * e; pos10[k][1] += (Y - pos10[k][1]) * e; [X, Y] = pos10[k]; let top3 = ord.indexOf(k) < 3, on = k === sel10; if (on) { let sx = 1.96 * sdOf(sm.map((q) => q[0])) / Math.sqrt(many10), sy = 1.96 * sdOf(sm.map((q) => q[1])) / Math.sqrt(many10); stroke(...INK); strokeWeight(2.5); line(gX(g, m[k][0] - sx), Y, gX(g, m[k][0] + sx), Y); line(X, gY(g, m[k][1] - sy), X, gY(g, m[k][1] + sy)); stroke(...AKA); strokeWeight(3); let yd = gY(g, m[k][0]); line(X, Y, X, yd); noStroke(); fill(...AKA); let s = yd < Y ? 1 : -1; triangle(X - 6, Y - s * 24, X + 6, Y - s * 24, X, Y - s * 12); }
    push(); translate(X, Y); rotate(((k * 37) % 9 - 4) * 0.012); textSize(14); let w = textWidth(FEAT10[k][0]) + 20; noStroke(); fill(70, 50, 30, 60); rect(-w / 2 + 2, -11, w, 26, 2); fill(...(top3 ? [250, 180, 160] : [252, 232, 150])); rect(-w / 2, -13, w, 26, 2); say(FEAT10[k][0], 0, 5, INK, 14, CENTER); fill(...(top3 ? AKA : AOI)); ellipse(0, -14, 8, 8); pop();
  }
  // ---- 右：直す順番
  let sx = 32 + bw + 18, sw = width - sx - 30, rh = Math.min(38, (h - 200) / 12); sheet(sx, y, sw, h, '直す順番（' + RULE10[rule10] + '）'); let mx = Math.max(...v.map(Math.abs)), x0 = sx + 190, W = sw - 318; say('上位 3 つに入る割合', sx + sw - 14, y + 48, DIMC, 13, RIGHT);
  ord.forEach((k, i) => { let Y = y + 60 + i * rh, my = Y + rh / 2 + 5; if (k === sel10) { noStroke(); fill(...PALEB, 170); rect(sx + 8, Y, sw - 16, rh - 2, 5); } say(i + 1, sx + 32, my, i < 3 ? AKA : DIMC, i < 3 ? 17 : 14, RIGHT); say(FEAT10[k][0], sx + 44, my, INK, 14); say((v[k] > 0 && rule10 !== 1 ? '+' : '') + fmtN(rule10 === 1 ? m[k][1] : v[k], 1), x0 - 8, my, INK, 13, RIGHT); noStroke(); fill(...(v[k] > 0 ? (i < 3 ? AKA : KARA) : YUKA), 210); let z = rule10 === 1 ? x0 : x0 + W * 0.3, u = (v[k] / mx) * (rule10 === 1 ? W : v[k] > 0 ? W * 0.7 : W * 0.7); rect(Math.max(x0, Math.min(z, z + u)), Y + rh * 0.24, Math.min(Math.abs(u), u < 0 ? W * 0.3 : W), rh * 0.5, 3); let p = sure10[k]; hbar(sx + sw - 112, Y + rh / 2 - 4, 46, 8, p, p > 0.8 ? YUKA : KARA); say(fmtN(100 * p, 0) + ' %', sx + sw - 14, my, INK, 13, RIGHT); });
  let firm = ord.slice(0, 3).filter((k) => sure10[k] > 0.8).length, by = y + 74 + 12 * rh; say(many10 + ' 人が答えた　「' + FEAT10[sel10][0] + '」の差 ' + fmtN(m[sel10][0] - m[sel10][1], 1), sx + 16, by + 12, AKA, 15); sayBox((firm === 3 ? '上位 3 つは、人が変わっても 8 割以上同じ。' : '上位 3 つのうち、8 割以上の確かさは ' + firm + ' つだけ。人数をふやすか、まとめて直す。') + ['　がっかりの大きさで決める。', '　「会員証」のように、だれも期待していない所も上に来る。', '　使う人の少ない機能は後回しになる。それでよいかは、数だけでは決められない。'][rule10], sx + 16, by + 38, sw - 30, INK, 13);
  say('機能も答えも合成。紫の点 = えらんだ機能への 1 人ずつの答え、十字 = 平均の 95 % の幅（1.96 × 標準誤差）', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let c = chipHit(); if (c >= 0) { rule10 = c; autoOn = false; fresh10(); return false; } let b = -1, d = 40; pos10.forEach((q, k) => { let r = Math.hypot(q[0] - mouseX, (q[1] - mouseY) * 1.6); if (r < d) { d = r; b = k; } }); if (b >= 0) { sel10 = b; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('expectation', restart10)) return false;
  if (key >= '1' && key <= '3') { rule10 = +key - 1; fresh10(); } else if (key === RIGHT_ARROW || key === LEFT_ARROW) { let N = [4, 6, 10, 16, 30, 60, 120], i = N.indexOf(many10); many10 = N[clampv(i + (key === RIGHT_ARROW ? 1 : -1), 0, 6)]; fresh10(); } else if (key === UP_ARROW || key === DOWN_ARROW) { let o = order10(need10(means10(data10, rangeN(many10)), rule10)), i = o.indexOf(sel10); sel10 = o[(i + (key === DOWN_ARROW ? 1 : 11)) % 12]; } else if (key === 'n' || key === 'N') { seed10++; fresh10(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1〜3 を切りかえて、順番が大きく動く機能をさがそう。「取り消し」は使う人が少ない。後回しでよい？
// 2. 4 人にして N を何度も。1 位は毎回同じ？
// 3. いつも使うアプリの機能を 5 つ、自分の「期待」と「実際」で地図に置いてみよう。
// 4. ★ FEAT10 の数を書きかえて、自分の作品の地図にしよう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let T = FEAT10.map((f) => [f[1], f[2]]), d = asked10(3, 1500), m = means10(d, rangeN(1500)); check('1500 人に聞くと、植えつけた期待と実際がもどる（はしの丸めは少しだけ）', m.every((v, k) => near(v[0], T[k][0], 0.25) && near(v[1], T[k][1], 0.25))); let o = order10(need10(m, 0)); check('差の大きい 2 つ（予約・取り消し）が、先頭に来る', o.slice(0, 2).sort().join() === '2,4');
  let up = m.map((v) => [v[0] + 0.7, v[1] + 0.7]); check('全員が同じだけ甘く答えても、差の順番は変わらない', order10(need10(up, 0)).join() === o.join()); check('決まりを変えると、1 位が変わる', order10(need10(T, 0))[0] !== order10(need10(T, 1))[0] && order10(need10(T, 2)).indexOf(4) > 2);
  let a = asked10(9, 12), s = topShare10(a, 0, 200, 2); check('「上位 3 つに入る割合」の合計は、ちょうど 3', near(sumOf(s), 3, 1e-9) && s.every((v) => v >= 0 && v <= 1)); let keep = (n) => meanOf(rangeN(60).map((i) => (order10(need10(means10(asked10(4000 + i, n), rangeN(n)), 0)).slice(0, 2).sort().join() === '2,4' ? 1 : 0))); check('人数が多いほど、本当の上位 2 つが当たりやすい', keep(40) > keep(4) + 0.15 && keep(40) > 0.85);
  let se = (n) => sdOf(rangeN(400).map((i) => { let q = means10(asked10(8000 + i, n), rangeN(n))[3]; return q[0] - q[1]; })); check('人数を 4 倍にすると、差のゆれはおよそ半分', near(se(8) / se(32), 2, 0.35)); reportSelfTest();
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
function sdOf(a) { return a.length > 1 ? Math.sqrt((varOf(a) * a.length) / (a.length - 1)) : 0; }   // 標準偏差（n − 1 で割る）
function quantOf(a, q) { let s = Array.from(a).sort((x, y) => x - y), p = clampv(q, 0, 1) * (s.length - 1), i = Math.floor(p); return s.length ? s[i] + (p - i) * ((i + 1 < s.length ? s[i + 1] : s[i]) - s[i]) : NaN; }   // 分位点（0.5 なら中央値）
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
