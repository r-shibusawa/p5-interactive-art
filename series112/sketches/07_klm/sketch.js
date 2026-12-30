// ============================================
// 07 手順を秒に直す ─ 同じ仕事を、マウスとショートカットで。手順を小さな動作に分けて、秒を足す（キーストロークレベルモデル、1980）。
// K キーを打つ（打つ速さで変わる）　P 指す 1.1 秒　B マウスのボタンを押す・はなす 0.1 秒ずつ　H 手をマウスとキーボードの間で移す 0.4 秒　M 考える 1.35 秒
// M をどこに置くかは、分析する人が決める。置き方で合計も変わる：なし / まとまりごと / 多め。
// 慣れた人が、まちがえずに行うときの見積もり。P は平均の値で、距離と大きさがわかればフィッツの式のほうが正確。手順の列は、この教材で決めた例。
// 1〜4 仕事　Z M の置き方　← → キーを打つ時間 K　↑↓ やり方を選ぶ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const SEC07 = { P: 1.1, B: 0.1, H: 0.4, M: 1.35, m: 1.35 };   // ★ 動作の秒数（K は別。m は「多め」のときだけ数える M）
const KEYS07 = [0.12, 0.2, 0.28, 0.4];
const click07 = (at) => ['P:' + at, 'B', 'B'], type07 = (s) => s.split('').map((c) => 'K:' + c);
const JOB07 = [
  { name: '1 語を太字に', ways: [['メニューで', ['H', 'M', ...click07('word'), 'B', 'B', 'M', ...click07('style'), 'm', ...click07('item'), 'H']], ['ボタンで', ['H', 'M', ...click07('word'), 'B', 'B', 'M', ...click07('bold'), 'H']], ['ショートカットで', ['M', 'K:C', 'K:<', 'm', 'K:C', 'K:B']]] },
  { name: '保存する', ways: [['メニューで', ['H', 'M', ...click07('file'), 'm', ...click07('item'), 'H']], ['ボタンで', ['H', 'M', ...click07('save'), 'H']], ['ショートカットで', ['M', 'K:C', 'K:S']]] },
  { name: '語をさがす', ways: [['メニューで', ['H', 'M', ...click07('file'), 'm', ...click07('item'), 'H', 'M', ...type07('NEKO'), 'K:E']], ['ショートカットで', ['M', 'K:C', 'K:F', 'M', ...type07('NEKO'), 'K:E']]] },
  { name: '名前でひらく', ways: [['一覧から指す', ['H', 'M', ...click07('item'), 'H']], ['名前を打つ', ['M', ...type07('KAWANONEKO'), 'K:E']]] },
];
const SPOT07 = { word: [0.5, 0.56], file: [0.07, 0.16], style: [0.25, 0.16], item: [0.17, 0.42], bold: [0.62, 0.16], save: [0.74, 0.16], home: [0.86, 0.86] };
let job07, way07, think07, kSec07, clock07, demo07;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { job07 = 0; way07 = 0; think07 = 1; kSec07 = 0.2; clock07 = 0; demo07 = 0; }
function plan07(ops, think) { return ops.filter((o) => (o === 'M' ? think > 0 : o === 'm' ? think > 1 : true)); }   // M の置き方に合わせて、数える動作だけ残す
function sec07(o, k) { return o[0] === 'K' ? k : SEC07[o[0]]; }
function total07(ops, think, k) { return sumOf(plan07(ops, think).map((o) => sec07(o, k))); }
function count07(ops, think) { let c = { K: 0, P: 0, B: 0, H: 0, M: 0 }; for (let o of plan07(ops, think)) c[o === 'm' ? 'M' : o[0]]++; return c; }   // 種類ごとの数
function where07(ops, t, k) { let a = 0; for (let i = 0; i < ops.length; i++) { let d = sec07(ops[i], k); if (t < a + d) return { i, u: (t - a) / d }; a += d; } return { i: ops.length, u: 0 }; }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000, J = JOB07[job07], way = J.ways[way07 % J.ways.length], ops = plan07(way[1], think07), T = total07(way[1], think07, kSec07); clock07 += dt; if (clock07 > T + 1) { clock07 = 0; if (autoOn) { way07++; if (way07 >= J.ways.length) { way07 = 0; demo07++; job07 = demo07 % 4; think07 = [1, 1, 2, 1, 0][demo07 % 5]; } } J = JOB07[job07]; way = J.ways[way07 % J.ways.length]; ops = plan07(way[1], think07); }
  kamiBg(); hudTitle('手順を秒に直す', '1〜4 仕事　Z M の置き方　← → キーを打つ時間　↑↓ やり方　A 自動　R はじめから　S 画像を保存'); let x = 40, y = 92, w = width * 0.56, h = height * 0.5, p = where07(ops, clock07, kSec07);
  scene07(x, y, w, h, J, way, ops, p); lines07(x, y + h + 22, width - 80, height - (y + h + 22) - 40, J, T); side07(x + w + 24, y, width - w - 104, h, ops, p); autoBadge(); drawSelfTest();
}
function scene07(x, y, w, h, J, way, ops, p) {
  frameBox(x, y, w, h, '仕事 ' + (job07 + 1) + '：' + J.name + '　─　' + way[0]); let X = (u) => x + u * w, Y = (v) => y + v * h, cur = SPOT07.home, from = SPOT07.home, hand = 0, o = ops[p.i] || '', done = ops.slice(0, p.i), typed = '', bold = false, open = false;
  for (let q of done) { if (q[0] === 'P') { cur = SPOT07[q.slice(2)]; open = q === 'P:file' || q === 'P:style'; } if (q[0] === 'H') hand = 1 - hand; if (q[0] === 'K' && !'CE<'.includes(q[2])) typed += q[2]; if (q === 'P:item' || q === 'P:bold') bold = job07 === 0; } if (job07 === 0 && typed.endsWith('B')) bold = true; if (o[0] === 'P') { from = cur; let g = SPOT07[o.slice(2)], u = minJerk(p.u); cur = [from[0] + (g[0] - from[0]) * u, from[1] + (g[1] - from[1]) * u]; } if (job07 === 3 && way07 % 2 === 0) open = true;
  ['ファイル', '書式'].forEach((s, i) => btn(X([0.03, 0.21][i]), Y(0.115), w * 0.13, h * 0.09, s, LINEC, false, 13)); btn(X(0.58), Y(0.115), w * 0.08, h * 0.09, '太', LINEC, o === 'P:bold', 14); btn(X(0.69), Y(0.115), w * 0.1, h * 0.09, '保存', LINEC, o === 'P:save', 13);
  let ty = Y(0.58), sel = done.includes('P:word') || (job07 === 0 && way07 % 3 === 2 && done.length > 2); say('川の上で', X(0.465), ty, INK, 18, RIGHT); if (sel && job07 === 0) { noStroke(); fill(...MIZU, 170); rect(X(0.47), ty - 20, 44, 27); } textStyle(bold ? BOLD : NORMAL); say('ねこ', X(0.475), ty, bold ? SHU : INK, 20); textStyle(NORMAL); say('が見ていた。', X(0.475) + 48, ty, INK, 18); for (let k = 0; k < 2; k++) { noStroke(); fill(226, 231, 233); rect(X(0.32), ty + 18 + k * 16, w * (0.4 - 0.1 * k), 6, 3); }
  if (open) for (let i = 0; i < 4; i++) btn(X(0.05), Y(0.215 + 0.088 * i), w * 0.23, h * 0.084, (job07 === 0 ? ['ななめ', '下線', '太字', '色'] : job07 === 3 ? ['山の図', '海の歌', '川のねこ', '町の本'] : ['新しく', 'ひらく', job07 === 1 ? '保存' : 'さがす', '閉じる'])[i], LINEC, i === 2 && o === 'P:item', 12);
  if (job07 >= 2 && (typed || (job07 === 3 && way07 % 2 === 1))) { stroke(...AOI); strokeWeight(1.6); fill(...PANEL); rect(X(0.62), Y(0.26), w * 0.32, h * 0.1, 6); say(typed.replace('F', '').toLowerCase() + '|', X(0.64), Y(0.33), INK, 15); }
  let ky = Y(0.76), kw = w * 0.042, rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], kp = o[0] === 'K' && p.u < 0.75 ? o[2] : '', held = o[0] === 'K' && p.i > 0 && ops[p.i - 1] === 'K:C' ? 'C*' : ''; rows.forEach((r, j) => r.split('').forEach((c, i) => key07(X(0.13) + (i + j * 0.4) * kw, ky + j * h * 0.075, kw - 3, h * 0.068, c, kp === c && !(c === 'C' && kp === 'C')))); key07(X(0.02), ky + h * 0.15, w * 0.1, h * 0.068, 'Ctrl', kp === 'C' || held); key07(X(0.6), ky + h * 0.075, w * 0.09, h * 0.068, '決定', kp === 'E'); key07(X(0.6), ky + h * 0.15, w * 0.09, h * 0.068, '← 語', kp === '<');
  let mx = X(0.86), my = Y(0.86); stroke(...INK); strokeWeight(1.6); fill(...PANEL); rect(mx - 17, my - 24, 34, 50, 16); line(mx, my - 24, mx, my - 6); if (o === 'B') { noStroke(); fill(...SHU); arc(mx, my - 9, 32, 30, Math.PI, Math.PI * 1.5, PIE); } cursorIcon(X(cur[0]), Y(cur[1]), 21, INK, o === 'B'); let u = o === 'H' ? minJerk(p.u) : 0, v = hand ? 1 - u : u; if (o !== 'H') v = hand; noStroke(); fill(...KIN, 150); ellipse(X(0.36 + 0.5 * v), Y(0.89) - 30 * Math.sin(Math.PI * v), 46, 30); say('手', X(0.36 + 0.5 * v), Y(0.89) + 5 - 30 * Math.sin(Math.PI * v), INK, 13, CENTER);
  if (o === 'M' || o === 'm') { noStroke(); fill(...INK, 225); rect(X(0.5) - 70, Y(0.64) - 6, 140, 32, 16); say('考え中' + '…'.repeat(1 + Math.floor(p.u * 2.9)), X(0.5), Y(0.64) + 16, [255, 255, 255], 15, CENTER); }
}
function key07(x, y, w, h, s, on) { stroke(...(on ? SHU : LINEC)); strokeWeight(on ? 2.4 : 1); fill(...(on ? [253, 226, 216] : PANEL)); rect(x, y, w, h, 4); say(s, x + w / 2, y + h * 0.72, on ? SHU : DIMC, 12, CENTER); }
function col07(o) { return { K: AOI, P: SHU, B: [236, 150, 120], H: KIN, M: NAMARI, m: NAMARI }[o[0]]; }
function lines07(x, y, w, h, J, T) {       // 下：やり方ごとの帯（同じ時間めもり）
  panelBox(x, y, w, h); let top = Math.max(...J.ways.map((q) => total07(q[1], think07, kSec07)), 4), n = J.ways.length, lh = (h - 40) / n, bx = x + 150, bw = w - 250, bst = argMin(J.ways.map((q) => total07(q[1], think07, kSec07)));
  J.ways.forEach((q, i) => { let yy = y + 14 + i * lh, X = bx, bh = Math.min(38, lh - 14), on = i === way07 % n, v = total07(q[1], think07, kSec07); say(q[0], x + 18, yy + bh * 0.65, on ? SHU : INK, 15); for (let o of plan07(q[1], think07)) { let d = (sec07(o, kSec07) / top) * bw; stroke(255); strokeWeight(1); fill(...col07(o)); rect(X, yy, d, bh, 3); if (d > 13) say(o[0].toUpperCase(), X + d / 2, yy + bh * 0.65, [255, 255, 255], 13, CENTER); X += d; } say(fmtN(v, 2) + ' 秒' + (i === bst ? ' ★' : ''), X + 10, yy + bh * 0.66, i === bst ? SHU : INK, 16); if (on) { let px = bx + (Math.min(clock07, T) / top) * bw; stroke(...INK); strokeWeight(2.5); line(px, yy - 5, px, yy + bh + 5); } });
  for (let s = 0; s <= top; s++) say(s, bx + (s / top) * bw, y + h - 8, DIMC, 12, CENTER); say('秒', bx + bw + 24, y + h - 8, DIMC, 12);
}
function side07(x, y, w, h, ops, p) {
  panelBox(x, y, w, h); let bx = x + 18, c = count07(JOB07[job07].ways[way07 % JOB07[job07].ways.length][1], think07), nm = { K: 'キーを打つ', P: '指す', B: 'ボタンを押す・はなす', H: '手を移す', M: '考える' }, i = 0, lh = Math.min(40, (h - 170) / 5), now = (ops[p.i] || ' ')[0].toUpperCase(); say('動作の数 × 秒', bx, y + 28, INK, 16); say('M：' + ['なし', 'まとまりごと', '多め'][think07], x + w - 18, y + 28, SHU, 15, RIGHT);
  for (let k of ['K', 'P', 'B', 'H', 'M']) { let yy = y + 44 + i++ * lh, s = k === 'K' ? kSec07 : SEC07[k]; if (k === now) { noStroke(); fill(253, 240, 232); rect(bx - 8, yy, w - 20, lh - 4, 6); } noStroke(); fill(...col07(k)); rect(bx, yy + 5, 24, 24, 5); say(k, bx + 12, yy + 22, [255, 255, 255], 15, CENTER); say(nm[k], bx + 34, yy + 22, INK, 14); say(c[k] + ' × ' + fmtN(s, 2) + ' = ' + fmtN(c[k] * s, 2), x + w - 18, yy + 22, INK, 14, RIGHT); }
  let n = 11, line0 = (SEC07.H * 2 + SEC07.P + SEC07.B * 2) / n; sayBox(job07 === 3 ? '名前を打つほうが速いのは、K が ' + fmtN(line0, 2) + ' 秒より短い人だけ（M の数が同じとき）。打つ速さで、よい画面が変わる。' : think07 === 0 ? 'M を数えないと、どのやり方も短く見える。差も小さく見えることがある。' : think07 === 2 ? 'メニューの中をさがす時にも M を置いた。使い始めの人に近い見積もり。' : 'ショートカットが速いのは、H と P がないから。ただし、覚えていれば、の話。', bx, y + 72 + 5 * lh, w - 36, DIMC, 14);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('klm', restart07)) return false; let n = JOB07[job07].ways.length;
  if (key >= '1' && key <= '4') { job07 = +key - 1; way07 = 0; } else if (key === 'z' || key === 'Z') think07 = (think07 + 1) % 3; else if (key === LEFT_ARROW) kSec07 = Math.max(0.08, +(kSec07 - 0.04).toFixed(2)); else if (key === RIGHT_ARROW) kSec07 = Math.min(0.6, +(kSec07 + 0.04).toFixed(2)); else if (key === UP_ARROW) way07 = (way07 % n + n - 1) % n; else if (key === DOWN_ARROW) way07 = (way07 % n + 1) % n; else return false;
  autoOn = false; clock07 = 0; return false;
}

