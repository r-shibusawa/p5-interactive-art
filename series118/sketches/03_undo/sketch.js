// ============================================
// 03 やり直せる安心 ─ しくみに「絵を仕上げて」と任せると、5 手をまとめて進めてくる。気に入らなければ、まとめて戻す・途中の 1 手だけ戻す・別の枝をためす。
// 履歴は 1 本の列ではなく木。戻ってから別のことをしても、前の枝は消えない。1 手だけ戻せるのは、あとの手がその手にたよっていないとき。たよっているときは、つながった手も一緒に戻す。
// 確認より取り消し：毎回「いいですか？」と聞く手間は手の数だけかかる。取り消しは、まちがえたときだけ。ただし、送る・消すなど、もどせない仕事には使えない。
// Z 1 手戻す　Y 進む　G 任せた分をまとめて戻す　← → 手を選ぶ　X その手だけ戻す　C つながった手も一緒に　N 任せる　絵をドラッグ = 自分の手　丸をクリック = その時へ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const THING03 = [['sun', '太陽'], ['hill', '丘'], ['house', '家'], ['tree', '木'], ['boat', '舟'], ['cloud', '雲'], ['bird', '鳥'], ['flag', '旗']];   // ★ 絵の部品
const BASE03 = { sun: [0.8, 0.2, 1, 1], hill: [0.3, 0.72, 1, 0], house: [0.32, 0.55, 1, 1], tree: [0.56, 0.62, 1, 0], boat: [0.74, 0.8, 1, 2], cloud: [0.36, 0.2, 1, 0] };   // [横, たて, 大きさ, 色]
const INKS03 = ['青', 'だいだい', '茶'], ASK03 = 1, FIX03 = 4, WRONG03 = 0.08;   // ★ 確認 1 回の手間、取り消し 1 回の手間、まちがいの割合
let hist03 = null, cur03 = 0, pick03 = -1, clock03 = 0, beat03 = 0, seed03 = 1, drag03 = null, note03 = '', dots03 = [], view03 = [0, 0, 1, 1];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { seed03 = 1; clock03 = 0; beat03 = 0; begin03(); for (let i = 0; i < 4; i++) demo03(); }
function begin03() { hist03 = [{ op: null, up: -1, kids: [], batch: 0 }]; cur03 = 0; pick03 = -1; drag03 = null; note03 = 'はじめの絵'; }

