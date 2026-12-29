// ============================================
// 13 何種類つくるか（製品のそろえ方）─ 好みは人によってちがう。1 種類では、満足しない人が必ず残る。では、何種類つくればよい？
// 60 人が、並んだランプの中から、自分にいちばん合う 1 つを使う。全体の満足 = 1 人ずつの「いちばん合うものの満足」の平均。
// 種類をふやすと満足はふえるが、ふえ方はだんだん小さくなる（前からある分が、すでに多くの人を満足させているから）。
// 欲ばり法 = 「いま足すと満足がいちばんふえるもの」を 1 つずつ足す。いつも最適とは限らないが、最適の 63 %（1 − 1/e）より悪くなることはない、と証明されている。
// ← → 種類の数　O 欲ばり法／最適　↑↓ 1 種類ふやす費用　クリック ランプを足す・外す　スペース 別の 60 人　A 自動　R 最初から　S 画像を保存
// ============================================

const NC = 6, NRW = 5, PPL13 = 60, FIT = 0.17, KMAX = 5;                           // 候補 6 × 5 = 30 個、★ 人数、好みのせまさ（小さいほど、こだわりが強い）
const GCOL = [[255, 200, 116], [140, 192, 164], [158, 190, 212]];
let seed13 = 5, k13 = 1, best13 = false, cost13 = 0.06, town = null, pick13 = [], clock13 = 0, autoOn = true, own13 = false;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { seed13 = 5; k13 = 1; best13 = false; cost13 = 0.06; autoOn = true; clock13 = 0; own13 = false; town = makeTown(seed13); repick(); }
function candOf(j) { return [((j % NC) + 0.5) / NC, (Math.floor(j / NC) + 0.5) / NRW]; }
function makeTown(seed) {                  // 60 人の理想の形：3 つのかたまり（グループ A・B・C）と、少しのばらばらな人。満足 = e^(−離れぐあい²/2·FIT²)、いつも 0 以上（この教材で決めた模型）
  rngPush(seed * 41); let C = [], P = []; while (C.length < 3) { let c = [0.12 + 0.76 * rnd(), 0.12 + 0.76 * rnd()]; if (C.every((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) > 0.35)) C.push(c); }
  for (let i = 0; i < PPL13; i++) { let g = i < 26 ? 0 : i < 44 ? 1 : i < 54 ? 2 : -1, q = g < 0 ? [rnd(), rnd()] : [C[g][0] + 0.09 * randn(), C[g][1] + 0.09 * randn()]; P.push({ g, q: q.map((v) => clampv(v, 0.02, 0.98)) }); } rngPop();
  let fit = []; for (let j = 0; j < NC * NRW; j++) { let c = candOf(j); fit.push(P.map((p) => Math.exp(-((p.q[0] - c[0]) ** 2 + (p.q[1] - c[1]) ** 2) / (2 * FIT * FIT)))); } let t = { P, fit }; t.greedy = greedySet(t, KMAX); t.exact = [null]; for (let k = 1; k <= KMAX; k++) t.exact.push(exactSet(t, k)); return t;
}
function joyOf(t, set) { let s = 0; for (let i = 0; i < PPL13; i++) { let b = 0; for (let j of set) if (t.fit[j][i] > b) b = t.fit[j][i]; s += b; } return s / PPL13; }   // 並べたランプ set での、全体の満足（何もなければ 0）
function greedySet(t, k) { let set = []; while (set.length < k) { let b = -1, bv = -1; for (let j = 0; j < t.fit.length; j++) if (!set.includes(j)) { let v = joyOf(t, set.concat([j])); if (v > bv + 1e-12) { bv = v; b = j; } } set.push(b); } return set; }
function exactSet(t, k) {                  // 総当たり（30 個から 5 個なら 142506 通り）
  let m = t.fit.length, lay = [], bv = -1, bs = null, cur = []; for (let d = 0; d <= k; d++) lay.push(new Float64Array(PPL13));
  let go = (d, from) => { let a = lay[d], b = lay[d + 1]; for (let j = from; j <= m - (k - d); j++) { let f = t.fit[j], s = 0; cur[d] = j; if (d === k - 1) { for (let i = 0; i < PPL13; i++) s += f[i] > a[i] ? f[i] : a[i]; if (s > bv + 1e-12) { bv = s; bs = cur.slice(0, k); } } else { for (let i = 0; i < PPL13; i++) b[i] = f[i] > a[i] ? f[i] : a[i]; go(d + 1, j + 1); } } }; go(0, 0); return bs;
}
function repick() { own13 = false; pick13 = best13 ? town.exact[k13].slice() : town.greedy.slice(0, k13); }
function lamp13(q) { return lampOfU([1 - q[0], 0.1 + 0.75 * q[0], 0.5, q[1], 0.9, 0.85]); }

