// ============================================
// 06 印象から形へ（逆向きに解く）─ 印象の点数を予測する式があれば、逆に「こういう印象にしたい」から形をさがせる。
// つまみは 6 個、目標の印象は 3 個。式より未知数のほうが多いので、答えは 1 つではない：同じ印象の、ちがうランプがいくつもある。
// 左の大きなランプは、3 つの印象を変えないように気をつけながら、6 個のつまみを動かし続けている（印象が変わらない向きだけへ進み、ずれたら直す）。
// 1〜4 目標の例　← → ことばをえらぶ　↑↓ 目標を上下　スペース 別の答えへ　クリック 答えの一覧から　A 自動　R 最初から　S 画像を保存
// ============================================

const KNOB = ['丸み', 'すその広がり', '高さ', '色の深さ', '光のあたたかさ', '明るさ'], WORD3 = ['落ちついた', '高級な', '新しい'];
const LIN6 = [[0.6, 0.2, -0.7, 0.3, 0.8, -0.7], [-0.2, 0.1, 0.7, 0.9, 0.2, -0.4], [-0.5, -0.5, 0.3, -0.2, -0.9, 0.4]];   // ★ つまみが印象にどう効くか（この教材で決めた模型）
const BEND6 = [[2, 2, -0.9], [0, 4, 0.6], [3, 3, -1.0], [2, 3, 0.7], [1, 1, 0.8], [0, 2, -0.6]];                        // 曲がりと相性：0・1 行目は 1 つめのことば、2・3 行目は 2 つめ、4・5 行目は 3 つめ
const WISH = [[0.7, 0.2, -0.5], [0, 0.6, 0.1], [-0.4, 0.1, 0.7], [0.4, 0.4, -0.3]];                                     // ★ 目標の例
const FIXDT = 0.02, SPEED6 = 0.16;         // 散歩の刻み [秒]（画面の速さによらない固定の刻み）と速さ
let goal6 = [], wsel = 0, now6 = null, dir6 = null, sols6 = [], acc6 = 0, clock6 = 0, trail6 = [], autoOn = true, wishI = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart6(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart6() { wishI = 0; wsel = 0; autoOn = true; clock6 = 0; aim6(WISH[0].slice()); }
function aim6(t) { goal6 = t; rngPush(66); sols6 = manyAnswers(t, 8); now6 = sols6[0].u.slice(); dir6 = randDir(); trail6 = []; acc6 = 0; rngPop(); }
function imp6(u) { let c = u.map((v) => v - 0.5); return LIN6.map((w, k) => { let s = 0; for (let i = 0; i < 6; i++) s += w[i] * c[i]; for (let q = 2 * k; q < 2 * k + 2; q++) s += BEND6[q][2] * c[BEND6[q][0]] * c[BEND6[q][1]]; return s; }); }   // 形 → 印象
function jac6(u) { let c = u.map((v) => v - 0.5); return LIN6.map((w, k) => { let g = w.slice(); for (let q = 2 * k; q < 2 * k + 2; q++) { let [a, b, m] = BEND6[q]; g[a] += m * c[b]; g[b] += m * c[a]; } return g; }); }   // 傾き：つまみを少し動かすと、印象がどれだけ動くか
function pullBack(J, r, mu) { let A = J.map((a, i) => J.map((b, j) => a.reduce((s, v, k) => s + v * b[k], 0) + (i === j ? mu : 0))), z = solveLin(A, r); return J[0].map((q, k) => J.reduce((s, row, i) => s + row[k] * z[i], 0)); }   // Jᵀ(JJᵀ + mu)⁻¹ r：印象を r だけ動かす、いちばん小さいつまみの動き
function missOf(u, t) { return Math.hypot(...imp6(u).map((v, k) => v - t[k])); }
function solve6(u, t) { let v = u.slice(); for (let it = 0; it < 80; it++) { let r = imp6(v).map((q, k) => t[k] - q); if (Math.hypot(...r) < 1e-12) break; let d = pullBack(jac6(v), r, 1e-3); v = v.map((q, k) => clampv(q + d[k], 0, 1)); } return { u: v, miss: missOf(v, t) }; }   // つまみは 0〜1 の範囲で
function manyAnswers(t, n) {               // でたらめな出発点 60 個から解き、たがいに離れた答えを n 個えらぶ
  let all = []; for (let i = 0; i < 60; i++) all.push(solve6(KNOB.map(() => rnd()), t)); all.sort((a, b) => a.miss - b.miss); let ok = all.filter((s) => s.miss < all[0].miss + 1e-6), out = [ok[0]];
  while (out.length < Math.min(n, ok.length)) { let b = null, bd = -1; for (let s of ok) { let d = Math.min(...out.map((o) => farU(o.u, s.u))); if (d > bd) { bd = d; b = s; } } if (bd < 0.02) break; out.push(b); } return out;
}
function farU(a, b) { return Math.sqrt(a.reduce((s, v, k) => s + (v - b[k]) ** 2, 0)); }
function randDir() { let d = KNOB.map(() => randn()), l = Math.hypot(...d); return d.map((v) => v / l); }
function walk6(u, dir, t, h) {             // 印象が変わらない向きへ h だけ進み、残ったずれを直す。はしに当たったら null
  let J = jac6(u), bad = pullBack(J, J.map((r) => r.reduce((s, v, k) => s + v * dir[k], 0)), 1e-9), d = dir.map((v, k) => v - bad[k]), l = Math.hypot(...d); if (l < 0.05) return null;
  let v = u.map((q, k) => q + (h * d[k]) / l); for (let i = 0; i < 3; i++) { let fix = pullBack(jac6(v), imp6(v).map((q, k) => t[k] - q), 1e-9); v = v.map((q, k) => q + fix[k]); } return v.every((q) => q >= 0.01 && q <= 0.99) ? { u: v, dir: d.map((q) => q / l) } : null;
}

function draw() {
  let reach = sols6[0].miss < 1e-6; hudTitle('印象から形へ：同じ印象の、ちがうランプ', '1〜4 目標の例　← → ことばをえらぶ　↑↓ 目標を上下　スペース 別の答えへ　クリック 答えの一覧から　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  let dt = secStep(); clock6 += dt; if (autoOn && clock6 > 16) { clock6 = 0; wishI = (wishI + 1) % 4; aim6(WISH[wishI].slice()); } if (reach) { acc6 += dt; while (acc6 >= FIXDT) { acc6 -= FIXDT; let q = null; for (let i = 0; i < 6 && !q; i++) { q = walk6(now6, dir6, goal6, SPEED6 * FIXDT); if (!q) dir6 = randDir(); } if (q) { now6 = q.u; dir6 = q.dir; } } }
  if (frameCount % 5 === 0) { trail6.push(now6.slice()); if (trail6.length > 160) trail6.shift(); }
  let w1 = Math.min(400, width * 0.31), x2 = 32 + w1 + 36, w2 = width * 0.29, x3 = x2 + w2 + 36, h = height - 176; wallBox(32, 128, w1, h, 128 + h - 76, () => drawLamp(lampOfU(now6), 32 + w1 / 2, 128 + h - 50, Math.min(w1 * 1.02, h * 0.74))); note(reach ? '形は変わり続ける。印象は変わらない' : 'この目標にぴったりの形はない（いちばん近い形）', 32, 118, reach ? INK : BADC, 15);
  drawMeters(x2, 128, w2, reach); drawKnobs(x2, 340, w2, height - 390); drawAnswers(x3, 128, width - x3 - 32, h); footNote('形と印象の対応は、この教材で決めた模型。別の人たちの印象なら、式も答えも変わる'); drawSelfTest();
}
function drawMeters(x, y, w, reach) {
  note('3 つの印象（▼ = 目標）', x, y - 10, INK, 15); let v = imp6(now6); WORD3.forEach((t, k) => { let yy = y + 14 + k * 58, X = (q) => x + 14 + ((clampv(q, -1.2, 1.2) + 1.2) / 2.4) * (w - 28); boardBox(x, yy - 14, w, 52); note(t, x + 12, yy + 6, k === wsel ? GLOWC : INK, 15); note(fmtN(v[k], 3), x + w - 12, yy + 6, INK, 15, RIGHT); stroke(...RIMC); strokeWeight(5); line(X(-1.2), yy + 24, X(1.2), yy + 24); stroke(...(reach ? GLOWC : BADC)); line(X(0), yy + 24, X(v[k]), yy + 24); noStroke(); fill(...CLAYC); let q = X(goal6[k]); triangle(q - 6, yy + 11, q + 6, yy + 11, q, yy + 20); });
}
function drawKnobs(x, y, w, h) {
  note('6 個のつまみ（うすい線 = 通ってきたあと）', x, y - 12, INK, 15); let st = h / 6; KNOB.forEach((t, k) => { let yy = y + k * st, X = (q) => x + 124 + q * (w - 136), gy = yy + st / 2; boardBox(x, yy, w, st - 6); note(t, x + 114, gy + 2, INK, 14, RIGHT); let c = drawingContext; c.strokeStyle = cssRgb(BRASSC, 0.5); c.lineWidth = 1; c.beginPath(); trail6.forEach((u, i) => { let py = yy + 3 + ((st - 12) * (i + 1)) / trail6.length, px = X(u[k]); if (i) c.lineTo(px, py); else c.moveTo(px, py); }); c.stroke(); noStroke(); fill(...GLOWC); rect(X(now6[k]) - 3, yy + 3, 6, st - 12, 2); });
}
function ansBox(x, y, w, h, i) { let cw = w / 2, ch = h / 4; return [x + (i % 2) * cw, y + Math.floor(i / 2) * ch, cw - 8, ch - 8]; }
function drawAnswers(x, y, w, h) {
  note('同じ目標から見つけた答え（' + sols6.length + ' 個）', x, y - 10, INK, 15); sols6.forEach((s, i) => { let [a, b, c, d] = ansBox(x, y, w, h - 34, i); wallBox(a, b, c, d, b + d - 26, () => stampLamp(lampOfU(s.u), a + c * 0.5, b + d - 17, Math.min(c * 0.9, d * 0.8))); });
  let mx = 0; for (let a of sols6) for (let b of sols6) mx = Math.max(mx, farU(a.u, b.u)); note(sols6[0].miss < 1e-6 ? 'どれも同じ印象。つまみの離れぐあいは最大 ' + fmtN(mx, 2) : '目標とのずれ ' + fmtN(sols6[0].miss, 2) + '。目標を少しゆるめよう', x, y + h - 14, sols6[0].miss < 1e-6 ? OKC : BADC, 13);
}
function mousePressed() { let w1 = Math.min(400, width * 0.31), x3 = 32 + w1 + 36 + width * 0.29 + 36; for (let i = 0; i < sols6.length; i++) { let [a, b, c, d] = ansBox(x3, 128, width - x3 - 32, height - 210, i); if (inBox(a, b, c, d)) { now6 = sols6[i].u.map((v) => clampv(v, 0.011, 0.989)); trail6 = []; autoOn = false; } } }
function keyPressed() {
  if (key >= '1' && key <= '4') { wishI = +key - 1; aim6(WISH[wishI].slice()); autoOn = false; }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { wsel = (wsel + (key === RIGHT_ARROW ? 1 : 2)) % 3; autoOn = false; }
  if (key === UP_ARROW || key === DOWN_ARROW) { let t = goal6.slice(); t[wsel] = clampv(t[wsel] + (key === UP_ARROW ? 0.1 : -0.1), -1.2, 1.2); aim6(t); autoOn = false; }
  if (key === ' ') { let i = sols6.findIndex((s) => farU(s.u, now6) < 0.02); now6 = sols6[(Math.max(0, i) + 1 + Math.floor(clock6 * 7)) % sols6.length].u.map((v) => clampv(v, 0.011, 0.989)); trail6 = []; autoOn = false; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock6 = 0; }
  if (key === 'r' || key === 'R') restart6();
  if (key === 's' || key === 'S') saveCanvas('inverse_design', 'png');
  return false;
}

// やってみよう
// 1. 右の 8 個の答えから、いちばんちがって見える 2 つをえらぼう。印象の点数が同じだと思える？
// 2. ↑ で「落ちついた」を上げていこう。どこで「ぴったりの形はない」になる？
// 3. 答えがたくさんあるとき、何を決め手に 1 つをえらぶ？（作りやすさ、値段、好み、……）
// 4. ★ LIN6 の「落ちついた」の行を変えて、「背が高いほど落ちついて見える」世界を作ろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(606);
  let ok = true; for (let i = 0; i < 20; i++) { let u = KNOB.map(() => rnd()), J = jac6(u), h = 1e-5; for (let k = 0; k < 6; k++) { let a = u.slice(), b = u.slice(); a[k] += h; b[k] -= h; let p = imp6(a), q = imp6(b); for (let w = 0; w < 3; w++) if (!near(J[w][k], (p[w] - q[w]) / (2 * h), 1e-6)) ok = false; } } check('傾きの式は、少し動かして測った傾きと合う', ok);
  let S = WISH.map((t) => manyAnswers(t, 8)); check('4 つの目標の例はどれも、ずれ 1e-6 以内の形が見つかる', S.length === 4 && S.every((s) => s.every((q) => q.miss < 1e-6 && q.u.every((v) => v >= 0 && v <= 1))));
  let mx = S.map((s) => { let m = 0; for (let a of s) for (let b of s) m = Math.max(m, farU(a.u, b.u)); return m; }); check('どの目標にも、同じ印象なのに形が大きくちがう 2 つがある（つまみの離れぐあい 0.5 以上。いちばん小さい例で ' + fmtN(Math.min(...mx), 2) + '）', mx.every((v) => v > 0.5) && S.every((s) => s.length >= 4));
  let u = S[0][0].u.map((v) => clampv(v, 0.05, 0.95)), t = imp6(u), d = randDir(), far = 0, worst = 0, moved = 0, u0 = u; for (let i = 0; i < 800; i++) { let q = walk6(u, d, t, SPEED6 * FIXDT); if (!q) { d = randDir(); continue; } u = q.u; d = q.dir; moved++; far = Math.max(far, farU(u, u0)); worst = Math.max(worst, missOf(u, t)); } check('散歩のあいだ、印象のずれは 1e-6 以内のまま、形は ' + fmtN(far, 2) + ' 以上動く', moved > 300 && worst < 1e-6 && far > 0.25);
  let far1 = solve6(KNOB.map(() => 0.5), [3, 3, 3]); check('届かない目標は「届かない」とわかる（ずれが残り、つまみは範囲の中）', far1.miss > 1 && far1.u.every((v) => v >= 0 && v <= 1));
  let J = jac6(S[1][0].u), dir = randDir(), bad = pullBack(J, J.map((r) => r.reduce((s, v, k) => s + v * dir[k], 0)), 0), fr = dir.map((v, k) => v - bad[k]); check('進む向きを、印象が動かない分だけにできる（J·d = 0）', J.every((r) => near(r.reduce((s, v, k) => s + v * fr[k], 0), 0, 1e-9)) && Math.hypot(...fr) > 0.05);
  rngPop(); reportSelfTest();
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
// ---- 連立 1 次方程式と最小二乗法
function solveLin(A, b) {              // A x = b（ピボットつきのガウスの消去法）。解けないときは null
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
function lsFit(X, y, ridge) {          // 最小二乗法：(XᵀX + ridge·I) b = Xᵀy。返すのは { b 係数, pred 予測, sse 残差の 2 乗和 }
  let p = X[0].length, A = [], c = new Array(p).fill(0);
  for (let i = 0; i < p; i++) { A.push(new Array(p).fill(0)); A[i][i] = ridge || 0; }
  for (let r = 0; r < X.length; r++) for (let i = 0; i < p; i++) { c[i] += X[r][i] * y[r]; for (let j = 0; j < p; j++) A[i][j] += X[r][i] * X[r][j]; }
  let b = solveLin(A, c); if (!b) return null;
  let pred = X.map((r) => { let s = 0; for (let i = 0; i < p; i++) s += r[i] * b[i]; return s; }), sse = 0; pred.forEach((v, i) => (sse += (y[i] - v) ** 2));
  return { b, pred, sse };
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? OKC : BADC, 14, RIGHT); }
