// ============================================
// 14 後押しとわな ─ 「毎月のお茶だより」を、つづける・少なめ・やめる。画面の作り方だけで、選ばれる割合が変わる。
// 合成の 240 人には、本人の本来の望みが植えつけてある。画面で実際に選んだものと、望みとのずれ（ちがうものを選んだ人の割合）をはかる。
// 選び方の模型：望みの強さ + はじめからの印 + ボタンの大きさ − やめるまでの手間 + 迷い、がいちばん大きいものを選ぶ。いそがしい人は、印のついたものをそのまま選ぶ。
// この教材の線引き：ずれが「中立の画面」より増えたら、わなの側。減ったら、後押しの側。
// 1 中立　2 後押し　3 わな　← → はじめの印　↑↓「つづける」の大きさ　X 手間　B いそがしい人　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const OPT14 = ['つづける', '少なめ', 'やめる'], COL14 = [TATAMI, [206, 156, 58], AIIRO];
const PULL14 = [0.8, 1.0, 0.7];          // ★ 効き方：はじめの印、大きさ（自然対数にかける）、手間 1 つ
const WISH14 = [0, 0.1, 0.7], BLUR14 = 0.5;    // ★ 望みの強さの平均（ばらつきは 1）と、迷いの大きさ
const PRE14 = [{ def: -1, size: 1, steps: 0 }, { def: 2, size: 1, steps: 0 }, { def: 0, size: 2.4, steps: 4 }], PNAME14 = ['中立の画面', '後押し（望む人の多いものに、印）', 'わな（つづけさせる作り）'];
let ui14 = null, busy14 = 0.3, pre14 = 0, crowd14 = [], res14 = null, base14 = null, clock14 = 0, tm14 = 0, pos14 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); crowd14 = people14(240, 1); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { pre14 = 0; ui14 = { ...PRE14[0] }; busy14 = 0.3; clock14 = 0; tm14 = 0; renew14(); pos14 = crowd14.map((_, i) => res14.pick[i]); }
function renew14() { base14 = choose14(crowd14, PRE14[0], busy14, BLUR14, PULL14); res14 = choose14(crowd14, ui14, busy14, BLUR14, PULL14); }
function people14(n, seed) { rngPush(1400 + seed); let o = []; for (let i = 0; i < n; i++) o.push({ u: WISH14.map((m) => m + randn()), e: [randn(), randn(), randn()], b: rnd(), r: rndInt(3) }); rngPop(); return o; }   // u 本来の望みの強さ、e 迷い、b いそがしさ、r 印がないとき、いそがしい人が何となく選ぶもの
function choose14(ps, ui, busy, blur, pull) {   // → { pick, wish, share: 選ばれた割合, want: 望みの割合, gap: 望みとちがう人の割合, loss: 望みの強さの損の平均 }
  let pick = [], wish = [], loss = 0; for (let p of ps) { let w = argMax(p.u), k; if (p.b < busy) k = ui.def >= 0 ? ui.def : p.r; else k = argMax(p.u.map((v, j) => v + blur * p.e[j] + (j === ui.def ? pull[0] : 0) + (j === 0 ? pull[1] * Math.log(ui.size) : 0) - (j === 2 ? pull[2] * ui.steps : 0))); pick.push(k); wish.push(w); loss += p.u[w] - p.u[k]; }
  let part = (a) => [0, 1, 2].map((j) => a.filter((v) => v === j).length / ps.length); return { pick, wish, share: part(pick), want: part(wish), gap: pick.filter((v, i) => v !== wish[i]).length / ps.length, loss: loss / ps.length };
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; tm14 += dt; if (autoOn) { clock14 += dt; let k = Math.floor(clock14 / 6) % 3; if (k !== pre14) { pre14 = k; ui14 = { ...PRE14[k] }; renew14(); } } yukaBg(); hudTitle('後押しとわな', '1 中立　2 後押し　3 わな　← → はじめの印　↑↓「つづける」の大きさ　X 手間　B いそがしい人　A 自動　R はじめから　S 画像を保存');
  // ---- 左：選ぶ画面（合成のお知らせ）
  let x = 40, y = 104, w = width * 0.27, h = height - 156; panelBox(x, y, w, h, 18); noStroke(); fill(...mixCol(TATAMI, PANEL, 0.55)); clipBox(x, y, w, 92, [18, 18, 0, 0], () => { hills(x, y, w, 92, 1); }); say('毎月のお茶だより', x + 20, y + 124, INK, 20); say('来月からどうしますか？', x + 20, y + 150, DIMC, 14); let by = y + 176, room = h - 176 - 84, hs = [44 + 26 * (ui14.size - 1), 44, 44], k0 = Math.min(1, (room - 28) / sumOf(hs)); OPT14.forEach((o, j) => { let bh = hs[j] * k0, on = ui14.def === j, big = j === 0 ? ui14.size : 1, faint = j === 2 && ui14.steps > 0, bw = w - 40 - (j === 0 ? 0 : 26 * (ui14.size - 1)); noStroke(); fill(...mixCol(COL14[j], PANEL, faint ? 0.78 : on || big > 1.2 ? 0 : 0.45)); rect(x + 20, by, bw, bh, 10); noFill(); stroke(...(faint ? DIMC : [255, 255, 255])); strokeWeight(2); ellipse(x + 42, by + bh / 2, 17, 17); if (on) { noStroke(); fill(255); ellipse(x + 42, by + bh / 2, 9, 9); } say(o, x + 62, by + bh / 2 + 6, faint ? DIMC : on || big > 1.2 ? [255, 255, 255] : INK, Math.min(26, 15 + 5 * (big - 1))); by += bh + 14; });
  say('やめるまでの手間', x + 20, y + h - 58, INK, 14); if (!ui14.steps) say('なし。すぐにやめられる', x + 20, y + h - 28, OKC, 14); for (let i = 0; i < ui14.steps; i++) { let sx = x + 20 + i * Math.min(48, (w - 40) / 5); noStroke(); fill(...mixCol(KIGI, INK, 0.15 + 0.1 * i)); rect(sx, y + h - 48, 30, 34, [6, 6, 2, 2][0]); fill(255, 236, 190); ellipse(sx + 23, y + h - 30, 5, 5); say('›', sx + 34, y + h - 26, DIMC, 18); }
  // ---- 中：240 人の望み → 選んだもの
  let mx = x + w + 40, mw = width * 0.36, top = y + 34, bot = y + h - 74, cw = mw / 3; say('240 人の本来の望み（上）→ 実際に選んだもの（下）', mx, y + 6, INK, 14); let ord = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], cellN = [0, 0, 0], dotR = Math.min(9.5, cw / 13); res14.pick.forEach((k, i) => ord[res14.wish[i]][k]++);
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { let n = ord[a][b]; if (!n) continue; noFill(); stroke(...COL14[a], a === b ? 60 : 130); strokeWeight(Math.max(1.5, n * 0.55)); strokeCap(SQUARE); let xa = mx + cw * (a + 0.5) + (b - 1) * cw * 0.18, xb = mx + cw * (b + 0.5) + (a - 1) * cw * 0.18, y1 = top + h * 0.22, y2 = bot - h * 0.3; bezier(xa, y1, xa, (y1 + y2) / 2, xb, (y1 + y2) / 2, xb, y2); strokeCap(ROUND); }
  let upN = [0, 0, 0], wide = Math.floor((cw - 16) / dotR); for (let i = 0; i < crowd14.length; i++) { let a = res14.wish[i], k = res14.pick[i], q = upN[a]++; noStroke(); fill(...COL14[a]); ellipse(mx + cw * a + 12 + (q % wide) * dotR, top + 26 + Math.floor(q / wide) * dotR, dotR * 0.82, dotR * 0.82); let c = cellN[k]++; pos14[i] += (k - pos14[i]) * (1 - Math.exp(-dt / 0.35)); let near1 = Math.abs(pos14[i] - k); fill(...COL14[a]); let py = bot - 12 - Math.floor(c / wide) * dotR - 90 * near1; ellipse(mx + cw * pos14[i] + 12 + (c % wide) * dotR, py, dotR * 0.86, dotR * 0.86); if (a !== k) { noFill(); stroke(...BADC); strokeWeight(1.4); ellipse(mx + cw * pos14[i] + 12 + (c % wide) * dotR, py, dotR * 0.9, dotR * 0.9); } }
  OPT14.forEach((o, j) => { let bx = mx + cw * j; say(o + ' ' + fmtN(res14.want[j] * 100, 0) + ' %', bx + cw / 2, top + 14, COL14[j].map((v) => v * 0.8), 15, CENTER); noFill(); stroke(...COL14[j]); strokeWeight(3); line(bx + 6, bot, bx + cw - 6, bot); line(bx + 6, bot, bx + 6, bot - 26); line(bx + cw - 6, bot, bx + cw - 6, bot - 26); say(o, bx + cw / 2, bot + 24, INK, 15, CENTER); let d = res14.share[j] - res14.want[j]; say(fmtN(res14.share[j] * 100, 0) + ' %（' + (d >= 0 ? '+' : '') + fmtN(d * 100, 0) + '）', bx + cw / 2, bot + 48, Math.abs(d) > 0.05 ? KAKI : DIMC, 15, CENTER); }); say('点の色 = 本来の望み。赤いふち = 望みとちがうものを選んだ人', mx, bot + 72, DIMC, 13);
  // ---- 右：ずれ
  let rx = mx + mw + 34, rw = width - rx - 36, diff = res14.gap - base14.gap, on = pre14 < 3; say(on ? PNAME14[pre14].split('（')[0] : '自分で作った画面', rx, y + 8, KAKI, 19); let q = y + 48; say('望みとのずれ', rx, q, INK, 15); say(fmtN(res14.gap * 100, 0) + ' %', rx + rw, q + 4, diff > 0.02 ? BADC : diff < -0.02 ? OKC : INK, 28, RIGHT); hbar(rx, q + 16, rw, 13, res14.gap, diff > 0.02 ? BADC : diff < -0.02 ? TATAMI : KIGI); stroke(...INK); strokeWeight(2); line(rx + rw * base14.gap, q + 11, rx + rw * base14.gap, q + 34); say('中立の画面 ' + fmtN(base14.gap * 100, 0) + ' %', rx, q + 52, DIMC, 13);
  noStroke(); fill(...(diff > 0.02 ? BADC : diff < -0.02 ? TATAMI : KIGI), 46); rect(rx, q + 68, rw, 50, 10); say(diff > 0.02 ? 'わなの側：望みから離れた' : diff < -0.02 ? '後押しの側：望みに近づいた' : '中立と変わらない', rx + rw / 2, q + 99, diff > 0.02 ? BADC : diff < -0.02 ? OKC : INK, 16, CENTER); say('作り手が得をする割合（つづける）', rx, q + 150, INK, 14); hbar(rx, q + 160, rw, 11, res14.share[0], COL14[0]); say(fmtN(res14.share[0] * 100, 0) + ' %', rx + rw, q + 192, INK, 15, RIGHT); say('望みの強さの損（平均）' + fmtN(res14.loss, 2), rx, q + 192, DIMC, 13); say('いそがしい人 ' + fmtN(busy14 * 100, 0) + ' %（B）', rx, q + 220, INK, 14);
  if (q + 330 < height - 30) sayBox('同じ「はじめの印」でも、望みに沿えば後押しに、作り手の得だけに沿えば、わなになる。後押しでも、印とちがう望みの人は必ずいる。だから、すぐに変えられて、説明があることが大切。', rx, q + 252, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('nudge_or_trick', restart14)) return false;
  if (key >= '1' && key <= '3') { pre14 = +key - 1; ui14 = { ...PRE14[pre14] }; } else if (key === LEFT_ARROW) { ui14.def = ((ui14.def + 1 + 3) % 4) - 1; pre14 = 3; } else if (key === RIGHT_ARROW) { ui14.def = ((ui14.def + 2) % 4) - 1; pre14 = 3; } else if (key === UP_ARROW) { ui14.size = Math.min(3, Math.round((ui14.size + 0.2) * 10) / 10); pre14 = 3; } else if (key === DOWN_ARROW) { ui14.size = Math.max(1, Math.round((ui14.size - 0.2) * 10) / 10); pre14 = 3; } else if (key === 'x' || key === 'X') { ui14.steps = (ui14.steps + 1) % 5; pre14 = 3; } else if (key === 'b' || key === 'B') busy14 = busy14 >= 0.6 ? 0 : Math.round((busy14 + 0.3) * 10) / 10; else return false;
  renew14(); autoOn = false; return false;
}