// ---- 手 = { who, name, set: [[部品, 何を, 新しい値], …] }。何を = on（あるか）・x・y・size・ink
function base03() { let s = {}; for (let [id] of THING03) { let b = BASE03[id]; s[id] = b ? { on: 1, x: b[0], y: b[1], size: b[2], ink: b[3] } : { on: 0, x: 0.5, y: 0.35, size: 1, ink: 0 }; } return s; }
function apply03(s, op) { let r = {}; for (let id in s) r[id] = { ...s[id] }; for (let [id, k, v] of op.set) r[id][k] = v; return r; }
function inverse03(s, op) { return { who: op.who, name: '戻す：' + op.name, set: op.set.map(([id, k]) => [id, k, s[id][k]]) }; }   // s = その手の前の絵
function replay03(ops) { return ops.reduce(apply03, base03()); }
function writes03(op) { return op.set.map(([id, k]) => id + '.' + k); }
function needs03(op) { return op.set.filter((q) => q[1] !== 'on').map((q) => q[0] + '.on'); }      // 部品が「ある」ことにたよる
function leans03(a, b) { let w = writes03(b); return writes03(a).concat(needs03(a)).some((q) => w.includes(q)); }   // 手 a は、前の手 b にたよっている？
function chain03(ops, i) { let out = [i]; for (let j = i + 1; j < ops.length; j++) if (out.some((k) => leans03(ops[j], ops[k]))) out.push(j); return out; }   // i と、それにたよる手の全部
function without03(ops, idx) {           // idx の手だけを取り消す「まとめ手」を作る（あとの手はそのまま）
  let want = replay03(ops.filter((_, i) => !idx.includes(i))), now = replay03(ops), set = []; for (let id in now) for (let k in now[id]) if (now[id][k] !== want[id][k]) set.push([id, k, want[id][k]]); return set;
}
// ---- 木
function path03(n) { let p = []; while (n > 0) { p.unshift(n); n = hist03[n].up; } return p; }
function ops03(n) { return path03(n).map((i) => hist03[i].op); }
function do03(op, batch) { if (hist03.length > 90) begin03(); hist03.push({ op, up: cur03, kids: [], batch: batch || 0 }); let n = hist03.length - 1; hist03[cur03].kids.push(n); hist03[cur03].last = n; cur03 = n; pick03 = -1; }
function undo03() { if (cur03 > 0) { let u = hist03[cur03].up; hist03[u].last = cur03; note03 = '1 手戻した：' + hist03[cur03].op.name; cur03 = u; pick03 = -1; } }
function redo03() { let k = hist03[cur03].last; if (k !== undefined) { cur03 = k; note03 = '進んだ：' + hist03[k].op.name; pick03 = -1; } }
function group03() { let b = hist03[cur03].batch, n = 0; if (!b) return undo03(); while (cur03 > 0 && hist03[cur03].batch === b) { undo03(); n++; } note03 = '任せた ' + n + ' 手を、まとめて戻した（枝は残っている）'; }
function partial03(all) {
  let p = path03(cur03), i = p.indexOf(pick03); if (i < 0) { note03 = '← → で、戻したい手を選んでから'; return; } let ops = p.map((n) => hist03[n].op), ch = chain03(ops, i); if (ch.length > 1 && !all) { note03 = 'あとの ' + (ch.length - 1) + ' 手がたよっているので、1 手だけは戻せない。C なら一緒に戻す'; return; }
  let set = without03(ops, all ? ch : [i]), nm = ops[i].name; do03({ who: 0, name: '取り消し：' + nm, set }); note03 = (ch.length > 1 ? 'つながった ' + ch.length + ' 手を一緒に戻した：' : 'この手だけ戻した：') + nm;
}
function agent03(n) {                    // 任せた仕事：n 手をまとめて（合成のしくみ。種つきの乱数で選ぶ）
  rngPush(seed03++ * 131 + 9); let b = seed03, s = replay03(ops03(cur03)), ops = []; for (let q = 0; q < n; q++) { let op = guess03(s); s = apply03(s, op); ops.push(op); } rngPop(); for (let op of ops) do03(op, b); note03 = 'しくみが ' + n + ' 手をまとめて進めた';
}
function guess03(s) {
  let ids = THING03.map((t) => t[0]), id = ids[rndInt(ids.length)], nm = THING03.find((t) => t[0] === id)[1], r = rnd(), q = (v) => Math.round(v * 100) / 100; if (!s[id].on) return { who: 1, name: nm + 'を足す', set: [[id, 'on', 1], [id, 'x', q(rndRange(0.15, 0.85))], [id, 'y', q(rndRange(0.15, 0.5))]] };
  if (r < 0.3) { let c = (s[id].ink + 1 + rndInt(2)) % 3; return { who: 1, name: nm + 'を' + INKS03[c] + 'に', set: [[id, 'ink', c]] }; } if (r < 0.55) { let z = s[id].size > 1 ? 0.7 : 1.5; return { who: 1, name: nm + 'を' + (z > 1 ? '大きく' : '小さく'), set: [[id, 'size', z]] }; }
  if (r < 0.9 || id === 'hill') return { who: 1, name: nm + 'を動かす', set: [[id, 'x', q(clampv(s[id].x + rndRange(-0.3, 0.3), 0.1, 0.9))], [id, 'y', q(clampv(s[id].y + rndRange(-0.1, 0.1), 0.12, 0.85))]] }; return { who: 1, name: nm + 'を消す', set: [[id, 'on', 0]] };
}
function demo03() {                      // 自動デモ：任せる → まとめて戻す → 別の枝 → 1 手だけ戻す
  let i = beat03++ % 9; if (i === 0) begin03(); if (i === 0 || i === 2) agent03(5); else if (i === 1) group03(); else if (i === 3 || i === 5) { let p = path03(cur03), ops = p.map((n) => hist03[n].op), a = p.findIndex((_, j) => (chain03(ops, j).length === 1) === (i === 3) && ops[j].who); if (p.length) { pick03 = p[a < 0 ? 0 : a]; note03 = '選んだ手：' + hist03[pick03].op.name; } }
  else if (i === 4) partial03(false); else if (i === 6) { partial03(false); } else if (i === 7) partial03(true); else do03({ who: 0, name: '舟を動かす', set: [['boat', 'x', 0.55], ['boat', 'y', 0.86]] });
}

