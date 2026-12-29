// ============================================
// 12 評価者はそろっているか ─ 点数のばらつきを「ものの差」「人の差（全体に高め・低め）」「残り」の 3 つに分ける。
// 点数の表 = 全体の平均 + 行（もの）の差 + 列（人）の差 + 残り　→　平方和もぴったり分かれる
// 級内相関 ICC = 点数のばらつきのうち「ものの差」の割合。人の差をまちがいに数えるか（絶対の一致）、数えないか（相対の一致）で値が変わる
//   絶対の一致 = σ²もの ÷ (σ²もの + σ²人 + σ²残り)　　相対の一致 = σ²もの ÷ (σ²もの + σ²残り)
// ↑↓ 人の差　← → 残り　Z X 評価者の人数　N 別の評価者　R 最初から　S 画像を保存
// ============================================

const N12 = 8, SPREAD12 = 0.7;           // 模様の数、★ にぎやかさ → 点数の倍率（ものの差の大きさ）
let sr12 = 0.8, se12 = 0.6, k12 = 6, seed12 = 12, dat12 = null, an12 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { sr12 = 0.8; se12 = 0.6; k12 = 6; seed12 = 12; rebuild12(); }
function things12() { return centred(MONS.map((f) => SPREAD12 * livelyOf(f))); }
function table12(ob, k, sr, se) { let rt = []; for (let j = 0; j < k; j++) rt.push(sr * randn()); return ob.map((o) => rt.map((r) => 4 + o + r + se * randn())); }        // 連続の点数（丸めも範囲もない）
function twoWay(x) {                     // 2 元配置（くり返しなし）の分散分析と、ICC
  let n = x.length, k = x[0].length, gm = meanOf(x.map(meanOf)), row = x.map((r) => meanOf(r) - gm), col = x[0].map((_, j) => meanOf(x.map((r) => r[j])) - gm), rs = x.map((r, i) => r.map((v, j) => v - gm - row[i] - col[j]));
  let tot = 0; for (let r of x) for (let v of r) tot += (v - gm) ** 2; let sR = k * sumOf(row.map((v) => v * v)), sC = n * sumOf(col.map((v) => v * v)), sE = sumOf(rs.map((r) => sumOf(r.map((v) => v * v)))), mR = sR / (n - 1), mC = sC / (k - 1), mE = sE / ((n - 1) * (k - 1));
  let vO = (mR - mE) / k, vP = (mC - mE) / n; return { gm, row, col, rs, tot, ss: [sR, sC, sE], vc: [Math.max(0, vO), Math.max(0, vP), mE], raw: [vO, vP, mE], abs1: (mR - mE) / (mR + (k - 1) * mE + (k * (mC - mE)) / n), rel1: (mR - mE) / (mR + (k - 1) * mE), relk: (mR - mE) / mR };     // 分散の推定が負になったら 0 とみなす（表示用）
}
function rebuild12() { rngPush(seed12 * 121); dat12 = table12(things12(), k12, sr12, se12); rngPop(); an12 = twoWay(dat12); }

