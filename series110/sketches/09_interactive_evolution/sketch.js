// ============================================
// 09 選んで育てるランプ（対話型進化計算と、予測による手助け）─ 9 個のランプを見て点数をつける → よかった 3 個を親にして、まぜて少し変えた子を作る → また見る。
// 人が見られる数は少ない（疲れると、点数もあてにならなくなる）。そこで、これまでの点数から好みを予測し、作った 80 個の子のうち、よさそうな 8 個だけを見せる。
// 「人が見た数」で、ふつうに育てる方法とくらべる。くらべるのは人の好みの代わりの合成の評価者（6 個のつまみに、ひみつの理想がある）。
// U あなたが選ぶ（クリックで選んで、スペースで次へ）　← → 疲れやすさ　N 別の評価者　A 自動　R 最初から　S 画像を保存
// ============================================

const KID = 80, MIX9 = 0.13, GOAL9 = 0.9;  // ★ 予測でしぼる前の子の数、変える大きさ、ゴール（満足 0.9）
let tired9 = 1, seed9 = 9, lanes9 = [], mine9 = null, tally9 = [], clock9 = 0, autoOn = true;
const TIRE = [0, 0.0015, 0.004];           // 1 個見るごとに、点数のふらつきが少しずつふえる

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart9(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart9() { tired9 = 1; seed9 = 9; mine9 = null; autoOn = true; fresh9(); tally9 = []; }
function fresh9() { lanes9 = [0, 1].map((p) => newEvo(seed9, p === 1, TIRE[tired9])); clock9 = 0; }
function hidden9(seed) {                   // 合成の評価者：6 個のつまみの理想と、こだわりの強さ。満足は 0〜1（この教材で決めた模型）
  rngPush(seed * 7 + 5); let c = [], w = []; for (let i = 0; i < 6; i++) { c.push(0.1 + 0.8 * rnd()); w.push(0.8 + 0.8 * rnd()); } rngPop(); return (u) => Math.exp(-u.reduce((s, v, i) => s + w[i] * (v - c[i]) ** 2, 0));
}
function newEvo(seed, help, tire) { rngPush(seed * 1000 + 1); let q = { seed, help, tire, like: hidden9(seed), pop: [], xs: [], ys: [], best: 0, top: null, line: [], hit: 0, gen: 0, rs: 0 }; for (let i = 0; i < 9; i++) q.pop.push([0, 0, 0, 0, 0, 0].map(() => rnd())); q.rs = rngState; rngPop(); return q; }
function kidOf(par) { let a = par[rndInt(par.length)], b = par[rndInt(par.length)]; return a.map((v, i) => clampv((rnd() < 0.5 ? v : b[i]) + MIX9 * randn(), 0, 1)); }   // まぜて（つまみごとに、どちらかの親から）、少し変える
function breed(q, par) {                   // 次の 9 個：いちばんよかった親 + 子 8 個
  let out = [par[0]]; if (!q.help) { while (out.length < 9) out.push(kidOf(par)); return out; }
  let gp = gpRate(q.xs.slice(-54), q.ys.slice(-54), 0.6, 0.1, 0.35), ks = []; for (let i = 0; i < KID; i++) { let k = kidOf(par); ks.push([k, gp(k).mu]); } ks.sort((a, b) => b[1] - a[1]); return out.concat(ks.slice(0, 8).map((k) => k[0]));
}
function lookAt9(q) { q.marks = q.pop.map((u) => q.like(u) + (0.05 + q.tire * q.xs.length) * randn()); q.pop.forEach((u, i) => { q.xs.push(u); q.ys.push(q.marks[i]); if (q.like(u) > q.best) { q.best = q.like(u); q.top = u; } }); q.gen++; q.line.push([q.xs.length, q.best]); if (!q.hit && q.best >= GOAL9) q.hit = q.xs.length; }   // 9 個を見て、点数をつける
function advance9(q) { rngPush(q.rs); if (q.gen) { let ord = q.marks.map((v, i) => i).sort((i, j) => q.marks[j] - q.marks[i]); q.pop = breed(q, ord.slice(0, 3).map((i) => q.pop[i])); } lookAt9(q); q.rs = rngState; rngPop(); }
function countTo(seed, help, tire, cap) { let q = newEvo(seed, help, tire); while (!q.hit && q.xs.length < cap) advance9(q); return q.hit || cap; }   // ゴールまでに見た数（着かなければ cap）
function newMine() { rngPush(909); let q = { help: true, pop: [], xs: [], ys: [], on: new Array(9).fill(false), gen: 0, rs: 0 }; for (let i = 0; i < 9; i++) q.pop.push([0, 0, 0, 0, 0, 0].map(() => rnd())); q.rs = rngState; rngPop(); return q; }
function nextMine(q) { if (!q.on.some((v) => v)) return; rngPush(q.rs); q.pop.forEach((u, i) => { q.xs.push(u); q.ys.push(q.on[i] ? 1 : 0); }); q.pop = breed(q, q.pop.filter((u, i) => q.on[i])); q.on.fill(false); q.gen++; q.rs = rngState; rngPop(); }

function draw() {
  hudTitle('選んで育てるランプ：人が見る数を、予測でへらす', (mine9 ? 'クリック 気に入ったランプ（いくつでも）　スペース 次の世代　U もどる' : 'U あなたが選ぶ　← → 疲れやすさ（' + ['なし', 'ふつう', '疲れやすい'][tired9] + '）　N 別の評価者') + '　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock9 += secStep(); if (mine9) { drawMine(); drawSelfTest(); return; } if (autoOn && clock9 > 1.1) { clock9 = 0; if (lanes9.every((q) => q.hit && q.gen > 2) || lanes9[0].gen > 13) { if (++seed9 % 1000 === 0) seed9 = 1; fresh9(); } else lanes9.forEach((q) => { if (!q.hit) advance9(q); }); }
  if (tally9.length < 60 && frameCount % 2) tally9.push([0, 1].map((p) => countTo(2000 + tally9.length, p === 1, TIRE[tired9], 180)));
  let w1 = width * 0.56, lh = (height - 176 - 52) / 2; lanes9.forEach((q, i) => drawLane(q, 32, 132 + i * (lh + 44), w1, lh, i)); drawRace(32 + w1 + 62, 132, width - w1 - 126, height * 0.34); drawTally9(32 + w1 + 62, 132 + height * 0.34 + 82, width - w1 - 126, height - (132 + height * 0.34 + 82) - 90); footNote('点数をつけているのは合成の評価者。好みは、この教材で決めた模型'); drawSelfTest();
}
function drawLane(q, x, y, w, h, i) {
  let cw = (w - h * 0.78) / 5, ch = h / 2, bx = x + w - h * 0.72; note(i ? '② 予測でしぼる：' + KID + ' 個の子から、よさそうな 8 個だけ見せる' : '① ふつうに育てる：8 個の子を、そのまま見せる', x, y - 10, i ? GLOWC : MISTC, 15); note('人が見た数 ' + q.xs.length, x + w, y - 10, INK, 15, RIGHT);
  for (let r = 0; r < 2; r++) wallBox(x, y + r * ch, cw * 5, ch - 6, y + (r + 1) * ch - 42, () => { for (let k = r * 5; k < Math.min(9, r * 5 + 5); k++) stampLamp(lampOfU(q.pop[k]), x + ((k % 5) + 0.5) * cw, y + (r + 1) * ch - 34, Math.min(cw * 1.1, ch * 0.68)); });
  if (q.marks) { let ord = q.marks.map((v, k) => k).sort((a, b) => q.marks[b] - q.marks[a]); q.marks.forEach((v, k) => { let X = x + (k % 5) * cw, Y = y + Math.floor(k / 5) * ch; note(fmtN(10 * clampv(v, 0, 1), 1), X + cw / 2, Y + ch - 12, ord.indexOf(k) < 3 ? GLOWC : INK, 13, CENTER); if (ord.indexOf(k) < 3) frameSel(X + 3, Y + 3, cw - 6, ch - 12, GLOWC, 2); }); }
  wallBox(bx, y, h * 0.72, h - 6, y + h - 54, () => { if (q.top) drawLamp(lampOfU(q.top), bx + h * 0.36, y + h - 38, h * 0.66); }); note(q.hit ? 'ゴール！ ' + q.hit + ' 個で到着' : 'いちばんの満足 ' + fmtN(q.best, 2), bx + h * 0.36, y + 22, q.hit ? OKC : INK, 14, CENTER);
}
function drawRace(x, y, w, h) {
  let g = { x, y, w, h, x0: 0, x1: Math.max(90, ...lanes9.map((q) => q.xs.length)), y0: 0, y1: 1 }; plotAxes(g, '見た数と、これまででいちばんの満足', '人が見た数 →', [0, 30, 60, 90], [0, 0.5, 1]); stroke(...OKC); strokeWeight(1.5); dashed(true); line(x, gY(g, GOAL9), x + w, gY(g, GOAL9)); dashed(false); lanes9.forEach((q, i) => { let c = i ? GLOWC : MISTC; stroke(...c); strokeWeight(3); polyline(q.line.map(([n, v]) => [gX(g, n), gY(g, v)])); noStroke(); fill(...c); q.line.forEach(([n, v]) => circle(gX(g, n), gY(g, v), 7)); });
}
function drawTally9(x, y, w, h) {
  let n = tally9.length, m = [0, 1].map((p) => meanOf(tally9.map((t) => t[p]))), win = tally9.filter((t) => t[1] < t[0]).length, tie = tally9.filter((t) => t[1] === t[0]).length, U = (w - 60) / 110; note('ちがう評価者 ' + n + ' 人でくらべると（ゴールまでに見た数）', x, y - 10, INK, 15); boardBox(x, y, w, h); [0, 30, 60, 90].forEach((v) => note(v + ' 個', x + 14 + v * U, y + h - 9, DIMC, 12));
  [0, 1].forEach((p) => { let yy = y + 22 + p * (h * 0.36), c = p ? GLOWC : MISTC; tally9.forEach((t, i) => { noStroke(); fill(...c, 110); circle(x + 14 + Math.min(110, t[p]) * U, yy + 6 + ((i * 7) % 11) * h * 0.018, 6); }); stroke(...c); strokeWeight(4); let q = x + 14 + Math.min(110, m[p]) * U; line(q, yy - 4, q, yy + h * 0.24); note((p ? '② 平均 ' : '① 平均 ') + fmtN(m[p], 0) + ' 個', q + 8, yy + h * 0.26, c, 15); }); note('予測が早い ' + win + ' 人・同じ ' + tie + ' 人・遅い ' + (n - win - tie) + ' 人', x, y + h + 24, INK, 15); note('いつも得をするわけではない', x, y + h + 46, DIMC, 13);
}
function mineBox(i) { let w = (width - 64) / 5, h = (height - 200) / 2; return [32 + (i % 5) * w, 128 + Math.floor(i / 5) * h, w - 8, h - 8]; }
function drawMine() {
  mine9.pop.forEach((u, i) => { let [x, y, w, h] = mineBox(i), hot = inBox(x, y, w, h); wallBox(x, y, w, h, y + h - 52, () => drawLamp(lampOfU(u), x + w / 2, y + h - 34, Math.min(w, h * 0.78))); if (mine9.on[i] || hot) frameSel(x + 2, y + 2, w - 4, h - 4, mine9.on[i] ? GLOWC : RIMC, 3); }); let [x, y, w, h] = mineBox(9); boardBox(x, y, w, h); note('第 ' + (mine9.gen + 1) + ' 世代', x + 16, y + 34, GLOWC, 20); note('見た数 ' + (mine9.xs.length + 9), x + 16, y + 64, INK, 16); para('あなたの回答から、次に見せる 9 個が決まる。回答はこの画面の中だけで使い、保存も判定もしない', x + 16, y + 100, w - 32, DIMC, 13); if (mine9.gen > 5) para('疲れてきたら、休もう。人の目はいちばん大事な道具', x + 16, y + 190, w - 32, CLAYC, 13); footNote('あなたの回答モード（合成の評価者は休み）');
}
function mousePressed() { if (!mine9) return; for (let i = 0; i < 9; i++) if (inBox(...mineBox(i))) mine9.on[i] = !mine9.on[i]; }
function keyPressed() {
  if (key === 'u' || key === 'U') { mine9 = mine9 ? null : newMine(); clock9 = 0; }
  if (key === ' ') { if (mine9) nextMine(mine9); else { lanes9.forEach((q) => { if (!q.hit) advance9(q); }); autoOn = false; } }
  if (!mine9 && (key === RIGHT_ARROW || key === LEFT_ARROW)) { tired9 = clampv(tired9 + (key === RIGHT_ARROW ? 1 : -1), 0, 2); tally9 = []; fresh9(); }
  if (key === 'n' || key === 'N') { if (mine9) mine9 = newMine(); else { seed9++; fresh9(); } }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock9 = 0; }
  if (key === 'r' || key === 'R') restart9();
  if (key === 's' || key === 'S') saveCanvas('interactive_evolution', 'png');
  return false;
}

// やってみよう
// 1. U で、あなたが選ぶ側になろう。何世代くらいで「もういいかな」と思う？　それが疲れ
// 2. ← → で疲れやすさを変えると、①と②の平均はどう変わる？
// 3. 予測のほうが遅い評価者もいる。N で探して、何が起きているか見よう
// 4. ★ KID を 9 にすると（しぼらないのとほぼ同じ）、②の得はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = [], b = []; for (let s = 0; s < 40; s++) { a.push(countTo(100 + s, false, TIRE[1], 180)); b.push(countTo(100 + s, true, TIRE[1], 180)); } let ma = meanOf(a), mb = meanOf(b), win = a.filter((v, i) => b[i] < v).length, lose = a.filter((v, i) => b[i] > v).length; check('40 人の合成の評価者の平均で、予測でしぼるほうが見る数が少ない（' + fmtN(ma, 0) + ' → ' + fmtN(mb, 0) + ' 個）', mb < 0.9 * ma);
  check('早い人のほうが、遅い人より多い（' + win + ' 人と ' + lose + ' 人）。でも、遅い人もいる', win > lose + 5 && lose > 0); check('見た数は 9 の倍数で、上限をこえない', a.concat(b).every((v) => v % 9 === 0 && v >= 9 && v <= 180));
  let q = newEvo(5, true, 0), ok = true, up = true; for (let i = 0; i < 6; i++) { advance9(q); if (q.pop.length !== 9 || !q.pop.every((u) => u.length === 6 && u.every((v) => v >= 0 && v <= 1))) ok = false; if (i && q.line[i][1] < q.line[i - 1][1]) up = false; } check('つまみはいつも 0〜1。いちばんの満足は下がらない', ok && up && q.line.length === 6);
  let k = [], y = [], f = hidden9(8); rngPush(88); for (let i = 0; i < 40; i++) { let u = [0, 0, 0, 0, 0, 0].map(() => rnd()); k.push(u); y.push(f(u)); } let gp = gpRate(k, y, 0.6, 0.1, 0.35), e = 0, z = 0, m = meanOf(y); for (let i = 0; i < 200; i++) { let u = [0, 0, 0, 0, 0, 0].map(() => rnd()); e += (gp(u).mu - f(u)) ** 2; z += (m - f(u)) ** 2; } rngPop(); check('見ていないランプの満足の予測は、「平均を答える」よりずれが小さい（2 乗誤差の比 ' + fmtN(e / z, 2) + '）', e < 0.6 * z);
  let c = newEvo(5, true, 0); for (let i = 0; i < 6; i++) advance9(c); check('同じ種なら同じ結果', JSON.stringify(c.line) === JSON.stringify(q.line));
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
