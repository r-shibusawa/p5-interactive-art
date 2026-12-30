// ============================================
// 08 あいまいな頼みごと ─ 「大きい、だいだいのを取って」。棚には、あてはまるものがいくつもある。何を聞き返せば、いちばん早くわかる？
// しくみは、どれのことかの確からしさを全部の品に持っている（青い台の濃さ）。頼みのことばに合うものほど濃い。ことばのまちがいも少しあるとして、合わないものも 0 にはしない。
// 聞き返しは、答えを聞いたあとの「わからなさ」（エントロピー）が、平均していちばん小さくなる質問を選ぶ。へる量 = 期待情報量。
// 品をクリック = それを頼む　1〜5 その質問をする　N いちばんよい質問　X 別の棚　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const ATTR08 = [                         // ★ 品の特徴：名前、値、聞き方
  { id: 'ink', name: '色', vals: ['だいだい', '青', '茶', '白'], ask: '何色ですか？' }, { id: 'form', name: '形', vals: ['まる', 'しかく', 'さんかく', 'ほし'], ask: 'どんな形ですか？' }, { id: 'big', name: '大きさ', vals: ['大きい', '小さい'], ask: '大きいほうですか、小さいほうですか？' },
  { id: 'deco', name: 'もよう', vals: ['もようなし', 'しま', '水玉'], ask: 'もようはありますか？' }, { id: 'side', name: '場所', vals: ['左の棚', 'まん中の棚', '右の棚'], ask: 'どのあたりの棚ですか？' },
];
const SLIP08 = 0.06, SURE08 = 0.9, MANY08 = 18;   // ★ ことばや答えがまちがっている割合、これ以上なら取る、品の数
let shelf08 = [], aim08 = 0, said08 = [], post08 = [], talk08 = [], used08 = [], got08 = -1, seed08 = 1, wait08 = 0, race08 = null, spots08 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { seed08 = 1; newShelf08(); }
function newShelf08() { shelf08 = make08(800 + seed08); rngPush(seed08 * 17 + 3); let a = rndInt(MANY08); rngPop(); race08 = { best: race08of(shelf08, 0), any: race08of(shelf08, 1), row: race08of(shelf08, 2) }; order08(a); }