function draw() {
  paperBg();
  hudTitle('評価者はそろっているか：点数を「もの・人・残り」に分ける（級内相関 ICC）', '↑↓ 人の差 σ人（' + fmtN(sr12, 1) + '）　← → 残り σ残り（' + fmtN(se12, 1) + '）　Z X 評価者の人数（' + k12 + '）　N 別の評価者　R 最初から　S 画像を保存');
  let A = an12, gap = 46, x0 = 84, tw = (width - x0 - 36 - 3 * gap) / 4, ch = Math.min(42, (height - 460) / 8), cw = tw / k12, y0 = 162, ord = A.row.map((_, i) => i).sort((a, b) => things12()[a] - things12()[b]);
  let tabs = [['点数', (i, j) => dat12[i][j], 1], ['ものの差（行の平均）', (i) => A.row[i], 0], ['人の差（列の平均）', (i, j) => A.col[j], 0], ['残り', (i, j) => A.rs[i][j], 0]], cols = [INK, SHU, AIC, KIN];
  tabs.forEach(([nm, f, raw], t) => {
    let x = x0 + t * (tw + gap); note(nm, x, y0 - 30, cols[t], 15); if (t) note(t === 1 ? '= 平均 ' + fmtN(A.gm, 1) + ' +' : '+', x - (t === 1 ? 0 : 30), t === 1 ? y0 - 10 : y0 + 4 * ch + 8, INK, t === 1 ? 12 : 26);
    for (let j = 0; j < k12; j++) if (t !== 1) note((j + 1) + '', x + (j + 0.5) * cw, y0 - 8, DIMC, 11, CENTER);
    ord.forEach((i, r) => { if (t === 0) monAt(i, x - 26, y0 + (r + 0.5) * ch, ch * 0.92); for (let j = 0; j < k12; j++) { let v = f(i, j), u = raw ? v - 4 : v; stroke(...WASHI); strokeWeight(1); fill(...mixCol(PANEL, u > 0 ? SHU : AIC, clampv(Math.abs(u) / 2.6, 0, 1))); rect(x + j * cw, y0 + r * ch, cw, ch, 2); if (cw > 25) note(fmtN(v, 1), x + (j + 0.5) * cw, y0 + (r + 0.5) * ch + 4, Math.abs(u) > 1.3 ? PANEL : INK, 11, CENTER); } });
  });
  note('縦：8 つの模様（下ほどにぎやか）、横：評価者 1〜' + k12 + '。朱 = 高い、藍 = 低い', x0, y0 + 8 * ch + 24, DIMC, 13);
  // ---- 下：平方和と分散
  let by = y0 + 8 * ch + 66, bw = width * 0.5 - x0; note('平方和：全体 ' + fmtN(A.tot, 1) + ' = もの ' + fmtN(A.ss[0], 1) + ' + 人 ' + fmtN(A.ss[1], 1) + ' + 残り ' + fmtN(A.ss[2], 1), x0, by, INK, 14); let bx = x0; A.ss.forEach((q, i) => { let w = (bw * q) / A.tot; noStroke(); fill(...cols[i + 1]); rect(bx, by + 12, w, 30); bx += w; });
  let vb = by + 76, vt = [varOf(things12()) * 8 / 7, sr12 * sr12, se12 * se12], mxv = Math.max(...vt, ...A.vc) * 1.05; note('1 つの点数の分散の中身：推定（棒）と、仕込んだ値（黒い線）', x0, vb, INK, 14); ['もの', '人', '残り'].forEach((s, i) => { let y = vb + 14 + i * 27, L = bw - 110; note(s, x0, y + 14, cols[i + 1], 14); noStroke(); fill(...cols[i + 1], 170); rect(x0 + 44, y, (L * A.vc[i]) / mxv, 18); stroke(...INK); strokeWeight(3); let tx = x0 + 44 + (L * vt[i]) / mxv; line(tx, y - 3, tx, y + 21); note(fmtN(A.vc[i], 2), x0 + bw - 40, y + 14, INK, 13); });
  // ---- 右下：ICC
  let gx = width * 0.5 + 60, gw = width - gx - 40, rows = [['絶対の一致', A.abs1, '同じ点数がつくか（人の差も「ずれ」に数える）'], ['相対の一致', A.rel1, '同じ並び・同じ間隔になるか（人の差は数えない）'], [k12 + ' 人の平均点の相対の一致', A.relk, '平均すると残りが 1/' + k12 + ' になる。11 の α と同じ値']];
  rows.forEach(([s, v, ex], i) => { let y = by + i * 62; note(s, gx, y, INK, 15); hbar(gx, y + 9, gw - 70, 15, v, [SHU, MATSU, FUJI][i]); note(fmtN(v, 2), gx + gw - 58, y + 23, [SHU, MATSU, FUJI][i], 19); note(ex, gx, y + 41, DIMC, 12); });
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { sr12 = Math.min(2, Math.round(sr12 * 5 + 1) / 5); rebuild12(); }
  if (key === DOWN_ARROW) { sr12 = Math.max(0, Math.round(sr12 * 5 - 1) / 5); rebuild12(); }
  if (key === RIGHT_ARROW) { se12 = Math.min(2, Math.round(se12 * 5 + 1) / 5); rebuild12(); }
  if (key === LEFT_ARROW) { se12 = Math.max(0, Math.round(se12 * 5 - 1) / 5); rebuild12(); }
  if (key === 'x' || key === 'X') { k12 = Math.min(12, k12 + 1); rebuild12(); }
  if (key === 'z' || key === 'Z') { k12 = Math.max(2, k12 - 1); rebuild12(); }
  if (key === 'n' || key === 'N') { seed12++; rebuild12(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('agreement', 'png');
  return false;
}

// やってみよう
// 1. ↑ で人の差を大きくすると、絶対の一致と相対の一致は、それぞれどうなる？
// 2. 作品の合否を「5 点以上」で決めるなら、どちらの一致が大事？ 順位を決めるだけなら？
// 3. → で残りを大きくしてから X で人数を増やすと、平均点の一致はどう変わる？
// 4. Z で 2 人にして N を何度か押そう。「人の差」の推定は安定する？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(1212);
  let x = table12(things12(), 6, 0.8, 0.6), A = twoWay(x); check('平方和は、もの + 人 + 残り = 全体。表も 3 つの表と平均の和にもどる', near(sumOf(A.ss), A.tot, 1e-9) && A.ss.every((s) => s > 0) && x.every((r, i) => r.every((v, j) => near(v, A.gm + A.row[i] + A.col[j] + A.rs[i][j], 1e-9))));
  check('残りの表は、どの行もどの列も合計 0', A.rs.every((r) => near(sumOf(r), 0, 1e-9)) && A.col.every((_, j) => near(sumOf(A.rs.map((r) => r[j])), 0, 1e-9)));
  let ob = []; for (let i = 0; i < 300; i++) ob.push(1.0 * randn()); let B = twoWay(table12(ob, 400, 0.8, 0.6)), t = [1, 0.64, 0.36]; check('300 個 × 400 人：分散の推定は、仕込んだ 1.00・0.64・0.36 と ±20 %（' + B.raw.map((q) => fmtN(q, 2)).join('・') + '）', B.raw.every((q, i) => near(q / t[i], 1, 0.2)));
  check('ICC も仕込んだ比に近い：絶対 0.50、相対 0.74（±0.06）', near(B.abs1, 0.5, 0.06) && near(B.rel1, 1 / 1.36, 0.06));
  let y = x.map((r) => r.map((v, j) => v + [3, -2, 1, 0, 4, -1][j])), C = twoWay(y); check('人ごとに点を上げ下げしても相対の一致は変わらず、絶対の一致だけが下がる', near(C.rel1, A.rel1, 1e-9) && C.abs1 < A.abs1 - 0.1);
  let k = 6, sb = (k * A.rel1) / (1 + (k - 1) * A.rel1), cv = 0, all = 0, m = x[0].map((_, j) => meanOf(x.map((r) => r[j]))); for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { let q = sumOf(x.map((r) => (r[a] - m[a]) * (r[b] - m[b]))) / 7; all += q; if (a === b) cv += q; } check('6 人の平均点の相対の一致 = スピアマン–ブラウンの式 = 人を「質問」とみたクロンバックの α', near(A.relk, sb, 1e-9) && near(A.relk, (6 / 5) * (1 - cv / all), 1e-9));
  rngPop(); reportSelfTest();
}

// ==================================================
// ここから下は「感性をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（和紙と墨と朱：あたたかい紙の色の地に、墨の文字、朱と藍のしるし）
const WASHI = [244, 237, 222];           // 背景（和紙）
const INK = [44, 39, 41];                // 文字（墨）
const SHU = [200, 62, 38], AIC = [38, 74, 122], KIN = [176, 124, 32], MATSU = [62, 108, 80], FUJI = [116, 88, 146], OKC = [42, 104, 66], BADC = [190, 30, 50];
const DIMC = [112, 101, 92], PANEL = [252, 248, 239], LINEC = [208, 195, 172];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }   // 2 つの色のあいだ
let paperImg = null;
function paperBg() {                     // 和紙の地：うすい繊維を 1 回だけ描いて使いまわす
  if (!paperImg || paperImg.width !== width || paperImg.height !== height) {
    if (paperImg) paperImg.remove();
    paperImg = createGraphics(width, height); paperImg.pixelDensity(1); paperImg.background(...WASHI);
    let c = paperImg.drawingContext; rngPush(104);
    for (let i = 0; i < 380; i++) { let x = rnd() * width, y = rnd() * height, a = rnd() * 6.283, L = 10 + 26 * rnd(), b = a + (rnd() - 0.5) * 1.6; c.strokeStyle = rnd() < 0.5 ? 'rgba(255,253,246,0.75)' : 'rgba(176,156,122,0.16)'; c.lineWidth = 0.6 + rnd() * 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L * Math.cos(a), y + L * Math.sin(a), x + L * (Math.cos(a) + Math.cos(b)), y + L * (Math.sin(a) + Math.sin(b))); c.stroke(); }
    rngPop();
  }
  image(paperImg, 0, 0, width, height);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 18, 14, 26);
  textWrap(CHAR); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext; c.save(); c.fillStyle = c.strokeStyle; c.beginPath();
  c.moveTo(x2, y2); c.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); c.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  c.closePath(); c.fill(); c.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「合成の評価者」をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(a) { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { let r = rndInt(k + 1), t = a[k]; a[k] = a[r]; a[r] = t; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }   // 分散（n で割る）
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function rankAvg(a) {                  // 小さい順の順位 1〜n（同じ値は、順位の平均）
  let o = a.map((_, i) => i).sort((i, j) => a[i] - a[j] || i - j), r = new Array(a.length);
  for (let s = 0; s < o.length;) { let e = s; while (e + 1 < o.length && a[o[e + 1]] === a[o[s]]) e++; for (let k = s; k <= e; k++) r[o[k]] = (s + e) / 2 + 1; s = e + 1; }
  return r;
}
function spearman(a, b) { return corrOf(rankAvg(a), rankAvg(b)); }     // 順位の相関
function centred(a) { let m = meanOf(a); return a.map((v) => v - m); } // 平均を 0 にそろえる
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 8 つの模様：1 つの家族。特徴は「まるみ」「こまかさ」「あたたかさ」の 3 つだけ（どれも 0〜1）
const MONS = [[0.90, 0.05, 0.65], [0.10, 0.85, 0.25], [0.70, 0.40, 0.20], [0.20, 0.25, 0.85], [1.00, 0.90, 0.55], [0.35, 0.10, 0.10], [0.55, 0.95, 0.90], [0.00, 0.58, 0.45]];   // ★ A〜H の [まるみ, こまかさ, あたたかさ]
const MONN = 'ABCDEFGHIJKL';
function monPaint(c, f, x, y, s) {     // c = drawingContext。中心 (x, y)、直径 s に模様を描く
  let [ro, de, wa] = f, R = s / 2, col = [mixCol([38, 74, 122], [200, 62, 38], wa), mixCol([112, 166, 178], [230, 166, 62], wa), mixCol([54, 104, 96], [140, 44, 66], wa)], css = (v) => 'rgb(' + v.map((q) => Math.round(q)).join(',') + ')';
  c.save(); c.translate(x, y);
  c.fillStyle = css(mixCol([221, 232, 231], [250, 227, 202], wa)); c.beginPath(); c.arc(0, 0, R, 0, 2 * Math.PI); c.fill();
  c.strokeStyle = css(col[0]); c.lineWidth = Math.max(1, s * 0.012); c.beginPath(); c.arc(0, 0, R * 0.965, 0, 2 * Math.PI); c.stroke();
  let nr = 2 + Math.round(3 * de), base = 6 + Math.round(6 * de), p = 0.72 + 1.4 * ro, un = R * 0.93 / (nr + 0.45);   // 輪の数、花びらの数、花びらの角ばり（|x|^p + |y|^p = 1）
  for (let r = nr - 1; r >= 0; r--) {
    let rc = un * (r + 0.95), n = base + r * Math.max(2, Math.round(base / 2)), a = un * 0.56, b = Math.min((Math.PI * rc / n) * 0.96, un * 0.62);
    c.fillStyle = css(col[r % 3]); 
    for (let i = 0; i < n; i++) {
      c.save(); c.rotate((2 * Math.PI * (i + (r % 2) / 2)) / n); c.beginPath();
      for (let k = 0; k < 28; k++) { let t = (2 * Math.PI * k) / 28, u = Math.cos(t), v = Math.sin(t), px = Math.sign(u) * Math.pow(Math.abs(u), 2 / p), py = Math.sign(v) * Math.pow(Math.abs(v), 2 / p); if (k) c.lineTo(rc + a * px, b * py); else c.moveTo(rc + a * px, b * py); }
      c.closePath(); c.fill(); c.restore();
    }
  }
  c.fillStyle = css(col[1]); c.beginPath(); c.arc(0, 0, un * 0.3, 0, 2 * Math.PI); c.fill(); c.restore();
}
let monCache = {};
function monAt(k, x, y, s, lab) {      // k 番目の模様（または [まるみ, こまかさ, あたたかさ]）を中心 (x, y)、直径 s で。同じ模様は 1 回だけ描いて使いまわす
  let f = typeof k === 'number' ? MONS[k] : k, id = f.join(','), g = monCache[id];
  if (!g) { g = createGraphics(320, 320); g.pixelDensity(1); monPaint(g.drawingContext, f, 160, 160, 316); monCache[id] = g; }
  drawingContext.imageSmoothingQuality = 'high'; image(g, x - s / 2, y - s / 2, s, s);
  if (lab !== undefined) note(lab, x, y + s / 2 + 16, INK, 14, CENTER);
}
// ---- 特徴 → 印象の対応（この教材で決めた模型。人についての事実ではない）。x = 2·特徴 − 1 を −1〜1 として、印象 = 重みつきの和（0 がまん中）
const IMPR = [                           // [左のことば, 右のことば, まるみ・こまかさ・あたたかさの重み] ★
  ['かたい', 'やわらかい', [1.9, -0.2, 0.5]], ['つめたい', 'あたたかい', [0.3, 0, 1.9]], ['しずかな', 'にぎやかな', [0, 1.7, 0.8]], ['単純な', '複雑な', [-0.3, 2.0, 0]],
  ['地味な', '派手な', [-0.3, 0.8, 1.5]], ['おちつかない', 'おちつく', [1.0, -1.1, -0.6]], ['好ましくない', '好ましい', [0.8, 0.5, 0.2]]];
function imprOf(q, f) { let w = IMPR[q][2]; return w[0] * (2 * f[0] - 1) + w[1] * (2 * f[1] - 1) + w[2] * (2 * f[2] - 1); }
function livelyOf(f) { return imprOf(2, f); }        // 「にぎやかさ」の本当の値（仕込んだ値）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine() + '　合成の評価データ', width - 24, height - 12, selfTestResults.every((r) => r.ok) ? OKC : BADC, 13, RIGHT); }
