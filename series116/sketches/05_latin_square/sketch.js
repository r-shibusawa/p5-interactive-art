// ============================================
// 05 順番の偏りを消す ─ いくつかの案を、同じ人に順番にためしてもらう。疲れや慣れ（何番目か）と、持ち越し（1 つ前に何を使ったか）が結果にまざる。
// ラテン方格：どの案も、どの順番の位置にも 1 回ずつ。これで「何番目か」の影響は消える。つり合い型（ウィリアムズ型）は、どの案の直後に来る回数も等しい。
// でも、案は自分自身の次には来ないので、持ち越しは少しだけ残る（差に (自分の持ち越し − 相手の持ち越し) ÷ n）。最後の案をもう一度やると、ぴったり消える。
// 1〜4 順番の作り方　← → 案の数　↑↓ 持ち越しの大きさ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const PLAN05 = ['全員同じ順', 'ひとつずつずらす', 'つり合い型', 'つり合い型 + 最後をもう一度'], COL05 = [AOI, AKA, YUKA, KARA, SUMI, [60, 146, 170]];
let plan05 = 0, many05 = 4, heavy05 = 8, clock05 = 0, sweep05 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { plan05 = 0; many05 = 4; heavy05 = 8; clock05 = 0; sweep05 = 0; }

// ---- 順番の表（行 = 参加者、列 = 何番目、中身 = 案の番号）
function plan05Of(kind, n) {
  let cyc = rangeN(n).map((r) => rangeN(n).map((c) => (r + c) % n)); if (kind === 0) return cyc.map(() => rangeN(n)); if (kind === 1) return cyc;
  let first = rangeN(n).map((i) => (i === 0 ? 0 : i % 2 ? (i + 1) / 2 : n - i / 2)), sq = rangeN(n).map((r) => first.map((v) => (v + r) % n)); if (n % 2) sq = sq.concat(sq.map((r) => r.slice().reverse()));   // 1 行目は 0, 1, n − 1, 2, n − 2, …。奇数なら、逆向きの表も合わせる
  return kind === 2 ? sq : sq.map((r) => r.concat(r[n - 1]));
}
function truth05(n) { return rangeN(n).map((i) => 40 + [0, 3, -2, 1, 4, -1][i]); }   // 本当の秒数（合成）
function carry05(n, h) { return rangeN(n).map((i) => (i === n - 1 ? h : i === 0 ? -h * 0.25 : 0)); }   // 次に残すもの：最後の案は重くて疲れ、案 A は少し慣れる
function period05(c) { return -1.5 * c + 0.2 * c * c; }   // 何番目かの影響（慣れて、あとで疲れる）
function cell05(tab, r, c, tau, lam) { return tau[tab[r][c]] + period05(c) + (c ? lam[tab[r][c - 1]] : 0); }   // 1 回の秒数（ゆれなしの模型）
function means05(tab, tau, lam) { let s = tau.map(() => 0), k = tau.map(() => 0); tab.forEach((r, i) => r.forEach((t, c) => { s[t] += cell05(tab, i, c, tau, lam); k[t]++; })); return s.map((v, i) => v / k[i]); }
function centered05(a) { let m = meanOf(a); return a.map((v) => v - m); }   // 案どうしの差だけを見る
function pairs05(tab, n) { let m = rangeN(n).map(() => rangeN(n).map(() => 0)); tab.forEach((r) => r.forEach((t, c) => { if (c) m[r[c - 1]][t]++; })); return m; }   // m[前][次] = 続いた回数
function untangle05(tab, tau, lam) {     // 持ち越しも未知数に入れて、最小 2 乗で案の差を求める（つり合い型なら、答えがただ 1 つに決まる）
  let n = tau.length, P = tab[0].length, K = 1 + (n - 1) + (P - 1) + (n - 1), A = rangeN(K).map(() => rangeN(K).map(() => 0)), b = rangeN(K).map(() => 0);
  tab.forEach((r, i) => r.forEach((t, c) => { let x = rangeN(K).map(() => 0); x[0] = 1; if (t) x[t] = 1; if (c) x[n - 1 + c] = 1; if (c && r[c - 1]) x[n + P - 2 + r[c - 1]] = 1; let y = cell05(tab, i, c, tau, lam); for (let p = 0; p < K; p++) { b[p] += x[p] * y; for (let q = 0; q < K; q++) A[p][q] += x[p] * x[q]; } })); let s = solveLin(A, b); return centered05([0].concat(s.slice(1, n)));
}

