// ============================================
// 09 似た質問 ─ ロボットの印象を、5 つの尺度 × 3 問で聞いた。答えの相関を、15 × 15 のキルトにならべると、色のそろった大きな布が見えてくる。
// 尺度は 5 つでも、答えを動かしているもの（因子）は 2 つかもしれない。似た尺度を足すと、同じものを 2 度数えてしまう。
// 因子の数は、固有値を「でたらめな答えの固有値」とくらべて数える（平行分析）。植えた答えは 2・3・5 のどれか。ことばも重なりの強さも、この教材で決めた模型。
// 1〜3 植えた因子の数　← → 似た尺度どうしの重なり　↑↓ 答えた人の数　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const SCALE09 = ['人らしさ', '生き物らしさ', '好ましさ', 'かしこさ', '安心感'];
const PLAN09 = [['植えた因子 2', [0, 0, 1, 1, 1]], ['植えた因子 3', [0, 0, 1, 2, 1]], ['植えた因子 5', [0, 1, 2, 3, 4]]];   // ★ 尺度ごとの、かくれた因子の番号
const LOAD09 = 0.8, Q09 = 15;             // ★ 1 問が尺度の中身を写す強さ、質問の数
let plan09 = 0, over09 = 0.9, n09 = 200, seed09 = 1, data09 = null, shown09 = 0, stat09 = null, clock09 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { plan09 = 0; over09 = 0.9; n09 = 200; seed09 = 1; clock09 = 0; ask09(); }
function ask09() { data09 = answers09(plan09, over09, n09, seed09); shown09 = 0; stat09 = read09(data09); }