// ---- 品と、確からしさの計算
function make08(seed) { rngPush(seed); let r = rangeN(MANY08).map((i) => ({ ink: rndInt(4), form: rndInt(4), big: rndInt(2), deco: rndInt(3), side: Math.floor((i % 6) / 2) })); rngPop(); return r; }
function like08(k, v, o) { let n = ATTR08[k].vals.length; return o[ATTR08[k].id] === v ? 1 - SLIP08 : SLIP08 / (n - 1); }   // 品 o のことを話しているとき、特徴 k を v と言う確率
function learn08(p, items, k, v) { let q = p.map((u, i) => u * like08(k, v, items[i])), s = sumOf(q); return q.map((u) => u / s); }   // ベイズの式
function bits08(p) { let h = 0; for (let v of p) if (v > 0) h -= v * Math.log2(v); return h; }
function gain08(p, items, k) { let h = 0; ATTR08[k].vals.forEach((_, v) => { let w = 0; for (let i = 0; i < p.length; i++) w += p[i] * like08(k, v, items[i]); if (w > 0) h += w * bits08(learn08(p, items, k, v)); }); return bits08(p) - h; }   // 期待情報量（ビット）
function hint08(o, seed) { rngPush(seed); let a = rndInt(4), b = (a + 1 + rndInt(3)) % 4; rngPop(); return [a, b].sort((x, y) => (x === 2 ? 0 : 1) - (y === 2 ? 0 : 1)).map((k) => [k, o[ATTR08[k].id]]); }   // 頼むことば：特徴を 2 つだけ言う
function start08(items, words) { let p = items.map(() => 1 / items.length); for (let [k, v] of words) p = learn08(p, items, k, v); return p; }
function choose08(p, items, used, way) { let left = rangeN(5).filter((k) => !used.includes(k)); if (!left.length) return -1; if (way === 1) return left[rndInt(left.length)]; if (way === 2) return left[0]; return left[argMax(left.map((k) => gain08(p, items, k)))]; }
function race08of(items, way) {          // 全部の品を順に頼んでみて、わかるまでの質問の数の平均（way 0 よい質問、1 でたらめ、2 いつも同じ順）
  rngPush(99); let n = 0, ok = 0, N = 0; for (let g = 0; g < 6; g++) items.forEach((o, i) => { let w = hint08(o, 40 + g * 31 + i), p = start08(items, w), used = w.map((q) => q[0]); while (Math.max(...p) < SURE08) { let k = choose08(p, items, used, way); if (k < 0) break; p = learn08(p, items, k, o[ATTR08[k].id]); used.push(k); n++; } N++; if (p[i] >= Math.max(...p) - 1e-9) ok++; }); rngPop(); return { asks: n / N, ok: ok / N };
}
function order08(i) { aim08 = i; said08 = hint08(shelf08[i], seed08 * 7 + i); post08 = start08(shelf08, said08); used08 = said08.map((q) => q[0]); got08 = -1; wait08 = 0; talk08 = [[0, said08.map(([k, v]) => ATTR08[k].vals[v]).join('・') + 'のを取って']]; settle08(); }
function ask08(k) { if (got08 >= 0 || k < 0 || used08.includes(k)) return; let v = shelf08[aim08][ATTR08[k].id]; talk08.push([1, ATTR08[k].ask]); talk08.push([0, ATTR08[k].vals[v]]); post08 = learn08(post08, shelf08, k, v); used08.push(k); wait08 = 0; settle08(); }
function settle08() { let b = argMax(post08); if (post08[b] >= SURE08 || used08.length >= 5) { got08 = b; let tie = post08.filter((v) => v > post08[b] - 1e-6).length; talk08.push([1, tie > 1 ? '見分けのつかないものが ' + tie + ' つ。これですか？' : 'これですね']); } }