function draw() {
  let dt = frameSec(); if (autoOn) { let r = Math.floor((clock05 += dt) / 4.2); plan05 = r % 4; many05 = [4, 5][Math.floor(r / 4) % 2]; } let n = many05, tab = plan05Of(plan05, n), tau = truth05(n), lam = carry05(n, heavy05), P = tab[0].length, name = (t) => 'ABCDEF'[t]; sweep05 = (sweep05 + dt * 1.1) % (P + 1.5);
  noteBg(); hudTitle('順番の偏りを消す', '1〜4 順番の作り方　← → 案の数　↑↓ 持ち越しの大きさ　A 自動　R はじめから　S 画像を保存'); drawChips(PLAN05, plan05, 32, 80);
  let y = 122, h = height - y - 34, bw = (width - 62) * 0.52; sheet(32, y, bw, h, '順番の表（1 行 = 1 人、左からためす）'); let rows = tab.length, ch = Math.min(84, (h - 110) / rows), cw = Math.min(118, (bw - 96) / P), x0 = 32 + 66 + (bw - 90 - cw * P) / 2, y0 = y + 66 + (h - 120 - ch * rows) / 2;
  for (let c = 0; c < P; c++) say(c < n ? c + 1 + ' 番目' : 'もう一度', x0 + cw * (c + 0.5), y0 - 10, Math.floor(sweep05) === c ? AKA : DIMC, 14, CENTER);
  tab.forEach((r, i) => { personPic(x0 - 28, y0 + ch * (i + 0.5) + Math.min(16, ch * 0.36), Math.min(36, ch * 0.75), SUMI); r.forEach((t, c) => {
    let X = x0 + c * cw + 4, Y = y0 + i * ch + 3, W = cw - 8, H = ch - 6, lit = sweep05 >= c, v = cell05(tab, i, c, tau, lam); noStroke(); fill(...mixCol(COL05[t], PANEL, lit ? 0 : 0.72)); rect(X, Y, W, H, 7);
    if (c && lit) { let g = drawingContext.createLinearGradient(X, 0, X + W * 0.6, 0), q = COL05[r[c - 1]], s = Math.min(1, Math.abs(lam[r[c - 1]]) / 8); g.addColorStop(0, css(mixCol(q, INK, 0.2), 0.95 * s)); g.addColorStop(1, css(q, 0)); clipBox(X, Y, W, H, 7, () => { drawingContext.fillStyle = g; drawingContext.fillRect(X, Y, W * 0.6, H); }); }
    say(name(t), X + W / 2, Y + H * 0.5 + 3, lit ? PANEL : COL05[t], Math.min(24, H * 0.5), CENTER); if (H > 40 && lit) say(fmtN(v, 0) + ' 秒', X + W / 2, Y + H - 8, PANEL, 13, CENTER); }); });
  say('カードの左にしみた色 = 1 つ前の案の持ち越し（こいほど大きい）', 48, y + h - 16, DIMC, 14);
  // ---- 右上：直前に来た回数
  let sx = 32 + bw + 18, sw = width - sx - 30, th = h * 0.42, pr = pairs05(tab, n); sheet(sx, y, sw, th, '直前の案 → 次の案：続いた回数'); let q0 = Math.min(38, (th - 88) / n), qx = sx + 62, qy = y + 62; for (let a = 0; a < n; a++) { say(name(a), qx - 14, qy + q0 * (a + 0.66), COL05[a], 15, CENTER); say(name(a), qx + q0 * (a + 0.5), qy - 6, COL05[a], 15, CENTER); for (let b = 0; b < n; b++) { let v = pr[a][b]; noStroke(); fill(...mixCol(PANEL, YUKA, v ? 0.25 + 0.75 * Math.min(1, v / Math.max(...pr.flat())) : 0.05)); rect(qx + b * q0 + 1, qy + a * q0 + 1, q0 - 2, q0 - 2, 4); say(v, qx + q0 * (b + 0.5), qy + q0 * (a + 0.66), v ? PANEL : DIMC, 14, CENTER); } } say('たて = 直前、よこ = 次', qx, qy + q0 * n + 18, DIMC, 13);
  let off = pr.flatMap((r, a) => r.filter((_, b) => a !== b)), even = Math.min(...off) === Math.max(...off), pos = rangeN(n).every((t) => rangeN(n).every((c) => tab.filter((r) => r[c] === t).length === rows / n)); let tx = qx + q0 * n + 24, tw = sx + sw - tx - 14; sayBox((pos ? '○' : '×') + ' どの案も、どの位置にも同じ回数', tx, y + 74, tw, pos ? OKC : AKA, 14); sayBox((even ? '○' : '×') + ' ほかの案の直後に、同じ回数', tx, y + 122, tw, even ? OKC : AKA, 14); sayBox((plan05 === 3 ? '○' : '×') + ' 自分の直後にも、同じ回数', tx, y + 170, tw, plan05 === 3 ? OKC : AKA, 14);
  // ---- 右下：偏り
  let yy = y + th + 16, hh = h - th - 16, me = centered05(means05(tab, tau, lam)), tr = centered05(tau), gap = me.map((v, i) => v - tr[i]), g = { x: sx + 52, y: yy + 56, w: sw - 72, h: hh - 160, x0: 0, x1: n, y0: -9, y1: 9 }; sheet(sx, yy, sw, hh, '案どうしの差：本当（太い線）と、平均からの見つもり（棒）'); plotAxes(g, '', '秒（全体の平均から）', [], [-8, -4, 0, 4, 8]); stroke(...LINEC); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  for (let i = 0; i < n; i++) { let a = gX(g, i + 0.24), b = gX(g, i + 0.76), v = gY(g, me[i]), z = gY(g, 0); noStroke(); fill(...COL05[i], 170); rect(a, Math.min(v, z), b - a, Math.abs(v - z), 2); stroke(...INK); strokeWeight(4); line(a - 7, gY(g, tr[i]), b + 7, gY(g, tr[i])); say('案 ' + name(i), (a + b) / 2, g.y + g.h + 18, COL05[i], 14, CENTER); }
  let worst = Math.max(...gap.map(Math.abs)); say('いちばん大きいずれ：' + fmtN(worst, 2) + ' 秒　（案 ' + name(n - 1) + ' の持ち越し +' + heavy05 + ' 秒）', sx + 16, yy + hh - 58, worst < 0.005 ? OKC : AKA, 15);
  sayBox(['何番目かと案が、いつもいっしょ。順番の影響と案の差を、区別できない。', '位置の偏りは消えた。でも B の前はいつも A。持ち越しがそのまま残る。', 'ずれは持ち越しの差の n 分の 1 まで小さくなる。0 にするには、持ち越しも式に入れて計算する。', '自分の直後にも、同じ回数だけ来る。1 つ前だけの持ち越しなら、平均でぴったり消える。'][plan05], sx + 16, yy + hh - 34, sw - 30, INK, 13);
  say('ゆれのない模型で計算（人によるゆれは 04）。持ち越しが 2 つ前にも残るなら、間に休みを入れるなどの工夫がいる', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let c = chipHit(); if (c >= 0) { plan05 = c; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('latin-square', restart05)) return false;
  if (key >= '1' && key <= '4') plan05 = +key - 1; else if (key === RIGHT_ARROW || key === LEFT_ARROW) many05 = clampv(many05 + (key === RIGHT_ARROW ? 1 : -1), 3, 6); else if (key === UP_ARROW || key === DOWN_ARROW) heavy05 = clampv(heavy05 + (key === UP_ARROW ? 2 : -2), 0, 12); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. ↓ で持ち越しを 0 にしよう。どの作り方まで、ずれが 0 になる？
// 2. 3 種類のお茶を飲みくらべる会の、順番の表を作ろう。何人いれば、つり合う？
// 3. 案の数を 5 にすると、つり合い型の行数が 10 になる。なぜ 5 では足りない？
// 4. ★ carry05 で、2 つの案の持ち越しを同じ大きさに。2 番の作り方のずれは？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let N = [3, 4, 5, 6], latin = (t, n) => rangeN(n).every((v) => rangeN(n).every((c) => t.filter((r) => r[c] === v).length === t.length / n)) && t.every((r) => new Set(r).size === n); check('ずらす表も、つり合い型も、どの案も各行に 1 回・各位置に同じ回数', N.every((n) => latin(plan05Of(1, n), n) && latin(plan05Of(2, n), n)) && !latin(plan05Of(0, 4), 4));
  check('つり合い型：ちがう案の続き方が、どれも同じ回数（偶数は 1 回ずつ、奇数は 2 回ずつ）', N.every((n) => pairs05(plan05Of(2, n), n).every((r, a) => r.every((v, b) => v === (a === b ? 0 : n % 2 ? 2 : 1))))); check('最後をもう一度やると、自分の直後も同じ回数になる', N.every((n) => new Set(pairs05(plan05Of(3, n), n).flat()).size === 1));
  let gap = (k, n, lam) => { let t = truth05(n), m = centered05(means05(plan05Of(k, n), t, lam)), r = centered05(t); return m.map((v, i) => v - r[i]); }; check('持ち越しが 0 なら、ずらすだけで、ぴったり', N.every((n) => gap(1, n, carry05(n, 0)).every((v) => near(v, 0, 1e-9))) && Math.max(...gap(0, 4, carry05(4, 0)).map(Math.abs)) > 1);
  check('つり合い型に残るずれは、ちょうど −(持ち越し − その平均) ÷ n', N.every((n) => { let l = carry05(n, 8), c = centered05(l); return gap(2, n, l).every((v, i) => near(v, -c[i] / n, 1e-9)); })); check('最後をもう一度なら、持ち越しがあっても、ずれは 0', N.every((n) => gap(3, n, carry05(n, 8)).every((v) => near(v, 0, 1e-9))));
  check('ずれの大きさ：ずらすだけ ＞ つり合い型', N.every((n) => Math.max(...gap(1, n, carry05(n, 8)).map(Math.abs)) > 1.9 * Math.max(...gap(2, n, carry05(n, 8)).map(Math.abs)))); check('つり合い型で持ち越しも式に入れると、本当の差がもどる', N.every((n) => { let t = truth05(n), u = untangle05(plan05Of(2, n), t, carry05(n, 8)), r = centered05(t); return u.every((v, i) => near(v, r[i], 1e-6)); })); reportSelfTest();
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
// ---- 連立方程式
function solveLin(m0, b0) {              // 連立 1 次方程式（ガウスの消去法、行の入れかえつき）
  let n = b0.length, m = m0.map((r, i) => r.concat(b0[i]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r, i) => r[n] / r[i]);
}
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
