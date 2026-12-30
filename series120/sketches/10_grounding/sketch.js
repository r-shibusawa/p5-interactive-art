// ============================================
// 10 伝わったか確かめる ─ 「赤い箱を左へ」。うるさい所では、聞きちがえが起きる。毎回「赤い箱ですね？」と確かめるのは、手間？ それとも近道？
// ① 確かめない：まちがいは、やってしまってから見つかり、直すのに K 手かかる。② 聞き返す：1 回ごとに c 手かけて確かめ、まちがいは全部見つかる。③ ことばに混ぜる：「左へ、赤い箱を置きますね」。手間は小さいが、7 割しか見つからない。
// 1 つ伝わるまでの手数の平均は、同じことをくり返す式で決まる：① (1 + eK) ÷ (1 − e)　② (1 + c) ÷ (1 − e)。だから e = c ÷ K をこえると、確かめるほうが早い。
// ← → 聞きちがえの割合 e　↑↓ 直す手間 K　Z X 聞き返しの手間 c　1〜3 演じるやり方　N もう 1 回　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const FIND10 = 0.7, SOFT10 = 0.3;        // ★ ③ でまちがいに気づく割合と、手間（手）
const WAY10 = ['確かめない', '聞き返す', 'ことばに混ぜる'], TINT10 = [['赤い箱', [214, 96, 100]], ['青い箱', [96, 134, 190]], ['黄色い箱', [246, 200, 108]]], SIDE10 = ['左', '右'];
let err10, fix10, ask10, way10, seed10, play10, clock10, count10, put10;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { err10 = 0.25; fix10 = 5; ask10 = 0.6; way10 = 1; seed10 = 0; seedRng(130); fresh10(); }
function fresh10() { count10 = WAY10.map(() => [0, 0]); put10 = []; next10(); }

// ---- 手数の計算
function mean10(way, e, K, c) { return way === 0 ? (1 + e * K) / (1 - e) : way === 1 ? (1 + c) / (1 - e) : (1 + SOFT10 + e * (1 - FIND10) * K) / (1 - e); }   // 1 つ正しく終わるまでの手数の平均
function run10(way, e, K, c) {           // くじで 1 回。台本（だれが、何を言い、何手かかったか）も返す
  let steps = [], T = 0, add = (kind, cost, o) => { steps.push({ kind, at: T, cost, ...o }); T += cost; };
  for (let k = 0; k < 60; k++) {
    let bad = k < 59 && rnd() < e, u = rnd(); add('say', 1, { bad }); if (way === 1) { add('ask', c, { bad }); if (!bad) break; } else if (way === 2) { let seen = bad && u < FIND10; add('soft', SOFT10, { bad, seen }); if (!bad) break; if (!seen) { add('oops', K, { bad }); } } else { if (!bad) break; add('oops', K, { bad }); }
  }
  add('done', 0, {}); return { steps, T };
}
function cross10(a, b, K, c) {           // 2 つのやり方が同じ手数になる e（なければ −1）。分母は同じなので、分子だけくらべればよい
  let part = (w) => (w === 0 ? [1, K] : w === 1 ? [1 + c, 0] : [1 + SOFT10, (1 - FIND10) * K]), p = part(a), q = part(b), d = p[1] - q[1]; if (Math.abs(d) < 1e-12) return -1; let e = (q[0] - p[0]) / d; return e >= 0 && e < 1 ? e : -1;
}
function best10(e, K, c) { return argMax([0, 1, 2].map((w) => -mean10(w, e, K, c))); }
function next10() {
  seed10++; let want = [rndInt(3), rndInt(2)], r = run10(way10, err10, fix10, ask10); r.want = want; r.wrong = r.steps.map(() => (rnd() < 0.6 ? [(want[0] + 1 + rndInt(2)) % 3, want[1]] : [want[0], 1 - want[1]])); play10 = r; clock10 = 0; for (let w = 0; w < 3; w++) for (let i = 0, n = count10[w][0] ? 60 : 3000; i < n; i++) { count10[w][0]++; count10[w][1] += run10(w, err10, fix10, ask10).T; }
}

