// ============================================
// 08 複雑さと好み ─ 模様の複雑さを、4 つの物差しではかる。
//   使う色のかたより（エントロピー）、となりと色がちがう割合、同じ色のかたまり（部品）の数、縮めたときの長さ
// 縮め方は自作：前に出てきた並びを「何マス前から何マス写す」という 1 つの命令で書く。くり返しは短く、でたらめは縮まない。
// バーライン（1971）は「ほどほどの複雑さが好まれる」逆 U 字を考えた。のちの研究の結果は一致していない。
// ここでは、山の場所がちがう 2 つのグループを植える（この教材で決めた模型）。平均すると、だれの山でもない所に山ができる。
// ← → 模様　N 作り直す　P グループ／全体の平均　A 自動　R 最初から　S 画像を保存
// ============================================

const N8 = 32;                           // 32 × 32 マス、4 色
const NAME8 = ['1 色', '市松', '横しま', '布の柄', '柄 + 乱れ 2 %', '柄 + 乱れ 5 %', '柄 + 乱れ 10 %', '柄 + 乱れ 20 %', 'でたらめ'];
const PEAK8 = [0.28, 0.72], CURV8 = 9;   // ★ グループ A・B の山の場所（複雑さ 0〜1）と、山のするどさ
let cur8 = 3, seed8 = 1, pool8 = false, auto8 = true, tm8 = 0, pats8 = [], meas8 = [], pan8 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll8();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll8() { cur8 = 3; seed8 = 1; pool8 = false; auto8 = true; tm8 = 0; rebuild8(); }
function rebuild8() { pats8 = NAME8.map((s, k) => makePat8(k, seed8)); meas8 = measAll8(pats8, seed8); pan8 = panel8(meas8.map((m) => m.k), seed8); }
function makePat8(k, seed) {
  rngPush(800 + seed); let tile = [], o = [], noise8 = [0, 0, 0, 0, 0.02, 0.05, 0.1, 0.2, 1][k];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) tile.push((Math.min(i, 7 - i) + Math.min(j, 7 - j)) % 4);      // 8 × 8 マスの柄（ひし形のくり返し）
  for (let j = 0; j < N8; j++) for (let i = 0; i < N8; i++) { let u = rnd(), r = rndInt(4), v = k === 0 ? 0 : k === 1 ? (i + j) % 2 : k === 2 ? (j >> 1) % 4 : tile[(j % 8) * 8 + (i % 8)]; o.push(u < noise8 ? r : v); }
  rngPop(); return o;
}
function lz8(a) {                        // 自作の圧縮：色をそのまま書く（印 1 + 色 2 = 3 ビット）か、「d マス前から L マス写す」と書く（印 1 + 距離 10 + 長さ 2⌊log2 L⌋ + 1 ビット）。戻り値はビット数
  let n = a.length, bits = 0, i = 0;
  while (i < n) {
    let L = 0; for (let j = i - 1; j >= 0; j--) { if (a[j + L] !== a[i + L]) continue; let m = 0; while (i + m < n && a[j + m] === a[i + m]) m++; if (m > L) { L = m; if (i + L >= n) break; } }   // いちばん長い写しをさがす
    let c = L ? 12 + 2 * Math.floor(Math.log2(L)) : 1e9; if (c < 3 * L) { bits += c; i += L; } else { bits += 3; i++; }
  }
  return bits;
}
function parts8(a) {                     // 同じ色でつながったかたまりの数（上下左右）
  let seen = new Uint8Array(a.length), c = 0;
  for (let s = 0; s < a.length; s++) { if (seen[s]) continue; c++; let st = [s]; seen[s] = 1; while (st.length) { let p = st.pop(), x = p % N8, y = (p - x) / N8; for (let q of [x > 0 ? p - 1 : -1, x < N8 - 1 ? p + 1 : -1, y > 0 ? p - N8 : -1, y < N8 - 1 ? p + N8 : -1]) if (q >= 0 && !seen[q] && a[q] === a[p]) { seen[q] = 1; st.push(q); } } }
  return c;
}
function edge8(a) { let d = 0, n = 0; for (let j = 0; j < N8; j++) for (let i = 0; i < N8; i++) { let p = j * N8 + i; if (i < N8 - 1) { n++; if (a[p] !== a[p + 1]) d++; } if (j < N8 - 1) { n++; if (a[p] !== a[p + N8]) d++; } } return d / n; }
function ent8(a) { let c = [0, 0, 0, 0], h = 0; for (let v of a) c[v]++; for (let v of c) if (v) h -= (v / a.length) * Math.log2(v / a.length); return h; }    // 0〜2 ビット
function measAll8(ps, seed) {            // k = 複雑さ（縮めた長さを、1 色で 0、でたらめで 1 にそろえた値）
  let b = ps.map(lz8), lo = b[0], hi = b[8]; return ps.map((p, i) => ({ bits: b[i], k: clampv((b[i] - lo) / (hi - lo), 0, 1), parts: parts8(p), edge: edge8(p), ent: ent8(p) }));
}
function like8(k, g) { return 5.8 - CURV8 * (k - PEAK8[g]) * (k - PEAK8[g]); }                       // 逆 U 字の模型
function panel8(ks, seed) { rngPush(880 + seed); let o = [0, 1].map((g) => ks.map((k) => { let s = 0; for (let i = 0; i < 40; i++) s += like8(k, g) + 0.9 * randn(); return s / 40; })); rngPop(); return o; }   // グループごとに 40 人の平均
function fitPeak8(ks, y) { let w = lsFit(ks.map((k) => [1, k, k * k]), y); return { w, peak: w[2] < 0 ? -w[1] / (2 * w[2]) : NaN, f: (k) => w[0] + w[1] * k + w[2] * k * k }; }     // 2 次式のあてはめ → 山の場所
function paint8(a, x, y, s) { let c = s / N8, cs = [[238, 231, 214], [92, 142, 124], [40, 82, 150], [166, 88, 48]]; noStroke(); fill(...cs[0]); rect(x, y, s, s); for (let j = 0; j < N8; j++) for (let i = 0; i < N8;) { let v = a[j * N8 + i], k = i; while (k < N8 && a[j * N8 + k] === v) k++; if (v) { fill(...cs[v]); rect(x + i * c, y + j * c, (k - i) * c + 0.4, c + 0.4); } i = k; } }

