// ============================================
// 10 比べた結果から、好みの地図を（ガウス過程による好みの学習）─ 「こっちのほうが好き」を集めるだけで、まだ見せていないランプの好みまで予測する。
// 考え方：形の近いランプは、好みも近い。だから、くらべた 2 点の「差」から、なめらかな地図をかける。くらべた場所の近くは自信があり、遠い所は自信がない。
// 模型：P(a を選ぶ) = Φ((f(a) − f(b)) / (√2·s))。f はガウス過程。選んだ結果は「勝ち負け」だけなので、ぴったりの式がなく、山の頂上のまわりを正規分布で近似する（ラプラス近似）。
// スペース 1 回くらべる　← → 似ている距離　V 地図の切りかえ　U あなたが答える（1 = 左、2 = 右）　A 自動　R 最初から　S 画像を保存
// ============================================

const SN10 = 0.3, SLIP = 0.1;              // ★ 模型が思うふらつき s、合成の評価者のふらつき（満足 0〜1 に対して）
const PEAK10 = [[0.25, 0.72, 1, 0.24], [0.8, 0.25, 0.7, 0.2]];                      // ★ 植えた好み：[よこ, たて, 高さ, 広がり] の山 2 つ（この教材で決めた模型）
const ELLS = [0.12, 0.25, 0.45], CELL = 24, MAXQ = 60;
let ell10 = 1, view10 = 0, spots = [], duels10 = [], gp10 = null, pr10 = [], next10 = null, seed10 = 1, mine10 = false, clock10 = 0, autoOn = true, pic10 = null, tr10 = [], last10 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { ell10 = 1; view10 = 0; seed10 = 1; autoOn = true; begin10(false); }
function begin10(me) { mine10 = me; duels10 = []; tr10 = []; clock10 = 0; last10 = null; rngPush(1000 + seed10); spots = spread10(24); next10 = pairNext(); rngSpot = rngState; rngPop(); refit10(); }
let rngSpot = 1;
function spread10(n) { let out = []; while (out.length < n) { let b = null, bd = -1; for (let t = 0; t < 12; t++) { let q = [0.04 + 0.92 * rnd(), 0.04 + 0.92 * rnd()], d = Math.min(9, ...out.map((o) => Math.hypot(o[0] - q[0], o[1] - q[1]))); if (d > bd) { bd = d; b = q; } } out.push(b); } return out; }   // かたまらないように散らした 24 個のランプ
function like10(q) { let s = 0; for (let [x, y, h, w] of PEAK10) s += h * Math.exp(-((q[0] - x) ** 2 + (q[1] - y) ** 2) / (2 * w * w)); return s; }
function pairNext() { let a = rndInt(24), b = (a + 1 + rndInt(23)) % 24; return [a, b]; }
function judge(a, b) { return like10(spots[a]) + SLIP * randn() > like10(spots[b]) + SLIP * randn() ? [a, b] : [b, a]; }        // 合成の評価者の答え
function answer10(ans) { rngPush(rngSpot); last10 = ans || judge(...next10); duels10.push(last10); if (duels10.length > MAXQ) duels10.shift(); next10 = pairNext(); rngSpot = rngState; rngPop(); refit10(); }
function gridAt(i, j) { return [(i + 0.5) / CELL, (j + 0.5) / CELL]; }
function refit10() { gp10 = gpPair(spots, duels10, ELLS[ell10], SN10); pr10 = []; for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) pr10.push(gp10.at(gridAt(i, j))); let mu = spots.map((s) => gp10.at(s).mu); if (!mine10) tr10.push(rankAgree(mu, spots.map(like10))); pic10 = null; }
function rankAgree(a, b) { let c = 0, n = 0; for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) { n++; c += Math.sign(a[i] - a[j]) * Math.sign(b[i] - b[j]); } return c / n; }   // 順番の合いぐあい（ケンドールの順位相関。1 = 全部同じ順）
function lamp10(q) { return lampOfU([1 - q[0], 0.1 + 0.75 * q[0], 0.5, q[1], 0.9, 0.85]); }

