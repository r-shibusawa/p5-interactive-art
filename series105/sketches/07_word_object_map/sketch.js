// ============================================
// 07 ことばとものを同じ地図に ─ 「このカップに、このことばは当てはまる？」の 0/1 の表から、カップとことばの両方に点数を付ける（数量化 III 類 = 0/1 の表の対応分析）。
// くり返しで求める：カップの点数 = 当てはまったことばの点数の平均 → ことばの点数 = 当てはまったカップの点数の平均 → 重みつきの平均を引いて大きさをそろえる → …
// 点数の順に表を並べ替えると、1 が対角線の近くに集まる。全員が同じ点数になる「自明な軸」（固有値 1）は、何も区別しないので除く。
// スペース くり返しを最初から　1 / 2 軸 1・軸 2 で並べる　クリック 升目の 0/1 を変える　Z 消した表をもとに戻す　T 自明な軸を除かない　A 自動　R 最初から　S 画像を保存
// ============================================

const USE7 = [[0, 1], [1, 1], [3, 1], [0, -1], [2, -1], [5, 1], [6, 1], [7, 1], [5, -1], [7, -1]];   // 使うことば [番号, +1 左の語・−1 反対の語]。両側の語を入れると、軸の両はしが表に出る
const WPS = 2.2;                           // ★ 1 秒に進めるくり返しの回数
let tab7 = null, ca7 = null, sco = null, axis7 = 0, keepT = false, it7 = 0, acc7 = 0, clock7 = 0, posR = null, posC = null, autoOn = true, msg7 = '', lay7 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart7(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart7() { tab7 = plantTable(); axis7 = 0; keepT = false; autoOn = true; msg7 = ''; posR = shuffleOf(12, 71); posC = shuffleOf(10, 72); fresh7(); }
function shuffleOf(n, s) { rngPush(s); let a = shuffled(n), p = new Array(n); rngPop(); a.forEach((v, i) => (p[v] = i)); return p; }
function wd7(j) { return (USE7[j][1] > 0 ? WORDS : ANTIS)[USE7[j][0]]; }
function col7(j) { return j < 3 ? PLUM : j < 5 ? SLATE : j < 8 ? OCHRE : MOSS; }
function plantTable() {                    // 合成の 0/1：30 人のうち、過半数の人が「当てはまる」と答えたら 1
  let x = makePanel(107, 30), N = []; for (let o = 0; o < 12; o++) { N.push([]); for (let w = 0; w < 10; w++) { let c = 0; for (let r = 0; r < 30; r++) if (x[r][o][USE7[w][0]] * USE7[w][1] > 0.05) c++; N[o].push(c > 15 ? 1 : 0); } } return N;
}
function marg(N) { let r = N.map(sumOf), c = N[0].map((v, j) => sumOf(N.map((q) => q[j]))); return { r, c, n: sumOf(r) }; }
function corrAnalysis(N) {                 // 対応分析：標準化した残差の表の特異値分解。vals = 固有値（自明な 1 は除いてある）、行の点数 F・列の点数 G（どちらも主座標）
  let m = marg(N), S = N.map((q, i) => q.map((v, j) => (v / m.n - (m.r[i] * m.c[j]) / m.n / m.n) / Math.sqrt((m.r[i] * m.c[j]) / m.n / m.n))), K = S[0].map((v, a) => S[0].map((w, b) => S.reduce((s, q) => s + q[a] * q[b], 0))), e = eigSym(K), F = N.map(() => []), G = N[0].map(() => []);
  for (let k = 0; k < 2; k++) { let s = Math.sqrt(Math.max(1e-12, e.vals[k])); for (let j = 0; j < G.length; j++) G[j].push((e.vecs[k][j] * s) / Math.sqrt(m.c[j] / m.n)); for (let i = 0; i < F.length; i++) { let q = 0; for (let j = 0; j < G.length; j++) q += S[i][j] * e.vecs[k][j]; F[i].push(q / Math.sqrt(m.r[i] / m.n)); } }
  return { vals: e.vals, F, G, m, inertia: S.reduce((s, q) => s + q.reduce((t, v) => t + v * v, 0), 0) };
}
function averaging(N, m, g, keep, G0) {    // 相互平均法の 1 回。keep = true なら自明な軸を除かない。G0 があれば、その軸の成分も除く（2 本目の軸を求めるとき）
  let f = N.map((q, i) => q.reduce((s, v, j) => s + v * g[j], 0) / m.r[i]), h = g.map((v, j) => N.reduce((s, q, i) => s + q[j] * f[i], 0) / m.c[j]), wm = (a, b) => a.reduce((s, v, j) => s + (v * b[j] * m.c[j]) / m.n, 0), one = h.map(() => 1);
  if (!keep) { let a = wm(h, one); h = h.map((v) => v - a); } if (G0) { let a = wm(h, G0) / wm(G0, G0); h = h.map((v, j) => v - a * G0[j]); }
  let s = Math.sqrt(wm(h, h)) || 1; return { f, g: h.map((v) => v / s), lam: s };   // lam：大きさがどれだけ縮んだか = 固有値に近づく
}
function fresh7() { ca7 = corrAnalysis(tab7); rngPush(740 + axis7); sco = { g: tab7[0].map(() => randn() + (keepT ? 1.5 : 0)), f: tab7.map(() => 0), lam: 0 }; rngPop(); it7 = 0; acc7 = 0; clock7 = 0; }
function rankPos(a) { let o = a.map((v, i) => i).sort((p, q) => a[p] - a[q] || p - q), r = []; o.forEach((v, k) => (r[v] = k)); return r; }

function draw() {
  hudTitle('ことばとものを、同じ地図にのせる（数量化 III 類・対応分析）', 'スペース 最初からくり返す　1 / 2 並べる軸（' + (axis7 + 1) + '）　クリック 0/1 を変える　Z もとの表　T 自明な軸を除かない ' + (keepT ? '入' : '切') + '　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  acc7 += secStep() * WPS; clock7 += secStep(); while (acc7 >= 1) { acc7 -= 1; if (it7 < 40) { sco = averaging(tab7, ca7.m, sco.g, keepT, axis7 && !keepT ? ca7.G.map((p) => p[0]) : null); it7++; } }
  if (autoOn && clock7 > 13) { axis7 = 1 - axis7; fresh7(); posR = shuffleOf(12, 71 + frameCount); posC = shuffleOf(10, 72 + frameCount); }
  let k = 1 - Math.exp(-secStep() * 4), rr = rankPos(sco.f), rc = rankPos(sco.g); if (it7 > 0) { rr.forEach((v, i) => (posR[i] += (v - posR[i]) * k)); rc.forEach((v, i) => (posC[i] += (v - posC[i]) * k)); }
  let c = Math.min(38, (height - 330) / 12), x = 130, y = 200; drawTab7(x, y, c); drawMap7(x + 10 * c + 150, 130, width - x - 10 * c - 190, height - 210); footNote('合成の 0/1 データ。軸の番号と向き（左右・上下）は決まりごとで、裏返しても同じ地図'); drawSelfTest();
}
function drawTab7(x, y, c) {
  sheetBox(x - 1, y - 1, 10 * c + 2, 12 * c + 2); for (let i = 0; i < 12; i++) { let py = y + (posR[i] + 0.5) * c; drawCup(i, x - 26, py, c * 0.86); for (let j = 0; j < 10; j++) { let px = x + (posC[j] + 0.5) * c; if (tab7[i][j]) { noStroke(); fill(...col7(j)); ellipse(px, py, c * 0.62, c * 0.62); } else { noStroke(); fill(...RULE, 130); ellipse(px, py, 5, 5); } } note(fmtN(sco.f[i], 2), x + 10 * c + 12, py + 4, DIMC, 12); }
  for (let j = 0; j < 10; j++) { push(); translate(x + (posC[j] + 0.62) * c, y - 8); rotate(-0.9); note(wd7(j), 0, 0, INK, 13); pop(); } note('点数', x + 10 * c + 12, y - 8, DIMC, 12);
  let b = y + 12 * c, lam = ca7.vals[axis7]; note('くり返し ' + it7 + ' 回目　縮み方 ' + fmtN(sco.lam, 3) + '（固有値 ' + (keepT ? '1 = 自明な軸' : fmtN(lam, 3)) + '）', x - 60, b + 30, INK, 15);
  let sp = Math.max(...sco.g) - Math.min(...sco.g); para(msg7 || (keepT ? (sp < 0.05 && it7 > 5 ? '全部のことばが同じ点数になった。当てはまりの平均をとりつづけると、区別が消えてしまう' : '平均を引かないと、点数がだんだんそろっていく…') : '似た使われ方のことばは、となりに並ぶ。色は植えた 4 つのなかま（地図と同じ色）'), x - 60, b + 56, 10 * c + 120, DIMC, 13);
}
function drawMap7(x, y, w, h) {
  let all = ca7.F.concat(ca7.G), mx = Math.max(...all.map((p) => Math.abs(p[0]))) * 1.2, my = Math.max(...all.map((p) => Math.abs(p[1]))) * 1.2, U = Math.min(w / 2 / mx, h / 2 / my), at = ([a, b]) => [x + w / 2 + a * U, y + h / 2 - b * U], tot = sumOf(ca7.vals); note('カップとことばの地図', x, y - 12, INK, 16); sheetBox(x, y, w, h);
  stroke(...RULE); strokeWeight(axis7 === 0 ? 3 : 1); line(x + 8, y + h / 2, x + w - 8, y + h / 2); strokeWeight(axis7 === 1 ? 3 : 1); line(x + w / 2, y + 8, x + w / 2, y + h - 8);
  let hv = -1, hd = 28; ca7.F.forEach((p, i) => { let q = at(p), d = Math.hypot(mouseX - q[0], mouseY - q[1]); if (d < hd) { hd = d; hv = i; } }); if (hv < 0) hv = Math.floor(clock7 / 2) % 12;
  let q0 = at(ca7.F[hv]); ca7.G.forEach((p, j) => { if (tab7[hv][j]) { let q = at(p); stroke(...PLUM, 120); strokeWeight(1.6); line(q0[0], q0[1], q[0], q[1]); } });
  ca7.F.forEach((p, i) => { let q = at(p); drawCup(i, q[0], q[1], i === hv ? 58 : 44); }); let its = ca7.G.map((p, j) => { let q = at(p); return { s: wd7(j), x: q[0], y: q[1], sz: 15, col: col7(j) }; }); its.forEach((t) => { stroke(...SHEET); strokeWeight(1.5); fill(...t.col); rect(t.x - 6, t.y - 6, 12, 12, 2); });
  let cups = ca7.F.map((p) => { let q = at(p); return [q[0] - 27, q[1] - 23, 56, 48]; }), dots = its.map((t) => [t.x - 7, t.y - 7, 14, 14]), n1 = '軸 1：全体の ' + fmtN((100 * ca7.vals[0]) / tot, 0) + ' %', n2 = '軸 2：' + fmtN((100 * ca7.vals[1]) / tot, 0) + ' %', cap = '線 = ' + cupName(hv) + ' に当てはまることば'; textSize(13); let w1 = textWidth(n1), w2 = textWidth(n2);
  let r1 = bestRect([w - 12 - w1, 12, w / 2 + 10, w / 2 - 10 - w1].flatMap((q) => [6, -21].map((d) => [x + q, y + h / 2 + d, w1, 15])), cups.concat(dots)), r2 = bestRect([10, h - 25].flatMap((q) => [10, -10 - w2].map((d) => [x + w / 2 + d, y + q, w2, 15])), cups.concat(dots, [[x, y + h - 30, 250, 30]]));
  lay7 = { cups, dots, axes: [r1, r2], put: placeLabels(its, cups.concat(dots, [r1, r2, [x, y + h - 30, 250, 30]]), (r) => Math.max(0, x + 5 - r[0], r[0] + r[2] - x - w + 5, y + 5 - r[1], r[1] + r[3] - y - h + 5)) }; drawLabels(its, lay7.put, SHEET);
  note(n1, r1[0], r1[1] + 12, DIMC, 13); note(n2, r2[0], r2[1] + 12, DIMC, 13); note(cap, x + 12, y + h - 14, PLUM, 14);
}
function mousePressed() {
  let c = Math.min(38, (height - 330) / 12), x = 130, y = 200; if (!inBox(x, y, 10 * c, 12 * c)) return; let a = (mouseY - y) / c - 0.5, b = (mouseX - x) / c - 0.5, i = posR.findIndex((p) => Math.abs(p - a) <= 0.5), j = posC.findIndex((p) => Math.abs(p - b) <= 0.5); if (i < 0 || j < 0) return;
  tab7[i][j] = 1 - tab7[i][j]; let m = marg(tab7); if (m.r.some((v) => v === 0) || m.c.some((v) => v === 0)) { tab7[i][j] = 1 - tab7[i][j]; msg7 = '1 つも当てはまらない行や列は作れない（平均がとれないため）'; return; } msg7 = ''; autoOn = false; ca7 = corrAnalysis(tab7); it7 = 0;
}
function keyPressed() {
  if (key === ' ') { fresh7(); posR = shuffleOf(12, 90 + frameCount); posC = shuffleOf(10, 91 + frameCount); }
  if (key === '1' || key === '2') { axis7 = +key - 1; autoOn = false; fresh7(); }
  if (key === 'z' || key === 'Z') { tab7 = plantTable(); msg7 = ''; fresh7(); }
  if (key === 't' || key === 'T') { keepT = !keepT; autoOn = false; fresh7(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock7 = 0; }
  if (key === 'r' || key === 'R') restart7();
  if (key === 's' || key === 'S') saveCanvas('word_object_map', 'png');
  return false;
}

// やってみよう
// 1. スペースを押して、ばらばらの表が対角線のもようになるまでを見よう。何回くらいで落ち着く？
// 2. T で自明な軸を残すと、点数はどうなる？ どうして役に立たない？
// 3. 表の丸をクリックして、1 つのカップにすべてのことばを当てはめよう。地図のどこへ動く？（何にでも当てはまるものは、まん中へ）
// 4. ★ plantTable の 15（過半数）を 10 にすると、1 がふえる。地図の広がりはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let N = plantTable(), c = corrAnalysis(N), m = c.m, chi = 0; N.forEach((q, i) => q.forEach((v, j) => { let e = (m.r[i] * m.c[j]) / m.n; chi += (v - e) ** 2 / e; }));
  check('全体のちらばり（固有値の合計）= χ² ÷ n（' + fmtN(c.inertia, 3) + '）', near(c.inertia, chi / m.n, 1e-10) && near(sumOf(c.vals), c.inertia, 1e-9) && c.inertia > 0.1);
  let ok = true; for (let k = 0; k < 2; k++) { let s = Math.sqrt(c.vals[k]); N.forEach((q, i) => { let a = q.reduce((t, v, j) => t + v * c.G[j][k], 0) / m.r[i]; if (!near(a, s * c.F[i][k], 1e-9)) ok = false; }); c.G.forEach((g, j) => { let a = N.reduce((t, q, i) => t + q[j] * c.F[i][k], 0) / m.c[j]; if (!near(a, s * g[k], 1e-9)) ok = false; }); } check('たがいに平均の関係：カップの点数 × √固有値 = 当てはまることばの点数の平均（逆も）', ok);
  check('点数の重みつき平均は 0（自明な軸は入っていない）、固有値はどれも 0〜1', [0, 1].every((k) => near(c.F.reduce((t, p, i) => t + p[k] * m.r[i], 0), 0, 1e-9) && near(c.G.reduce((t, p, j) => t + p[k] * m.c[j], 0), 0, 1e-9)) && c.vals.every((v) => v > -1e-9 && v < 1));
  rngPush(9); let g = c.G.map(() => randn()), t = g.map((v) => v + 1), a = null, b = null; rngPop(); for (let i = 0; i < 200; i++) { a = averaging(N, m, g, false, null); g = a.g; b = averaging(N, m, t, true, null); t = b.g; }
  check('相互平均法のくり返しは、軸 1 と同じ点数に着く（相関 ±1、縮み方 = 固有値 ' + fmtN(c.vals[0], 3) + '）', near(Math.abs(corrOf(g, c.G.map((p) => p[0]))), 1, 1e-6) && near(a.lam, c.vals[0], 1e-6));
  check('平均を引かないと、全部同じ点数（自明な軸、固有値 1）に着く', Math.max(...t) - Math.min(...t) < 1e-4 && near(b.lam, 1, 1e-4));
  let T = cupTruth(), R2 = (y) => { let f = lsFit(c.F.map((p) => [1, p[0], p[1]]), y); return 1 - f.sse / (varOf(y) * y.length); }, r = [0, 1].map((q) => R2(T.map((p) => p[q]))); check('0/1 だけからでも、植えた 2 つの印象が読める（決定係数 ' + r.map((v) => fmtN(v, 2)).join('、') + '）', r.every((v) => v > 0.6));
  reportSelfTest();
}

// ==================================================
// ここから下は「感性データの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（植物標本：生成りの台紙、深い苔の緑、黄土、梅紫）
const PAPER = [246, 240, 224], SHEET = [253, 250, 241], RULE = [208, 198, 172];   // 台紙・標本カード・けい線
const INK = [40, 48, 38], DIMC = [104, 106, 88];                                  // 文字・うすい文字
const MOSS = [58, 94, 62], OCHRE = [190, 128, 34], PLUM = [128, 54, 94], SLATE = [70, 108, 128], BADC = [196, 50, 40];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function secStep() { return Math.min(0.05, (typeof deltaTime === 'number' ? deltaTime : 16) / 1000); }   // 1 コマの時間 [秒]（長すぎるときは 0.05 で切る）
function easeIO(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }          // なめらかな 0 → 1
function hudTitle(t, sub) {             // 台紙と、左上の見出し・操作の説明
  background(...PAPER); textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 32, 42); textStyle(NORMAL);
  fill(...DIMC); textSize(14); textLeading(20); text(sub, 32, 68, width - 64);
}
function sheetBox(x, y, w, h) {         // 標本カード（うすい影と、紙の色の四角）
  noStroke(); fill(120, 104, 70, 26); rect(x + 3, y + 4, w, h, 5); stroke(...RULE); strokeWeight(1); fill(...SHEET); rect(x, y, w, h, 5);
}
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); }
let wrapped = {};
function para(s, x, y, w, col, sz) {    // 幅 w で折り返す文（句読点や数字の途中では折らない）
  sz = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(sz); textAlign(LEFT, BASELINE); let k = s + '|' + Math.round(w) + '|' + sz;
  if (!wrapped[k]) { let o = [], cur = '', cs = Array.from(s); if (Object.keys(wrapped).length > 300) wrapped = {}; cs.forEach((c, i) => { if (cur && textWidth(cur + c) > w && !'、。）」：…'.includes(c)) { let m = /[0-9.%−]/.test(c) ? cur.match(/[0-9.−]+$/) : /[「（]$/.test(cur) ? [cur.slice(-1)] : null, tail = m ? m[0] : ''; o.push(cur.slice(0, cur.length - tail.length)); cur = tail; } cur += c; }); o.push(cur); wrapped[k] = o; }
  wrapped[k].forEach((t, i) => text(t, x, y + i * sz * 1.45));
}
function noteApart(used, s, x, y, col, sz, al) {   // 前に書いた名札（used）と重ならない高さまで、少しずつ下へずらして書く
  textSize(sz); let w = textWidth(s), x0 = al === RIGHT ? x - w : x, t = 0; while (t++ < 12 && used.some((q) => x0 < q[0] + q[2] + 4 && q[0] < x0 + w + 4 && Math.abs(y - q[1]) < sz + 1)) y += 4; used.push([x0, y, w]); note(s, x, y, col, sz, al);
}
function footNote(s) { note(s, 32, height - 16, DIMC, 13); }
function dashed(on) { drawingContext.setLineDash(on ? [5, 5] : []); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }
function signCol(t) {                   // −1〜+1 → 苔の緑（−）・紙の色（0）・梅紫（+）
  t = clampv(t, -1, 1); return t < 0 ? mixCol(SHEET, [44, 92, 66], -t) : mixCol(SHEET, [134, 44, 92], t);
}
function cellText(t) { return Math.abs(t) > 0.55 ? SHEET : INK; }                // こい升目の上は白い文字
function inBox(x, y, w, h) { return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h; }
function arrowTo(x1, y1, x2, y2, hs) {   // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 1)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L, c = drawingContext; hs = Math.min(hs || 9, L);
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  c.save(); c.setLineDash([]); c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); c.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); c.closePath(); c.fill(); c.restore();
}
function heatGrid(x, y, cw, ch, nr, nc, colAt) {   // 色の表：colAt(行, 列) が [r, g, b] を返す（速く描くために drawingContext を直接使う）
  let c = drawingContext; c.save(); for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { let q = colAt(i, j); if (!q) continue; c.fillStyle = 'rgb(' + Math.round(q[0]) + ',' + Math.round(q[1]) + ',' + Math.round(q[2]) + ')'; c.fillRect(x + j * cw, y + i * ch, cw - 1, ch - 1); } c.restore();
}
function quadCell(ax, ay, bx, by, dx, dy, ex, ey, q) { let c = drawingContext; c.fillStyle = 'rgb(' + Math.round(q[0]) + ',' + Math.round(q[1]) + ',' + Math.round(q[2]) + ')'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(dx, dy); c.lineTo(ex, ey); c.closePath(); c.fill(); }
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
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(n) { let a = []; for (let i = 0; i < n; i++) a.push(i); for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function corrMatrix(rows) {            // rows[i][j]（i = 評価 1 件、j = ことば）→ ことばどうしの相関の表
  let n = rows.length, p = rows[0].length, m = new Array(p).fill(0), s = new Array(p).fill(0), R = [];
  for (let r of rows) for (let j = 0; j < p; j++) m[j] += r[j] / n;
  for (let r of rows) for (let j = 0; j < p; j++) s[j] += (r[j] - m[j]) * (r[j] - m[j]);
  for (let a = 0; a < p; a++) { R.push(new Array(p).fill(0)); for (let b = 0; b <= a; b++) { let c = 0; for (let i = 0; i < n; i++) c += (rows[i][a] - m[a]) * (rows[i][b] - m[b]); R[a][b] = R[b][a] = a === b ? 1 : c / Math.sqrt(s[a] * s[b]); } }
  return R;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 線形代数の小さな道具
function eigSym(M) {                   // 対称行列の固有値と固有ベクトル（ヤコビ法）。大きい順。vecs[k] が k 番目の固有ベクトル
  let n = M.length, a = M.map((r) => r.slice()), v = M.map((r, i) => r.map((q, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0, dia = 0; for (let i = 0; i < n; i++) { dia += a[i][i] * a[i][i]; for (let j = 0; j < i; j++) off += a[i][j] * a[i][j]; }
    if (off <= 1e-26 * (dia + 1e-300)) break;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      if (a[p][q] === 0) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let ord = a.map((r, i) => i).sort((i, j) => a[j][j] - a[i][i] || i - j);
  let vecs = ord.map((j) => { let u = v.map((r) => r[j]), b = 0; for (let i = 1; i < n; i++) if (Math.abs(u[i]) > Math.abs(u[b]) + 1e-9) b = i; return u[b] < 0 ? u.map((q) => -q) : u; });   // 向きの約束：絶対値が最大の成分を + に
  return { vals: ord.map((j) => a[j][j]), vecs };
}
function solveLin(A, b) {              // 連立 1 次方程式 A x = b（ピボットつきのガウスの消去法）。解けないときは null
  let n = b.length, m = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (Math.abs(m[p][c]) < 1e-10) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let i = c + 1; i < n; i++) { let f = m[i][c] / m[c][c]; if (f) for (let j = c; j <= n; j++) m[i][j] -= f * m[c][j]; }
  }
  let x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = m[i][n]; for (let j = i + 1; j < n; j++) s -= m[i][j] * x[j]; x[i] = s / m[i][i]; }
  return x;
}
function lsFit(X, y) {                 // 最小二乗法：正規方程式 XᵀX b = Xᵀy。返すのは { b 係数, pred 予測, res 残差, sse 残差の 2 乗和 }
  let p = X[0].length, A = [], c = new Array(p).fill(0);
  for (let i = 0; i < p; i++) A.push(new Array(p).fill(0));
  for (let r = 0; r < X.length; r++) for (let i = 0; i < p; i++) { c[i] += X[r][i] * y[r]; for (let j = 0; j < p; j++) A[i][j] += X[r][i] * X[r][j]; }
  let b = solveLin(A, c); if (!b) return null;
  let pred = X.map((r) => { let s = 0; for (let i = 0; i < p; i++) s += r[i] * b[i]; return s; }), res = pred.map((v, i) => y[i] - v), sse = 0; for (let e of res) sse += e * e;
  return { b, pred, res, sse };
}
// ---- 合成の評価データ：12 個のカップ × 10 組のことば × 30 人（この教材で決めた模型。人についての事実ではない）
const FORMN = ['丸い', 'まっすぐ', '角ばった'], COLN = ['淡い', '深い'], MATN = ['土もの', 'ガラス'];
const WORDS = ['あたたかい', 'やわらかい', '親しみやすい', '素朴な', '落ち着いた', 'はなやかな', '個性的な', '動きのある', '軽やかな', '新しい'];
const ANTIS = ['つめたい', 'かたい', 'よそよそしい', '手のこんだ', '落ち着かない', '地味な', 'ふつうの', '静かな', '重々しい', '古風な'];
const LOADT = [[0.85, 0.05], [0.78, -0.05], [0.72, 0.15], [0.66, -0.2], [0.58, -0.45], [0.1, 0.84], [-0.1, 0.74], [0.05, 0.78], [0.35, 0.55], [-0.3, 0.62]];   // ★ 植えた答え：軸 1「温かみ」と軸 2「はなやかさ」への負荷量
function cupOf(o) { return { form: Math.floor(o / 4), colr: Math.floor(o / 2) % 2, mat: o % 2 }; }   // カップの番号 0〜11 → 形・色・素材
function cupName(o) { let c = cupOf(o); return ['丸', '直', '角'][c.form] + '・' + ['淡', '深'][c.colr] + '・' + ['土', '硝'][c.mat]; }
function cupTruth() {                  // 植えた答え：12 個のカップの [温かみ, はなやかさ]。それぞれ平均 0・分散 1、たがいに無相関
  let f = [], s1 = Math.sqrt(2 / 3 + 0.64), s2 = Math.sqrt(0.5 + 1);
  for (let o = 0; o < 12; o++) { let c = cupOf(o); f.push([([1, 0, -1][c.form] + 0.8 * [1, -1][c.mat]) / s1, ([0.5, -1, 0.5][c.form] + [-1, 1][c.colr]) / s2]); }
  return f;
}
function makePanel(seed, nR) {         // x[人][カップ][ことば]：平均 0・分散 1 の連続の目もり
  rngPush(seed); let F = cupTruth(), x = [], h = Math.SQRT1_2;
  for (let r = 0; r < nR; r++) {
    let one = [];
    for (let o = 0; o < 12; o++) {     // 共通の軸 = カップの印象（半分）+ その人がそのカップに感じたずれ（半分）
      let f = [h * F[o][0] + h * randn(), h * F[o][1] + h * randn()];
      one.push(LOADT.map((l) => l[0] * f[0] + l[1] * f[1] + Math.sqrt(1 - l[0] * l[0] - l[1] * l[1]) * randn()));   // 共通の分 + そのことばだけの分
    }
    x.push(one);
  }
  rngPop(); return x;
}
function panelRows(x) { let rows = []; for (let r of x) for (let o of r) rows.push(o); return rows; }   // 人 × カップの 1 件ずつを縦に積む
// ---- カップの絵（形 0 丸い・1 まっすぐ・2 角ばった、色 0 淡い・1 深い、素材 0 土もの・1 ガラス）。s は高さ [px]
const CUPC = [[219, 178, 104], [122, 52, 90]];
function drawCup(o, x, y, s, al) { let c = cupOf(o); drawCupF(c.form, c.colr, c.mat, x, y, s, al); }
function drawCupF(form, colr, mat, x, y, s, al) {
  let c = drawingContext, b = CUPC[colr], tw = [0.44, 0.33, 0.45][form], bw = [0.2, 0.31, 0.27][form], top = -0.36, bot = 0.42, rh = form === 2 ? 0.07 : 0.085, css = (q, a) => 'rgba(' + q.map((v) => Math.round(clampv(v, 0, 255))).join(',') + ',' + a + ')';
  let lite = mixCol(b, [255, 250, 235], 0.42), dark = mixCol(b, [30, 22, 26], 0.38);
  c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = al === undefined ? 1 : al; c.setLineDash([]); c.lineJoin = 'round';
  c.fillStyle = 'rgba(80,66,40,0.16)'; c.beginPath(); c.ellipse(0.04, bot + 0.02, bw + 0.14, 0.05, 0, 0, 7); c.fill();
  if (form < 2) { c.lineWidth = form === 0 ? 0.075 : 0.045; c.strokeStyle = css(mat ? mixCol(b, [255, 255, 255], 0.35) : mixCol(b, dark, 0.35), mat ? 0.75 : 1); c.beginPath(); if (form === 0) c.ellipse(0.42, -0.08, 0.15, 0.17, 0.2, -1.9, 2.2); else { c.moveTo(tw - 0.01, -0.22); c.lineTo(tw + 0.17, -0.18); c.lineTo(tw + 0.13, 0.18); c.lineTo(tw - 0.02, 0.2); } c.stroke(); }
  let body = () => { c.beginPath(); c.moveTo(-tw, top); if (form === 0) { c.bezierCurveTo(-tw - 0.02, 0.12, -bw - 0.13, bot - 0.02, -bw, bot); c.lineTo(bw, bot); c.bezierCurveTo(bw + 0.13, bot - 0.02, tw + 0.02, 0.12, tw, top); } else { c.lineTo(-bw, bot); if (form === 1) c.quadraticCurveTo(0, bot + 0.05, bw, bot); else { c.lineTo(-bw * 0.45, bot + 0.035); c.lineTo(bw * 0.45, bot + 0.035); c.lineTo(bw, bot); } c.lineTo(tw, top); } c.closePath(); };
  let g = c.createLinearGradient(-tw, 0, tw, 0);
  if (mat === 0) { g.addColorStop(0, css(mixCol(b, dark, 0.35), 1)); g.addColorStop(0.3, css(lite, 1)); g.addColorStop(0.62, css(b, 1)); g.addColorStop(1, css(dark, 1)); }
  else { g.addColorStop(0, css(b, 0.75)); g.addColorStop(0.16, css(b, 0.36)); g.addColorStop(0.75, css(b, 0.42)); g.addColorStop(1, css(b, 0.85)); }
  body(); c.fillStyle = g; c.fill();
  c.save(); body(); c.clip();
  if (form === 2) { c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.moveTo(-tw, top); c.lineTo(-tw * 0.45, top); c.lineTo(-bw * 0.45, 0.5); c.lineTo(-bw, 0.5); c.fill(); c.fillStyle = 'rgba(30,15,25,0.2)'; c.beginPath(); c.moveTo(tw, top); c.lineTo(tw * 0.45, top); c.lineTo(bw * 0.45, 0.5); c.lineTo(bw, 0.5); c.fill(); }
  if (mat === 0) { c.fillStyle = css(dark, 0.5); for (let i = 0; i < 26; i++) { let u = (i * 0.618034) % 1, v = (i * 0.754877) % 1; c.fillRect(-0.44 + 0.88 * u, top + 0.06 + 0.7 * v, 0.014, 0.012); } c.fillStyle = css(mixCol(lite, [255, 255, 255], 0.3), 0.55); c.fillRect(-0.5, top, 1, 0.11); }
  else { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.moveTo(-tw * 0.72, top + 0.1); c.lineTo(-tw * 0.55, top + 0.1); c.lineTo(-bw * 0.62, bot - 0.1); c.lineTo(-bw * 0.8, bot - 0.1); c.fill(); }
  c.restore();
  c.beginPath(); if (form === 2) { c.moveTo(-tw, top); c.lineTo(-tw * 0.45, top - rh); c.lineTo(tw * 0.45, top - rh); c.lineTo(tw, top); c.lineTo(tw * 0.45, top + rh); c.lineTo(-tw * 0.45, top + rh); c.closePath(); } else c.ellipse(0, top, tw, rh, 0, 0, 7);
  c.fillStyle = mat ? css(mixCol(b, [255, 255, 255], 0.6), 0.55) : css(mixCol(b, [20, 14, 16], 0.55), 1); c.fill(); c.lineWidth = 0.022; c.strokeStyle = css(mat ? mixCol(b, [255, 255, 255], 0.25) : lite, 1); c.stroke();
  c.restore();
}
function overlapArea(a, b, m) { return Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) + m) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) + m); }   // 四角 [x, y, 幅, 高さ] の重なり（すき間 m もほしい）
function bestRect(cands, blocks, extra) { let b = null, bc = Infinity; cands.forEach((r) => { let c = (extra ? extra(r) : 0) + 10 * blocks.reduce((s, q) => s + overlapArea(r, q, 3), 0); if (c < bc - 1e-9) { bc = c; b = r; } }); return b; }
function placeLabels(items, blocks, fits) { // 名札の置き場所：点 {s, x, y, sz} のまわりの候補から、重なりがいちばん小さく近い所をえらぶ。乱数なし。fits(四角) = 枠からのはみ出し
  let cand = items.map((t) => { textSize(t.sz); let w = textWidth(t.s), h = t.sz * 1.15, o = []; [10, 18, 28, 40, 54, 70, 90].forEach((d) => { for (let a = 0; a < 16; a++) { let u = Math.cos((a * Math.PI) / 8), v = Math.sin((a * Math.PI) / 8); o.push([t.x + u * (d + w / 2) - w / 2, t.y + v * (d + h / 2) - h / 2, w, h, d]); } }); return o; });
  let put = []; for (let pass = 0; pass < 4; pass++) items.forEach((t, i) => { put[i] = bestRect(cand[i], blocks.concat(put.filter((q, j) => j !== i)), (r) => r[4] * 2 + 50 * fits(r)); }); return put;
}
function drawLabels(items, put, halo) {    // 遠くへ動かした名札には、細い引き出し線を付ける
  items.forEach((t, i) => { let r = put[i], ex = clampv(t.x, r[0], r[0] + r[2]), ey = clampv(t.y, r[1], r[1] + r[3]); if (r[4] > 18) { stroke(...t.col, 150); strokeWeight(1); line(t.x, t.y, ex, ey); } });
  items.forEach((t, i) => { let r = put[i]; stroke(...halo); strokeWeight(5); strokeJoin(ROUND); fill(...t.col); textSize(t.sz); textAlign(LEFT, BASELINE); text(t.s, r[0], r[1] + r[3] * 0.8); });
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? MOSS : BADC, 14, RIGHT); }
