// ============================================
// 00 使いやすさの 3 つの面 ─ 「使いやすい」は 1 つの数ではない。できたか（できた割合）、どれだけかかったか（時間）、どう感じたか（5 段階の満足）。
// 6 つの画面案を、合成の参加者がためす。3 つの面でならべると、順位の線が交差する。いちばん早い案が、いちばん好かれるとはかぎらない。
// 3 つの面が「そろう」強さ w は、この教材で決めた模型：面ごとの良さ = w × 共通の良さ + √(1 − w²) × その面だけの良さ。
// 1〜3 どの面でならべるか　← → 参加者の数　↑↓ 3 つの面のそろい方　N 別の 6 案　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const FACE00 = ['できた割合', 'かかった時間', '感じ方'], TONE00 = [AOI, AKA, YUKA, KARA, SUMI, [70, 140, 160]];
let sort00 = 0, many00 = 40, tie00 = 0.3, seed00 = 4, shown00 = 0, clock00 = 0, world00 = [], got00 = [], spot00 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { sort00 = 0; many00 = 40; tie00 = 0.3; seed00 = 4; clock00 = 0; fresh00(); spot00 = rankBy00(measure00(got00, many00), 0).slice(); }
function fresh00() { world00 = makeWorld00(seed00, tie00); got00 = world00.map((q, i) => tryOut00(q, 200, 1000 * seed00 + i)); shown00 = 0; }

