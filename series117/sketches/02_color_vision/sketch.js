// ============================================
// 02 色だけに頼らない ─ 町のバス路線図。目の中の 3 種類の細胞（錐体）のうち、1 種類がはたらかない場合の見え方を、おおよそ計算する。
// 光の強さを 3 つの細胞の反応 L・M・S に直し、欠けた 1 つを、残りの 2 つから作った数でおきかえる（灰色は灰色のまま）。
// 混ざってしまう色の組を見つけて、線の模様・駅の形・文字を足すと、どの見え方でも区別できる。見え方のちがいには、ほかにもいろいろある。
// 1〜4 見え方　N 色の組　B 混ざりにくい色をさがす　F 駅の形　L 線の模様　T 文字　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const SIGHT02 = ['そろっている', 'L がない', 'M がない', 'S がない'];
const COLS02 = [                         // ★ 5 本の路線の色の組
  [[214, 64, 48], [74, 146, 60], [176, 122, 28], [52, 104, 190], [140, 88, 176]], [[232, 120, 150], [120, 170, 200], [170, 160, 176], [110, 180, 130], [236, 170, 110]], [[196, 60, 60], [130, 104, 30], [48, 116, 80], [40, 90, 120], [116, 60, 110]]];
const POOL02 = [[20, 20, 24], [200, 40, 40], [230, 120, 40], [245, 196, 60], [120, 190, 60], [20, 130, 90], [70, 180, 200], [30, 90, 180], [110, 70, 170], [220, 110, 170], [150, 100, 60], [165, 165, 160]];   // 色をさがすときの候補
const LINE02 = ['朝市線', '森線', '丘線', '川線', '港線'], MARK02 = ['あ', 'も', 'お', 'か', 'み'], DASH02 = [[], [16, 8], [3, 8], [18, 6, 3, 6], [7, 6]];
const ROUTE02 = [[[0, 2], [2, 2], [4, 4], [7, 4], [9, 2]], [[1, 0], [1, 3], [3, 5], [3, 6]], [[0, 5], [5, 5], [7, 3], [7, 0]], [[3, 0], [5, 2], [5, 6]], [[2, 6], [6, 6], [9, 4], [9, 0]]];   // 通り道（ます目）
const LIMIT02 = 20;                      // ★ これより色の差 ΔE が小さい組は「混ざりやすい」とする（この教材の線引き）
let sight02 = 0, set02 = 0, cols02 = [], form02 = false, dash02 = false, text02 = false, clock02 = 0, best02 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { sight02 = 0; set02 = 0; cols02 = COLS02[0]; form02 = dash02 = text02 = false; clock02 = 0; }

