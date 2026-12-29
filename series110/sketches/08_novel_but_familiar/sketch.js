// ============================================
// 08 新しすぎず、古すぎず ─ 見なれた形はほっとする。でも、見なれすぎると退屈。見たことのない形は目をひく。でも、離れすぎるととまどう。
// 模型：好み = 典型らしさ × 新しさ。見なれた形からの離れぐあい d で、典型らしさ = e^(−d²/2σ²)、新しさ = 1 − e^(−d²/2τ²)。山の場所は式で解ける：d*² = 2τ²·ln(1 + σ²/τ²)
// 形を見るたびに「見なれた形」が、その形のほうへ少し動く（慣れ）。だから、好みの山も動く。同じ変わった形を見続けると、はじめは好みが上がり、やがて下がる。
// この「中くらいがよい」という考え（逆 U 字）は、バーラインの本（1971）で有名になったが、その後の研究の結果は一致していない。ここは模型の世界の話。
// M 見せ方　↑↓ 慣れる速さ　← → 新しさの感じやすさ　クリック その形を見る　A 自動　R 最初から　S 画像を保存
// ============================================

const SIG8 = 0.42;                         // ★ 典型らしさの広がり σ
let tau8 = 0.2, eta8 = 0.12, home8 = null, seen8 = null, hist8 = [], way8 = 0, clock8 = 0, n8 = 0, autoOn = true, map8 = null, mapKey8 = '', start8 = null, glide8 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart8(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart8() { tau8 = 0.2; eta8 = 0.12; way8 = 0; autoOn = true; fresh8(); }
function fresh8() { home8 = [0.22, 0.3]; glide8 = home8.slice(); start8 = way8 ? null : [0.9, 0.78]; seen8 = way8 ? bestPlace(home8, tau8, home8) : start8.slice(); hist8 = [likeAt(gap8(seen8, home8), tau8)]; n8 = 0; clock8 = 0; }
function gap8(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
function typical(d) { return Math.exp((-d * d) / (2 * SIG8 * SIG8)); }
function novel(d, tau) { return 1 - Math.exp((-d * d) / (2 * tau * tau)); }
function peakAt(tau) { return Math.sqrt(2 * tau * tau * Math.log(1 + (SIG8 * SIG8) / (tau * tau))); }       // 好みがいちばん高くなる離れぐあい
function likeAt(d, tau) { let p = peakAt(tau); return (typical(d) * novel(d, tau)) / (typical(p) * novel(p, tau)); }   // 山の高さを 1 にそろえる
function getUsed(home, x, eta) { return [0, 1].map((k) => home[k] + eta * (x[k] - home[k])); }              // 見るたびに、見なれた形が x のほうへ割合 eta だけ動く
function bestPlace(home, tau, from) { let b = null, bv = -9; for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) { let q = [i / 40, j / 40], v = likeAt(gap8(q, home), tau) - 0.15 * Math.max(0, gap8(q, from) - 0.4) + 0.03 * (q[0] + 0.6 * q[1]); if (v > bv) { bv = v; b = q; } } return b; }   // 好みがいちばん高い形（輪の上のどこか。前に見た形から遠すぎず、右上へ少しひいき）
function lamp8(q) { return lampOfU([1 - q[0], 0.15 + 0.75 * q[0], 0.35 + 0.4 * q[0], q[1], 0.9, 0.85]); }   // 地図の場所 → ランプ（よこ：丸い → とがった、たて：淡い → 深い）
function see8(q) { seen8 = q; home8 = getUsed(home8, q, eta8); n8++; hist8.push(likeAt(gap8(q, home8), tau8)); if (hist8.length > 40) hist8.shift(); }

function draw() {
  hudTitle('新しすぎず、古すぎず：好みの山は、慣れると動く', 'M 見せ方（' + (way8 ? 'いつも、いま好きなものを' : '同じ形をくり返し') + '）　↑↓ 慣れる速さ（' + fmtN(eta8, 2) + '）　← → 新しさの感じやすさ（τ = ' + fmtN(tau8, 2) + '）　クリック その形を見る　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock8 += secStep(); if (autoOn && clock8 > 0.75) { clock8 = 0; if (n8 >= 26) { way8 = 1 - way8; fresh8(); } else see8(way8 ? bestPlace(home8, tau8, seen8) : start8 || seen8); } let k = 1 - Math.exp(-secStep() * 5); glide8 = glide8.map((v, i) => v + (home8[i] - v) * k);
  let s = Math.min(height - 190, width * 0.42), x2 = 32 + s + 40, w2 = width - x2 - 32; drawMap8(32, 128, s); drawTwo8(x2, 128, w2, height * 0.3); drawPlots8(x2, 128 + height * 0.3 + 46, w2, height - (128 + height * 0.3 + 46) - 86); footNote('この教材で決めた模型。好みの山がこの形になるとは限らない（人・もの・場面によって変わる）'); drawSelfTest();
}
function drawMap8(x, y, s) {
  let key8 = home8.map((v) => v.toFixed(4)).join() + tau8; if (key8 !== mapKey8) { mapKey8 = key8; if (!map8) { map8 = createGraphics(72, 72); map8.pixelDensity(1); } let c = map8.drawingContext; for (let i = 0; i < 72; i++) for (let j = 0; j < 72; j++) { c.fillStyle = cssRgb(mixCol(heatCol(likeAt(gap8([(i + 0.5) / 72, 1 - (j + 0.5) / 72], home8), tau8)), [30, 24, 22], 0.35)); c.fillRect(i, j, 1, 1); } }
  note('形の地図。明るい輪 = いま、いちばん好かれる離れぐあい', x, y - 10, INK, 15); image(map8, x, y, s, s); let P = (q) => [x + q[0] * s, y + s - q[1] * s]; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { let q = [(i + 0.5) / 5, (j + 0.5) / 5], [px, py] = P(q); stampLamp(lamp8(q), px, py + s * 0.075, s * 0.16, 0.95, true); }
  let h = P(glide8); noFill(); stroke(...SAGEC); strokeWeight(4); circle(h[0], h[1], 26); line(h[0] - 7, h[1], h[0] + 7, h[1]); line(h[0], h[1] - 7, h[0], h[1] + 7); let q = P(seen8); stroke(...INK); strokeWeight(3); circle(q[0], q[1], s * 0.15); note('＋ 見なれた形', x, y + s + 22, SAGEC, 14); note('○ いま見ている形', x + 120, y + s + 22, INK, 14); note('→ とがった、↑ 深い色', x + s, y + s + 22, DIMC, 13, RIGHT);
}
function drawTwo8(x, y, w, h) {
  let hw = w / 2 - 8, d = gap8(seen8, home8), v = likeAt(d, tau8); [[x, '見なれた形', glide8, SAGEC], [x + w / 2 + 8, 'いま見ている形（' + n8 + ' 回目）', seen8, INK]].forEach(([a, t, q, c]) => { note(t, a, y - 10, c, 15); wallBox(a, y, hw, h, y + h - 44, () => drawLamp(lamp8(q), a + hw / 2, y + h - 28, Math.min(hw * 0.8, h * 0.82))); }); note('離れぐあい ' + fmtN(d, 2) + '　→　好み ' + fmtN(v, 2) + (d > peakAt(tau8) + 0.02 ? '（まだ、とまどう側）' : d < peakAt(tau8) - 0.02 ? '（もう、退屈の側）' : '（ちょうどよい）'), x, y + h + 22, GLOWC, 15);
}
function drawPlots8(x, y, w, h) {
  let gw = (w - 60) / 2, g = { x: x + 26, y: y + 10, w: gw, h, x0: 0, x1: 1.1, y0: 0, y1: 1.08 }; plotAxes(g, '離れぐあいと好み', '見なれた形からの離れぐあい →', [0, 0.5, 1], [0, 1]); drawCurve(g, typical, mixCol(SAGEC, BOARD, 0.25), 2); drawCurve(g, (d) => novel(d, tau8), mixCol(MISTC, BOARD, 0.25), 2); drawCurve(g, (d) => likeAt(d, tau8), GLOWC, 4); let d = gap8(seen8, home8), p = peakAt(tau8); stroke(...GLOWC); strokeWeight(1.5); dashed(true); line(gX(g, p), gY(g, 0), gX(g, p), gY(g, 1)); dashed(false); noStroke(); fill(...INK); circle(gX(g, d), gY(g, likeAt(d, tau8)), 13); note('典型らしさ', gX(g, 0.03), gY(g, 0.88), SAGEC, 12); note('新しさ', gX(g, 1.07), gY(g, 0.9), MISTC, 12, RIGHT); note('好み', gX(g, p) + 6, gY(g, 0.5), GLOWC, 13);
  let q = { x: x + 26 + gw + 34, y: y + 10, w: gw, h, x0: 0, x1: 40, y0: 0, y1: 1.08 }; plotAxes(q, '見た回数と好み', '回数 →', [0, 10, 20, 30], [0, 1]); stroke(...CLAYC); strokeWeight(3); polyline(hist8.map((v, i) => [gX(q, i), gY(q, v)])); noStroke(); fill(...CLAYC); circle(gX(q, hist8.length - 1), gY(q, hist8[hist8.length - 1]), 10); if (!way8 && hist8.length > 3) note('上がって、やがて下がる', q.x + q.w - 8, q.y + 18, DIMC, 12, RIGHT); if (way8) note('いつも高い。でも、形は変わり続ける', q.x + q.w - 8, gY(q, 0.12), DIMC, 12, RIGHT);
}
function mousePressed() { let s = Math.min(height - 190, width * 0.42); if (inBox(32, 128, s, s)) { let q = [(mouseX - 32) / s, 1 - (mouseY - 128) / s]; if (start8 && gap8(start8, q) < 0.06) q = start8; else hist8 = []; start8 = q; autoOn = false; see8(q); } }
function keyPressed() {
  if (key === 'm' || key === 'M') { way8 = 1 - way8; autoOn = true; fresh8(); }
  if (key === UP_ARROW || key === DOWN_ARROW) { eta8 = clampv(eta8 + (key === UP_ARROW ? 0.04 : -0.04), 0.04, 0.4); fresh8(); }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { tau8 = clampv(tau8 + (key === RIGHT_ARROW ? 0.04 : -0.04), 0.08, 0.4); fresh8(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock8 = 0; }
  if (key === 'r' || key === 'R') restart8();
  if (key === 's' || key === 'S') saveCanvas('novel_but_familiar', 'png');
  return false;
}

// やってみよう
// 1. 同じ形をくり返すとき、好みがいちばん高くなるのは何回目？　↑ で慣れを速くすると？
// 2. M で「いつも、いま好きなものを」にすると、見なれた形はどこへ動いていく？　流行に似ている？
// 3. ← → で τ を変えると、ちょうどよい離れぐあいはどう動く？
// 4. ★ この模型に合わない例を 1 つ考えよう（いつまでも飽きない形、一度も好きになれない形）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = [0.08, 0.2, 0.4].every((t) => { let b = 0; for (let i = 0; i <= 4000; i++) if (likeAt(i / 2000, t) > likeAt(b, t)) b = i / 2000; return near(b, peakAt(t), 0.002) && b > 0.05; }); check('好みの山の場所は、式 d* = √(2τ²·ln(1 + σ²/τ²)) と、細かくさがした結果が合う', ok);
  check('見なれた形そのもの（d = 0）の好みは 0、遠すぎても 0 に近い。山の高さは 1', near(likeAt(0, 0.2), 0, 1e-12) && likeAt(2.2, 0.2) < 0.01 && near(likeAt(peakAt(0.2), 0.2), 1, 1e-12)); let mono = true; for (let i = 1; i <= 100; i++) if (!(typical(i / 100) < typical((i - 1) / 100) && novel(i / 100, 0.2) > novel((i - 1) / 100, 0.2))) mono = false; check('離れるほど、典型らしさは下がり、新しさは上がる', mono);
  let h = [0.22, 0.3], x = [0.9, 0.78], D = gap8(h, x), v = [likeAt(D, 0.2)], cl = true; for (let n = 1; n <= 30; n++) { h = getUsed(h, x, 0.12); if (!near(gap8(h, x), D * Math.pow(0.88, n), 1e-9)) cl = false; v.push(likeAt(gap8(h, x), 0.2)); } check('同じ形を n 回見ると、離れぐあいは (1 − η)ⁿ 倍になる', cl);
  let k = argMax(v), want = Math.log(peakAt(0.2) / D) / Math.log(0.88), up = v.slice(0, k + 1).every((q, i, a) => !i || q > a[i - 1]), dn = v.slice(k).every((q, i, a) => !i || q < a[i - 1]); check('好みは 1 度上がって、そのあと下がる。頂上は ' + k + ' 回目（式では ' + fmtN(want, 1) + ' 回）', k > 1 && k < 29 && up && dn && Math.abs(k - want) <= 1);
  let a = [0.3, 0.3], b = getUsed(a, [0.9, 0.3], 0.3), pa = 0, pb = 0; for (let i = 0; i <= 1000; i++) { let q = [0.3 + i / 1000, 0.3]; if (likeAt(gap8(q, a), 0.2) > likeAt(gap8([0.3 + pa, 0.3], a), 0.2)) pa = i / 1000; if (q[0] > b[0] && likeAt(gap8(q, b), 0.2) > likeAt(gap8([Math.max(b[0], 0.3 + pb), 0.3], b), 0.2)) pb = i / 1000; } check('慣れると、好みの山は見た形のほうへ、見なれた形と同じだけ動く（' + fmtN(pb - pa, 2) + '）', near(pb - pa, 0.18, 0.003));
  reportSelfTest();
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