function draw() {
  hudTitle('くらべた結果から、好みの地図をかく', (mine10 ? '1 左が好き　2 右が好き　U 合成の評価者にもどる' : 'スペース 1 回くらべる　U あなたが答える') + '　← → 似ている距離（' + ['近くだけ', 'ふつう', '遠くまで'][ell10] + '）　V 地図（' + ['好みの予測', '自信のなさ', '植えた答え'][view10] + '）　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock10 += secStep(); if (autoOn && !mine10 && clock10 > 0.4) { clock10 = 0; if (duels10.length >= MAXQ) { seed10++; begin10(false); } else answer10(); }
  let s = Math.min(height - 186, width * 0.42); drawMap10(32, 128, s); let x = 32 + s + 40, w = width - x - 32; drawAsk10(x, 128, w, height * 0.32); let yy = 128 + height * 0.32 + 62, h2 = height - yy - 82, s2 = Math.min(h2, (w - 40) * 0.42); smallMap(x, yy, s2, view10 === 1 ? 0 : 1); drawTrace(x + s2 + 66, yy, w - s2 - 66, h2); footNote(mine10 ? 'あなたの回答からの地図。回答は保存されず、判定にも使わない' : '答えているのは合成の評価者。好みの 2 つの山は、この教材で決めた模型'); drawSelfTest();
}
function picOf(v) { let g = createGraphics(CELL, CELL), c = g.drawingContext, mu = pr10.map((p) => p.mu), lo = Math.min(...mu), hi = Math.max(...mu); g.pixelDensity(1); for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) { let p = pr10[j * CELL + i], t = v === 0 ? (p.mu - lo) / Math.max(1e-9, hi - lo) : v === 1 ? clampv(p.sd, 0, 1) : like10(gridAt(i, j)) / 1.05; c.fillStyle = cssRgb(v === 1 ? mixCol([44, 40, 40], MISTC, t * t) : heatCol(t)); c.fillRect(i, CELL - 1 - j, 1, 1); } return g; }
function getPic(v) { if (!pic10) { if (picKeep) picKeep.forEach((q) => q && q.remove()); pic10 = [null, null, null]; picKeep = pic10; } if (!pic10[v]) pic10[v] = picOf(v); return pic10[v]; }
let picKeep = null;
function drawMap10(x, y, s) {
  note(['好みの予測（明るいほど好き）', '自信のなさ（明るいほど、わからない）', '植えた答え（本当の好み）'][view10], x, y - 10, INK, 15); image(getPic(view10), x, y, s, s); let P = (q) => [x + q[0] * s, y + s - q[1] * s]; stroke(...INK, 90); strokeWeight(1.2); duels10.forEach(([a, b]) => { let p = P(spots[a]), q = P(spots[b]); line(p[0], p[1], q[0], q[1]); });
  spots.forEach((q) => { let p = P(q); stampLamp(lamp10(q), p[0], p[1] + s * 0.055, s * 0.12, 1, true); }); if (!mine10 || view10 !== 2) next10.forEach((i, k) => { let p = P(spots[i]); noFill(); stroke(...(k ? MISTC : CLAYC)); strokeWeight(3); circle(p[0], p[1], s * 0.125); }); note('よこ：丸い → とがった、たて：淡い → 深い。線 = くらべた組（' + duels10.length + ' 回）', x, y + s + 22, DIMC, 13);
}
function smallMap(x, y, s, v) { note(['好みの予測', '自信のなさ'][v], x, y - 10, INK, 15); image(getPic(v), x, y, s, s); noStroke(); fill(...INK); spots.forEach((q) => circle(x + q[0] * s, y + s - q[1] * s, 4)); note(v ? '明るい所 = まだ、わからない' : '明るい所 = 好きそう', x, y + s + 20, DIMC, 13); }
function drawAsk10(x, y, w, h) {
  let hw = w / 2 - 6, [a, b] = next10, pa = gp10.at(spots[a]).mu, pb = gp10.at(spots[b]).mu, p = normCdf((pa - pb) / (Math.SQRT2 * SN10)); note('次の質問：どちらが好き？', x, y - 10, INK, 15); [[x, a, CLAYC], [x + w / 2 + 6, b, MISTC]].forEach(([X, i, c], k) => { wallBox(X, y, hw, h, y + h - 52, () => drawLamp(lamp10(spots[i]), X + hw / 2, y + h - 34, Math.min(hw * 0.8, h * 0.8))); frameSel(X, y, hw, h, c, 2.5); note((mine10 ? 'キー ' + (k + 1) + '：' : '') + (k ? '右' : '左'), X + 12, y + 24, c, 15); }); note('模型の予想：左が選ばれる確率 ' + fmtN(100 * p, 0) + ' %', x, y + h + 22, DIMC, 14);
}
function drawTrace(x, y, w, h) {
  if (mine10) { note('いま、いちばん好きそうな形', x, y - 10, INK, 15); let b = argMax(pr10.map((p) => p.mu)), q = gridAt(b % CELL, Math.floor(b / CELL)); wallBox(x, y, w, h, y + h - 44, () => { if (duels10.length) drawLamp(lamp10(q), x + w / 2, y + h - 28, Math.min(w * 0.8, h * 0.8)); }); return; }
  let g = { x, y, w, h, x0: 0, x1: MAXQ, y0: -0.2, y1: 1 }; plotAxes(g, '本当の好みとの、順番の合いぐあい', 'くらべた回数 →', [0, 20, 40, 60], [0, 0.5, 1]); stroke(...GLOWC); strokeWeight(3); polyline(tr10.map((v, i) => [gX(g, i), gY(g, v)])); let v = tr10[tr10.length - 1]; noStroke(); fill(...GLOWC); circle(gX(g, tr10.length - 1), gY(g, v), 10); note(fmtN(v, 2), gX(g, tr10.length - 1) - 6, gY(g, v) - 12, INK, 15, CENTER);
}
function keyPressed() {
  if (key === ' ' && !mine10) { if (duels10.length >= MAXQ) begin10(false); answer10(); autoOn = false; }
  if (mine10 && (key === '1' || key === '2')) answer10(key === '1' ? next10 : [next10[1], next10[0]]);
  if (key === 'u' || key === 'U') begin10(!mine10);
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { ell10 = clampv(ell10 + (key === RIGHT_ARROW ? 1 : -1), 0, 2); if (tr10.length) tr10.pop(); refit10(); }
  if (key === 'v' || key === 'V') { view10 = (view10 + 1) % 3; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock10 = 0; }
  if (key === 'r' || key === 'R') restart10();
  if (key === 's' || key === 'S') saveCanvas('preference_learning', 'png');
  return false;
}