// ---- 合成の答え：因子 → 尺度 → 質問
function answers09(plan, over, n, seed) { let keep = rngState; seedRng(9900 + seed * 13 + plan); let D = rangeN(n).map(() => { let F = rangeN(5).map(() => randn()), S = SCALE09.map((_, j) => Math.sqrt(over) * F[PLAN09[plan][1][j]] + Math.sqrt(1 - over) * randn()); return rangeN(Q09).map((q) => LOAD09 * S[Math.floor(q / 3)] + Math.sqrt(1 - LOAD09 * LOAD09) * randn()); }); rngState = keep; return D; }
function corrMat09(D) { let n = D.length, p = D[0].length, Z = rangeN(p).map((j) => { let c = D.map((r) => r[j]), m = meanOf(c), s = Math.sqrt(varOf(c)) || 1; return c.map((v) => (v - m) / s); }); return Z.map((a) => Z.map((b) => { let s = 0; for (let i = 0; i < n; i++) s += a[i] * b[i]; return s / n; })); }
function eig09(M0) {                      // 対称行列の固有値（ヤコビ法：回転で、対角の外を消していく）
  let n = M0.length, M = M0.map((r) => r.slice()); for (let sweep = 0; sweep < 30; sweep++) { let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { off += M[p][q] ** 2; if (Math.abs(M[p][q]) < 1e-14) continue; let th = (M[q][q] - M[p][p]) / (2 * M[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c; for (let k = 0; k < n; k++) { let a = M[k][p], b = M[k][q]; M[k][p] = c * a - s * b; M[k][q] = s * a + c * b; } for (let k = 0; k < n; k++) { let a = M[p][k], b = M[q][k]; M[p][k] = c * a - s * b; M[q][k] = s * a + c * b; } } if (off < 1e-20) break; }
  return M.map((r, i) => r[i]).sort((a, b) => b - a);
}
let noise09 = {};
function chance09(n) { if (!noise09[n]) { let keep = rngState; seedRng(31 + n); let E = rangeN(20).map(() => eig09(corrMat09(rangeN(n).map(() => rangeN(Q09).map(() => randn()))))); rngState = keep; noise09[n] = rangeN(Q09).map((i) => Math.max(...E.map((e) => e[i]))); } return noise09[n]; }   // でたらめな答え 20 組の、いちばん大きい固有値
function alpha09(D, j) { let c = [0, 1, 2].map((q) => D.map((r) => r[j * 3 + q])), t = D.map((r) => r[j * 3] + r[j * 3 + 1] + r[j * 3 + 2]); return 1.5 * (1 - sumOf(c.map(varOf)) / varOf(t)); }   // クロンバックの α = k/(k−1) × (1 − 問ごとの分散の和 ÷ 合計の分散)
function read09(D) { let R = corrMat09(D), E = eig09(R), C = chance09(D.length), k = 0; while (k < Q09 && E[k] > C[k]) k++; let sc = D.map((r) => SCALE09.map((_, j) => (r[j * 3] + r[j * 3 + 1] + r[j * 3 + 2]) / 3)); return { R, E, C, k, S: corrMat09(sc), al: SCALE09.map((_, j) => alpha09(D, j)) }; }

function draw() {
  let dt = frameSec(); clock09 += dt; shown09 += dt * 0.7; if (autoOn) { let c = Math.floor(clock09 / 9) % 4, S = [[0, 0.9], [1, 0.9], [2, 0.9], [0, 0.2]][c]; if (S[0] !== plan09 || S[1] !== over09) { plan09 = S[0]; over09 = S[1]; ask09(); } }
  townBg(); hudTitle('似た質問', '1〜3 植えた因子の数　← → 似た尺度どうしの重なり　↑↓ 答えた人の数　N 別の人たち　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.62, h = height - 124; quilt09(30, 84, lw, h); side09(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function tint09(r) { return r >= 0 ? mixCol([250, 240, 218], REN, r) : mixCol([250, 240, 218], SORA, -r); }
function quilt09(x, y, w, h) {
  sheet(x, y, w, h); drawChips(PLAN09.map((p) => p[0]), plan09, x + 14, y + 13); let sz = Math.min(h - 120, w * 0.62), cs = sz / Q09, qx = x + w - sz - 22, qy = y + 78, i0 = Math.floor(shown09) % n09, row = data09[i0], u = shown09 % 1; SCALE09.forEach((s, j) => say(s, qx + (j * 3 + 1.5) * cs, qy - 9, INK, 13, CENTER)); noStroke(); fill(...mixCol(KARA, INK, 0.1)); rect(qx - 5, qy - 5, sz + 10, sz + 10, 8);
  for (let i = 0; i < Q09; i++) for (let j = 0; j < Q09; j++) { let c = tint09(stat09.R[i][j]); noStroke(); fill(...c); rect(qx + j * cs, qy + i * cs, cs, cs); fill(...mixCol(c, [255, 255, 255], 0.22)); if ((Math.floor(i / 3) + Math.floor(j / 3)) % 2) quad(qx + (j + 0.5) * cs, qy + i * cs + 3, qx + (j + 1) * cs - 3, qy + (i + 0.5) * cs, qx + (j + 0.5) * cs, qy + (i + 1) * cs - 3, qx + j * cs + 3, qy + (i + 0.5) * cs); else ellipse(qx + (j + 0.5) * cs, qy + (i + 0.5) * cs, cs * 0.6, cs * 0.6); } for (let i = 1; i < 5; i++) { dashLine(qx + i * 3 * cs, qy, qx + i * 3 * cs, qy + sz, PANEL, 3, [7, 5]); dashLine(qx, qy + i * 3 * cs, qx + sz, qy + i * 3 * cs, PANEL, 3, [7, 5]); }
  let lx = x + 20, lw = qx - lx - 22; robotSide(lx + lw * 0.3, y + 210, 126, 1, 0.8); personSide(lx + lw * 0.76, y + 214, 118, FIVE[i0 % 5], -1, null); let y1 = y + 246; say('答えの紙　' + (i0 + 1) + ' 人目', lx, y1, INK, 14); SCALE09.forEach((s, j) => { let Y = y1 + 28 + j * 56; say(s, lx, Y, DIMC, 13); for (let q = 0; q < 3; q++) { let v = clampv(Math.round(3 + row[j * 3 + q] * 1.1), 1, 5); for (let k = 1; k <= 5; k++) { let X = lx + 10 + (k - 1) * (lw / 5), YY = Y + 9 + q * 11; noStroke(); fill(...LINEC); ellipse(X, YY, 7, 7); if (k === v && (j * 3 + q) / Q09 < u * 1.6) { fill(...REN); ellipse(X, YY, 10, 10); } } } });
  say('色がこい = 答えがそろって動く。大きな四角 = 1 つの因子', qx, qy + sz + 26, DIMC, 13);
}
function side09(x, y, w, h) {
  sheet(x, y, w, h, '固有値と、でたらめな答えの線'); let s = stat09, g = { x: x + 42, y: y + 58, w: w - 60, h: h * 0.27, x0: 0.4, x1: 8.6, y0: 0, y1: Math.max(4, s.E[0] * 1.1) }; plotAxes(g, '固有値の番号', '', [1, 2, 3, 4, 5, 6, 7, 8], [0, 2, 4, 6].filter((v) => v < g.y1)); let bw = g.w / 11; for (let i = 0; i < 8; i++) { noStroke(); fill(...(i < s.k ? REN : [206, 190, 164])); let Y = gY(g, s.E[i]); rect(gX(g, i + 1) - bw / 2, Y, bw, g.y + g.h - Y, 4, 4, 0, 0); } drawCurve(g, s.C.slice(0, 8), INK, 2.5, rangeN(8).map((i) => i + 1)); say('黒い線 = でたらめな答え（20 組の最大）', g.x + g.w, g.y + 18, INK, 12, RIGHT);
  let y1 = g.y + g.h + 62, want = PLAN09[plan09][0].slice(-1); say('数えた因子：' + s.k + '　植えた因子：' + want, x + 18, y1, s.k === +want ? OKC : REND, 17); let F = PLAN09[plan09][1], m = Math.max(...F) + 1; say('5 つを足した合計点の中身', x + 18, y1 + 32, INK, 14); let X = x + 18, tw = w - 36; for (let f = 0; f < m; f++) { let c = F.filter((v) => v === f).length, ww = (tw * c) / 5; noStroke(); fill(...FIVE[f]); rect(X, y1 + 42, ww - 3, 26, 5); sayFit('因子 ' + (f + 1) + ' × ' + c, X + ww / 2 - 1, y1 + 60, ww - 6, f === 4 ? INK : PANEL, 13, CENTER); X += ww; } say(m < 5 ? '同じものを、何度も数えている' : '5 つとも、ちがうもの', x + 18, y1 + 88, m < 5 ? REND : OKC, 13);
  let y2 = y1 + 120; say('尺度の中のそろい方 α', x + 18, y2, INK, 14); SCALE09.forEach((n, j) => { let Y = y2 + 24 + j * 22; say(n, x + 18, Y, INK, 13); hbar(x + 116, Y - 10, w - 176, 10, s.al[j], FIVE[F[j]]); say(fmtN(s.al[j]), x + w - 18, Y, INK, 13, RIGHT); }); say('α が高くても、となりの尺度とちがうとは言えない', x + 18, y2 + 142, DIMC, 12); say('重なり ' + fmtN(over09) + '　答えた人 ' + n09 + ' 人（合成）', x + 18, y + h - 16, INK, 13);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; plan09 = i; ask09(); } return false; }
function keyPressed() {
  if (commonKey('questionnaire-overlap', restart09)) return false;
  if (key >= '1' && key <= '3') plan09 = +key - 1; else if (key === RIGHT_ARROW) over09 = Math.min(1, Math.round(over09 * 10 + 1) / 10); else if (key === LEFT_ARROW) over09 = Math.max(0, Math.round(over09 * 10 - 1) / 10); else if (key === UP_ARROW) n09 = Math.min(400, n09 + 20); else if (key === DOWN_ARROW) n09 = Math.max(20, n09 - 20); else if (key === 'n' || key === 'N') seed09++; else return false;
  autoOn = false; ask09(); return false;
}

// やってみよう
// 1. 1 のとき、キルトに大きな四角はいくつ見える？
// 2. ← で重なりをへらすと、数えた因子は、いつ 5 になる？
// 3. ↓ で 20 人にすると、数え方はどれくらいあてになる？ N で何度もためそう
// 4. 「人らしさ」と「生き物らしさ」を別々に知りたいとき、質問の文をどう変える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let psd = true, one = true, tr = true, hit = [0, 0, 0], al = true; for (let p = 0; p < 3; p++) for (let s = 1; s <= 6; s++) { let D = answers09(p, 0.9, 200, 40 + s), r = read09(D); if (r.E[Q09 - 1] < -1e-9) psd = false; if (!near(sumOf(r.E), Q09, 1e-8)) tr = false; r.R.forEach((a, i) => { if (!near(a[i], 1, 1e-9)) one = false; a.forEach((v, j) => { if (!near(v, r.R[j][i], 1e-12) || Math.abs(v) > 1 + 1e-9) one = false; }); }); if (r.k === [2, 3, 5][p]) hit[p]++; let rb = LOAD09 * LOAD09, want = (3 * rb) / (1 + 2 * rb); if (r.al.some((v) => Math.abs(v - want) > 0.09)) al = false; }
  check('相関のキルトは対称で、対角は 1、どれも −1〜1', one); check('固有値は 0 以上（半正定値）', psd); check('固有値の合計は、質問の数 15', tr); check('植えた因子の数 2・3・5 が、どれもほとんど当たる', hit.every((c) => c >= 5)); check('α が、式 3r ÷ (1 + 2r) に近い', al); let E = eig09([[2, 1, 0], [1, 2, 1], [0, 1, 2]]); check('固有値の計算が、知られた答え（2、2 ± √2）に合う', near(E[0], 2 + Math.SQRT2, 1e-10) && near(E[1], 2, 1e-10) && near(E[2], 2 - Math.SQRT2, 1e-10)); let D = answers09(0, 0, 200, 3); check('重なりを 0 にすると、5 つに分かれる', read09(D).k === 5); let S = read09(answers09(0, 0.9, 400, 5)).S; check('似た尺度どうしは相関が高く、ちがう因子とは低い', S[0][1] > 0.6 && Math.abs(S[0][2]) < 0.25); reportSelfTest();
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
// ---- 統計の小さな道具（相関、ばらつき、正規分布、ハッシュ）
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
// ---- 点線と矢印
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
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? REND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