// ---- 合成の世界：6 案 × 3 つの面の、本当の良さ
function makeWorld00(s, w) {
  rngPush(700 + s); let e = rangeN(6).map(() => [randn(), randn(), randn(), randn()]); rngPop();   // [共通, できる, 速い, 好き]
  return e.map((v) => { let z = [1, 2, 3].map((k) => w * v[0] + Math.sqrt(1 - w * w) * v[k]); return { ok: 1 / (1 + Math.exp(-1.2 - 0.9 * z[0])), sec: 42 * Math.exp(-0.35 * z[1]), like: clampv(3.2 + 0.6 * z[2], 1.3, 4.7) }; });
}
function tryOut00(q, n, s) {             // n 人の合成の参加者がためした記録
  rngPush(s); let out = rangeN(n).map(() => ({ ok: rnd() < q.ok, sec: q.sec * Math.exp(0.4 * randn()), like: clampv(Math.round(q.like + 0.8 * randn()), 1, 5) })); rngPop(); return out;
}
function measure00(rec, n) {             // はじめの n 人から、3 つの面をはかる（時間は、できた人の幾何平均）
  return rec.map((r) => { let a = r.slice(0, n), d = a.filter((v) => v.ok); return [a.length ? d.length / a.length : 0, d.length ? Math.exp(meanOf(d.map((v) => Math.log(v.sec)))) : 999, meanOf(a.map((v) => v.like))]; });
}
function rankBy00(m, k) { let g = k === 1 ? -1 : 1; return rangeN(m.length).sort((a, b) => g * (m[b][k] - m[a][k]) || a - b); }   // 良い順の番号（時間だけは、短いほうが良い）
function placeOf00(ord) { let p = []; ord.forEach((v, i) => (p[v] = i)); return p; }
function truth00(w) { return w.map((q) => [q.ok, q.sec, q.like]); }

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock00 / 3.5); clock00 += dt; let r = Math.floor(clock00 / 3.5); sort00 = r % 3; if (q !== r && r % 9 === 0) { tie00 = [0.3, 1, 0][(r / 9) % 3]; seed00 = tie00 === 0.3 ? 4 : seed00 + 1; fresh00(); } }
  shown00 = Math.min(many00, shown00 + dt * Math.max(12, many00 / 5)); let n = Math.max(1, Math.floor(shown00)), m = measure00(got00, n), ord = rankBy00(m, sort00), pl = placeOf00(ord), e = 1 - Math.exp(-dt / 0.18); for (let i = 0; i < 6; i++) spot00[i] = spot00[i] === undefined ? pl[i] : spot00[i] + (pl[i] - spot00[i]) * e;
  noteBg(); hudTitle('使いやすさの 3 つの面', '1〜3 どの面でならべるか　← → 参加者の数　↑↓ 3 つの面のそろい方　N 別の 6 案　A 自動　R はじめから　S 画像を保存'); drawChips(FACE00, sort00, 32, 82);
  let y = 126, h = (height - 172) * 0.53; sheet(32, y, width - 62, h, '6 つの画面案（左ほど、' + ['できた人が多い', '早く終わる', '満足が高い'][sort00] + '）'); let cw = (width - 94) / 6, ph = h - 122, pw = ph * 0.56;
  for (let i = 0; i < 6; i++) {
    let x = 48 + cw * (spot00[i] + 0.5), t = clock00 * 0.6 + i * 0.37 + frameCount / 240, rec = got00[i][(n + Math.floor(t)) % 200], u = t % 1, scr = rec.ok ? Math.min(5, Math.floor(u * 6)) : Math.min(3, Math.floor(u * 6)); appPic(x - pw / 2, y + 46, pw, ph, scr, TONE00[i], i % 3 === 1 ? 0.8 : 0); let sway = Math.sin(t * 9 + i) * 0.25; if (scr < 5) handPic(x + pw * sway, y + 46 + ph * (0.55 + 0.3 * Math.sin(t * 5)), 16, TONE00[i]);
    if (!rec.ok && u > 0.66) { fill(...AKA, 215); rect(x - pw / 2, y + 46 + ph * 0.44, pw, 24); say('やめた', x, y + 63 + ph * 0.44, PANEL, 14, CENTER); }
    say('案 ' + 'ABCDEF'[i], x - pw / 2 - 8, y + 60, TONE00[i], 17, RIGHT); let nd = Math.min(20, n), rr = got00[i].slice(n - nd, n); rr.forEach((v, k) => { personPic(x - cw * 0.4 + (k * cw * 0.8) / 19, y + h - 36, 15, v.ok ? YUKA : AKA); }); say(['できた ' + fmtN(100 * m[i][0], 0) + ' %', fmtN(m[i][1], 0) + ' 秒', '満足 ' + fmtN(m[i][2], 1)][sort00], x, y + h - 12, INK, 16, CENTER);
  }
  // ---- 下左：順位の線
  let yy = y + h + 18, hh = height - yy - 34, bw = (width - 62) * 0.6; sheet(32, yy, bw, hh, '同じ 6 案の順位を、3 つの面で'); let X = (k) => 32 + bw * (0.2 + 0.3 * k), Y = (r) => yy + 66 + ((hh - 88) * r) / 5, pk = [0, 1, 2].map((k) => placeOf00(rankBy00(m, k)));
  FACE00.forEach((s, k) => say(s, X(k), yy + 46, k === sort00 ? AKA : DIMC, 14, CENTER)); for (let i = 0; i < 6; i++) { noFill(); stroke(...TONE00[i], 210); strokeWeight(5); for (let k = 0; k < 2; k++) bezier(X(k), Y(pk[k][i]), X(k) + bw * 0.13, Y(pk[k][i]), X(k + 1) - bw * 0.13, Y(pk[k + 1][i]), X(k + 1), Y(pk[k + 1][i])); for (let k = 0; k < 3; k++) { noStroke(); fill(...TONE00[i]); ellipse(X(k), Y(pk[k][i]), 21, 21); say('ABCDEF'[i], X(k), Y(pk[k][i]) + 5, PANEL, 13, CENTER); } } say('1 位', 50, Y(0) + 5, DIMC, 13); say('6 位', 50, Y(5) + 5, DIMC, 13);
  // ---- 下右：読み取り
  let sx = 32 + bw + 18, sw = width - sx - 30, best = [0, 1, 2].map((k) => rankBy00(m, k)[0]), c3 = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => corrOf(pk[a], pk[b])); sheet(sx, yy, sw, hh, '3 つの面は、そろっている？'); [['できた割合 と 時間', c3[0]], ['できた割合 と 感じ方', c3[1]], ['時間 と 感じ方', c3[2]]].forEach(([s, v], k) => { let Yb = yy + 56 + k * 27, x0 = sx + sw * 0.7; say(s, sx + 16, Yb, INK, 14); stroke(...LINEC); strokeWeight(1); line(x0, Yb - 14, x0, Yb + 5); noStroke(); fill(...(v >= 0 ? YUKA : AKA)); rect(Math.min(x0, x0 + v * sw * 0.16), Yb - 11, Math.abs(v) * sw * 0.16, 11); say(fmtN(v, 2), sx + sw - 14, Yb, INK, 14, RIGHT); });
  say('順位の相関（1 = 同じ順、0 = 無関係、−1 = 逆）', sx + 16, yy + 134, DIMC, 13); sayBox(best[0] === best[1] && best[1] === best[2] ? '案 ' + 'ABCDEF'[best[0]] + ' が 3 つの面とも 1 位。こういう時は、まよわない。' : '1 位は、できた割合なら案 ' + 'ABCDEF'[best[0]] + '、時間なら案 ' + 'ABCDEF'[best[1]] + '、感じ方なら案 ' + 'ABCDEF'[best[2]] + '。どの面を大事にするかは、先に決めておく。', sx + 16, yy + 160, sw - 32, INK, 14); say('参加者 ' + n + ' 人ずつ　そろい方 w = ' + fmtN(tie00, 1), sx + 16, yy + hh - 14, AKA, 14);
  say('参加者も画面もすべて合成。緑の人 = できた、赤の人 = とちゅうでやめた。時間は、できた人の幾何平均', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let c = chipHit(); if (c >= 0) { sort00 = c; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('what-is-usable', restart00)) return false;
  if (key >= '1' && key <= '3') sort00 = +key - 1; else if (key === RIGHT_ARROW || key === LEFT_ARROW) { let L = [5, 10, 20, 40, 80, 150], i = L.indexOf(many00); many00 = L[clampv(i + (key === RIGHT_ARROW ? 1 : -1), 0, 5)]; shown00 = Math.min(shown00, many00); } else if (key === UP_ARROW || key === DOWN_ARROW) { tie00 = clampv(Math.round(tie00 * 10 + (key === UP_ARROW ? 1 : -1)) / 10, 0, 1); fresh00(); } else if (key === 'n' || key === 'N') { seed00++; fresh00(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 参加者を 5 人にして N を何度も。順位は、どれくらい入れかわる？
// 2. ↑ で w を 1 にしよう。3 つの線はどうなる？
// 3. 非常口の案内と、ゲーム。大事にする面は、それぞれどれ？
// 4. ★ makeWorld00 の 0.9 や 0.35 を小さくすると、案の差はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let seeds = rangeN(300), C = (w) => meanOf(seeds.map((s) => { let t = truth00(makeWorld00(s, w)), p = [0, 1, 2].map((k) => placeOf00(rankBy00(t, k))); return (corrOf(p[0], p[1]) + corrOf(p[0], p[2]) + corrOf(p[1], p[2])) / 3; }));
  let c1 = C(1), c5 = C(0.7), c0 = C(0); check('w = 1 なら、300 の世界すべてで 3 つの順位が同じ', near(c1, 1, 1e-9)); check('w = 0 なら、順位の相関は平均してほぼ 0', near(c0, 0, 0.1)); check('w が大きいほど、そろう', c0 < c5 - 0.15 && c5 < c1 - 0.15);
  let q = { ok: 0.7, sec: 40, like: 3 }, m = measure00([tryOut00(q, 6000, 5)], 6000)[0]; check('6000 人にためすと、植えつけた 3 つの良さがもどる', near(m[0], 0.7, 0.03) && near(m[1], 40, 1.2) && near(m[2], 3, 0.06));
  let w = truth00(makeWorld00(4, 0.3)), r = [0, 1, 2].map((k) => rankBy00(w, k)); check('順位は 6 案の並べかえで、時間だけは短いほうが上', r.every((o) => o.slice().sort().join('') === '012345') && w[r[1][0]][1] <= w[r[1][5]][1] && w[r[0][0]][0] >= w[r[0][5]][0]); check('はじめの例では、3 つの面の 1 位が全部同じではない', new Set(r.map((o) => o[0])).size > 1);
  let hsh = () => intHash([truth00(makeWorld00(9, 0.3)).flat(), measure00([tryOut00(q, 30, 8)], 30)[0]]); check('同じ種なら、同じ世界と同じ記録', hsh() === hsh()); reportSelfTest();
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
function noteBg() {                      // 実験ノートのページ：方眼と、赤い線と、とじ穴
  background(...KAMI); let c = drawingContext; c.save(); c.lineWidth = 1; c.beginPath(); for (let x = 32.5; x < width; x += 24) { c.moveTo(x, 0); c.lineTo(x, height); } for (let y = 8.5; y < height; y += 24) { c.moveTo(0, y); c.lineTo(width, y); }
  c.strokeStyle = 'rgba(88,128,190,0.13)'; c.stroke(); c.beginPath(); c.moveTo(20.5, 0); c.lineTo(20.5, height); c.strokeStyle = 'rgba(206,66,62,0.35)'; c.stroke(); c.fillStyle = 'rgba(70,60,50,0.22)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(10, (height * (k + 0.5)) / 6, 5, 0, 7); c.fill(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 38); let w = textWidth(t); stroke(...AKA); strokeWeight(2.5); line(30, 45, 30 + w, 44); noStroke();
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 63, width - 60);
}
function sheet(x, y, w, h, ttl) {        // ノートにはった 1 枚の紙（ttl = 見出し）
  noStroke(); fill(70, 60, 40, 34); rect(x + 3, y + 4, w, h, 5); fill(...PANEL); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 5); noStroke(); fill(...YUKA, 90); rect(x + w - 70, y - 6, 46, 13, 1);
  if (ttl) say(ttl, x + 16, y + 26, INK, 16);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
let wrapBox = new Map();                 // 折り返した行を覚えておく（同じ文字なら、もう一度はからない）
function wrapText(s, w, sz) {            // 幅 w で折り返す。「。」や「）」を行の頭に置かず、数と単位を離さない
  let id = sz + '|' + Math.round(w) + '|' + s, L = wrapBox.get(id); if (L) return L; textSize(sz); L = ['']; for (let t of s.match(/[「（]*[0-9A-Za-zρστ.,+−]+(?: ?[%秒人回日点倍個])?[、。」）]*|[「（]*.[、。」）！？…]*/gu) || []) { if (L[L.length - 1] && textWidth(L[L.length - 1] + t.replace(/[、。]+$/, '')) > w) L.push(t.trimStart()); else L[L.length - 1] += t; }
  if (wrapBox.size > 400) wrapBox.clear(); wrapBox.set(id, L); return L;
}
function sayBox(s, x, y, w, col, sz) { sz = sz || 14; wrapText(s, w, sz).forEach((t, i) => say(t, x, y + 5 + i * sz * 1.45, col, sz)); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...AOI); else fill(...PALEB); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...AOI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : AOI)); ellipse(x + w * u, y, 16, 16);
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
// ---- 統計の小さな道具（相関、ばらつき、ハッシュ）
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
function normCdf(z) {                 // 標準正規分布の、z より下の確率（誤差関数の近似。誤差は 1e-7 くらい）
  let t = 1 / (1 + 0.5 * Math.abs(z) / Math.SQRT2), x = Math.abs(z) / Math.SQRT2;
  let e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? 1 - e / 2 : e / 2;
}
function normInv(p) { let a = -8, b = 8; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (normCdf(m) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
function sdOf(a) { return a.length > 1 ? Math.sqrt((varOf(a) * a.length) / (a.length - 1)) : 0; }   // 標準偏差（n − 1 で割る）
function quantOf(a, q) { let s = Array.from(a).sort((x, y) => x - y), p = clampv(q, 0, 1) * (s.length - 1), i = Math.floor(p); return s.length ? s[i] + (p - i) * ((i + 1 < s.length ? s[i + 1] : s[i]) - s[i]) : NaN; }   // 分位点（0.5 なら中央値）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(252, 250, 241); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(String(+v.toPrecision(4)).replace('-', '−'), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(String(+v.toPrecision(4)).replace('-', '−'), g.x - 5, gY(g, v));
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
// ---- 絵の道具：参加者と、ためす画面（「植物園のきっぷ」という、作りものの画面）
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function personPic(x, y, s, col, a) {    // 合成の参加者。(x, y) = 足もとのまん中、s = 高さ
  noStroke(); fill(...col, a === undefined ? 255 : a); ellipse(x, y - s * 0.8, s * 0.38, s * 0.38); beginShape(); for (let k = 0; k <= 12; k++) { let u = Math.PI + (Math.PI * k) / 12; vertex(x + Math.cos(u) * s * 0.33, y - s * 0.24 + Math.sin(u) * s * 0.32); } vertex(x + s * 0.33, y); vertex(x - s * 0.33, y); endShape(CLOSE);
}
function sprig(x, y, s, a, col) {        // ユーカリの小枝。(x, y) = 根もと、a = 向き
  push(); translate(x, y); rotate(a); noFill(); stroke(...(col || YUKA)); strokeWeight(Math.max(1, s * 0.02)); line(0, 0, 0, -s); noStroke(); for (let k = 1; k <= 5; k++) for (let q of [-1, 1]) { push(); translate(0, (-s * k) / 5.4); rotate(q * 0.95); fill(...mixCol(col || YUKA, PANEL, 0.1 + 0.07 * k)); ellipse(0, -s * 0.12, s * (0.17 - 0.014 * k), s * (0.25 - 0.018 * k)); pop(); } pop();
}
const SCR = ['入口', '日にち', '人数', '名前', '支払い', 'できた'];
function appPic(x, y, w, h, scr, tone, busy) {   // ためす画面 1 枚。scr = SCR の番号、tone = 色、busy = ごちゃごちゃさ 0〜1
  let u = w / 100, L = (a, b, c, d, r) => rect(x + a * u, y + b * u, c * u, d * u, (r === undefined ? 2 : r) * u), pale = mixCol(tone, PANEL, 0.78), mid = mixCol(tone, PANEL, 0.45), hh = h / u; noStroke(); fill(50, 54, 70); rect(x - 4, y - 4, w + 8, h + 8, 9); fill(255); rect(x, y, w, h, 6);
  clipBox(x, y, w, h, 6, () => {
    noStroke(); fill(...tone); L(0, 0, 100, 15, 0); fill(255); L(6, 6, 30, 3.4, 1.5); L(86, 4.5, 8, 1.6, 0.5); L(86, 7.5, 8, 1.6, 0.5); if (busy > 0) { fill(...KARA, 150); for (let k = 0; k < Math.round(busy * 4); k++) L(6 + k * 23, 17, 20, 7, 1); }
    let t = busy > 0 ? 28 : 22, go = () => { fill(...tone); L(18, hh - 19, 64, 11, 5); fill(255); L(38, hh - 15.2, 24, 3, 1); }; fill(...pale);
    if (scr === 0) { L(8, t, 84, 44, 4); push(); translate(x + 50 * u, y + (t + 42) * u); scale(u); sprig(0, 0, 36, -0.35, tone); sprig(0, 0, 38, 0.4, tone); pop(); fill(...mid); L(8, t + 50, 60, 4); L(8, t + 58, 74, 3); L(8, t + 64, 48, 3); go(); }
    if (scr === 1) { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { fill(...(r * 7 + c === 17 ? tone : (r * 5 + c * 3) % 7 < 2 ? [228, 226, 220] : pale)); L(8 + c * 12.2, t + 8 + r * 13, 10.4, 11); } fill(...mid); L(30, t, 40, 4); go(); }
    if (scr === 2) { for (let r = 0; r < 3; r++) { fill(...mid); L(8, t + 6 + r * 24, 30, 5); fill(...pale); ellipse(x + 54 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); ellipse(x + 86 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); fill(...tone); L(50.5, t + 7.2 + r * 24, 7, 1.7, 0); L(82.5, t + 7.2 + r * 24, 7, 1.7, 0); L(85.2, t + 4.5 + r * 24, 1.7, 7, 0); L(67, t + 3 + r * 24, 6, 10, 1); } go(); }
    if (scr === 3 || scr === 4) { let n = scr === 3 ? 4 : 3; if (scr === 4) { fill(...mid); L(14, t, 72, 32, 4); fill(...KARA); L(20, t + 8, 11, 8, 1); fill(255); L(20, t + 21, 46, 3); } let b = scr === 4 ? t + 38 : t; for (let r = 0; r < n; r++) { fill(...mid); L(8, b + r * 18, 26, 3); fill(...pale); L(8, b + 5 + r * 18, 84, 9); } go(); }
    if (scr === 5) { fill(...tone); ellipse(x + 50 * u, y + h * 0.42, 46 * u, 46 * u); noFill(); stroke(255); strokeWeight(5 * u); polyline([[x + 39 * u, y + h * 0.42], [x + 47 * u, y + h * 0.42 + 9 * u], [x + 62 * u, y + h * 0.42 - 9 * u]]); noStroke(); fill(...mid); L(20, hh * 0.42 + 32, 60, 5); L(30, hh * 0.42 + 42, 40, 3); }
  });
}
function handPic(x, y, s, col) { noStroke(); fill(...col, 70); ellipse(x, y, s * 1.7, s * 1.7); fill(...col); ellipse(x, y, s * 0.7, s * 0.7); }   // ゆびでさわっている所
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? YUKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