// やってみよう
// 1. 4 の仕事で、← → を押して K を変えよう。やり方の順位が入れかわる K は？
// 2. Z で M の置き方を変えると、合計は何秒変わる？ 順位は変わる？
// 3. ふだん使う画面の「1 つの仕事」を、K・P・B・H・M に分けて書いてみよう。
// 4. ★ JOB07 に、自分の手順を 1 つ足そう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let all = JOB07.flatMap((j) => j.ways.map((q) => q[1])), sec = (c, k) => c.K * k + c.P * 1.1 + c.B * 0.1 + c.H * 0.4 + c.M * 1.35; check('順に足した秒 = 種類ごとの「数 × 秒」の合計（別々の数え方）', all.every((o) => [0, 1, 2].every((m) => KEYS07.every((k) => near(total07(o, m, k), sec(count07(o, m), k), 1e-9)))));
  check('手で計算した例：保存のショートカット = M + 2K = 1.75 秒、ボタン = 2H + M + P + 2B = 3.45 秒', near(total07(JOB07[1].ways[2][1], 1, 0.2), 1.75, 1e-9) && near(total07(JOB07[1].ways[1][1], 1, 0.2), 3.45, 1e-9)); check('M の置き方だけを変えると、合計は「M の数の差 × 1.35 秒」だけ変わる', all.every((o) => near(total07(o, 2, 0.2) - total07(o, 0, 0.2), 1.35 * count07(o, 2).M, 1e-9)) && all.some((o) => count07(o, 2).M !== count07(o, 1).M));
  let hands = all.every((o) => { let h = 0; for (let q of o) { if (q === 'H') h = 1 - h; if ((q[0] === 'P' || q === 'B') && !h) return false; if (q[0] === 'K' && h) return false; } return h === 0; }); check('どの手順でも、指す時は手がマウスに、打つ時はキーボードにある', hands);
  let d = (k) => total07(JOB07[3].ways[1][1], 1, k) - total07(JOB07[3].ways[0][1], 1, k), k0 = 2.1 / 11; check('仕事 4 は、K = 2.1 ÷ 11 秒を境に、速いやり方が入れかわる', near(d(k0), 0, 1e-9) && d(k0 - 0.03) < 0 && d(k0 + 0.03) > 0); check('途中の時刻から、いまの動作が正しくわかる', all.every((o) => { let q = plan07(o, 2), a = 0; return q.every((v, i) => { let s = sec07(v, 0.2), r = where07(q, a + s / 2, 0.2); a += s; return r.i === i && near(r.u, 0.5, 1e-6); }); })); check('保存は、ふつうの K（0.12〜0.28 秒）なら、いつもショートカットが最短', [0.12, 0.2, 0.28].every((k) => [0, 1, 2].every((m) => argMin(JOB07[1].ways.map((q) => total07(q[1], m, k))) === 2))); reportSelfTest();
}