// ---- 見え方の計算（おおよそ）。行列は、よく使われる 光の 3 原色 → L・M・S の近似
const LMS02 = [[17.8824, 43.5161, 4.11935], [3.45565, 27.1554, 3.86714], [0.0299566, 0.184309, 1.46709]];
function mulV02(m, v) { return m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]); }
function inv02(m) { let [a, b, c] = m, x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], r = [x(b, c), x(c, a), x(a, b)], d = a[0] * r[0][0] + a[1] * r[0][1] + a[2] * r[0][2]; return rangeN(3).map((i) => r.map((q) => q[i] / d)); }
function lack02(k) {                     // 細胞 k（0 L、1 M、2 S）がないときの、光の 3 原色の変えかた。白と、もう 1 色（青か赤）は変わらないように決める
  if (k < 0) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; let i = (k + 1) % 3, j = (k + 2) % 3, p = mulV02(LMS02, [1, 1, 1]), q = mulV02(LMS02, k === 2 ? [1, 0, 0] : [0, 0, 1]), d = p[i] * q[j] - p[j] * q[i], row = [0, 0, 0]; row[i] = (p[k] * q[j] - p[j] * q[k]) / d; row[j] = (p[i] * q[k] - p[k] * q[i]) / d;
  let D = rangeN(3).map((r) => (r === k ? row : rangeN(3).map((c) => (c === r ? 1 : 0)))), mm = (a, b) => a.map((r) => rangeN(3).map((c) => r[0] * b[0][c] + r[1] * b[1][c] + r[2] * b[2][c])); return mm(inv02(LMS02), mm(D, LMS02));
}
const SEE02 = [-1, 0, 1, 2].map(lack02);
function seen02(c, s) { return s === 0 ? c.slice() : mulV02(SEE02[s], c.map(linOf)).map(unlin); }   // sRGB の色 c が、見え方 s でどう見えるか（画面に出せない所は、はしに寄せる）
function gap02(a, b, s) { return dE(seen02(a, s), seen02(b, s)); }
function mixed02(cs, s) { let o = []; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (gap02(cs[i], cs[j], s) < LIMIT02) o.push([i, j]); return o; }
function sign02(i, on) { return [on[0] ? i % 6 : '-', on[1] ? DASH02[i].join() : '-', on[2] ? MARK02[i] : '-'].join('/'); }   // 路線 i の、色以外のしるし（on = [形, 模様, 文字]）
function unclear02(cs, s, on) { return mixed02(cs, s).filter(([i, j]) => sign02(i, on) === sign02(j, on)); }   // 色が近くて、ほかのしるしも同じ組だけが、区別しにくい
function worstGap02(cs) { let m = Infinity; for (let s = 0; s < 4; s++) for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) m = Math.min(m, gap02(cs[i], cs[j], s)); return m; }
function search02() {                    // 候補 12 色から 5 色を選ぶ 792 通りを全部調べて、4 つの見え方の中でいちばん近い組が、いちばん離れるものを選ぶ
  let n = POOL02.length, G = POOL02.map((a) => POOL02.map((b) => Math.min(...[0, 1, 2, 3].map((s) => gap02(a, b, s))))), best = -1, out = null, go = (from, pick, m) => { if (pick.length === 5) { if (m > best) { best = m; out = pick.slice(); } return; } for (let i = from; i < n; i++) { let q = m; for (let p of pick) q = Math.min(q, G[p][i]); if (q > best) go(i + 1, pick.concat(i), q); } }; go(0, [], Infinity); return { cols: out.map((i) => POOL02[i]), gap: best };
}