function draw() {
  clock10 += frameSec() * 0.85; let showT = play10.steps.reduce((s, q) => s + len10(q), 0); if (clock10 > showT + 1.2) { put10.push(play10.want); if (put10.length > 9) put10.shift(); if (autoOn && seed10 % 3 === 0) { way10 = (way10 + 1) % 3; if (way10 === 0) { err10 = err10 > 0.3 ? 0.1 : err10 + 0.15; count10 = WAY10.map(() => [0, 0]); } } next10(); }
  printBg(); hudTitle('伝わったか確かめる', '← → 聞きちがえの割合　↑↓ 直す手間　Z X 聞き返しの手間　1〜3 演じるやり方　N もう 1 回　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.55), H = height - 124; stage10(30, 84, W, H); board10(W + 46, 84, width - W - 76, H); autoBadge(); drawSelfTest();
}
function len10(q) { return q.kind === 'say' ? 1.5 : q.kind === 'done' ? 1 : q.kind === 'oops' ? 2.2 : 1.2; }   // 演じる秒
function name10(w) { return TINT10[w[0]][0] + 'を' + SIDE10[w[1]] + 'へ'; }
function stage10(x, y, w, h) {
  theater(x, y, w, h); drawChips(WAY10, way10, x + 60, y + 40); let t = clock10, i = 0; while (i < play10.steps.length - 1 && t > len10(play10.steps[i])) { t -= len10(play10.steps[i]); i++; } let q = play10.steps[i], j = i; while (j > 0 && play10.steps[j].kind !== 'say') j--; let got = play10.steps[j].bad ? play10.wrong[j] : play10.want, s = h * 0.5, fy = y + h * 0.95, px = x + w * 0.24, rx = x + w * 0.76, act = q.kind, ty = y + h * 0.6;
  noStroke(); fill(96, 58, 56); for (let k of [0, 1]) rect(x + w * (0.4 + 0.12 * k) - 4, ty + 34, w * 0.1, 10, 4); for (let k of [0, 1]) say(SIDE10[k], x + w * (0.4 + 0.12 * k) + w * 0.05 - 4, ty + 62, KAMI, 14, CENTER); let box = (v, a) => { let X = x + w * (0.4 + 0.12 * v[1]) + w * 0.05 - 4; fill(...TINT10[v[0]][1], a); stroke(...INK, a); strokeWeight(2); rect(X - 22, ty - 10, 44, 44, 5); line(X - 22, ty + 4, X + 22, ty + 4); };
  if (act === 'oops') { box(got, 255); if (t > 1) { stroke(...ROSED); strokeWeight(6); let X = x + w * (0.4 + 0.12 * got[1]) + w * 0.05 - 4; line(X - 26, ty - 14, X + 26, ty + 38); line(X + 26, ty - 14, X - 26, ty + 38); } } else if (act === 'done') box(play10.want, 255); let busy = act === 'oops' || act === 'done', no = (act === 'ask' || (act === 'soft' && q.seen)) && q.bad && t > 0.6;
  puppet(px, fy, s, { look: [busy ? 0.6 : 0.85, busy ? 0.5 : 0], turn: no ? Math.sin(t * 14) : 0.4, talk: act === 'say' && t < 1 ? Math.abs(Math.sin(t * 15)) : 0, nod: act === 'done' || ((act === 'ask' || act === 'soft') && !q.bad && t > 0.6) ? Math.max(0, Math.sin(t * 9)) : 0 }); puppet(rx, fy, s, { bot: true, look: [busy ? -0.6 : -0.85, busy ? 0.5 : 0], turn: -0.4, talk: act === 'ask' || act === 'soft' ? Math.abs(Math.sin(t * 15)) : 0, armL: busy ? [2.9, 2.7] : undefined, lamp: act === 'oops' && t > 1 ? 1 : 0.2, lampCol: act === 'oops' ? ROSE : MINT });
  if (act === 'say') { bubble(px - 104, y + 92, 208, 48, [255, 252, 243], -1); say('「' + name10(play10.want) + '」', px, y + 123, INK, 17, CENTER); let n = Math.round(err10 * 40); for (let k = 0; k < n; k++) { let a = k * 2.4 + t * 2, r = 12 + ((k * 13) % 46); stroke(255, 230, 190, 170); strokeWeight(2); line(x + w * 0.5 + 1.5 * r * Math.cos(a) - 3, y + 122 + 0.55 * r * Math.sin(a) + 3, x + w * 0.5 + 1.5 * r * Math.cos(a) + 3, y + 122 + 0.55 * r * Math.sin(a) - 3); } if (t > 0.9) { bubble(rx - 104, y + 92, 208, 48, q.bad ? [250, 214, 206] : [206, 238, 224], 1); say((q.bad ? '？ ' : '') + name10(got), rx, y + 123, INK, 17, CENTER); } }
  if (act === 'ask' || act === 'soft') { bubble(rx - 118, y + 92, 236, 48, [206, 238, 224], 1); say(act === 'ask' ? '「' + name10(got) + '、ですね？」' : '「では、' + name10(got) + '…」', rx, y + 123, INK, 16, CENTER); if (t > 0.6) { let c = !q.bad ? ['うん', [255, 252, 243]] : act === 'ask' || q.seen ? ['ちがう、ちがう', [250, 214, 206]] : ['（気づかない）', [230, 214, 226]]; bubble(px - 80, y + 92, 160, 44, c[1], -1); say(c[0], px, y + 121, INK, 16, CENTER); } } if (act === 'oops' && t > 1) { bubble(px - 88, y + 92, 176, 44, [250, 214, 206], -1); say('あ、それじゃない', px, y + 121, INK, 16, CENTER); } if (act === 'done') say('できた！　' + fmtN(play10.T, 1) + ' 手', x + w * 0.5, y + 124, SPOT, 22, CENTER);
  let bx = x + 62, bw = w - 124, by = y + h - 30, U = Math.max(8, play10.T), acc = 0; noStroke(); fill(60, 30, 60, 170); rect(bx, by, bw, 16, 5); play10.steps.forEach((v, k) => { if (k > i) return; let f = k < i ? 1 : clampv(t / len10(v), 0, 1); noStroke(); fill(...(v.kind === 'say' ? SPOT : v.kind === 'oops' ? ROSE : MINT)); rect(bx + (bw * v.at) / U, by, Math.max(0, (bw * v.cost * f) / U - 1.5), 16, 3); });
}
function board10(x, y, w, h) {
  let X = x + 16; sheet(x, y, w, h, '1 つ伝わるまでの手数（平均）'); let g = { x: X + 34, y: y + 54, w: w - 66, h: h * 0.42, x0: 0, x1: 0.6, y0: 0, y1: 10 }, xs = rangeN(61).map((i) => i / 100), cols = [ROSE, MINTD, SPOTD]; plotAxes(g, '聞きちがえの割合 e', '手', [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6], [0, 2, 4, 6, 8, 10]); WAY10.forEach((_, k) => drawCurve(g, xs.map((e) => mean10(k, e, fix10, ask10)), cols[k], k === way10 ? 4.5 : 2.5, xs));
  let e1 = cross10(0, 1, fix10, ask10), e2 = cross10(1, 2, fix10, ask10); if (e1 > 0 && e1 < 0.6) { stroke(...DIMC); strokeWeight(1.5); drawingContext.setLineDash([4, 4]); line(gX(g, e1), g.y, gX(g, e1), g.y + g.h); drawingContext.setLineDash([]); say('c ÷ K = ' + fmtN(e1), gX(g, e1) + 5, g.y + 38, DIMC, 13); } stroke(...INK); strokeWeight(1.5); line(gX(g, err10), g.y, gX(g, err10), g.y + g.h); noStroke(); fill(255, 252, 243); rect(g.x + 8, g.y + 48, 150, 66, 4); legend(g.x + 14, g.y + 62, WAY10.map((n, k) => [cols[k], n]));
  let y1 = g.y + g.h + 66; say('e = ' + fmtN(err10) + '　直す手間 K = ' + fmtN(fix10, 0) + '　聞き返す手間 c = ' + fmtN(ask10, 1), X, y1, INK, 14); say('式', x + w - 100, y1 + 26, DIMC, 13, RIGHT); say('くじ', x + w - 16, y1 + 26, DIMC, 13, RIGHT); let b = best10(err10, fix10, ask10); WAY10.forEach((n, k) => { let Y = y1 + 52 + k * 28; if (k === b) { noStroke(); fill(224, 244, 234); rect(X - 6, Y - 19, w - 20, 27, 6); } say((k + 1) + ' ' + n + (k === b ? '　← いちばん早い' : ''), X, Y, INK, 14); say(fmtN(mean10(k, err10, fix10, ask10)), x + w - 100, Y, cols[k], 16, RIGHT); say(fmtN(count10[k][1] / count10[k][0]), x + w - 16, Y, INK, 16, RIGHT); });
  let y2 = y1 + 154; if (y + h - y2 > 40) sayBox('静かな所では、確かめないほうが早い。うるさくなるほど、直す手間が大きいほど、確かめるほうが結局早い。やり直せない仕事（K がとても大きい）は、かならず確かめる。', X, y2, w - 32, DIMC, 13);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { way10 = i; autoOn = false; next10(); } return false; }
function keyPressed() {
  if (commonKey('grounding', restart10)) return false;
  if (key >= '1' && key <= '3') { way10 = +key - 1; next10(); } else if (key === 'n' || key === 'N') next10(); else if (key === RIGHT_ARROW || key === LEFT_ARROW) { err10 = clampv(Math.round((err10 + (key === RIGHT_ARROW ? 0.05 : -0.05)) * 100) / 100, 0, 0.6); fresh10(); } else if (key === UP_ARROW || key === DOWN_ARROW) { fix10 = clampv(fix10 + (key === UP_ARROW ? 1 : -1), 0, 20); fresh10(); } else if (key === 'z' || key === 'Z' || key === 'x' || key === 'X') { ask10 = clampv(Math.round((ask10 + (key === 'x' || key === 'X' ? 0.1 : -0.1)) * 10) / 10, 0.1, 3); fresh10(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. ← → で e を動かして、「いちばん早い」が入れかわる所を見つけよう。c ÷ K と合っている？
// 2. ↑ で直す手間を 20 にすると、確かめないほうがよいのは、どんなとき？
// 3. ③ の「混ぜる」は、どんな条件でいちばんになる？
// 4. ★ FIND10 を 1 にすると（混ぜても全部気づく）、② を選ぶ理由は残る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(61); let sim = true, cut = true, turn = true, up = true;
  for (let [e, K, c] of [[0.1, 5, 0.6], [0.3, 5, 0.6], [0.5, 3, 1]]) for (let k = 0; k < 3; k++) { let s = 0, N = 12000; for (let i = 0; i < N; i++) s += run10(k, e, K, c).T; if (Math.abs(s / N - mean10(k, e, K, c)) > 0.04 * mean10(k, e, K, c)) sim = false; }
  for (let i = 0; i < 100; i++) { let K = rndRange(2, 20), c = rndRange(0.1, 1.5), e = cross10(0, 1, K, c); if (!near(e, c / K, 1e-9) || !near(mean10(0, e, K, c), mean10(1, e, K, c), 1e-9)) cut = false; if (e > 0.02 && e < 0.9 && !(mean10(0, e - 0.01, K, c) < mean10(1, e - 0.01, K, c) && mean10(0, e + 0.01, K, c) > mean10(1, e + 0.01, K, c))) turn = false; for (let k = 0; k < 3; k++) if (mean10(k, 0.3, K, c) <= mean10(k, 0.2, K, c)) up = false; }
  check('手数の平均：式 = くじ 12000 回（±4 %、9 通り）', sim); check('確かめる・確かめないが並ぶのは、ちょうど e = c ÷ K', cut); check('それより静かなら確かめないほうが早く、うるさければ確かめるほうが早い', turn); check('うるさいほど、どのやり方も手数がふえる', up); check('聞きちがえがなければ、確かめないのがいちばん（ちょうど 1 手）', best10(0, 5, 0.6) === 0 && near(mean10(0, 0, 5, 0.6), 1, 1e-12)); check('直す手間が 0 なら、確かめる得はない', [0.1, 0.3, 0.6].every((e) => mean10(0, e, 0, 0.6) < mean10(1, e, 0, 0.6)));
  let n = 0, N = 12000; for (let i = 0; i < N; i++) n += run10(1, 0.4, 5, 1).steps.filter((q) => q.kind === 'say').length; check('言い直しの回数は幾何分布：平均 1 ÷ (1 − e) 回', near(n / N, 1 / 0.6, 0.04)); let r = run10(2, 0.5, 5, 1), s = 0, ok = true; for (let q of r.steps) { if (!near(q.at, s, 1e-9)) ok = false; s += q.cost; } check('台本の手数の合計は、かかった手数と同じ', ok && near(s, r.T, 1e-9)); rngPop(); reportSelfTest();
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
let bgPrint = null;
function printBg() {                    // うしろの幕：たてのひだ（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); drapes(bgPrint.drawingContext, 0, 0, width, height, VELVD, [54, 26, 56], 46);
  }
  image(bgPrint, 0, 0);
}
function drapes(c, x, y, w, h, dark, lite, fold) {   // 幕のひだ：こい色とうすい色を、なめらかにくり返す
  let g = c.createLinearGradient(x, 0, x + w, 0), n = Math.max(2, Math.round(w / fold)); for (let i = 0; i <= n * 4; i++) g.addColorStop(i / (n * 4), css(mixCol(dark, lite, 0.5 + 0.5 * Math.sin((i * Math.PI) / 2 + 0.6))));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...SPOT); rect(0, 16, 14, 30, 0, 6, 6, 0); textWrap(CHAR); fill(...IVO); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(214, 194, 208); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(20, 6, 24, 110); rect(x + 3, y + 5, w, h, 10); fill(...KAMI); rect(x, y, w, h, 10);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(255, 252, 243); stroke(...LINEC); strokeWeight(1); rect(x, y, w, 28, 14); noStroke(); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MINTD); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? INK : MINTD)); ellipse(x + w * u, y, 16, 16);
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(255, 252, 243); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：舞台、人形（人とロボット）、ふきだし、上から見た頭
let theaterG = null;
function theater(x, y, w, h, floorAt) {  // 小さな舞台：うしろの壁、木の床、両わきの幕、上のかざり幕。floorAt = 床の線の高さ（0〜1）
  w = Math.round(w); h = Math.round(h); floorAt = floorAt || 0.74;
  if (!theaterG || theaterG.width !== w || theaterG.height !== h) {
    if (theaterG) theaterG.remove(); theaterG = createGraphics(w, h); let c = theaterG.drawingContext, f = h * floorAt;
    c.beginPath(); c.roundRect(0, 0, w, h, 12); c.clip(); let g = c.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.62); g.addColorStop(0, 'rgb(142,92,132)'); g.addColorStop(1, 'rgb(76,40,78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createLinearGradient(0, f, 0, h); g.addColorStop(0, 'rgb(138,92,70)'); g.addColorStop(1, 'rgb(182,128,90)'); c.fillStyle = g; c.fillRect(0, f, w, h - f);
    c.strokeStyle = 'rgba(80,40,40,0.35)'; c.lineWidth = 1.5; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(w / 2 + (i * w) / 22, f); c.lineTo(w / 2 + (i * w) / 11, h); c.stroke(); }
    g = c.createRadialGradient(w / 2, f + (h - f) * 0.5, 10, w / 2, f + (h - f) * 0.5, w * 0.42); g.addColorStop(0, 'rgba(255,220,150,0.38)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    let cw = Math.min(46, w * 0.07); drapes(c, 0, 0, cw, h, [96, 30, 62], [154, 58, 92], 18); drapes(c, w - cw, 0, cw, h, [96, 30, 62], [154, 58, 92], 18);
    let n = Math.round(w / 74), d = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? 'rgb(150,54,88)' : 'rgb(132,44,78)'; c.beginPath(); c.moveTo(i * d, 0); c.lineTo((i + 1) * d, 0); c.quadraticCurveTo((i + 0.5) * d, 44, i * d, 0); c.fill(); c.strokeStyle = 'rgb(236,190,104)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * d, 1); c.quadraticCurveTo((i + 0.5) * d, 44, (i + 1) * d, 1); c.stroke(); }
  }
  image(theaterG, x, y);
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function glow(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); c.restore(); }   // やわらかい光
function limb(x, y, a1, a2, len, col, sw) {   // うで：肩 (x, y) から 2 本の棒。角度は画面の向き（0 = 右、π/2 = 下）。手の場所を返す
  let ex = x + len * Math.cos(a1), ey = y + len * Math.sin(a1), hx = ex + len * Math.cos(a2), hy = ey + len * Math.sin(a2); noFill(); stroke(...col); strokeWeight(sw); line(x, y, ex, ey); line(ex, ey, hx, hy); return [hx, hy];
}
function puppet(x, y, s, o) {            // 人形。(x, y) = 足もと、s = 高さ。o = { bot: ロボットか, look: 目 [−1〜1, −1〜1], turn: 首の左右 −1〜1, nod: 首の上下 −1〜1, armL, armR: [上うで, 前うで] の角度, talk: 口 0〜1, lamp: 光 0〜1, finger: 指を出す手 'L'・'R', col: 服の色, noArms: うでを描かない }
  o = o || {}; let bot = !!o.bot, look = o.look || [0, 0], turn = clampv(o.turn || 0, -1, 1), nod = clampv(o.nod || 0, -1, 1), col = o.col || (bot ? MINT : SPOT), skin = bot ? [234, 240, 232] : [250, 226, 178], dk = mixCol(col, INK, 0.45);
  let hw = s * 0.19, hy = y - s * 0.77 + nod * s * 0.02, hx = x + turn * s * 0.025, sy = y - s * 0.52, sw = s * 0.052;
  noStroke(); fill(30, 10, 30, 60); ellipse(x, y, s * 0.52, s * 0.07);
  let aL = o.armL || [2.2, 1.75], aR = o.armR || [0.94, 1.39], hands = [];
  let arm = (i) => { if (o.noArms) { hands[i] = [x, sy]; return; } let a = i ? aR : aL, h = limb(x + (i ? 1 : -1) * s * 0.1, sy, a[0], a[1], s * 0.17, dk, sw); hands[i] = h; noStroke(); fill(...skin); ellipse(h[0], h[1], s * 0.085, s * 0.085); if (o.finger === (i ? 'R' : 'L')) { stroke(...skin); strokeWeight(s * 0.026); line(h[0], h[1], h[0] + s * 0.085 * Math.cos(a[1]), h[1] + s * 0.085 * Math.sin(a[1])); } };
  let front = [aL, aR].map((a) => Math.sin(a[0]) + Math.sin(a[1]) < 0.9); front.forEach((f, i) => { if (!f) arm(i); });   // 上げた手は、体より手前に描く
  noStroke(); fill(...col); beginShape(); vertex(x - s * 0.1, y - s * 0.57); vertex(x + s * 0.1, y - s * 0.57); vertex(x + s * 0.21, y - s * 0.03); for (let i = 0; i <= 10; i++) vertex(x + s * (0.21 - 0.042 * i), y - s * (i % 2 ? 0 : 0.03)); vertex(x - s * 0.21, y - s * 0.03); endShape(CLOSE);
  fill(...mixCol(col, KAMI, 0.75)); for (let i = -2; i <= 2; i++) ellipse(x + i * s * 0.045, y - s * 0.555, s * 0.06, s * 0.06); fill(...dk); ellipse(x, y - s * 0.4, s * 0.026, s * 0.026); ellipse(x, y - s * 0.3, s * 0.026, s * 0.026);
  if (bot) { stroke(...dk); strokeWeight(s * 0.014); line(hx, hy - s * 0.15, hx, hy - s * 0.215); if (o.lamp) glow(hx, hy - s * 0.23, s * 0.16, o.lampCol || SPOT, 0.75 * o.lamp); noStroke(); fill(...mixCol([120, 96, 116], o.lampCol || SPOT, o.lamp || 0)); ellipse(hx, hy - s * 0.23, s * 0.055, s * 0.055); fill(...dk); rect(hx - hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); rect(hx + hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); fill(...skin); rect(hx - hw, hy - s * 0.155, hw * 2, s * 0.31, s * 0.09); }
  else { noStroke(); fill(...mixCol(col, INK, 0.62)); ellipse(hx, hy - s * 0.02, hw * 2.16, s * 0.37); fill(...skin); ellipse(hx + turn * s * 0.012, hy + s * 0.022, hw * 1.9, s * 0.305); }
  let fx = hx + turn * s * 0.075, fy = hy + nod * s * 0.045, eyes = [];
  for (let k of [-1, 1]) { let ex = fx + k * s * 0.075 * (1 - 0.18 * Math.abs(turn)), ey = fy - s * 0.012, er = s * 0.052; noStroke(); fill(255); stroke(...dk); strokeWeight(Math.max(1, s * 0.008)); ellipse(ex, ey, er * 2, er * 2.1); noStroke(); fill(...INK); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5, ey + clampv(look[1], -1, 1) * er * 0.5, er * 1.05, er * 1.05); fill(255); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5 - er * 0.18, ey + clampv(look[1], -1, 1) * er * 0.5 - er * 0.2, er * 0.3, er * 0.3); eyes.push([ex, ey]); }
  let t = clampv(o.talk || 0, 0, 1); noStroke(); if (bot) { for (let k = -2; k <= 2; k++) { fill(...mixCol([190, 196, 190], MINTD, t * (1 - Math.abs(k) * 0.2))); rect(fx + k * s * 0.024 - s * 0.008, fy + s * 0.082 - s * 0.012 - t * s * 0.014 * (2 - Math.abs(k)), s * 0.016, s * 0.024 + t * s * 0.028 * (2 - Math.abs(k)), 2); } }
  else { fill(...ROSED); ellipse(fx, fy + s * 0.092, s * 0.06, s * (0.014 + 0.05 * t)); fill(...ROSE, 90); ellipse(fx - s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); ellipse(fx + s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); }
  front.forEach((f, i) => { if (f) arm(i); });
  return { eye: [(eyes[0][0] + eyes[1][0]) / 2, eyes[0][1]], handL: hands[0], handR: hands[1], head: [hx, hy] };
}
function headTop(x, y, r, headA, eyeA, col) {   // 上から見た頭：鼻の向き = 首、黒目の向き = 目（角度は画面の向き）
  push(); translate(x, y); noStroke(); fill(30, 10, 30, 60); ellipse(2, 4, r * 3.1, r * 2.2); push(); rotate(headA); fill(...mixCol(col, INK, 0.35)); rect(-r * 0.75, -r * 1.5, r * 1.2, r * 3, r * 0.6); fill(...col); ellipse(0, 0, r * 2, r * 2); triangle(r * 0.88, -r * 0.28, r * 0.88, r * 0.28, r * 1.32, 0); pop();
  for (let k of [-1, 1]) { let ex = r * 0.62 * Math.cos(headA) - k * r * 0.45 * Math.sin(headA), ey = r * 0.62 * Math.sin(headA) + k * r * 0.45 * Math.cos(headA); fill(255); ellipse(ex, ey, r * 0.62, r * 0.62); fill(...INK); ellipse(ex + r * 0.15 * Math.cos(eyeA), ey + r * 0.15 * Math.sin(eyeA), r * 0.32, r * 0.32); } pop();
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + w * 0.2, y + h - 2, x + w * 0.36, y + h - 2, x + w * 0.16, y + h + 13); if (side > 0) triangle(x + w * 0.64, y + h - 2, x + w * 0.8, y + h - 2, x + w * 0.84, y + h + 13); }   // ふきだし（side = しっぽ：−1 左下、1 右下）
function toy(kind, x, y, r, col) {       // 小さな物：0 丸　1 四角　2 三角　3 星
  stroke(...mixCol(col, INK, 0.5)); strokeWeight(Math.max(1, r * 0.1)); fill(...col); if (kind === 0) ellipse(x, y, r * 2, r * 2); else if (kind === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.16); else if (kind === 2) triangle(x, y - r, x + r, y + r * 0.8, x - r, y + r * 0.8); else { beginShape(); for (let i = 0; i < 10; i++) { let q = i % 2 ? r * 0.48 : r * 1.08; vertex(x + q * Math.sin((i * Math.PI) / 5), y - q * Math.cos((i * Math.PI) / 5)); } endShape(CLOSE); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SPOT : [214, 194, 208], 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