function draw() {
  if (autoOn) { clock03 += frameSec(); if (clock03 > 3) { clock03 = 0; demo03(); } } printBg(); hudTitle('やり直せる安心', 'Z 戻す　Y 進む　G 任せた分をまとめて戻す　← → 手を選ぶ　X その手だけ戻す　C つながった手も　N 任せる　絵をドラッグ　丸をクリック　A 自動　R はじめから　S 保存');
  let W = width - 60, lw = W * 0.54, h = height - 124; picture03(30, 84, lw, h * 0.76); cost03(30, 84 + h * 0.76 + 14, lw, h * 0.24 - 14); tree03(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function picture03(x, y, w, h) {
  sheet(x, y, w, h); let s = replay03(ops03(cur03)), px = x + 16, py = y + 16, pw = w - 32, ph = h - 66; view03 = [px, py, pw, ph]; if (drag03) { s[drag03.id].x = drag03.x; s[drag03.id].y = drag03.y; } let op = cur03 > 0 ? hist03[cur03].op : null, hot = op ? new Set(op.set.map((q) => q[0])) : new Set();
  clipBox(px, py, pw, ph, 6, () => { noStroke(); fill(250, 243, 226); rect(px, py, pw, ph); dotFill(px, py, pw, ph * 0.55, PALB, 1.7, 9); inkOver(() => { fill(150, 180, 226); rect(px, py + ph * 0.76, pw, ph * 0.24); }); inkOver(() => { for (let [id] of THING03) if (s[id].on) thing03(id, px + s[id].x * pw, py + s[id].y * ph, Math.min(pw, ph) * 0.2 * s[id].size, [[120, 156, 214], [247, 166, 96], [176, 128, 98]][s[id].ink], px, pw); }); });
  for (let id of hot) if (s[id].on) { noFill(); stroke(...(op.who ? INKB : INKO)); strokeWeight(2); drawingContext.setLineDash([6, 5]); ellipse(px + s[id].x * pw, py + s[id].y * ph, Math.min(pw, ph) * 0.27 * s[id].size + 14, Math.min(pw, ph) * 0.27 * s[id].size + 14); drawingContext.setLineDash([]); } sayFit(note03, x + 18, y + h - 20, w - 36, INK, 15);
}
function thing03(id, x, y, s, col, px, pw) {   // 部品の絵（二色刷り。重なるとこくなる）
  noStroke(); fill(...col); if (id === 'sun') { ellipse(x, y, s, s); for (let k = 0; k < 12; k++) { let a = (k * Math.PI) / 6; push(); translate(x + Math.cos(a) * s * 0.68, y + Math.sin(a) * s * 0.68); rotate(a); rect(-s * 0.08, -s * 0.025, s * 0.16, s * 0.05); pop(); } }
  else if (id === 'hill') { beginShape(); for (let i = 0; i <= 24; i++) { let u = i / 24; vertex(x + (u - 0.5) * s * 4.4, y + s * 0.35 - Math.sin(u * Math.PI) * s * 0.9); } endShape(CLOSE); } else if (id === 'house') { rect(x - s * 0.35, y - s * 0.15, s * 0.7, s * 0.5); triangle(x - s * 0.48, y - s * 0.15, x + s * 0.48, y - s * 0.15, x, y - s * 0.55); fill(250, 243, 226); rect(x - s * 0.1, y + s * 0.05, s * 0.2, s * 0.3); }
  else if (id === 'tree') { rect(x - s * 0.06, y, s * 0.12, s * 0.42); for (let [a, b, r] of [[0, -0.3, 0.55], [-0.2, -0.1, 0.45], [0.2, -0.08, 0.45]]) ellipse(x + a * s, y + b * s, r * s, r * s); } else if (id === 'boat') { beginShape(); vertex(x - s * 0.5, y + s * 0.05); vertex(x + s * 0.5, y + s * 0.05); vertex(x + s * 0.32, y + s * 0.28); vertex(x - s * 0.32, y + s * 0.28); endShape(CLOSE); triangle(x - s * 0.03, y - s * 0.55, x - s * 0.03, y, x + s * 0.38, y); }
  else if (id === 'cloud') { for (let [a, b, r] of [[-0.35, 0.05, 0.4], [0, -0.08, 0.56], [0.35, 0.05, 0.42]]) ellipse(x + a * s, y + b * s, r * s, r * s); rect(x - s * 0.36, y, s * 0.74, s * 0.25, s * 0.12); } else if (id === 'bird') { noFill(); stroke(...col); strokeWeight(s * 0.07); arc(x - s * 0.22, y, s * 0.44, s * 0.36, Math.PI, 2 * Math.PI); arc(x + s * 0.22, y, s * 0.44, s * 0.36, Math.PI, 2 * Math.PI); } else { rect(x - s * 0.03, y - s * 0.5, s * 0.06, s); triangle(x + s * 0.03, y - s * 0.5, x + s * 0.03, y - s * 0.12, x + s * 0.5, y - s * 0.31); }
}
function tree03(x, y, w, h) {            // 右：履歴の木。上がはじめ、青 = しくみの手、だいだい = 人の手
  sheet(x, y, w, h, '履歴の木（青 = しくみ、だいだい = 人）'); let lane = [], next = 0, dep = [0], walk = (n) => { let k = hist03[n].kids; if (!k.length) { lane[n] = next++; return; } for (let q of k) { dep[q] = dep[n] + 1; walk(q); } lane[n] = lane[k[0]]; }; walk(0); let on = new Set(path03(cur03)); on.add(0); let deep = Math.max(...dep), rh = Math.min(48, (h - 70) / Math.max(1, deep)), cw = Math.min(150, (w - 170) / Math.max(1, next)), P = (n) => [x + 34 + lane[n] * cw, y + 52 + dep[n] * rh], p = path03(cur03), ops = p.map((n) => hist03[n].op), i = p.indexOf(pick03), ch = i >= 0 ? chain03(ops, i).map((j) => p[j]) : [];
  hist03.forEach((q, n) => { if (n) { let a = P(q.up), b = P(n); stroke(...(on.has(n) ? INK : LINEC)); strokeWeight(on.has(n) ? 3 : 2); noFill(); bezier(a[0], a[1], a[0], a[1] + rh * 0.6, b[0], b[1] - rh * 0.6, b[0], b[1]); } }); dots03 = [];
  hist03.forEach((q, n) => { let [X, Y] = P(n), me = n === cur03, inn = ch.includes(n); if (inn) { noStroke(); fill(...(n === pick03 ? [255, 206, 160] : [255, 232, 208])); let t = on.has(n) ? 150 : 40; rect(X - 12, Y - 13, t + 18, 26, 13); } stroke(...(on.has(n) ? INK : LINEC)); strokeWeight(me ? 3 : 1.2); fill(...(n === 0 ? KAMI : q.op.who ? INKB : INKO), on.has(n) ? 255 : 110); ellipse(X, Y, me ? 19 : 14, me ? 19 : 14); dots03.push([X, Y, n]); if (on.has(n) && rh > 13) sayFit(n ? q.op.name : 'はじめ', X + 16, Y + 5, Math.min(170, x + w - X - 22), me ? INK : DIMC, 13); });
  p.forEach((n, j) => { let b = P(n), R = x + w - 60; for (let k = j - 1; k >= 0; k--) if (leans03(ops[j], ops[k])) { let a = P(p[k]), d = Math.min(38, 10 + (j - k) * 7); noFill(); stroke(...INKO); strokeWeight(2); bezier(R, a[1], R + d, a[1], R + d, b[1], R, b[1]); noStroke(); fill(...INKO); triangle(R - 5, b[1], R + 3, b[1] - 4, R + 3, b[1] + 4); break; } }); if (p.length) say('右の弧：前の手にたよる', x + w - 18, y + 25, TXO, 13, RIGHT);
  if (ch.length > 1) say('色つき：選んだ手と、それにたよる手', x + 18, y + h - 16, TXO, 13); else if (i >= 0) say('この手にたよる手はない → X で 1 手だけ戻せる', x + 18, y + h - 16, INKB, 13);
}
function cost03(x, y, w, h) {            // 下：確認と取り消しの手間
  sheet(x, y, w, h, '20 手を任せたときの手間（この教材で決めた模型）'); let a = 20 * ASK03, b = 20 * WRONG03 * FIX03, bw = w - 330; [['毎回「いいですか？」', a, INKM], ['まちがえたら取り消す', b, INKO]].forEach(([s, v, c], i) => { let Y = y + 54 + i * 26; say(s, x + 18, Y, INK, 14); noStroke(); fill(...c); rect(x + 190, Y - 11, (bw * v) / 22, 13, 3); say(fmtN(v, 1) + ' 手ぶん', x + 200 + (bw * v) / 22, Y, INK, 14); });
  if (h > 118) sayFit('まちがいの割合が ' + fmtN((100 * ASK03) / FIX03, 0) + ' % をこえるか、もどせない仕事なら、先に確認。', x + 18, y + 112, w - 36, DIMC, 13);
}
function mousePressed() {
  for (let [X, Y, n] of dots03) if (Math.hypot(mouseX - X, mouseY - Y) < 12) { autoOn = false; let p = path03(n); for (let i = 0; i < p.length; i++) hist03[i ? p[i - 1] : 0].last = p[i]; cur03 = n; pick03 = -1; note03 = 'その時へ：' + (n ? hist03[n].op.name : 'はじめ'); return false; }
  let [x, y, w, h] = view03, s = replay03(ops03(cur03)); if (inBox(mouseX, mouseY, view03)) { let b = null, m = 60; for (let [id] of THING03) if (s[id].on) { let d = Math.hypot(mouseX - x - s[id].x * w, mouseY - y - s[id].y * h); if (d < m) { m = d; b = id; } } if (b) { autoOn = false; drag03 = { id: b, x: s[b].x, y: s[b].y, moved: false }; } } return false;
}
function mouseDragged() { if (drag03) { let [x, y, w, h] = view03; drag03.x = Math.round(clampv((mouseX - x) / w, 0.03, 0.97) * 100) / 100; drag03.y = Math.round(clampv((mouseY - y) / h, 0.03, 0.97) * 100) / 100; drag03.moved = true; } return false; }
function mouseReleased() { if (drag03 && drag03.moved) { let nm = THING03.find((t) => t[0] === drag03.id)[1]; do03({ who: 0, name: nm + 'を動かす', set: [[drag03.id, 'x', drag03.x], [drag03.id, 'y', drag03.y]] }); note03 = '自分の手：' + nm + 'を動かした'; } drag03 = null; }
function keyPressed() {
  if (commonKey('undo-tree', restart03)) return false;
  if (key === 'z' || key === 'Z') undo03(); else if (key === 'y' || key === 'Y') redo03(); else if (key === 'g' || key === 'G') group03(); else if (key === 'x' || key === 'X') partial03(false); else if (key === 'c' || key === 'C') partial03(true); else if (key === 'n' || key === 'N') agent03(5);
  else if (key === LEFT_ARROW || key === RIGHT_ARROW) { let p = path03(cur03), i = p.indexOf(pick03); if (p.length) { pick03 = p[i < 0 ? p.length - 1 : clampv(i + (key === LEFT_ARROW ? -1 : 1), 0, p.length - 1)]; note03 = '選んだ手：' + hist03[pick03].op.name; } } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. N で任せてから G でまとめて戻し、もう一度 N。前の枝の丸をクリックすると、もどれる？
// 2. ← → で「家を足す」のような手を選び、X と C のちがいを見よう
// 3. 太陽をドラッグしてから、任せた手だけを戻してみよう。自分の手は残る？
// 4. ★ WRONG03（まちがいの割合）を 0.3 にすると、確認と取り消しのどちらが楽？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(5); let same = (a, b) => JSON.stringify(a) === JSON.stringify(b), inv = true, one = true, dep = true, clo = true, nInd = 0, nDep = 0, nReal = 0;
  for (let t = 0; t < 250; t++) {
    let s = base03(), ops = []; for (let i = 0; i < 8; i++) { let op = guess03(s), n = apply03(s, op); if (!same(apply03(n, inverse03(s, op)), s)) inv = false; s = n; ops.push(op); }
    let i = rndInt(7), ch = chain03(ops, i), rest = ops.filter((_, j) => j !== i), before = replay03(ops.slice(0, i)), byInv = apply03(s, inverse03(before, ops[i])); if (ch.length === 1) { nInd++; if (!same(byInv, replay03(rest))) one = false; } else { nDep++; if (!same(byInv, replay03(rest))) nReal++; }
    let left = ops.filter((_, j) => !ch.includes(j)); if (!same(apply03(s, { set: without03(ops, ch) }), replay03(left))) clo = false; if (left.some((op, j) => { let k = ops.indexOf(op); return ch.some((c) => c < k && leans03(op, ops[c])); })) dep = false;
  }
  check('する → 戻す で、かならず元の絵にもどる（2000 手）', inv); check('たよる手がなければ、1 手だけ戻した絵 = その手なしでやり直した絵', one && nInd > 40); check('たよる手を見つける：見つけずに戻すと、ちがう絵になる場合がある', nDep > 40 && nReal > 10); check('つながった手も一緒に戻すと、残りの手だけでやり直した絵と同じ', clo && dep);
  let keep = [hist03, cur03, pick03, seed03, note03, beat03]; begin03(); seed03 = 5; agent03(5); let a = cur03, A = replay03(ops03(a)); group03(); let root = cur03 === 0 && same(replay03(ops03(0)), base03()); agent03(4); let b = cur03; cur03 = a; check('任せた 5 手をまとめて戻すと、はじめの絵。前の枝も残っていて、もどれる', root && b !== a && same(replay03(ops03(a)), A) && hist03[0].kids.length === 2);
  cur03 = b; let B = replay03(ops03(b)), d = path03(b).length; for (let i = 0; i < d; i++) undo03(); for (let i = 0; i < d; i++) redo03(); check('戻した分だけ進むと、同じ枝の同じ絵にもどる', cur03 === b && same(replay03(ops03(cur03)), B)); check('木の親は、いつも自分より前にある（輪にならない）', hist03.every((q, n) => (n === 0 ? q.up === -1 : q.up < n && hist03[q.up].kids.includes(n)))); [hist03, cur03, pick03, seed03, note03, beat03] = keep;
  let e = (p) => 20 * ASK03 - 20 * p * FIX03; check('まちがいの割合が 確認 ÷ 取り消し より小さいときだけ、取り消しが楽', e(ASK03 / FIX03 - 0.01) > 0 && e(ASK03 / FIX03 + 0.01) < 0); rngPop(); reportSelfTest();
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
function printBg() {                    // 刷りものの紙：左下に青、右上にだいだいの網点（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); bgPrint.background(...PAPER); let c = bgPrint.drawingContext, D = Math.hypot(width, height);
    for (let [col, ox, oy, ang] of [[INKB, 0, height, 0.26], [INKO, width, 0, 1.31]]) { c.fillStyle = css(col, 0.2); let ca = Math.cos(ang), sa = Math.sin(ang), n = Math.ceil(D / 11); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { let x = ox + (i * ca - j * sa) * 11, y = oy + (i * sa + j * ca) * 11, r = 4.4 * (1 - Math.hypot(x - ox, y - oy) / (D * 0.34)); if (r > 0.3 && x > -6 && y > -6 && x < width + 6 && y < height + 6) { c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); } } }
  }
  image(bgPrint, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（2 色の版が少しずれて重なる）
  noStroke(); drawingContext.save(); drawingContext.globalCompositeOperation = 'multiply'; fill(130, 160, 216); rect(0, 15, 14, 30); fill(247, 172, 104); rect(5, 20, 14, 30); drawingContext.restore();
  textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(80, 60, 40, 46); rect(x + 3, y + 4, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
// ---- 絵の道具：人・しくみ・ふきだし・網点
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function inkOver(f) { let c = drawingContext; c.save(); c.globalCompositeOperation = 'multiply'; f(); c.restore(); }   // 重なりがこくなる刷り方（かけ算）
function personMark(x, y, s, col) {      // 人（合成の利用者）。(x, y) = 足もと、s = 高さ
  noStroke(); fill(...(col || INKO)); ellipse(x, y - s * 0.79, s * 0.36, s * 0.36); beginShape(); for (let i = 0; i <= 12; i++) { let a = Math.PI + (Math.PI * i) / 12; vertex(x + s * 0.31 * Math.cos(a), y - s * 0.22 + s * 0.34 * Math.sin(a)); } vertex(x + s * 0.31, y); vertex(x - s * 0.31, y); endShape(CLOSE);
}
function machineMark(x, y, s, col) {     // しくみ（機械）。(x, y) = 下のまん中、s = 高さ
  col = col || INKB; stroke(...col); strokeWeight(Math.max(1.5, s * 0.05)); line(x, y - s * 0.7, x, y - s * 0.9); noStroke(); fill(...INKO); ellipse(x, y - s * 0.93, s * 0.13, s * 0.13); fill(...col); rect(x - s * 0.38, y - s * 0.72, s * 0.76, s * 0.72, s * 0.14); fill(...KAMI); rect(x - s * 0.26, y - s * 0.58, s * 0.52, s * 0.28, s * 0.06); fill(...col); rect(x - s * 0.16, y - s * 0.5, s * 0.08, s * 0.12); rect(x + s * 0.08, y - s * 0.5, s * 0.08, s * 0.12);
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + 2, y + h * 0.4, x + 2, y + h * 0.75, x - 11, y + h * 0.62); if (side > 0) triangle(x + w - 2, y + h * 0.4, x + w - 2, y + h * 0.75, x + w + 11, y + h * 0.62); }   // ふきだし（side = しっぽの向き −1 左、1 右）
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function dotFill(x, y, w, h, col, r, gap) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(col); c.beginPath(); for (let j = 0, Y = y; Y < y + h + gap; j++, Y += gap * 0.8) for (let X = x + (j % 2 ? gap / 2 : 0); X < x + w + gap; X += gap) { c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 2 * Math.PI); } c.fill(); c.restore(); }   // 網点でぬる
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TXO : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