// ==================================================
// ここから下は「ふるまいの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function kamiBg() {                      // 方眼の入った製図用紙
  background(...KAMI); let c = drawingContext; c.save();
  for (let k = 0; k < 2; k++) { c.strokeStyle = k ? 'rgba(120,190,208,0.26)' : 'rgba(120,190,208,0.11)'; c.lineWidth = 1; let d = k ? 100 : 20; c.beginPath(); for (let x = 0; x <= width; x += d) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, height); } for (let y = 0; y <= height; y += d) { c.moveTo(0, y + 0.5); c.lineTo(width, y + 0.5); } c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
// ---- 絵の道具：カーソル、窓、ボタン、矢印
function cursorIcon(x, y, s, col, down) {  // 矢印のカーソル。(x, y) = 先。down = 押している
  if (down) { noFill(); stroke(...SHU); strokeWeight(2.5); ellipse(x, y, s * 1.5, s * 1.5); }
  let p = [[0, 0], [0, 1], [0.24, 0.78], [0.42, 1.16], [0.58, 1.08], [0.41, 0.71], [0.72, 0.7]]; stroke(255); strokeWeight(1.6); fill(...(col || INK)); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function frameBox(x, y, w, h, title, col) {   // 画面の窓（上に題名の帯）
  noStroke(); fill(46, 51, 59, 22); rect(x + 3, y + 5, w, h, 10); stroke(...INK); strokeWeight(1.6); fill(...PANEL); rect(x, y, w, h, 10);
  noStroke(); fill(...(col || MIZU)); rect(x + 1, y + 1, w - 2, 25, 9, 9, 0, 0); for (let k = 0; k < 3; k++) { fill(255, 255, 255, 210); ellipse(x + 15 + 14 * k, y + 13.5, 8, 8); } say(title, x + 62, y + 18, INK, 13);
}
function btn(x, y, w, h, s, col, on, sz) {    // ボタン。on = 朱でぬる
  stroke(...(on ? SHU : col || AOI)); strokeWeight(on ? 2.4 : 1.6); fill(...(on ? [253, 226, 216] : PANEL)); rect(x, y, w, h, Math.min(8, h / 3)); say(s, x + w / 2, y + h / 2 + (sz || 14) * 0.36, on ? SHU : INK, sz || 14, CENTER);
}
function clipBox(x, y, w, h, f) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(); c.restore(); }   // f の絵を、枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた点
function arrowTo(x1, y1, x2, y2, col, sw, s) { let d = Math.hypot(x2 - x1, y2 - y1); if (d < 1e-6) return; let ux = (x2 - x1) / d, uy = (y2 - y1) / d; s = s || 10; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function dashed(on) { drawingContext.setLineDash(on || []); }
function minJerk(u) { u = clampv(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u); }   // なめらかな動き（躍度最小）
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SHU : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