// やってみよう
// 1. 中立の画面から、1 つだけ変えて、ずれをいちばん大きくするのは、印・大きさ・手間のどれ？
// 2. B でいそがしい人を 0 % にすると、2 の「後押し」はまだ役に立つ？
// 3. ★ WISH14 を [0.7, 0.1, 0] にすると、3 の画面の「ずれ」はどうなる？ それなら、手間が 4 つあってもよい？
// 4. ふだん使う画面で「やめにくい」と思ったものを思い出そう。どこを直せば、後押しの側になる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ps = people14(4000, 7), N = PRE14[0], C = (ui, b, bl, pl) => choose14(ps, ui, b === undefined ? 0.3 : b, bl === undefined ? BLUR14 : bl, pl || PULL14), all = PRE14.map((p) => C(p)); check('選ばれた割合も、望みの割合も、足すと 1', all.every((r) => near(sumOf(r.share), 1, 1e-9) && near(sumOf(r.want), 1, 1e-9)));
  check('迷いも、いそがしい人も、印もなければ、ずれは 0（全員が望みどおり）', C(N, 0, 0).gap === 0 && C(N, 0, 0).loss === 0); let z = C({ def: 0, size: 1, steps: 0 }, 0, BLUR14, [0, 1, 0.7]), n = C(N, 0); check('印の効き方を 0 にすると、印は何も変えない（考えて選ぶ人）', JSON.stringify(z.pick) === JSON.stringify(n.pick)); let d = [0, 1, 2].map((j) => C({ def: j, size: 1, steps: 0 }).share[j] - all[0].share[j]); check('印をつけると、そのものを選ぶ割合が 15 % 以上増える（3 つとも）', d.every((v) => v > 0.15));
  check('わな：ずれは中立より 15 % 以上増える。後押し：中立より減る（この模型）', all[2].gap > all[0].gap + 0.15 && all[1].gap < all[0].gap - 0.02); let g = [0, 1, 2, 3, 4].map((s) => C({ def: -1, size: 1, steps: s })); check('手間が増えるほど、やめる人は減り、ずれは増える', g.every((r, i) => !i || (r.share[2] < g[i - 1].share[2] && r.gap > g[i - 1].gap))); check('損の平均は 0 以上。同じ種なら同じ 240 人', all.every((r) => r.loss > 0) && JSON.stringify(people14(9, 3)) === JSON.stringify(people14(9, 3)) && JSON.stringify(people14(9, 3)) !== JSON.stringify(people14(9, 4))); reportSelfTest();
}

