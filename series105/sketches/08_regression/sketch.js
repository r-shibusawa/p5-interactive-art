// ============================================
// 08 特徴から印象を予測する（重回帰）─ ランプの「丸み・明るさ・つや」から、「心ひかれる」の評価を予測する式を作る：
//   予測 = b0 + b1·丸み + b2·明るさ + b3·つや（最小二乗法。どの特徴も標準化してあるので、係数の大きさをそのままくらべられる）
// 明るいランプほどつやもある、というように特徴どうしが似ていると、どちらが効いたのか区別がつかず、係数がふらつく（多重共線性）。予測のほうは、ほとんどふらつかない。
// ← → 明るさとつやの相関　↑↓ 評価の誤差　D つやを式から外す　スペース 別の人たちの評価　A 自動　R 最初から　S 画像を保存
// ============================================

const NL = 24, REPS = 160;                 // ランプの数、評価をやり直す回数（点の数）
const BT = [0.6, 0.5, 0.3];                // ★ 植えた答え：丸み・明るさ・つやの係数（この教材で決めた模型）
let rho8 = 0, sig8 = 0.8, base8 = null, errs8 = null, cur8 = null, seed8 = 1, drop8 = false, clock8 = 0, which8 = 0, autoOn = true;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart8(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart8() { rho8 = 0; sig8 = 0.8; seed8 = 1; drop8 = false; clock8 = 0; which8 = 0; autoOn = true; base8 = orthoBase(808); errs8 = drawErrs(seed8, REPS); fitAll(); }
function orthoBase(seed) {                 // 平均 0・分散 1 で、たがいに無相関な 3 列（グラム–シュミット）
  rngPush(seed); let q = []; for (let c = 0; c < 3; c++) { let v = []; for (let i = 0; i < NL; i++) v.push(randn()); let m = meanOf(v); v = v.map((a) => a - m); for (let u of q) { let d = 0; for (let i = 0; i < NL; i++) d += (v[i] * u[i]) / NL; v = v.map((a, i) => a - d * u[i]); } let s = Math.sqrt(varOf(v)); q.push(v.map((a) => a / s)); } rngPop(); return q;
}
function drawErrs(seed, n) { rngPush(8000 + seed); let e = []; for (let k = 0; k < n; k++) { let v = []; for (let i = 0; i < NL; i++) v.push(randn()); e.push(v); } rngPop(); return e; }
function designX(b, r) { let X = []; for (let i = 0; i < NL; i++) X.push([1, b[0][i], b[1][i], r * b[1][i] + Math.sqrt(1 - r * r) * b[2][i]]); return X; }   // つや = r × 明るさ + 残り（標本の相関がちょうど r）
function truthY(X) { return X.map((x) => BT[0] * x[1] + BT[1] * x[2] + BT[2] * x[3]); }
function vifOf(X, k) { let o = lsFit(X.map((r) => r.filter((v, j) => j !== k)), X.map((r) => r[k])), v = varOf(X.map((r) => r[k])) * X.length; return v / Math.max(1e-12, o.sse); }   // 1/(1 − R²)：その特徴を、ほかの特徴で予測したときの R² から
function fitAll() { let X = designX(base8, rho8), Z = drop8 ? X.map((r) => r.slice(0, 3)) : X, y0 = truthY(X), fits = errs8.map((e) => lsFit(Z, y0.map((v, i) => v + sig8 * e[i]))); cur8 = { X, y0, fits, vif: drop8 ? vifOf(Z, 2) : vifOf(X, 2) }; }
function sdCoef(k) { return Math.sqrt(varOf(cur8.fits.map((f) => f.b[k]))); }

function draw() {
  hudTitle('特徴から印象を予測する：似た特徴があると、係数がふらつく', '← → 明るさとつやの相関（' + fmtN(rho8, 2) + '）　↑↓ 評価の誤差（' + fmtN(sig8, 1) + '）　D つやを式から外す ' + (drop8 ? '入' : '切') + '　スペース 別の人たちの評価　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock8 += secStep(); if (autoOn) { let r = 0.97 * (0.5 - 0.5 * Math.cos((clock8 * 2 * Math.PI) / 16)); if (Math.abs(r - rho8) > 0.002) { rho8 = r; fitAll(); } } which8 = Math.floor(clock8 * 1.5) % REPS;
  let W = Math.min(480, (width - 160) / 2.5), H = height - 250; drawLamps(76, 140, W, H); drawCloud(W + 150, 140, Math.min(360, width - W - 520), Math.min(360, H)); drawCoef(width - 330, 140, 290, H);
  let x = W + 150, y = 140 + Math.min(360, H) + 66; para(drop8 ? '似た特徴の片方を外すと、係数は落ち着く。ただし残した「明るさ」が、つやの効き目まで背負う：' + fmtN(BT[1], 1) + ' + ' + fmtN(BT[2], 1) + ' × ' + fmtN(rho8, 2) + ' = ' + fmtN(BT[1] + BT[2] * rho8, 2) + ' に向かう' : rho8 > 0.8 ? '点が細長く並ぶ：明るさの係数が大きい回は、つやの係数が小さい。和はほぼ決まるのに、分け方が決まらない' : rho8 > 0.45 ? '点の集まりが、ななめに細長くなってきた：2 つの効き目の区別が、だんだんあやしくなる' : '点は植えた答えのまわりに丸く集まる：どちらの効き目も区別できる', x, y, Math.min(360, width - W - 520), INK, 14);
  footNote('合成の評価データ。同じ ' + NL + ' 個のランプを、別の人たちが ' + REPS + ' 回評価しなおした想定。係数の答えは、この教材で決めた模型'); drawSelfTest();
}
function drawLamp(x, y, s, ro, br, gl) {   // 丸み・明るさ・つやは、標準化した値（およそ −2〜+2）
  let c = drawingContext, r = clampv(0.5 + ro / 4.4, 0.04, 1), b = clampv(0.5 + br / 4.4, 0.05, 1), g = clampv(0.5 + gl / 4.4, 0, 1), w = s * 0.34, h = s * 0.3, q = 0.05 + 0.95 * r; c.save(); c.translate(x, y); c.setLineDash([]);
  let a = c.createRadialGradient(0, -s * 0.1, 0, 0, -s * 0.1, s * (0.45 + 0.5 * b)); a.addColorStop(0, 'rgba(236,176,60,' + (0.55 * b).toFixed(3) + ')'); a.addColorStop(1, 'rgba(236,176,60,0)'); c.fillStyle = a; c.beginPath(); c.arc(0, -s * 0.1, s * (0.45 + 0.5 * b), 0, 7); c.fill();
  c.fillStyle = 'rgb(84,70,58)'; c.fillRect(-s * 0.025, s * 0.15, s * 0.05, s * 0.26); c.beginPath(); c.ellipse(0, s * 0.42, s * 0.16, s * 0.04, 0, 0, 7); c.fill();
  let body = () => { c.beginPath(); for (let k = 0; k <= 48; k++) { let t = (k / 48) * 2 * Math.PI, e = q, cx = Math.cos(t), sy = Math.sin(t), px = w * Math.sign(cx) * Math.pow(Math.abs(cx), e), py = -s * 0.1 + h * Math.sign(sy) * Math.pow(Math.abs(sy), e); if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.closePath(); }; body();
  let p = mixCol([150, 104, 92], [255, 226, 150], b), f = c.createLinearGradient(-w, 0, w, 0); f.addColorStop(0, 'rgb(' + mixCol(p, [90, 50, 60], 0.25).map(Math.round).join(',') + ')'); f.addColorStop(0.4, 'rgb(' + p.map(Math.round).join(',') + ')'); f.addColorStop(1, 'rgb(' + mixCol(p, [90, 50, 60], 0.4).map(Math.round).join(',') + ')'); c.fillStyle = f; c.fill();
  c.save(); body(); c.clip(); c.fillStyle = 'rgba(255,255,255,' + (0.95 * g * g).toFixed(3) + ')'; c.beginPath(); c.ellipse(-w * 0.42, -s * 0.2, w * 0.2, h * 0.34, 0.5, 0, 7); c.fill(); c.restore(); c.restore();
}
function drawLamps(x, y, w, h) {
  let g = { x, y, w, h, x0: -2.9, x1: 2.9, y0: -2.9, y1: 2.9 }; plotAxes(g, 'ランプ ' + NL + ' 個：つや（たて）と明るさ（よこ）', '→ 明るい', [-2, 0, 2], [-2, 0, 2]); cur8.X.forEach((r) => drawLamp(gX(g, r[2]), gY(g, r[3]), 46, r[1], r[2], r[3])); note('丸さ = 丸み', x + 12, y + h - 12, DIMC, 13);
}
function drawCloud(x, y, w, h) {
  let g = { x, y, w, h, x0: -1.1, x1: 2.1, y0: -1.3, y1: 1.9 }; plotAxes(g, 'つやの係数（たて）と明るさの係数（よこ）', '→ 明るさの係数', [-1, 0, 1, 2], [-1, 0, 1]); stroke(...RULE); strokeWeight(1); line(gX(g, 0), y, gX(g, 0), y + h); line(x, gY(g, 0), x + w, gY(g, 0));
  cur8.fits.forEach((f, k) => { let c = drop8 ? 0 : f.b[3]; noStroke(); fill(...PLUM, k === which8 ? 255 : 80); let r = k === which8 ? 13 : 7; ellipse(gX(g, f.b[2]), gY(g, c), r, r); }); let tx = gX(g, BT[1]), ty = gY(g, BT[2]); stroke(...MOSS); strokeWeight(3); line(tx - 10, ty, tx + 10, ty); line(tx, ty - 10, tx, ty + 10); note('植えた答え', tx + 12, ty - 10, MOSS, 14);
}
function drawCoef(x, y, w, h) {
  let nm = ['丸み', '明るさ', 'つや'], f = cur8.fits[which8], zx = x + 100, k = 95; note(which8 + 1 + ' 回目の人たちの係数', x, y - 10, INK, 15); stroke(...RULE); strokeWeight(1); line(zx, y, zx, y + 156);
  for (let j = 0; j < 3; j++) { let cy = y + 28 + j * 50, b = f.b[j + 1]; note(nm[j], x + 56, cy + 5, INK, 15, RIGHT); if (b === undefined) { note('（式から外した）', zx + 10, cy + 5, DIMC, 13); continue; } noStroke(); fill(...(b < 0 ? MOSS : PLUM)); let e = clampv(b, -0.4, 1.6) * k; rect(Math.min(zx, zx + e), cy - 12, Math.abs(e), 24, 2); let s = sdCoef(j + 1); stroke(...INK); strokeWeight(1.6); let m = zx + BT[j] * k; line(m - Math.min(1.2, s) * k, cy + 17, m + Math.min(1.2, s) * k, cy + 17); stroke(...MOSS); strokeWeight(3); line(m, cy - 15, m, cy + 15); note(fmtN(b, 2), x + w, cy + 5, INK, 15, RIGHT); }
  note('緑の線 = 植えた答え、細い線 = ふらつき', x, y + 180, DIMC, 13); let y2 = y + 214, pv = meanOf(cur8.X.map((r, i) => varOf(cur8.fits.map((q) => q.pred[i])))), rows = [['VIF（明るさ）', cur8.vif, '係数の分散が何倍になるか'], ['明るさの係数のふらつき', sdCoef(2), '標準偏差'], ['予測のふらつき', Math.sqrt(pv), '標準偏差（相関によらない）']];
  rows.forEach(([a, v, s], i) => { let yy = y2 + i * 72; if (yy + 62 > y + h + 40) return; sheetBox(x, yy, w, 62); note(a, x + 14, yy + 25, INK, 14); note(s, x + 14, yy + 47, DIMC, 12); note(fmtN(v, v > 10 ? 1 : 2), x + w - 14, yy + 40, i === 2 ? MOSS : v > (i ? 0.4 : 5) ? BADC : PLUM, 24, RIGHT); });
}
function keyPressed() {
  let go = () => { autoOn = false; fitAll(); };
  if (key === RIGHT_ARROW) { rho8 = Math.min(0.98, Math.round((rho8 + 0.05) * 100) / 100); go(); } if (key === LEFT_ARROW) { rho8 = Math.max(-0.95, Math.round((rho8 - 0.05) * 100) / 100); go(); }
  if (key === UP_ARROW) { sig8 = Math.min(2, Math.round((sig8 + 0.2) * 10) / 10); fitAll(); } if (key === DOWN_ARROW) { sig8 = Math.max(0, Math.round((sig8 - 0.2) * 10) / 10); fitAll(); }
  if (key === 'd' || key === 'D') { drop8 = !drop8; fitAll(); }
  if (key === ' ') { seed8++; errs8 = drawErrs(seed8, REPS); fitAll(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock8 = 0; }
  if (key === 'r' || key === 'R') restart8();
  if (key === 's' || key === 'S') saveCanvas('regression', 'png');
  return false;
}

// やってみよう
// 1. → で相関を 0.95 にしよう。1 回ごとの係数を見て、「つやはマイナスに効く」と言ってしまいそうな回はある？
// 2. そのとき「予測のふらつき」は大きくなっている？ 予測に使うだけなら、こまらないこともある
// 3. D でつやを外すと、明るさの係数はどこへ動く？ それは「明るさの本当の効き目」？
// 4. ★ BT の「つや」を −0.3 にして相関を高くすると、どんな見まちがいが起きそう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let b0 = orthoBase(808), X = designX(b0, 0.6), y = truthY(X), f = lsFit(X, y), e = drawErrs(77, 400), col = (M, k) => M.map((r) => r[k]);
  check('誤差のない評価からは、植えた係数 0.6・0.5・0.3 がそのまま戻る（1e-9 以内）', BT.every((v, k) => near(f.b[k + 1], v, 1e-9)) && near(f.b[0], 0, 1e-9));
  let g = lsFit(X, y.map((v, i) => v + 0.8 * e[0][i])); check('残差は、どの特徴とも直交する（かけて足すと 0）', g.sse > 1 && [0, 1, 2, 3].every((k) => near(g.res.reduce((s, v, i) => s + v * X[i][k], 0), 0, 1e-9)));
  let rs = [0, 0.5, 0.8, 0.95], vf = rs.map((r) => vifOf(designX(b0, r), 2)); check('VIF = 1/(1 − ρ²)：相関 0・0.5・0.8・0.95 で ' + vf.map((v) => fmtN(v, 2)).join('・'), rs.every((r, i) => near(vf[i], 1 / (1 - r * r), 1e-6)));
  let run = (r) => { let Q = designX(b0, r), t = truthY(Q), fs = e.map((q) => lsFit(Q, t.map((v, i) => v + 0.8 * q[i]))); return { sd: Math.sqrt(varOf(fs.map((q) => q.b[2]))), pv: meanOf(Q.map((q, i) => varOf(fs.map((z) => z.pred[i])))), sum: Math.sqrt(varOf(fs.map((q) => q.b[2] + q.b[3]))) }; }, a = run(0), c = run(0.95);
  check('係数のふらつきは √VIF に比例する（式 σ√(VIF/n) と 15 % 以内）', [[a, vf[0]], [c, vf[3]]].every(([q, v]) => Math.abs(q.sd / (0.8 * Math.sqrt(v / NL)) - 1) < 0.15) && c.sd > 2.5 * a.sd);
  check('予測のふらつきは、相関を変えても同じ（分散 σ²·4/n と 15 % 以内）', [a, c].every((q) => Math.abs(q.pv / ((0.64 * 4) / NL) - 1) < 0.15));
  check('相関が高いとき、2 つの係数の和は、それぞれの係数よりずっと落ち着いている', c.sum < 0.4 * c.sd);
  let h = lsFit(X.map((r) => r.slice(0, 3)), y); check('つやを外すと、明るさの係数は 0.5 + 0.3 × 0.6 = 0.68 になる', near(h.b[2], BT[1] + BT[2] * 0.6, 1e-9));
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, ttl, xl, xt, yt) {  // カード・題（左上）・横軸の名前（右下）・目もり
  sheetBox(g.x, g.y, g.w, g.h); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtN(+v.toPrecision(3), 2).replace(/\.?0+$/, '') || '0', gX(g, v), g.y + g.h + 5);
  textAlign(RIGHT, CENTER); for (let v of yt) text(fmtN(+v.toPrecision(3), 2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), g.x - 6, gY(g, v));
  note(ttl, g.x, g.y - 10, INK, 15); note(xl, g.x + g.w, g.y + g.h + 32, DIMC, 13, RIGHT);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }
function drawCurve(g, f, col, sw, n) { let pts = []; n = n || 160; for (let i = 0; i <= n; i++) { let q = g.x0 + ((g.x1 - g.x0) * i) / n; pts.push([gX(g, q), gY(g, f(q))]); } stroke(...col); strokeWeight(sw || 2); polyline(pts); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? MOSS : BADC, 14, RIGHT); }