function draw() {
  hudTitle('何種類つくるか：1 種類では、満足しない人が残る', '← → 種類の数（' + pick13.length + '）　O えらび方（' + (own13 ? 'あなた' : best13 ? '最適' : '欲ばり法') + '）　↑↓ 1 種類の費用（' + fmtN(cost13, 2) + '）　クリック ランプを足す・外す　スペース 別の 60 人　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock13 += secStep(); if (autoOn && clock13 > 1.5) { clock13 = 0; if (k13 < KMAX) k13++; else { k13 = 1; best13 = !best13; if (!best13) { seed13++; town = makeTown(seed13); } } repick(); }
  let s = Math.min(height - 190, width * 0.44), sh = s; drawTown(32, 128, s, sh); let x = 32 + s + 40, w = width - x - 32; drawShelf13(x, 128, w, height * 0.27); drawGain(x + 30, 128 + height * 0.27 + 64, w - 30, height - (128 + height * 0.27 + 64) - 150); drawSay(x, height - 104, w); footNote('60 人は合成。グループ A・B・C は、人の属性とは結びつけていない'); drawSelfTest();
}
function drawTown(x, y, s, h) {
  note('形の地図と、60 人の理想（点）。線 = その人が使うランプ', x, y - 10, INK, 15); wallBox(x, y, s, h); let P = (q) => [x + q[0] * s, y + h - q[1] * h]; for (let j = 0; j < NC * NRW; j++) if (!pick13.includes(j)) { let p = P(candOf(j)); stampLamp(lamp13(candOf(j)), p[0], p[1] + s * 0.055, s * 0.12, 0.25, true); }
  town.P.forEach((o, i) => { let b = -1, bv = 0; for (let j of pick13) if (town.fit[j][i] > bv) { bv = town.fit[j][i]; b = j; } let p = P(o.q), c = o.g < 0 ? DIMC : GCOL[o.g]; if (b >= 0) { let q = P(candOf(b)); stroke(...c, 40 + 150 * bv); strokeWeight(1.5); line(p[0], p[1], q[0], q[1]); } noStroke(); fill(...mixCol(c, [40, 40, 44], 0.7 * (1 - bv))); circle(p[0], p[1], 5 + 8 * bv); if (bv < 0.4) { noFill(); stroke(...BADC); strokeWeight(1.5); circle(p[0], p[1], 14); } });
  pick13.forEach((j, k) => { let p = P(candOf(j)); stampLamp(lamp13(candOf(j)), p[0], p[1] + s * 0.075, s * 0.17); note(k + 1, p[0], p[1] + s * 0.11, INK, 14, CENTER); }); note('赤い丸 = 満足が 0.4 より低い人。よこ：丸い → とがった、たて：淡い → 深い', x, y + h + 22, DIMC, 13);
}
function drawShelf13(x, y, w, h) {
  note('つくるランプと、それを使う人数', x, y - 10, INK, 15); wallBox(x, y, w, h, y + h - 50, () => pick13.forEach((j, k) => stampLamp(lamp13(candOf(j)), x + ((k + 0.5) * w) / Math.max(3, pick13.length), y + h - 36, Math.min((w / Math.max(3, pick13.length)) * 1.0, h * 0.72)))); let use = pick13.map(() => 0); town.P.forEach((o, i) => { let b = -1, bv = 0; pick13.forEach((j, k) => { if (town.fit[j][i] > bv) { bv = town.fit[j][i]; b = k; } }); if (b >= 0) use[b]++; }); pick13.forEach((j, k) => note(use[k] + ' 人', x + ((k + 0.5) * w) / Math.max(3, pick13.length), y + h - 12, INK, 14, CENTER));
}
function drawGain(x, y, w, h) {
  let g = { x, y, w, h, x0: 0, x1: KMAX + 0.3, y0: 0, y1: 1 }, G = [0], E = [0]; for (let k = 1; k <= KMAX; k++) { G.push(joyOf(town, town.greedy.slice(0, k))); E.push(joyOf(town, town.exact[k])); } plotAxes(g, '種類の数と、全体の満足', '種類の数 →', [0, 1, 2, 3, 4, 5], [0, 0.5, 1]); let P = (a) => a.map((v, k) => [gX(g, k), gY(g, v)]);
  for (let k = 1; k <= KMAX; k++) { noStroke(); fill(...GLOWC, 60); let a = gY(g, G[k]), b = gY(g, G[k - 1]); rect(gX(g, k) - 9, a, 18, b - a); note('+' + fmtN(G[k] - G[k - 1], 2), gX(g, k) + 13, (a + b) / 2 + 5, DIMC, 12); } stroke(...MISTC); strokeWeight(5); polyline(P(E)); stroke(...GLOWC); strokeWeight(2.5); polyline(P(G)); let net = G.map((v, k) => v - cost13 * k), kb = argMax(net); stroke(...CLAYC); strokeWeight(2); dashed(true); polyline(P(net)); dashed(false); noStroke(); fill(...CLAYC); circle(gX(g, kb), gY(g, net[kb]), 12); fill(...INK); circle(gX(g, pick13.length), gY(g, joyOf(town, pick13)), 13);
}
function drawSay(x, y, w) {
  let k = pick13.length, v = joyOf(town, pick13), e = k >= 1 && k <= KMAX ? joyOf(town, town.exact[k]) : 0, G = []; for (let i = 0; i <= KMAX; i++) G.push(joyOf(town, town.greedy.slice(0, i)) - cost13 * i); note('━ 最適', x, y, MISTC, 13); note('━ 欲ばり法（棒 = ふえた分）', x + 62, y, GLOWC, 13); note('┄ 費用を引いたもの', x + 244, y, CLAYC, 13); note('● いま', x + 378, y, INK, 13);
  note('いまの満足 ' + fmtN(v, 3) + (e > 0 ? '（同じ数での最適の ' + fmtN((100 * v) / e, 1) + ' %）' : ''), x, y + 28, GLOWC, 17); note('費用まで考えると、' + argMax(G) + ' 種類がちょうどよい（1 種類ごとに ' + fmtN(cost13, 2) + ' 引く場合）', x, y + 52, INK, 14);
}
function mousePressed() { let s = Math.min(height - 190, width * 0.44); if (!inBox(32, 128, s, s)) return; let j = clampv(Math.floor(((mouseX - 32) / s) * NC), 0, NC - 1) + NC * clampv(Math.floor((1 - (mouseY - 128) / s) * NRW), 0, NRW - 1); if (pick13.includes(j)) pick13 = pick13.filter((v) => v !== j); else if (pick13.length < 8) pick13.push(j); own13 = true; autoOn = false; }
function keyPressed() {
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { k13 = clampv(k13 + (key === RIGHT_ARROW ? 1 : -1), 1, KMAX); autoOn = false; repick(); }
  if (key === 'o' || key === 'O') { best13 = !best13; autoOn = false; repick(); }
  if (key === UP_ARROW || key === DOWN_ARROW) { cost13 = clampv(cost13 + (key === UP_ARROW ? 0.01 : -0.01), 0, 0.3); autoOn = false; }
  if (key === ' ') { seed13++; autoOn = false; town = makeTown(seed13); repick(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock13 = 0; }
  if (key === 'r' || key === 'R') restart13();
  if (key === 's' || key === 'S') saveCanvas('product_line', 'png');
  return false;
}

// やってみよう
// 1. 1 種類だけのとき、赤い丸はどのグループに多い？　それは「平均の人」のためのランプ？
// 2. クリックで自分で 3 つえらび、欲ばり法や最適とくらべよう。勝てる？
// 3. O で欲ばり法と最適を切りかえよう。ちがうランプがえらばれるのは、何種類のとき？（スペースで別の 60 人も）
// 4. ★ FIT を大きくする（こだわりを弱くする）と、費用まで考えたちょうどよい数はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let T = [3, 4, 5].map(makeTown), ok = true, worst = 1, less = 0; for (let t of T) for (let k = 1; k <= KMAX; k++) { let g = joyOf(t, t.greedy.slice(0, k)), e = joyOf(t, t.exact[k]); if (g > e + 1e-12) ok = false; worst = Math.min(worst, g / e); if (g < e - 1e-9) less++; } check('欲ばり法は、最適の (1 − 1/e) 倍より必ず上（いちばん悪い例でも ' + fmtN(100 * worst, 1) + ' %）', ok && worst >= 1 - 1 / Math.E); check('でも、いつも最適とは限らない（15 例のうち ' + less + ' 例で負ける）', less > 0);
  check('種類をふやすと満足はふえ、ふえ方はだんだん小さくなる', T.every((t) => { let v = [0]; for (let k = 1; k <= KMAX; k++) v.push(joyOf(t, t.greedy.slice(0, k))); return v.every((q, k) => !k || q > v[k - 1]) && v.every((q, k) => k < 2 || q - v[k - 1] <= v[k - 1] - v[k - 2] + 1e-12); }));
  rngPush(131); let sub = true, mono = true, t = T[0], n = 0; for (let i = 0; i < 300; i++) { let o = shuffled(30), a = o.slice(0, rndInt(4)), b = a.concat(o.slice(5, 5 + 1 + rndInt(4))), j = o[29], da = joyOf(t, a.concat([j])) - joyOf(t, a), db = joyOf(t, b.concat([j])) - joyOf(t, b); if (da < db - 1e-12) sub = false; if (db < -1e-12) mono = false; if (da > db + 1e-9) n++; } rngPop(); check('小さい品ぞろえに足すほうが、大きい品ぞろえに足すより得（でたらめな 300 組。劣モジュラ性）', sub && n > 50); check('足して満足がへることはない。何もなければ 0', mono && joyOf(t, []) === 0);
  let e2 = -1; for (let a = 0; a < 30; a++) for (let b = a + 1; b < 30; b++) e2 = Math.max(e2, joyOf(t, [a, b])); check('2 種類の最適は、435 組を全部ためした最大と同じ', near(e2, joyOf(t, t.exact[2]), 1e-12)); check('満足は 0〜1、人数は 60', t.fit.length === 30 && t.fit.every((f) => f.length === 60 && f.every((v) => v >= 0 && v <= 1)));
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