// やってみよう
// 1. V で「植えた答え」と「好みの予測」を見くらべよう。2 つめの低い山は見つかっている？
// 2. 「自信のなさ」が大きい所は、どんな所？　そこにあるランプの好みを、どれくらい信じてよい？
// 3. ← → で「似ている距離」を変えると、地図のなめらかさと合いぐあいはどうなる？
// 4. U で、あなたが 1・2 で答えよう。20 回くらいで、地図は「そうかも」と思える形になる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let keep = spots; rngPush(1010); spots = spread10(24);
  let D = []; for (let i = 0; i < 45; i++) D.push(judge(...pairNext())); let g = gpPair(spots, D, 0.25, SN10), psd = true; for (let r = 0; r < 20; r++) { let v = D.map(() => randn()), s = 0; for (let i = 0; i < D.length; i++) for (let j = 0; j < D.length; j++) s += v[i] * v[j] * g.Kz[i][j]; if (s < -1e-9) psd = false; } check('似ている度合いの表は、どんな向きにも 0 以上（半正定値）', psd && cholOf(g.Kz.map((r, i) => r.map((v, j) => v + (i === j ? 1e-8 : 0)))) !== null);
  let ok = true, nearS = [], farS = []; for (let i = 0; i < 300; i++) { let q = [2 * rnd() - 0.5, 2 * rnd() - 0.5], p = g.at(q), d = Math.min(...spots.map((s) => Math.hypot(s[0] - q[0], s[1] - q[1]))); if (p.s2 < -1e-9 || p.s2 > 1 + 1e-9) ok = false; if (d < 0.06) nearS.push(p.sd); if (d > 0.35) farS.push(p.sd); } check('自信のなさ（分散）は 0〜1 の範囲', ok); check('くらべた場所の近くは自信があり、遠い所は自信がない（' + fmtN(meanOf(nearS), 2) + ' と ' + fmtN(meanOf(farS), 2) + '）', nearS.length > 5 && farS.length > 5 && meanOf(nearS) < meanOf(farS) - 0.2);
  check('ラプラス近似の頂上で、傾きの条件が合う（1e-8 以内、' + g.steps + ' 歩）', g.grad < 1e-8 && g.steps < 40); let t = rankAgree(spots.map((s) => g.at(s).mu), spots.map(like10)); check('45 回くらべただけで、24 個の好みの順番がだいたい戻る（合いぐあい ' + fmtN(t, 2) + '）', t > 0.55 && t <= 1);
  let u = gpPair(spots, D.map(([a, b]) => [b, a]), 0.25, SN10), q0 = [0.3, 0.6]; check('答えを全部ひっくり返すと、地図もちょうどひっくり返る', near(u.at(q0).mu, -g.at(q0).mu, 1e-7) && Math.abs(g.at(q0).mu) > 0.05); let one = gpPair([[0.3, 0.3], [0.7, 0.7]], [[0, 1]], 0.25, SN10); check('1 回だけなら、勝ったほうが高く、負けたほうが同じだけ低い', one.at([0.3, 0.3]).mu > 0.1 && near(one.at([0.3, 0.3]).mu, -one.at([0.7, 0.7]).mu, 1e-9));
  let e = [normCdf(0), normCdf(1.96), normCdf(-1)]; check('正規分布の確率の近似は 1e-6 以内', near(e[0], 0.5, 1e-6) && near(e[1], 0.9750021, 1e-6) && near(e[2], 0.1586553, 1e-6)); rngPop(); spots = keep; reportSelfTest();
}