function draw() {
  glazeBg();
  if (auto8) { tm8 += Math.min(0.05, deltaTime / 1000); if (tm8 > 2.6) { tm8 = 0; cur8 = (cur8 + 1) % 9; if (cur8 === 0) pool8 = !pool8; } }
  let m = meas8[cur8];
  hudTitle('複雑さと好み：でたらめさ・部品の数・縮めやすさ', '← → 模様（' + NAME8[cur8] + '）　N 作り直す　P ' + (pool8 ? '全体の平均' : 'グループごと') + '　A 自動' + (auto8 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  let s = Math.min(height * 0.5, width * 0.34); paint8(pats8[cur8], 46, 104, s);
  let sm = (width - 92) / 9 - 10, sy = height - sm - 62; sm = Math.min(sm, 112); sy = height - sm - 58;
  pats8.forEach((p, i) => { let x = 46 + i * ((width - 92 - sm) / 8); if (i === cur8) { noStroke(); fill(...IRON); rect(x - 4, sy - 4, sm + 8, sm + 8, 4); } image(thumb8(i), x, sy, sm, sm); noteC(NAME8[i], x + sm / 2, sy + sm + 18, i === cur8 ? INK : DIMC, 12); });
  // ---- まん中：4 つの物差し
  let x0 = 46 + s + 44, w = Math.min(300, width * 0.22), it = [['色のかたよりの少なさ', m.ent / 2, fmtN(m.ent, 2) + ' ビット（最大 2）', DIMC], ['となりと色がちがう割合', m.edge, fmtN(m.edge * 100, 0) + ' %', AMBERC], ['かたまり（部品）の数', m.parts / 1024, m.parts + ' 個（最大 1024）', CELADON], ['縮めた長さ', m.bits / 3072, m.bits + ' ビット（もとは 2048）', COBALT]];
  it.forEach((q, i) => { let y = 122 + i * 62; note(q[0], x0, y, INK, 15); noStroke(); fill(...LINEC); rect(x0, y + 8, w, 12, 6); fill(...q[3]); rect(x0, y + 8, Math.max(4, w * clampv(q[1], 0, 1)), 12, 6); note(q[2], x0, y + 38, DIMC, 13); });
  let ty = 122 + 4 * 62 + 6; note('市松は、色のちがいも部品も最多。', x0, ty, IRON, 14); note('でも規則は 1 つなので、短く縮む', x0, ty + 20, IRON, 14);
  // ---- 右：複雑さと好み
  let g = { x: x0 + w + 72, y: 118, w: width - (x0 + w + 72) - 46, h: s - 50, x0: -0.03, x1: 1.03, y0: 1, y1: 7 }; plotAxes(g, '複雑さ（縮めた長さを 0〜1 に）', '好み（合成の評価、1〜7）', [0, 0.25, 0.5, 0.75, 1], [1, 3, 5, 7]);
  let ks = meas8.map((q) => q.k), sets = pool8 ? [[ks.map((k, i) => (pan8[0][i] + pan8[1][i]) / 2), IRON]] : [[pan8[0], CELADON], [pan8[1], COBALT]], txt = [];
  for (let q of sets) { let f = fitPeak8(ks, q[0]), p = []; for (let i = 0; i <= 60; i++) p.push([gX(g, i / 60), gY(g, f.f(i / 60))]); stroke(...q[1]); strokeWeight(2.5); polyline(p); ks.forEach((k, i) => { noStroke(); fill(...q[1]); circle(gX(g, k), gY(g, q[0][i]), i === cur8 ? 15 : 9); }); drawingContext.setLineDash([4, 5]); stroke(...q[1]); strokeWeight(1.5); line(gX(g, f.peak), gY(g, f.f(f.peak)), gX(g, f.peak), g.y + g.h); drawingContext.setLineDash([]); txt.push(f.peak); }
  note(pool8 ? '全体の平均の山 ' + fmtN(txt[0], 2) + '。A の山でも B の山でもない' : 'グループ A の山 ' + fmtN(txt[0], 2) + '　B の山 ' + fmtN(txt[1], 2) + '（植えた値 ' + PEAK8[0] + ' と ' + PEAK8[1] + '）', g.x, g.y + g.h + 56, pool8 ? IRON : INK, 14);
  note('逆 U 字も山の場所も、この教材で植えた模型', g.x, g.y + g.h + 78);
  drawSelfTest();
}
let thumbs8 = [], thumbKey8 = '';
function thumb8(i) {                     // 小さな絵は 1 度だけ作る
  if (thumbKey8 !== 's' + seed8) { thumbKey8 = 's' + seed8; let cs = [[238, 231, 214], [92, 142, 124], [40, 82, 150], [166, 88, 48]], z = 4; thumbs8 = pats8.map((a) => { let im = createImage(N8 * z, N8 * z); im.loadPixels(); for (let y = 0; y < N8 * z; y++) for (let x = 0; x < N8 * z; x++) { let c = cs[a[Math.floor(y / z) * N8 + Math.floor(x / z)]], k = 4 * (y * N8 * z + x); im.pixels[k] = c[0]; im.pixels[k + 1] = c[1]; im.pixels[k + 2] = c[2]; im.pixels[k + 3] = 255; } im.updatePixels(); return im; }); }
  return thumbs8[i];
}
function mousePressed() { auto8 = false; cur8 = (cur8 + 1) % 9; }
function keyPressed() {
  if (key === LEFT_ARROW) { cur8 = (cur8 + 8) % 9; auto8 = false; }
  if (key === RIGHT_ARROW) { cur8 = (cur8 + 1) % 9; auto8 = false; }
  if (key === 'n' || key === 'N') { seed8++; rebuild8(); }
  if (key === 'p' || key === 'P') { pool8 = !pool8; auto8 = false; }
  if (key === 'a' || key === 'A') auto8 = !auto8;
  if (key === 'r' || key === 'R') resetAll8();
  if (key === 's' || key === 'S') saveCanvas('complexity', 'png');
  return false;
}

// やってみよう
// 1. 「市松」と「でたらめ」を、4 つの物差しでくらべよう。順番が入れかわるのはどれ？
// 2. P で全体の平均にすると、山はどこへ動く？　その複雑さが「いちばん好き」な人は、このデータに何人いる？
// 3. 9 枚のうち、あなたの回答はどれ？　数の複雑さと、目で感じる複雑さは同じ？
// 4. ★ CURV8 を負の数にすると U 字になる。それでも「好みの平均」は計算できてしまう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let per = true, mono = true, pk = [[], [], []];
  for (let s = 1; s <= 6; s++) {
    let p = NAME8.map((q, k) => makePat8(k, s)), b = p.map(lz8); if (!(b[0] < b[1] && b[1] < b[3] && b[3] < 0.3 * b[8])) per = false; for (let k = 4; k < 9; k++) if (!(b[k] > b[k - 1])) mono = false;
    let ks = measAll8(p, s).map((m) => m.k), y = panel8(ks, s); pk[0].push(fitPeak8(ks, y[0]).peak); pk[1].push(fitPeak8(ks, y[1]).peak); pk[2].push(fitPeak8(ks, y[0].map((v, i) => (v + y[1][i]) / 2)).peak);
  }
  check('縮めた長さ：1 色 < くり返しの柄 < でたらめ（6 通りの種）', per);
  check('柄を乱す割合を増やすと、縮めた長さは必ずのびる', mono);
  let r = lz8(makePat8(8, 1)); check('でたらめな模様は、もとの 2048 ビットより短くならない', r >= 2048 && r <= 3072);
  let c = makePat8(1, 1), o = makePat8(0, 1); check('1 色は部品 1 個、市松は 1024 個で、となりはすべてちがう色', parts8(o) === 1 && edge8(o) === 0 && parts8(c) === 1024 && edge8(c) === 1 && near(ent8(c), 1, 1e-12) && ent8(o) === 0);
  check('2 つのグループの山の場所を取りもどす（どの種でも ±0.08）', pk[0].every((v) => near(v, PEAK8[0], 0.08)) && pk[1].every((v) => near(v, PEAK8[1], 0.08)));
  check('全体の平均の山は 2 つのまん中（0.5 ± 0.08）で、どちらのグループの山でもない', pk[2].every((v) => near(v, 0.5, 0.08)) && Math.abs(PEAK8[0] - 0.5) > 0.15);
  let back = lz8([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); check('小さな例：同じ色 10 マス = 色 3 ビット + 9 マスの写し 18 ビット = 21 ビット', back === 21);
  reportSelfTest();
}

// ==================================================
// ここから下は「印象の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（釉薬：灰白の地、鉄の茶色の文字、青磁とコバルト）
const ASHW = [238, 234, 224];            // 背景（灰白の釉薬）
const INK = [58, 42, 34];                // 文字（濃い鉄の茶色）
const CELADON = [92, 142, 124], COBALT = [40, 82, 150], IRON = [166, 88, 48], AMBERC = [196, 148, 62], OKC = [46, 118, 86], BADC = [190, 40, 40];
const DIMC = [112, 97, 85], PANEL = [249, 246, 239], LINEC = [208, 200, 185];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function glazeBg() { background(...ASHW); }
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
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
function solveLin(a, b) {               // 連立一次方程式（部分ピボットつきの消去法）
  let n = b.length, m = a.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]]; if (Math.abs(m[c][c]) < 1e-12) return new Array(n).fill(0);
    for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}
function lsFit(X, y) {                   // 最小二乗法：X·w ≒ y の w（正規方程式）
  let p = X[0].length, A = [], b = [];
  for (let i = 0; i < p; i++) { A.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let r of X) s += r[i] * r[j]; A[i].push(s); } let t = 0; X.forEach((r, k) => (t += r[i] * y[k])); b.push(t); }
  return solveLin(A, b);
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