function draw() {
  wait08 += frameSec(); if (autoOn && wait08 > (got08 >= 0 ? 3.5 : 2.6)) { if (got08 >= 0) { seed08++; newShelf08(); } else ask08(choose08(post08, shelf08, used08, 0)); } printBg(); hudTitle('あいまいな頼みごと', '品をクリック = それを頼む　1〜5 その質問をする　N いちばんよい質問　X 別の棚　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.6, h = height - 124; rack08(30, 84, lw, h * 0.62); chat08(30, 84 + h * 0.62 + 14, lw, h * 0.38 - 14); side08(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function rack08(x, y, w, h) {
  sheet(x, y, w, h, '棚の品（台の青が濃いほど、それらしい）'); let cw = (w - 36) / 6, ch = (h - 52) / 3, top = Math.max(...post08); spots08 = []; for (let s = 0; s < 3; s++) { noStroke(); fill(248, 242, 228); rect(x + 18 + s * 2 * cw + 3, y + 38, 2 * cw - 6, ch * 3 + 4, 6); }
  shelf08.forEach((o, i) => { let X = x + 18 + (i % 6) * cw, Y = y + 40 + Math.floor(i / 6) * ch, u = Math.sqrt(post08[i] / top); spots08.push([X, Y, cw, ch]); noStroke(); fill(...mixCol([232, 224, 206], INKB, post08[i] > 0.003 ? 0.15 + 0.85 * u * Math.min(1, 0.45 + top) : 0)); rect(X + 8, Y + ch - 20, cw - 16, 11, 3); toy08(o, X + cw / 2, Y + ch - 22, Math.min(cw * 0.8, ch - 34)); if (post08[i] > 0.02) say(fmtN(post08[i] * 100, 0) + ' %', X + cw - 8, Y + 16, INKB, 13, RIGHT); if (i === aim08) { noStroke(); fill(...INKO); triangle(X + 8, Y + 5, X + 22, Y + 5, X + 15, Y + 16); } if (i === got08) { noFill(); stroke(...(i === aim08 ? INKO : BADC)); strokeWeight(3); rect(X + 4, Y + 2, cw - 8, ch - 6, 8); } });
}
function toy08(o, x, y, s) {             // 品の絵。(x, y) = 下のまん中
  let r = s * (o.big === 0 ? 0.47 : 0.27), cy = y - r, c = drawingContext, col = [INKO, INKB, INKM, [255, 255, 252]][o.ink], alt = o.ink === 3 ? [206, 196, 178] : KAMI, path = () => { c.beginPath(); if (o.form === 0) c.arc(x, cy, r, 0, 2 * Math.PI); else if (o.form === 1) c.rect(x - r * 0.92, cy - r * 0.84, r * 1.84, r * 1.84); else { let n = o.form === 2 ? 3 : 10; for (let k = 0; k < n; k++) { let a = -Math.PI / 2 + (k * 2 * Math.PI) / n, q = o.form === 3 && k % 2 ? r * 0.48 : r * 1.08; c.lineTo(x + q * Math.cos(a) * (o.form === 2 ? 1.05 : 1), cy + r * (o.form === 2 ? 0.42 : 0.1) + q * Math.sin(a)); } c.closePath(); } };
  c.save(); path(); c.fillStyle = css(col); c.fill(); c.clip(); c.fillStyle = css(alt); if (o.deco === 1) for (let k = -5; k < 6; k++) c.fillRect(x + k * r * 0.42 - r * 0.09, cy - r * 1.3, r * 0.18, r * 2.8); if (o.deco === 2) for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) { c.beginPath(); c.arc(x + (i + (j & 1) * 0.5) * r * 0.55, cy + j * r * 0.45, r * 0.12, 0, 2 * Math.PI); c.fill(); } c.restore(); path(); c.strokeStyle = css(INK, 0.7); c.lineWidth = 1.4; c.stroke();
}
function chat08(x, y, w, h) {
  sheet(x, y, w, h); personMark(x + 44, y + h - 16, 74); machineMark(x + w - 48, y + h - 16, 74); let n = Math.max(1, Math.floor((h - 16) / 34)), L = talk08.slice(-n); L.forEach(([who, s], i) => { textSize(15); let bw = Math.min(w - 220, textWidth(s) + 28), Y = y + 10 + i * 34, X = who ? x + w - 104 - bw : x + 94; bubble(X, Y, bw, 28, who ? PALB : PALO, 0); sayFit(s, X + 14, Y + 20, bw - 20, INK, 15); });
}
function side08(x, y, w, h) {
  sheet(x, y, w, h, '次に、何を聞く？'); let X = x + 18, g = rangeN(5).map((k) => gain08(post08, shelf08, k)), b = got08 >= 0 ? -1 : choose08(post08, shelf08, used08, 0); say('いまのわからなさ ' + fmtN(bits08(post08)) + ' ビット（およそ ' + fmtN(Math.pow(2, bits08(post08)), 1) + ' こで迷う）', X, y + 54, INK, 14); say('聞くとへる量（期待情報量、ビット）', X, y + 84, DIMC, 13);
  ATTR08.forEach((a, k) => { let Y = y + 112 + k * 42, u = used08.includes(k); if (k === b) { noStroke(); fill(...PALB); rect(x + 10, Y - 20, w - 20, 38, 8); } say(k + 1 + ' ' + a.name, X, Y + 4, u ? [170, 164, 158] : INK, 15); if (u) say('もう聞いた', X + 92, Y + 4, [150, 144, 138], 13); else { noStroke(); fill(...LINEC); rect(X + 92, Y - 7, w - 190, 13, 6); fill(...(k === b ? INKB : [150, 176, 218])); rect(X + 92, Y - 7, (w - 190) * clampv(g[k] / 2, 0, 1), 13, 6); say(fmtN(g[k]), x + w - 18, Y + 5, INK, 15, RIGHT); } });
  let Y = y + 350; stroke(...LINEC); strokeWeight(1); line(X, Y - 22, x + w - 18, Y - 22); say('この棚で、わかるまでに聞いた回数（平均）', X, Y, INK, 14); [['いちばんへる質問', race08.best, INKB], ['いつも同じ順', race08.row, INKM], ['でたらめ', race08.any, INKO]].forEach(([s, r, c], i) => { let yy = Y + 28 + i * 27; say(s, X, yy, DIMC, 13); noStroke(); fill(...c); rect(X + 126, yy - 11, ((w - 210) * r.asks) / 3, 12, 5); say(fmtN(r.asks) + ' 回', x + w - 18, yy, INK, 14, RIGHT); });
  sayBox('頼むことばには、特徴が 2 つしか入っていない。3 つめを、しくみが選んで聞く。「迷うものどうしを、半分ずつに分ける質問」がよい質問。', X, Y + 122, w - 36, DIMC, 13); sayBox('これは小さな図形の世界の計算で、文章をあやつる大きなしくみではない。', X, Y + 200, w - 36, DIMC, 13);
}
function mousePressed() { let i = spots08.findIndex((b) => inBox(mouseX, mouseY, b)); if (i >= 0) { autoOn = false; order08(i); } return false; }
function keyPressed() {
  if (commonKey('ambiguity', restart08)) return false;
  if (key >= '1' && key <= '5') ask08(+key - 1); else if (key === 'n' || key === 'N') { if (got08 >= 0) order08((aim08 + 1) % MANY08); else ask08(choose08(post08, shelf08, used08, 0)); } else if (key === 'x' || key === 'X') { seed08++; newShelf08(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 自分で品を 1 つ決めてクリック。棒がいちばん長い質問と、いちばん短い質問を、それぞれ 1〜5 でためそう
// 2. 「大きさ」の質問は、なぜ 1 ビットよりへらない？
// 3. 見分けのつかない品が 2 つあるとき、どんな質問を足せばよい？
// 4. ★ SLIP08（ことばのまちがい）を 0.2 にすると、質問の数はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(77); let same = true, best = true, keep = true, one = true, cap = true, pos = true;
  for (let t = 0; t < 40; t++) {
    let S = make08(3000 + t), a = rndInt(MANY08), p = start08(S, hint08(S[a], t)); for (let r = 0; r < 3; r++) {
      let g = rangeN(5).map((k) => gain08(p, S, k)), alt = rangeN(5).map((k) => { let n = ATTR08[k].vals.length, A = rangeN(n).map((v) => sumOf(p.map((u, i) => u * like08(k, v, S[i])))), row = [1 - SLIP08].concat(rangeN(n - 1).map(() => SLIP08 / (n - 1))); if (g[k] > Math.log2(n) + 1e-9) cap = false; return bits08(A) - bits08(row); }); if (g.some((v, k) => !near(v, alt[k], 1e-9))) same = false; if (g.some((v) => v < -1e-12)) pos = false; let c = choose08(p, S, [], 0); if (alt.some((v) => v > alt[c] + 1e-9)) best = false;
      let k = rndInt(5), was = p[a]; p = learn08(p, S, k, S[a][ATTR08[k].id]); if (!(p[a] > 0) || p[a] < was - 1e-12) keep = false; if (!near(sumOf(p), 1, 1e-9)) one = false; } }
  check('期待情報量が、別の計算（答えのわからなさ − 言いまちがいのわからなさ）と一致', same); check('選んだ質問は、5 つ全部を別の計算で調べた 1 位と同じ', best); check('正しく答えれば、頼んだ品の確からしさは下がらず、0 にもならない', keep); check('確からしさの合計は、いつも 1', one); check('へる量は 0 以上で、答えの種類の数の log2 をこえない', cap && pos);
  let A = 0, B = 0, ok = 0; for (let t = 0; t < 12; t++) { let S = make08(5000 + t), r = race08of(S, 0), q = race08of(S, 1); A += r.asks; B += q.asks; ok += r.ok; } check('いちばんへる質問は、でたらめな質問より、少ない回数でわかる', A < B * 0.93 && ok / 12 > 0.97); let S = make08(1), tw = S.map((o) => ({ ...o, form: 2 })), p = start08(tw, []); check('全部が同じ形なら、形を聞いてもほとんど何もわからない（0）', near(gain08(p, tw, 1), 0, 1e-9)); rngPop(); reportSelfTest();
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