// ==================================================
// ここから下は「ランプ工房の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房のランプ：くるみの木、電球のあかり、真ちゅう、夕方のしっくいの壁）
const WALNUT = [35, 26, 21], BOARD = [51, 39, 32], RIMC = [96, 76, 60];           // 背景・板（グラフの地）・けい線
const WALLC = [66, 75, 82], INK = [246, 236, 218], DIMC = [190, 172, 150];        // しっくいの壁・文字・うすい文字
const GLOWC = [255, 200, 116], BRASSC = [212, 166, 86], CLAYC = [226, 124, 88], SAGEC = [140, 192, 164], MISTC = [158, 190, 212], BADC = [255, 112, 100], OKC = [150, 210, 160];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function secStep() { return Math.min(0.05, (typeof deltaTime === 'number' ? deltaTime : 16) / 1000); }   // 1 コマの時間 [秒]（長すぎるときは 0.05 で切る）
function easeIO(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }          // なめらかな 0 → 1
function hudTitle(t, sub) {             // くるみ色の背景と、左上の見出し・操作の説明
  background(...WALNUT); textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 32, 42); textStyle(NORMAL);
  fill(...DIMC); textSize(14); textLeading(20); text(sub, 32, 68, width - 64);
}
function boardBox(x, y, w, h) { stroke(...RIMC); strokeWeight(1); fill(...BOARD); rect(x, y, w, h, 6); }       // グラフや表の下にしく板
function wallBox(x, y, w, h, fl, inside) {   // しっくいの壁と、木の棚（fl = 棚の面の高さ）。inside() で描いたものは、壁の外にはみ出さない
  let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgb(52,60,67)'); g.addColorStop(1, 'rgb(76,85,91)'); c.save(); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.clip();
  if (fl !== undefined) { let q = c.createLinearGradient(0, fl, 0, y + h); q.addColorStop(0, 'rgb(122,86,58)'); q.addColorStop(1, 'rgb(70,48,34)'); c.fillStyle = q; c.fillRect(x, fl, w, y + h - fl); c.fillStyle = 'rgba(255,220,170,0.25)'; c.fillRect(x, fl, w, 1.5); } if (inside) inside(); c.restore();
}
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); }
let wrapped = {};
function para(s, x, y, w, col, sz) {    // 幅 w で折り返す文（句読点や数字の途中では折らない）。書いたあとの下の端を返す
  sz = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(sz); textAlign(LEFT, BASELINE); let k = s + '|' + Math.round(w) + '|' + sz;
  if (!wrapped[k]) { let o = [], cur = '', cs = Array.from(s); if (Object.keys(wrapped).length > 300) wrapped = {}; cs.forEach((c) => { if (cur && textWidth(cur + c) > w && !'、。）」：…'.includes(c)) { let m = /[0-9.%−]/.test(c) ? cur.match(/[0-9.−]+$/) : /[「（]$/.test(cur) ? [cur.slice(-1)] : null, tail = m ? m[0] : ''; o.push(cur.slice(0, cur.length - tail.length)); cur = tail; } cur += c; }); o.push(cur); wrapped[k] = o; }
  wrapped[k].forEach((t, i) => text(t, x, y + i * sz * 1.45)); return y + wrapped[k].length * sz * 1.45;
}
function footNote(s) { note(s, 32, height - 16, DIMC, 13); }
function dashed(on) { drawingContext.setLineDash(on ? [5, 5] : []); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }
function cssRgb(q, a) { return 'rgba(' + Math.round(clampv(q[0], 0, 255)) + ',' + Math.round(clampv(q[1], 0, 255)) + ',' + Math.round(clampv(q[2], 0, 255)) + ',' + (a === undefined ? 1 : a) + ')'; }
function inBox(x, y, w, h) { return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h; }
function barH(x, y, w, h, col) { noStroke(); fill(...col); rect(w < 0 ? x + w : x, y, Math.abs(w), h, 2); }   // 横の棒（マイナスなら左へのびる）
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 2.5); rect(x, y, w, h, 6); }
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
// ---- ガウス過程の道具（なめらかな関数の推定。値と、自信のなさ）
function normPdf(z) { return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); }
function normCdf(z) {                  // 標準正規分布の下側の確率（erfc の近似式。相対誤差 1.2e-7 以下）
  let x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.5 * x), q = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z > 0 ? 1 - q / 2 : q / 2;
}
function kernSE(a, b, ell) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) * (a[i] - b[i]); return Math.exp(-s / (2 * ell * ell)); }   // 近いデザインほど、好みも似ている（ell = 似ている距離）
function cholOf(A) {                   // 正定値の対称行列 A = L Lᵀ（コレスキー分解）。だめなら null
  let n = A.length, L = A.map((r) => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (!(s > 0)) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j]; }
  return L;
}
function forwardSub(L, b) { let n = b.length, y = new Array(n); for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; } return y; }
function backSub(L, y) { let n = y.length, x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; } return x; }
function gpRate(xs, ys, ell, sn, sf) { // 点数のデータから：平均 0 にそろえた y、誤差 sn、好みの高低の大きさ sf
  sf = sf || 1; let m = meanOf(ys), n = xs.length, A = xs.map((a, i) => xs.map((b, j) => sf * sf * kernSE(a, b, ell) + (i === j ? sn * sn + 1e-9 : 0))), L = cholOf(A), al = backSub(L, forwardSub(L, ys.map((v) => v - m)));
  return (x) => { let k = xs.map((a) => sf * sf * kernSE(a, x, ell)), v = forwardSub(L, k), mu = m, s2 = sf * sf; for (let i = 0; i < n; i++) { mu += k[i] * al[i]; s2 -= v[i] * v[i]; } return { mu, sd: Math.sqrt(Math.max(0, s2)), s2 }; };
}
function gpPair(xs, duels, ell, sn) {  // くらべた結果 duels = [勝った番号, 負けた番号] から：P(a が勝つ) = Φ((f(a) − f(b)) / (√2·sn))。ラプラス近似（ニュートン法 + コレスキー分解）
  let c = 1 / (Math.SQRT2 * sn), m = duels.length, kz = (a, b) => c * c * (kernSE(xs[a[0]], xs[b[0]], ell) - kernSE(xs[a[0]], xs[b[1]], ell) - kernSE(xs[a[1]], xs[b[0]], ell) + kernSE(xs[a[1]], xs[b[1]], ell));
  if (!m) return { at: () => ({ mu: 0, sd: 1, s2: 1 }), grad: 0, steps: 0 };
  let Kz = duels.map((a) => duels.map((b) => kz(a, b))), z = new Array(m).fill(0), g = z, sw = z, L = null, it = 0, dif = 1;
  let slope = () => { g = z.map((v) => normPdf(v) / Math.max(1e-300, normCdf(v))); sw = z.map((v, i) => Math.sqrt(Math.max(1e-12, g[i] * (v + g[i])))); L = cholOf(Kz.map((r, i) => r.map((v, j) => sw[i] * v * sw[j] + (i === j ? 1 : 0)))); };
  for (; it < 60 && dif > 1e-10; it++) {
    slope(); let b = z.map((v, i) => sw[i] * sw[i] * v + g[i]), kb = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * b[j]; return s; }), q = backSub(L, forwardSub(L, kb.map((v, i) => sw[i] * v))), a = b.map((v, i) => v - sw[i] * q[i]);
    let nz = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * a[j]; return s; }); dif = Math.max(...nz.map((v, i) => Math.abs(v - z[i]))); z = nz;
  }
  slope(); let kg = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * g[j]; return s; }), grad = Math.max(...kg.map((v, i) => Math.abs(v - z[i])));   // 山の頂上では z = K·(対数尤度の傾き)
  let at = (x) => { let kx = xs.map((p) => kernSE(p, x, ell)), k = duels.map((d) => c * (kx[d[0]] - kx[d[1]])), v = forwardSub(L, k.map((q, i) => q * sw[i])), mu = 0, s2 = 1; for (let i = 0; i < m; i++) { mu += k[i] * g[i]; s2 -= v[i] * v[i]; } return { mu, sd: Math.sqrt(Math.max(0, s2)), s2 }; };
  return { at, grad, steps: it, Kz };
}
// ---- ランプの絵：1 個のランプは 9 つの数で決まる
//   wt・wb かさの上と下の半分の幅、bu ふくらみ、hs かさの高さ、ht 全体の高さ、col かさの色、wm 光のあたたかさ（0 白 〜 1 電球色）、lum 明るさ、st 台（0 三脚・1 真ちゅうの棒・2 石の台）
const SHADEC = [[240, 226, 196], [146, 180, 168], [196, 92, 58], [78, 70, 82]];  // かさの色：生成り・青磁・れんが・墨
function lampOfU(u) {                  // 0〜1 の 6 つの数（丸み・すその広がり・高さ・色の深さ・光のあたたかさ・明るさ）→ ランプ
  let v = u.map((q) => clampv(q, 0, 1)), k = v[3] * 3, i = Math.min(2, Math.floor(k)), ramp = [[242, 230, 204], [222, 178, 112], [184, 88, 58], [84, 44, 48]];
  return { wt: 0.27 - 0.17 * v[1], wb: 0.24 + 0.17 * v[1], bu: 0.17 * v[0] * (1 - 0.4 * v[1]), hs: 0.34, ht: 0.6 + 0.4 * v[2], col: mixCol(ramp[i], ramp[i + 1], k - i), wm: v[4], lum: 0.3 + 0.7 * v[5], st: 1 };
}
function lightCol(wm) { return mixCol([206, 224, 255], [255, 170, 84], clampv(wm, 0, 1)); }
function shadePath(c, p) {             // かさの輪かく：上の口 → 横（まっすぐな線 + ふくらみ）→ 下の口
  let t = -p.ht, b = -p.ht + p.hs, x1 = p.wt + (p.wb - p.wt) / 3 + 1.5 * p.bu, x2 = p.wt + ((p.wb - p.wt) * 2) / 3 + 1.25 * p.bu, y1 = t + p.hs / 3 - 0.42 * p.bu, y2 = t + (p.hs * 2) / 3 + 0.1 * p.bu;
  c.beginPath(); c.moveTo(-p.wt, t); c.bezierCurveTo(-x1, y1, -x2, y2, -p.wb, b); c.quadraticCurveTo(0, b + 0.06, p.wb, b); c.bezierCurveTo(x2, y2, x1, y1, p.wt, t); c.quadraticCurveTo(0, t - 0.03, -p.wt, t); c.closePath();
}
function paintLamp(c, p, noGlow) {     // 台の下のまん中が (0, 0)、大きさ 1 の絵。c は 2D の描画コンテキスト
  let L = lightCol(p.wm), t = -p.ht, b = -p.ht + p.hs, mid = (t + b) / 2, g; c.lineCap = 'round'; c.lineJoin = 'round';
  if (!noGlow) {                       // 壁に広がるあかりと、棚に落ちるあかり
    c.save(); c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(0, mid, 0.05, 0, mid, 0.78); g.addColorStop(0, cssRgb(L, 0.5 * p.lum)); g.addColorStop(0.35, cssRgb(L, 0.2 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.8, mid - 0.8, 1.6, Math.min(1.6, -mid + 0.8)); 
    c.translate(0, 0.015); c.scale(1, 0.13); g = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.6); g.addColorStop(0, cssRgb(L, 0.55 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.62, -0.62, 1.24, 1.24); c.restore();
  }
  let metal = (w) => { let q = c.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, 'rgb(104,72,34)'); q.addColorStop(0.35, 'rgb(248,216,150)'); q.addColorStop(0.6, 'rgb(196,146,72)'); q.addColorStop(1, 'rgb(92,62,30)'); return q; };
  if (p.st === 0) {                    // 木の三脚
    for (let [x, q] of [[0, 'rgb(84,54,34)'], [-0.19, 'rgb(150,102,64)'], [0.19, 'rgb(122,80,50)']]) { c.strokeStyle = q; c.lineWidth = 0.034; c.beginPath(); c.moveTo(x * 0.1, b + 0.02); c.lineTo(x, x ? 0.005 : -0.03); c.stroke(); }
  } else if (p.st === 1) {             // 真ちゅうの棒と丸い台
    c.fillStyle = metal(0.018); c.fillRect(-0.013, b - 0.04, 0.026, -b + 0.03); c.fillStyle = metal(0.16); c.beginPath(); c.ellipse(0, 0, 0.155, 0.03, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,205,0.35)'; c.beginPath(); c.ellipse(-0.02, -0.008, 0.12, 0.016, 0, 0, 7); c.fill();
  } else {                             // 丸い石の台
    c.fillStyle = metal(0.016); c.fillRect(-0.012, b - 0.04, 0.024, 0.1); let th = Math.min(-0.03, b + 0.045); g = c.createLinearGradient(-0.12, 0, 0.13, 0); g.addColorStop(0, 'rgb(98,104,108)'); g.addColorStop(0.35, 'rgb(206,208,204)'); g.addColorStop(1, 'rgb(84,88,94)'); c.fillStyle = g; c.beginPath(); c.moveTo(-0.045, th); c.quadraticCurveTo(-0.17, th * 0.45, -0.1, 0.012); c.quadraticCurveTo(0, 0.034, 0.1, 0.012); c.quadraticCurveTo(0.17, th * 0.45, 0.045, th); c.closePath(); c.fill();
  }
  c.fillStyle = cssRgb(mixCol(L, [255, 255, 255], 0.5), 0.35 + 0.65 * p.lum); c.beginPath(); c.ellipse(0, b, p.wb * 0.97, 0.036, 0, 0, 7); c.fill();       // かさの下の口
  let lit = [0, 1, 2].map((i) => clampv((p.col[i] * (0.42 + 0.5 * p.lum) * (0.55 + 0.45 * (L[i] / 255))) + 26 * p.lum, 0, 255)), hot = mixCol(lit, L, 0.62 * p.lum), dk = mixCol(lit, [24, 16, 14], 0.42), wm = Math.max(p.wt, p.wb) + p.bu;
  shadePath(c, p); g = c.createLinearGradient(-wm, 0, wm, 0); g.addColorStop(0, cssRgb(dk)); g.addColorStop(0.28, cssRgb(lit)); g.addColorStop(0.5, cssRgb(hot)); g.addColorStop(0.74, cssRgb(lit)); g.addColorStop(1, cssRgb(dk)); c.fillStyle = g; c.fill();
  g = c.createRadialGradient(0, mid + 0.05, 0.01, 0, mid + 0.05, 0.26); g.addColorStop(0, cssRgb(mixCol(L, [255, 255, 240], 0.55), 0.62 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fill();
  c.strokeStyle = cssRgb(mixCol(lit, [255, 244, 220], 0.35), 0.85); c.lineWidth = 0.009; c.stroke();
}
function drawLamp(p, x, y, s, noGlow, al) { let c = drawingContext; c.save(); c.translate(x, y); c.scale(s, s); if (al !== undefined) c.globalAlpha = al; paintLamp(c, p, noGlow); c.restore(); }   // その場で描く（大きいランプ・動くランプ用）
let lampCache = new Map();             // 小さいランプは 1 度描いた絵を使い回す（たくさん並べても軽い）
function stampLamp(p, x, y, s, al, noGlow) {
  let k = [p.wt, p.wb, p.bu, p.hs, p.ht, p.wm, p.lum].map((v) => Math.round(v * 250)).join() + '|' + p.col.map(Math.round).join() + p.st + (noGlow ? 'n' : '') + Math.round(s), q = lampCache.get(k), d = Math.min(2, pixelDensity());
  if (!q) { if (lampCache.size > 900) lampCache.clear(); q = document.createElement('canvas'); q.width = Math.ceil(1.6 * s * d); q.height = Math.ceil(1.72 * s * d); let c = q.getContext('2d'); c.scale(s * d, s * d); c.translate(0.8, 1.6); paintLamp(c, p, noGlow); lampCache.set(k, q); }
  let c = drawingContext; c.save(); if (al !== undefined) c.globalAlpha = al; c.drawImage(q, x - 0.8 * s, y - 1.6 * s, 1.6 * s, 1.72 * s); c.restore();
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, ttl, xl, xt, yt) {  // 板・題（左上）・横軸の名前（右下）・目もり
  boardBox(g.x, g.y, g.w, g.h); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtN(+v.toPrecision(3), 2).replace(/\.?0+$/, '') || '0', gX(g, v), g.y + g.h + 5);
  textAlign(RIGHT, CENTER); for (let v of yt) text(fmtN(+v.toPrecision(3), 2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), g.x - 6, gY(g, v));
  note(ttl, g.x, g.y - 10, INK, 15); note(xl, g.x + g.w, g.y + g.h + 32, DIMC, 13, RIGHT);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }
function drawCurve(g, f, col, sw, n) { let pts = []; n = n || 160; for (let i = 0; i <= n; i++) { let q = g.x0 + ((g.x1 - g.x0) * i) / n; pts.push([gX(g, q), gY(g, f(q))]); } stroke(...col); strokeWeight(sw || 2); polyline(pts); }
function heatCol(t) { t = clampv(t, 0, 1); return t < 0.5 ? mixCol([44, 52, 62], [150, 92, 62], t * 2) : mixCol([150, 92, 62], [255, 214, 138], t * 2 - 1); }   // 低い（夕方の壁の色）→ 高い（あかりの色）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? OKC : BADC, 14, RIGHT); }