// ==================================================
// ここから下は「心地よさの道具」（中身は読まなくても OK。消さないでね）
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
function yukaBg() {                      // 縁側の床板と、斜めに入る日ざし
  background(...YUKA); let c = drawingContext; c.save();
  let g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,248,226,0.95)'); g.addColorStop(0.55, 'rgba(244,230,200,0.3)'); g.addColorStop(1, 'rgba(206,182,142,0.55)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(170,134,88,0.13)'; c.lineWidth = 1; for (let y = 46; y < height; y += 62) { c.beginPath(); c.moveTo(0, y); c.lineTo(width, y); c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...KAKI); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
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
// ---- 絵の道具：生きもの・庭・部屋
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function critter(x, y, s, col, o) {      // まるい生きもの。(x, y) = 足もと、s = 体の高さ。o = { look: 目の向き, blink: まばたき 0〜1, sq: つぶれ, open: 口, arm: [左, 右] の手の上がり }
  o = o || {}; let sq = o.sq || 0, w = s * 0.86 * (1 + sq * 0.5), h = s * (1 - sq), lx = clampv((o.look || [0, 0])[0], -1, 1), ly = clampv((o.look || [0, 0])[1], -1, 1), c = drawingContext, dk = mixCol(col, INK, 0.45), lt = mixCol(col, [255, 250, 236], 0.45);
  noStroke(); fill(60, 50, 60, 36); ellipse(x, y + s * 0.02, w * 1.15, s * 0.13);
  fill(...dk); ellipse(x - w * 0.24, y - s * 0.02, w * 0.26, s * 0.1); ellipse(x + w * 0.24, y - s * 0.02, w * 0.26, s * 0.1);
  for (let d of [-1, 1]) { let u = clampv((o.arm || [0, 0])[d < 0 ? 0 : 1], -1, 1.2); stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.1); line(x + d * w * 0.42, y - h * 0.42, x + d * w * (0.6 - 0.05 * u), y - h * (0.3 + 0.42 * u)); }
  let g = c.createLinearGradient(x - w * 0.3, y - h, x + w * 0.3, y); g.addColorStop(0, css(lt)); g.addColorStop(1, css(col)); c.save(); c.fillStyle = g; c.beginPath();
  c.moveTo(x - w * 0.5, y - h * 0.28); c.bezierCurveTo(x - w * 0.52, y - h * 0.82, x - w * 0.3, y - h, x, y - h); c.bezierCurveTo(x + w * 0.3, y - h, x + w * 0.52, y - h * 0.82, x + w * 0.5, y - h * 0.28); c.bezierCurveTo(x + w * 0.46, y + h * 0.03, x - w * 0.46, y + h * 0.03, x - w * 0.5, y - h * 0.28); c.fill(); c.restore();
  noStroke(); fill(255, 250, 238, 120); ellipse(x, y - h * 0.24, w * 0.56, h * 0.36);
  let ex = x + lx * w * 0.09, ey = y - h * (0.66 - ly * 0.05), b = 1 - clampv(o.blink || 0, 0, 0.92); fill(...INK); ellipse(ex - w * 0.16, ey, s * 0.075, s * 0.095 * b); ellipse(ex + w * 0.16, ey, s * 0.075, s * 0.095 * b);
  if (b > 0.5) { fill(255); ellipse(ex - w * 0.15, ey - s * 0.02, s * 0.024, s * 0.024); ellipse(ex + w * 0.17, ey - s * 0.02, s * 0.024, s * 0.024); }
  let m = clampv(o.open || 0, 0, 1); if (m > 0.05) { fill(...mixCol(KAKI, INK, 0.35)); ellipse(ex, ey + s * 0.13, s * (0.06 + 0.04 * m), s * 0.09 * m); } else { noFill(); stroke(...INK); strokeWeight(Math.max(1.2, s * 0.014)); line(ex - s * 0.022, ey + s * 0.125, ex + s * 0.022, ey + s * 0.125); }
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function hills(x, y, w, h, lit) {        // 庭のむこうの山と木（lit = 明るさ 0〜1）
  let k = (c) => mixCol([44, 52, 86], c, lit); gradBox(x, y, w, h, k([188, 214, 220]), k([246, 232, 200])); let c = drawingContext;
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css(k([[150, 178, 168], [126, 156, 112], [98, 128, 74]][q])); c.beginPath(); c.moveTo(x, y + h); for (let i = 0; i <= 40; i++) { let u = i / 40; c.lineTo(x + w * u, y + h * (0.52 + q * 0.15 - 0.1 * Math.sin(u * (5 + 3 * q) + q * 2.1) - 0.04 * Math.sin(u * 17 + q))); } c.lineTo(x + w, y + h); c.fill(); c.restore(); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKI : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