function draw() {
  if (autoOn) { clock02 += frameSec(); let t = clock02 % 32; sight02 = Math.floor(t / 2) % 4; let k = Math.floor(t / 8); form02 = k === 1 || k === 3; dash02 = k === 1; text02 = k === 1; cols02 = k === 3 ? best02.cols : COLS02[(Math.floor(clock02 / 32) + (k === 2 ? 1 : 0)) % 3]; }
  boardBg(); hudTitle('色だけに頼らない', '1〜4 見え方　N 色の組　B 混ざりにくい色をさがす　F 駅の形　L 線の模様　T 文字　A 自動　R はじめから　S 画像を保存'); drawChips(SIGHT02, sight02, 30, 84);
  let y = 126, h = height - 172, w = width * 0.6; drawMap02(30, y, w, h); drawPairs02(w + 50, y, width - w - 80, h);
  say('見え方の計算は、おおよその近似。画面にも、人にも、ちがいがある。だれかの見え方そのものではない', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function drawMap02(x, y, w, h) {
  sheet(x, y, w, h, '町のバス路線図　（見え方：' + (sight02 ? SIGHT02[sight02] + '場合' : '3 種類がそろっている場合') + '）'); let mx = x + 40, my = y + 70, sx = (w - 90) / 9, sy = (h - 170) / 6, C = cols02.map((c) => seen02(c, sight02)), P = (p) => [mx + p[0] * sx, my + p[1] * sy], c = drawingContext;
  noStroke(); fill(...seen02([222, 232, 214], sight02)); rect(mx + 5.5 * sx, my + 0.3 * sy, sx * 1.2, sy * 1.5, 12); fill(...seen02([208, 224, 236], sight02)); beginShape(); for (let i = 0; i <= 20; i++) vertex(mx - 26 + (i * (w - 30)) / 20, my + sy * (3.55 + 0.25 * Math.sin(i * 0.7))); for (let i = 20; i >= 0; i--) vertex(mx - 26 + (i * (w - 30)) / 20, my + sy * (3.95 + 0.25 * Math.sin(i * 0.7))); endShape(CLOSE);
  ROUTE02.forEach((r, i) => { c.save(); c.lineWidth = 9; c.lineJoin = 'round'; c.lineCap = dash02 && i === 2 ? 'round' : 'butt'; c.strokeStyle = css(C[i]); c.setLineDash(dash02 ? DASH02[i] : []); c.beginPath(); r.forEach((p, k) => { let q = P(p); if (k) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.stroke(); c.restore(); });
  ROUTE02.forEach((r, i) => { r.forEach((p, k) => { let q = P(p); markShape(form02 ? i : 0, q[0], q[1], 11, C[i], KAMI); }); let u = P(r[0]), n = P(r[r.length - 1]); if (text02) [u, n].forEach((q) => { fill(...INK); ellipse(q[0] + 17, q[1] - 17, 24, 24); say(MARK02[i], q[0] + 17, q[1] - 12, KAMI, 14, CENTER, true); }); });
  let ly = y + h - 44, lw = (w - 40) / 5; LINE02.forEach((s, i) => { let lx = x + 24 + i * lw; c.save(); c.lineWidth = 9; c.strokeStyle = css(C[i]); c.setLineDash(dash02 ? DASH02[i] : []); c.lineCap = dash02 && i === 2 ? 'round' : 'butt'; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + 44, ly); c.stroke(); c.restore(); markShape(form02 ? i : 0, lx + 22, ly, 9, C[i], KAMI); say((text02 ? MARK02[i] + '　' : '') + s, lx + 52, ly + 5, INK, 13); });
}
function drawPairs02(x, y, w, h) {       // 10 組 × 4 つの見え方：混ざる組にしるし
  let extra = form02 || dash02 || text02; sheet(x, y, w, h, '10 組の色の差（● = 混ざりやすい）', MORI); let x0 = x + 118, cw = (w - 134) / 4, rh = Math.min(28, (h - 270) / 10), yy = y + 74; SIGHT02.forEach((s, k) => { if (k === sight02) { noStroke(); fill(...HIMA, 120); rect(x0 + k * cw, y + 40, cw, 44 + 10 * rh, 5); } say(s, x0 + (k + 0.5) * cw, y + 58, INK, 12, CENTER); }); let q = 0;
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) { let cy = yy + q * rh + rh / 2; [i, j].forEach((k, n) => markShape(k, x + 28 + n * 26, cy, 9, cols02[k])); say(MARK02[i] + '・' + MARK02[j], x + 74, cy + 5, INK, 13); for (let s = 0; s < 4; s++) { let g = gap02(cols02[i], cols02[j], s), bad = g < LIMIT02, cx = x0 + (s + 0.5) * cw; if (bad) markShape(0, cx - 20, cy, 6, extra ? MORI : AKA); say(fmtN(g, 0), cx + 14, cy + 5, bad ? (extra ? MORI : AKA) : DIMC, 13, RIGHT, bad); } q++; }
  let by = yy + 10 * rh + 34, n = [0, 1, 2, 3].map((s) => unclear02(cols02, s, [form02, dash02, text02]).length), tot = sumOf(n); say(extra ? '色が混ざっても、形・模様・文字で区別できる' : tot ? '色だけでは、区別しにくい組がある' : '色だけでも、どの組もはなれている', x + 16, by, extra || !tot ? OKC : BADC, 15, LEFT, true); say('区別しにくい組：' + n.join('・') + '（見え方 1〜4）', x + 16, by + 24, INK, 13);
  [['F 駅の形', form02], ['L 線の模様', dash02], ['T 文字', text02]].forEach(([s, on], i) => { let bx = x + 16 + i * ((w - 32) / 3); noStroke(); fill(...(on ? MORI : [236, 230, 220])); rect(bx, by + 38, (w - 32) / 3 - 6, 30, 6); say((on ? '✓ ' : '') + s, bx + (w - 32) / 6 - 3, by + 58, on ? KAMI : INK, 13, CENTER); }); extraBox02 = [x + 16, by + 38, w - 32, 30];
  sayBox('B：12 色から 5 色を選ぶ 792 通りで、いちばん近い組の差は最大でも ΔE ' + fmtN(best02.gap, 0) + '。色が増えるほど近くなるので、色以外のしるしも足す。', x + 16, by + 92, w - 32, DIMC, 13);
}
let extraBox02 = [0, 0, 1, 1];
function flip02(i) { if (i === 0) form02 = !form02; else if (i === 1) dash02 = !dash02; else text02 = !text02; autoOn = false; }
function mousePressed() { let c = chipHit(); if (c >= 0) { sight02 = c; autoOn = false; } else if (inBox(mouseX, mouseY, extraBox02)) flip02(Math.floor(((mouseX - extraBox02[0]) / extraBox02[2]) * 3)); return false; }
function keyPressed() {
  if (commonKey('color-vision', restart02)) return false; let k = key.toLowerCase(), f = 'flt'.indexOf(k); if (key >= '1' && key <= '4') sight02 = +key - 1; else if (k === 'n') { set02 = (set02 + 1) % 3; cols02 = COLS02[set02]; } else if (k === 'b') cols02 = best02.cols; else if (key.length === 1 && f >= 0) flip02(f); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 色の組 1 で、「L がない」場合に混ざるのはどの 2 本？
// 2. 形・模様・文字のうち、1 つだけ足すならどれ？ 遠くから見る駅の図なら？
// 3. B の色でも、10 本の路線にしたらどうなる？
// 4. ★ COLS02 に、好きな 5 色を入れて、混ざる組を数えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; best02 = search02(); let gr = [0, 40, 120, 200, 255].map((v) => [v, v, v]), S = [1, 2, 3];
  check('灰色は、どの見え方でも同じ灰色', S.every((s) => gr.every((g) => seen02(g, s).every((v) => near(v, g[0], 0.05))))); check('2 回かけても同じ（1 つの面へ寄せる計算）', S.every((s) => rangeN(3).every((i) => { let r = mulV02(SEE02[s], SEE02[s].map((q) => q[i])); return r.every((v, k) => near(v, SEE02[s][k][i], 1e-9)); })));
  check('はたらく 2 種類の細胞の反応は変わらない', S.every((s) => [[0.3, 0.5, 0.2], [0.7, 0.1, 0.4]].every((c) => { let a = mulV02(LMS02, c), b = mulV02(LMS02, mulV02(SEE02[s], c)); return rangeN(3).every((k) => k === s - 1 || near(a[k], b[k], 1e-9)); })));
  let hid = S.every((s) => { let e = [0, 0, 0]; e[s - 1] = 1; let d = mulV02(inv02(LMS02), e), m = Math.max(...d.map(Math.abs)), a = d.map((v) => 0.5 + (0.25 * v) / m), b = d.map((v) => 0.5 - (0.25 * v) / m), ca = a.map(unlin), cb = b.map(unlin); return gap02(ca, cb, s) < 0.5 && gap02(ca, cb, 0) > LIMIT02; }); check('1 種類の細胞だけがちがう 2 色は、その細胞がないと同じ色になる', hid);
  check('色の組 1 には、3 種類がそろえば区別できるのに混ざる組がある', mixed02(COLS02[0], 0).length === 0 && (mixed02(COLS02[0], 1).length > 0 || mixed02(COLS02[0], 2).length > 0)); check('形・模様・文字のどれか 1 つを足すだけで、区別しにくい組は 0（何も足さないと残る）', COLS02.every((c) => rangeN(4).every((s) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].every((on) => unclear02(c, s, on).length === 0) && unclear02(c, s, [0, 0, 0]).length === mixed02(c, s).length)) && unclear02(COLS02[0], 1, [0, 0, 0]).length + unclear02(COLS02[0], 2, [0, 0, 0]).length > 0);
  seedRng(2); let top = true; for (let i = 0; i < 40; i++) { let p = rangeN(12); for (let k = 0; k < 5; k++) { let j = k + rndInt(12 - k); [p[k], p[j]] = [p[j], p[k]]; } if (worstGap02(p.slice(0, 5).map((q) => POOL02[q])) > best02.gap + 1e-9) top = false; } check('さがした 5 色は、くじで選んだどの 5 色よりも、近い組がはなれている', top && near(worstGap02(best02.cols), best02.gap, 1e-9) && best02.gap > LIMIT02); reportSelfTest();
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
let boardTile = null;
function boardBg() {                     // 掲示板の地：うすい丸・三角・四角の模様
  background(...BOARD); let c = drawingContext;
  if (!boardTile) { let t = document.createElement('canvas'); t.width = 120; t.height = 80; let g = t.getContext('2d'); g.fillStyle = 'rgba(120,100,76,0.10)'; g.beginPath(); g.arc(20, 20, 5, 0, 7); g.fill(); g.fillRect(56, 56, 9, 9); g.beginPath(); g.moveTo(100, 14); g.lineTo(106, 25); g.lineTo(94, 25); g.fill(); g.beginPath(); g.moveTo(20, 54); g.lineTo(26, 60); g.lineTo(20, 66); g.lineTo(14, 60); g.fill(); boardTile = t; }
  c.save(); c.fillStyle = c.createPattern(boardTile, 'repeat'); c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...CORAL); rect(0, 18, 12, 28); textWrap(CHAR); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 30, 41); textStyle(NORMAL);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl, pin) {   // 1 枚の張り紙（ttl = 見出し、pin = 画びょうの色）
  noStroke(); fill(60, 46, 30, 46); rect(x + 3, y + 5, w, h, 6); fill(...KAMI); rect(x, y, w, h, 6);
  fill(60, 46, 30, 60); ellipse(x + w - 16, y + 17, 12, 12); fill(...(pin || CORAL)); ellipse(x + w - 18, y + 14, 12, 12); fill(255, 255, 255, 150); ellipse(x + w - 20, y + 12, 4, 4);
  if (ttl) say(ttl, x + 16, y + 26, INK, 15, LEFT, true);
}
function say(s, x, y, col, sz, al, bold) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); if (bold) textStyle(BOLD); text(s, x, y); textAlign(LEFT, BASELINE); if (bold) textStyle(NORMAL); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...MORI); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MORI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CORAL : MORI)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 形と模様（色だけに頼らないしるし）
function markShape(k, x, y, r, col, edge) {   // k = 0 丸　1 四角　2 三角　3 ひし形　4 星　5 十字
  if (edge) { stroke(...edge); strokeWeight(Math.max(1, r * 0.16)); } else noStroke(); fill(...col); k = k % 6;
  if (k === 0) ellipse(x, y, 2 * r, 2 * r); else if (k === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.15);
  else { let p = k === 2 ? [[0, -1.1], [1.06, 0.8], [-1.06, 0.8]] : k === 3 ? [[0, -1.2], [1.05, 0], [0, 1.2], [-1.05, 0]] : k === 4 ? rangeN(10).map((i) => { let q = i % 2 ? 0.52 : 1.2, a = (i * Math.PI) / 5; return [q * Math.sin(a), -q * Math.cos(a)]; }) : [[-0.36, -1], [0.36, -1], [0.36, -0.36], [1, -0.36], [1, 0.36], [0.36, 0.36], [0.36, 1], [-0.36, 1], [-0.36, 0.36], [-1, 0.36], [-1, -0.36], [-0.36, -0.36]]; beginShape(); for (let q of p) vertex(x + q[0] * r, y + q[1] * r); endShape(CLOSE); }
  noStroke();
}
function patBox(k, x, y, w, h, col, ground) {   // 模様つきの四角。k = 0 無地　1 ななめ線　2 点　3 横線　4 格子　5 逆のななめ線
  if (w <= 0 || h <= 0) return; let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(ground || mixCol(col, KAMI, 0.62)); c.fillRect(x, y, w, h); c.strokeStyle = css(col); c.fillStyle = css(col); c.lineWidth = 3; k = k % 6; if (k === 0) c.fillRect(x, y, w, h);
  c.beginPath(); if (k === 1 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); } if (k === 5 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); } if (k === 3) for (let j = 4; j < h; j += 8) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke();
  if (k === 2) for (let j = 5, r = 0; j < h + 4; j += 8, r++) for (let i = r % 2 ? 9 : 4; i < w + 4; i += 10) { c.beginPath(); c.arc(x + i, y + j, 2.4, 0, 7); c.fill(); } c.restore();
}
// ---- 色の計算（sRGB は 0〜255）
function linOf(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }   // 画面の数 → 光の強さ
function unlin(v) { v = clampv(v, 0, 1); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }   // その逆
function lumOf(c) { return 0.2126 * linOf(c[0]) + 0.7152 * linOf(c[1]) + 0.0722 * linOf(c[2]); }        // 相対輝度 0〜1
function ratioOf(a, b) { let p = lumOf(a), q = lumOf(b); return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05); }   // コントラスト比 1〜21
function labOf(c) { let r = linOf(c[0]), g = linOf(c[1]), b = linOf(c[2]), f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (t * 24389 / 27 + 16) / 116), X = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.9504700), Y = f(0.2126729 * r + 0.7151522 * g + 0.0721750 * b), Z = f((0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.0888300); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; }   // CIELAB（D65）
function dE(a, b) { let p = labOf(a), q = labOf(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }   // 色の差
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
