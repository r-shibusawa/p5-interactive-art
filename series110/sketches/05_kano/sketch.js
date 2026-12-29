// ============================================
// 05 あって当たり前・あるとうれしい（狩野モデル）─ 「あったらどう？」「なかったらどう？」の 2 つを組で聞くと、機能の性格が見えてくる。
//   魅力（あるとうれしい、なくても平気）・一元（あるほどうれしく、ないほど不満）・当たり前（あって当然、ないと不満）・無関心・逆（ないほうがよい）
// 2 つの答え（5 通り × 5 通り）を表に当てて分類する。狩野紀昭らの「魅力的品質と当り前品質」（1984）の考え方。分類の表には、細かい所がちがう版もある。
// ↑↓ 機能をえらぶ　← → 時間（慣れ）　クリック 表の升目を読む　スペース 別の人たち　A 自動　R 最初から　S 画像を保存
// ============================================

const ANS = ['気に入る', '当然だ', '何とも思わない', 'しかたない', '気に入らない'];
const KTAB = ['QAAAO', 'RIIIM', 'RIIIM', 'RIIIM', 'RRRRQ'];                        // 行 = あるときの答え、列 = ないときの答え
const KIND = { A: ['魅力', [255, 200, 116]], O: ['一元', [226, 124, 88]], M: ['当たり前', [158, 190, 212]], I: ['無関心', [120, 104, 92]], R: ['逆', [176, 120, 168]], Q: ['矛盾', [70, 58, 52]] };
const FEAT = [['夕焼けのように、ゆっくり消える', [0.2, 2.0]], ['明るさを、細かく変えられる', [0.2, 3.7]], ['スイッチが、すぐ見つかる', [1.6, 3.9]], ['箱の色がえらべる', [2, 2]], ['ときどき、勝手に色が変わる', [3.8, 0.7]]];   // ★ 植えた答えの中心 [あるとき, ないとき]（0 = 気に入る 〜 4 = 気に入らない。この教材で決めた模型）
const SPREAD = 0.75, NPK = 80;             // ★ 答えのばらつき、人数
let feat5 = 0, age5 = 0, seed5 = 1, tab5 = null, pick5 = null, clock5 = 0, sway5 = 0, autoOn = true;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart5(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart5() { feat5 = 0; age5 = 0; seed5 = 1; pick5 = null; clock5 = 0; sway5 = 0; autoOn = true; ask5(); }
function kindOf(f, d) { return KTAB[f][d]; }
function agedMean(k, t) {                  // 慣れの模型：魅力 → 一元 → 当たり前。はじめ魅力だった機能だけが動く（t = 0〜1。この教材で決めた模型）
  let m = FEAT[k][1]; if (k !== 0) return m; let a = clampv(t * 2, 0, 1), b = clampv(t * 2 - 1, 0, 1); return [m[0] + b * 1.5, m[1] + a * 1.9];
}
function askKano(k, t, n, sd, seed) {      // 合成の回答：中心 + 誤差 を、いちばん近い答えに丸める
  rngPush(seed); let m = agedMean(k, t), c = ANS.map(() => new Array(5).fill(0)); for (let i = 0; i < n; i++) c[clampv(Math.round(m[0] + sd * randn()), 0, 4)][clampv(Math.round(m[1] + sd * randn()), 0, 4)]++; rngPop(); return c;
}
function tally(c) { let q = { A: 0, O: 0, M: 0, I: 0, R: 0, Q: 0 }; c.forEach((r, f) => r.forEach((v, d) => (q[kindOf(f, d)] += v))); return q; }
function pushes(q) { let n = Math.max(1, q.A + q.O + q.M + q.I); return [(q.A + q.O) / n, (q.O + q.M) / n]; }   // [あると満足がふえる人の割合, ないと不満がふえる人の割合]
function topKind(q) { return Object.keys(q).reduce((a, b) => (q[b] > q[a] ? b : a)); }
function ask5() { tab5 = FEAT.map((f, k) => askKano(k, age5, NPK, SPREAD, 500 + 31 * seed5 + k)); }
function joyA(x) { return (Math.exp(2 * x) - 1) / (Math.exp(2) - 1); }              // 魅力：0 から始まり、だんだん急に上がる（曲線の式は、この教材で決めた模型）
function joyO(x) { return 2 * x - 1; }                                              // 一元：まっすぐ
function joyM(x) { return -(Math.exp(-2 * x) - Math.exp(-2)) / (1 - Math.exp(-2)); }   // 当たり前：どんなによくしても 0 より上に行かない

function draw() {
  hudTitle('あって当たり前・あるとうれしい（狩野モデル）', '↑↓ 機能をえらぶ　← → 時間（慣れ ' + fmtN(100 * age5, 0) + ' %）　クリック 表の升目を読む　スペース 別の人たち　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  let dt = secStep(); clock5 += dt; sway5 += dt; if (autoOn && clock5 > 0.16 && feat5 === 0 && age5 < 1) { if (clock5 > 0.32) { clock5 = 0; age5 = Math.min(1, age5 + 0.05); ask5(); } } else if (autoOn && clock5 > 3) { clock5 = 0; feat5 = (feat5 + 1) % 5; pick5 = null; if (feat5 === 0) { age5 = 0; seed5++; } ask5(); }
  let w1 = Math.min(400, width * 0.3), x2 = 32 + w1 + 34, w2 = Math.min(430, width * 0.33), x3 = x2 + w2 + 56; drawFeat(32, 128, w1, height - 176); drawTab5(x2, 128, w2, height - 176); drawJoy(x3, 128, width - x3 - 32, height - 176); footNote('合成の回答 ' + NPK + ' 人分。機能と答えの対応は、この教材で決めた模型'); drawSelfTest();
}
function drawFeat(x, y, w, h) {
  note('ランプの機能', x, y - 10, INK, 15); let hh = Math.min(66, h * 0.11); FEAT.forEach(([t], k) => { let yy = y + k * (hh + 6), q = tally(tab5[k]), xx = x + 10; noStroke(); fill(...(k === feat5 ? mixCol(BOARD, GLOWC, 0.22) : BOARD)); rect(x, yy, w, hh, 6); note(t, x + 10, yy + 23, k === feat5 ? INK : DIMC, 15); note(KIND[topKind(q)][0], x + w - 10, yy + 23, KIND[topKind(q)][1], 15, RIGHT); for (let c of 'AOMIRQ') { let ww = (q[c] / NPK) * (w - 20); noStroke(); fill(...KIND[c][1]); if (ww > 0) rect(xx, yy + hh - 22, Math.max(0, ww - 1), 11, 2); xx += ww; } });
  let y2 = y + 5 * (hh + 6) + 12, h2 = h - 5 * (hh + 6) - 12, u = 0.5 - 0.5 * Math.cos(sway5 * 1.1), p = lampOfD([0, 1, 0, 0, 1, 1]); if (feat5 === 0) { p.lum = 0.06 + 0.9 * u; p.wm = 1; p.col = mixCol([206, 90, 60], SHADEC[0], u); } if (feat5 === 1) p.lum = 0.12 + (0.85 * Math.floor(u * 5.99)) / 5; if (feat5 === 4) p.wm = 0.5 + 0.5 * Math.sin(sway5 * 0.9);
  if (h2 > 120) wallBox(x, y2, w, h2, y2 + h2 - 50, () => { drawLamp(p, x + w * 0.42, y2 + h2 - 32, h2 * 0.78); if (feat5 === 2) { noStroke(); fill(255, 236, 190); circle(x + w * 0.42, y2 + h2 - 34, 11 + 3 * u); stroke(255, 236, 190); strokeWeight(2); line(x + w * 0.42 + 90, y2 + h2 - 70, x + w * 0.42 + 14, y2 + h2 - 38); } if (feat5 === 3) { noStroke(); [[226, 124, 88], [140, 192, 164], [158, 190, 212]].forEach((c, i) => { fill(...c); rect(x + w * 0.7 + i * 34, y2 + h2 - 64, 30, 34, 3); }); } });
}
function cellSize(w) { return Math.min(62, (w - 100) / 5); }
function drawTab5(x, y, w, h) {
  let cs = cellSize(w), c = tab5[feat5], mx = Math.max(...c.map((r) => Math.max(...r))), x0 = x + 96, y0 = y + 48; note('2 つの答えの組を、表に当てる', x, y - 10, INK, 15); note('なかったら、どう思う？ →', x0, y + 14, MISTC, 14); ANS.forEach((a, i) => { note(['気に入る', '当然', '何とも', 'しかたない', 'いや'][i], x0 + (i + 0.5) * cs, y + 38, DIMC, 11, CENTER); note(a, x0 - 6, y0 + (i + 0.5) * cs + 4, DIMC, 12, RIGHT); }); note('あったら ↓', x0 - 6, y + 38, GLOWC, 13, RIGHT);
  for (let f = 0; f < 5; f++) for (let d = 0; d < 5; d++) { let k = kindOf(f, d), v = c[f][d], X = x0 + d * cs, Y = y0 + f * cs; noStroke(); fill(...mixCol(KIND[k][1], BOARD, 0.62)); rect(X + 1, Y + 1, cs - 2, cs - 2, 4); if (v) { fill(...KIND[k][1]); circle(X + cs / 2, Y + cs / 2, (cs - 8) * Math.sqrt(v / mx)); } note(KIND[k][0], X + cs / 2, Y + 14, mixCol(KIND[k][1], INK, 0.6), 10, CENTER); if (v) note(v, X + cs / 2, Y + cs / 2 + 6, v / mx > 0.25 ? WALNUT : INK, 14, CENTER); }
  let q = tally(c), yy = y0 + 5 * cs + 30, t = topKind(q); if (pick5) { frameSel(x0 + pick5[1] * cs, y0 + pick5[0] * cs, cs, cs, INK, 2); note('あったら「' + ANS[pick5[0]] + '」、なかったら「' + ANS[pick5[1]] + '」→ ' + KIND[kindOf(...pick5)][0], x, yy, INK, 14); } else note('いちばん多い分類：' + KIND[t][0] + '（' + NPK + ' 人中 ' + q[t] + ' 人）', x, yy, KIND[t][1], 16);
  let g = { x: x + 40, y: yy + 46, w: Math.min(w - 50, 250), h: Math.max(90, h - (yy - y) - 100), x0: 0, x1: 1, y0: 0, y1: 1 }; plotAxes(g, '満足をふやす力（たて）と、不満をふせぐ力（よこ）', '', [0, 0.5, 1], [0, 1]); FEAT.forEach((f, k) => { let [a, b] = pushes(tally(tab5[k])), kk = topKind(tally(tab5[k])); noStroke(); fill(...KIND[kk][1]); circle(gX(g, b), gY(g, a), k === feat5 ? 18 : 10); if (k === feat5) { noFill(); stroke(...INK); strokeWeight(2); circle(gX(g, b), gY(g, a), 24); } });
}
function drawJoy(x, y, w, h) {
  let g = { x, y, w, h: Math.min(w * 1.5, h * 0.68), x0: 0, x1: 1, y0: -1.08, y1: 1.08 }, u = 0.5 - 0.5 * Math.cos(sway5 * 1.1), t = topKind(tally(tab5[feat5])); boardBox(g.x, g.y, g.w, g.h); note('満足の 3 つの曲線（形は模型）', x, y - 10, INK, 15); stroke(...RIMC); strokeWeight(1.5); line(x, gY(g, 0), x + w, gY(g, 0)); note('満足 ↑', x + 8, y + 20, DIMC, 13); note('不満 ↓', x + 8, y + g.h - 10, DIMC, 13); note('その機能の出来 →', x + w, y + g.h + 20, DIMC, 13, RIGHT);
  for (let [k, f] of [['A', joyA], ['O', joyO], ['M', joyM]]) { let on = k === t; drawCurve(g, f, on ? KIND[k][1] : mixCol(KIND[k][1], BOARD, 0.45), on ? 5 : 2.5); noStroke(); fill(...KIND[k][1]); circle(gX(g, u), gY(g, f(u)), on ? 16 : 9); } note('魅力', gX(g, 0.72), gY(g, joyA(0.72)) - 14, KIND.A[1], 15, RIGHT); note('一元', gX(g, 0.2), gY(g, joyO(0.2)) - 12, KIND.O[1], 15, RIGHT); note('当たり前', gX(g, 0.5), gY(g, joyM(0.5)) + 26, KIND.M[1], 15);
  let yy = y + g.h + 50; yy = para(t === 'A' ? '魅力：なくても文句は出ない。だから「不満はありますか？」と聞いても見つからない' : t === 'O' ? '一元：よくすればよくするほど満足し、足りなければ不満になる' : t === 'M' ? '当たり前：そろっていてもほめられないが、欠けると強い不満になる' : t === 'R' ? '逆：ないほうがよい、という人が多い' : '無関心：あってもなくても、満足は変わらない', x, yy, w, KIND[t][1], 15); para(feat5 === 0 ? '← → で時間を進めると、はじめはうれしかった機能が、慣れて一元へ、そして当たり前へ動く（慣れの模型）' : '人によって分類は割れる。多数決だけでなく、割れ方も見る', x, yy + 8, w, DIMC, 13);
}
function mousePressed() { let w1 = Math.min(400, width * 0.3), w2 = Math.min(430, width * 0.33), cs = cellSize(w2), x0 = 32 + w1 + 34 + 96, y0 = 176; if (inBox(x0, y0, 5 * cs, 5 * cs)) { pick5 = [Math.floor((mouseY - y0) / cs), Math.floor((mouseX - x0) / cs)]; autoOn = false; } }
function keyPressed() {
  if (key === UP_ARROW || key === DOWN_ARROW) { feat5 = (feat5 + (key === DOWN_ARROW ? 1 : 4)) % 5; pick5 = null; autoOn = false; }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { age5 = clampv(age5 + (key === RIGHT_ARROW ? 0.1 : -0.1), 0, 1); autoOn = false; ask5(); }
  if (key === ' ') { seed5++; autoOn = false; ask5(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock5 = 0; }
  if (key === 'r' || key === 'R') restart5();
  if (key === 's' || key === 'S') saveCanvas('kano', 'png');
  return false;
}

// やってみよう
// 1. ↑↓ で 5 つの機能を見て、丸の集まる場所と分類の関係をつかもう
// 2. 「ゆっくり消える」で → を押し、魅力 → 一元 → 当たり前と動くようすを見よう。身のまわりで、そうなったものは？
// 3. 表の左上と右下が「矛盾」なのはなぜ？　クリックして、2 つの答えを声に出して読んでみよう
// 4. ★ FEAT に、自分が考えたランプの機能を足そう（答えの中心は、あなたの予想でよい）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let cnt = { A: 0, O: 0, M: 0, I: 0, R: 0, Q: 0 }, n = 0; for (let f = 0; f < 5; f++) for (let d = 0; d < 5; d++) { let k = kindOf(f, d); if (k in cnt) { cnt[k]++; n++; } } check('5 × 5 = 25 通りの答えの組すべてに、分類が 1 つずつある（魅力 3・一元 1・当たり前 3・無関心 9・逆 7・矛盾 2）', n === 25 && cnt.A === 3 && cnt.O === 1 && cnt.M === 3 && cnt.I === 9 && cnt.R === 7 && cnt.Q === 2);
  let ok = true; for (let f = 0; f < 5; f++) for (let d = 0; d < 5; d++) { let a = kindOf(f, d), b = kindOf(d, f); if (a === 'A' || a === 'O' || a === 'M') { if (b !== 'R') ok = false; } if ((a === 'Q') !== (b === 'Q') || (a === 'I') !== (b === 'I')) ok = false; } check('質問の「ある」と「ない」を入れかえると、魅力・一元・当たり前は「逆」になる', ok);
  let xs = []; for (let i = 0; i <= 50; i++) xs.push(i / 50); let up = (f) => xs.every((x, i) => !i || f(x) > f(xs[i - 1])); check('3 つの曲線はどれも右上がり', up(joyA) && up(joyO) && up(joyM)); check('魅力は 0 以上、当たり前は 0 以下。両はしの値も合う', xs.every((x) => joyA(x) >= -1e-12 && joyM(x) <= 1e-12) && near(joyA(0), 0) && near(joyA(1), 1) && near(joyM(0), -1) && near(joyM(1), 0) && near(joyO(0), -1) && near(joyO(1), 1));
  let want = 'AOMIR', hit = 0; for (let s = 0; s < 6; s++) for (let k = 0; k < 5; k++) if (topKind(tally(askKano(k, 0, NPK, SPREAD, 50 + s * 7 + k))) === want[k]) hit++; check('80 人の多数決で、植えた 5 つの性格を当てる（30 回中 ' + hit + ' 回）', hit >= 28);
  let seq = [0, 0.5, 1].map((t) => topKind(tally(askKano(0, t, 400, SPREAD, 77)))).join(''); check('慣れの模型では、魅力 → 一元 → 当たり前の順に動く（' + seq.split('').map((c) => KIND[c][0]).join(' → ') + '）', seq === 'AOM');
  let q = tally(askKano(1, 0, 300, SPREAD, 9)), [a, b] = pushes(q); check('人数の合計は保たれ、2 つの力は 0〜1', sumOf(Object.values(q)) === 300 && a >= 0 && a <= 1 && b >= 0 && b <= 1 && a > 0.6 && b > 0.5);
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
// ---- デザインの部品表：6 つの項目 × 2〜4 種類 = 648 通り。デザイン d = [形, 高さ, 色, 光, 明るさ, 台] の番号の列
const ATTRS = [['かさの形', ['まるい', 'すそ広がり', 'つつ形']], ['高さ', ['低い', '中くらい', '高い']], ['かさの色', ['生成り', '青磁', 'れんが', '墨']], ['光の色', ['電球色', 'あいだ', '白い光']], ['明るさ', ['ほの暗い', '明るい']], ['台', ['木の三脚', '真ちゅう', '石']]];
const NDES = ATTRS.reduce((s, a) => s * a[1].length, 1);
function desOf(i) { let d = new Array(ATTRS.length); for (let k = ATTRS.length - 1; k >= 0; k--) { let n = ATTRS[k][1].length; d[k] = i % n; i = Math.floor(i / n); } return d; }   // 番号 0〜647 → 部品（けたごとに何進法かがちがう数）
function idxOf(d) { return d.reduce((s, v, k) => s * ATTRS[k][1].length + v, 0); }
function lampOfD(d) {
  let f = [[0.15, 0.31, 0.12], [0.11, 0.4, 0], [0.26, 0.26, 0]][d[0]];
  return { wt: f[0], wb: f[1], bu: f[2], hs: 0.35, ht: [0.62, 0.8, 1][d[1]], col: SHADEC[d[2]], wm: [1, 0.5, 0][d[3]], lum: [0.42, 0.95][d[4]], st: d[5] };
}
function desName(d) { return d.map((v, k) => ATTRS[k][1][v]).join('・'); }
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
