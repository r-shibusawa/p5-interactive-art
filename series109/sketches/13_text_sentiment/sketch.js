// ============================================
// 13 文の気分を数える ─ ことばの点数表と、「〜ない」の打ち消しだけで、短い文に点をつける。どこまで合って、どこで間違える？
//   文の点数 = 見つけたことばの点数の合計。すぐ後ろに「ない」があれば、直前のことばの点数の符号を反対にする
// ← → 文　N 打ち消しを使う・使わない　↑↓ 打ち消しの強さ　1〜4 種類で選ぶ　A 自動　R 最初から　S 画像を保存
// （文も点数表も「作者のつもり」も、この教材のために作ったもの。だれかの本当の気持ちを当てるものではない）
// ============================================

const DICT13 = {                         // ★ ことばの点数表（−3〜3）
  '楽しい': 2, '楽しく': 2, '楽しかった': 2, 'うれしい': 2, 'うれしく': 2, '好き': 2, 'おいしい': 2, 'おいしく': 2, '最高': 3, 'すてき': 2, 'きれい': 1, 'おもしろい': 2, 'おもしろく': 2, '感謝': 2,
  'つまらない': -2, 'こわい': -2, 'こわく': -2, 'かなしい': -2, 'かなしく': -2, '悪い': -2, '悪く': -2, 'ひどい': -3, 'まずい': -2, 'まずく': -2, 'さびしい': -2, '遅刻': -1, '苦手': -1,
};
const NOTS13 = ['ない', 'なかった', 'なくて', 'ません'];    // 打ち消し
const REACH13 = 4;                       // ★ 打ち消しがとどく文字数
const TEXT13 = [                         // ★ [文, 作者のつもり（+1 明るい、−1 暗い）, 種類]
  ['この本は楽しい', 1, 0], ['花がきれいで、友だちも好きだ', 1, 0], ['つまらない話だった', -1, 0], ['スープがおいしくない', -1, 1], ['悪くない考えだ', 1, 1], ['ちっともこわくなかったよ', 1, 1], ['おもしろくないわけではない', 1, 1],
  ['また遅刻？ さすが、最高だね', -1, 2], ['楽しいと聞いていたのに', -1, 3], ['こわいけれど、もう一度乗りたい', 1, 3], ['感謝しかない', 1, 3], ['雨の音を聞きながら本を読んだ', 1, 3],
];
const KIND13 = ['そのまま', '打ち消し', '皮肉', '文脈'], WHY13 = ['', '', '皮肉：ことばは明るいのに、つもりは反対。ことばの表には「言い方」がない', '文脈：文の流れや言い回し、書いていない気持ちは、1 語ずつの点数には入っていない'];
let cur13 = 0, neg13 = true, str13 = 1, tm13 = 0, age13 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); reset13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset13() { cur13 = 0; neg13 = true; str13 = 1; tm13 = 0; age13 = 0; }
function split13(s) {                    // 左から順に、点数表と打ち消しの中の、いちばん長いことばに合わせて切る
  let all = Object.keys(DICT13).concat(NOTS13).sort((a, b) => b.length - a.length), o = [], i = 0; while (i < s.length) { let w = all.find((q) => s.startsWith(q, i)); if (w) { o.push({ w, kind: NOTS13.includes(w) ? 'not' : 'hit', at: i }); i += w.length; } else { if (o.length && o[o.length - 1].kind === 'etc') o[o.length - 1].w += s[i]; else o.push({ w: s[i], kind: 'etc', at: i }); i++; } } return o;
}
function score13(s, neg, e) {            // 文の点数。打ち消しは、直前のことばの点数に −e をかける
  let t = split13(s), last = null, end = -99; for (let q of t) { if (q.kind === 'hit') { q.val = q.base = DICT13[q.w]; q.flips = 0; last = q; end = q.at + q.w.length; } if (q.kind === 'not') { q.used = false; if (neg && last && q.at - end <= REACH13) { last.val *= -e; last.flips++; q.used = true; end = q.at + q.w.length; } } } return { t, sum: sumOf(t.filter((q) => q.kind === 'hit').map((q) => q.val)) };
}
function right13(k, neg, e) { return Math.sign(score13(TEXT13[k][0], neg, e).sum) === TEXT13[k][1]; }
function sayV13(v) { return v > 0 ? '+' + fmtN(v, v % 1 ? 1 : 0) : fmtN(v, v % 1 ? 1 : 0); }

function draw() {
  duskBg(); let dt = frameDt(), T = millis() / 1000; age13 += dt; if (autoOn) { tm13 += dt; if (tm13 > 4) { tm13 = 0; go13(cur13 + 1); } }
  let S = TEXT13[cur13], r = score13(S[0], neg13, str13), ok = right13(cur13, neg13, str13);
  hudTitle('文の気分を数える：ことばの点数表と、「〜ない」', '← → 文　N 打ち消しを' + (neg13 ? '使っている' : '使っていない') + '　↑↓ 打ち消しの強さ ' + fmtN(str13, 1) + '　1〜4 種類（' + KIND13.join('・') + '）　A 自動　R 最初から　S 保存');
  // ---- 大きな文。見つけたことばが光る
  let sz = Math.min(58, (width - 160) / S[0].length), y = 206; textSize(sz); let tot = drawingContext.measureText(S[0]).width, x = width / 2 - tot / 2, spot = {};
  r.t.forEach((q, i) => { textSize(sz); let w = drawingContext.measureText(q.w).width, pop = easeT(age13 * 2 - i * 0.35), c = q.kind === 'hit' ? moodCol(clampv(q.val / 2, -1, 1)) : q.kind === 'not' ? CORAL : [214, 204, 224]; if (q.kind !== 'etc') { glowAt(x + w / 2, y - sz * 0.35, w * 0.75, c, 0.45 * pop); noStroke(); fill(...c, 40); rect(x - 3, y - sz, w + 6, sz * 1.25, 10); } note(q.w, x, y, q.kind === 'etc' ? c : mixCol([214, 204, 224], c, pop), sz); spot[i] = x + w / 2;
    if (q.kind === 'hit') { let yy = y + sz * 0.62 + 14; noteC(q.flips ? sayV13(q.base) + ' → ' + sayV13(q.val) : sayV13(q.val), x + w / 2, yy, c, 20); } if (q.kind === 'not') noteC(q.used ? '反対にする' : neg13 ? '（相手がいない）' : '（見ていない）', x + w / 2, y + sz * 0.62 + 14, CORAL, 14); x += w; });
  noteC('「' + KIND13[S[2]] + '」の文', width / 2, 116, DIMC, 15);
  // ---- 計算と、つもりとの比べ
  let y1 = 330, bw = Math.min(330, width * 0.27), gap = 26, x1 = width / 2 - (3 * bw + 2 * gap) / 2; [['計算した点数', sayV13(r.sum) + (r.sum === 0 ? '（どちらでもない）' : r.sum > 0 ? '　明るい' : '　暗い'), moodCol(clampv(r.sum / 2, -1, 1))], ['作者のつもり', S[1] > 0 ? '明るい' : '暗い', moodCol(S[1])], ['くらべると', ok ? '○ 合っている' : '× 合っていない', ok ? OKC : CORAL]].forEach((b, i) => { let bx = x1 + i * (bw + gap); panelBox(bx, y1 - 44, bw, 84); note(b[0], bx + 18, y1 - 20, DIMC, 13); note(b[1], bx + 18, y1 + 20, b[2], 24); });
  if (!ok && WHY13[S[2]]) noteC(WHY13[S[2]], width / 2, y1 + 66, AMBERC, 15); else if (!ok) noteC('打ち消しを見ないと、「〜ない」の文は反対に読んでしまう（N で使う）', width / 2, y1 + 66, AMBERC, 15);
  // ---- 12 の文の一覧
  let y2 = y1 + 92, rh = Math.min(36, (height - y2 - 100) / 6), cw = (width - 110) / 2; TEXT13.forEach((q, k) => { let bx = 40 + Math.floor(k / 6) * (cw + 30), by = y2 + (k % 6) * rh, g = right13(k, neg13, str13), v = score13(q[0], neg13, str13).sum; noStroke(); fill(...(k === cur13 ? mixCol(PANEL, LILAC, 0.4) : PANEL), 225); rect(bx, by, cw, rh - 5, 8); let ty = by + rh * 0.6; note(KIND13[q[2]], bx + 12, ty, DIMC, 12); note(q[0], bx + 82, ty, k === cur13 ? CREAM : [220, 210, 228], 15); noteR(sayV13(v), bx + cw - 92, ty, moodCol(clampv(v / 2, -1, 1)), 15); noteR('つもり ' + (q[1] > 0 ? '＋' : '−'), bx + cw - 34, ty, DIMC, 12); noteR(g ? '○' : '×', bx + cw - 10, ty, g ? OKC : CORAL, 16); });
  let a = TEXT13.filter((_, k) => right13(k, true, str13)).length, b = TEXT13.filter((_, k) => right13(k, false, 1)).length; note('合った文：打ち消しを使うと ' + a + ' / 12、使わないと ' + b + ' / 12（「感謝しかない」は、使わないほうがたまたま合う）', 40, height - 62, CREAM, 14); note('点数は「文に書かれたことば」についてのもの。書いた人の気持ちではない', 40, height - 38, DIMC, 13); autoBadge(); drawSelfTest();
}
function go13(k) { cur13 = ((k % 12) + 12) % 12; age13 = 0; }
function mousePressed() { go13(cur13 + 1); autoOn = false; }
function keyPressed() {
  if (commonKey('text_sentiment', reset13)) return false;
  if (key === LEFT_ARROW) { go13(cur13 - 1); autoOn = false; }
  if (key === RIGHT_ARROW) { go13(cur13 + 1); autoOn = false; }
  if (key === 'n' || key === 'N') { neg13 = !neg13; age13 = 0; }
  if (key === UP_ARROW) str13 = Math.min(1, Math.round(str13 * 10 + 1) / 10);
  if (key === DOWN_ARROW) str13 = Math.max(0.1, Math.round(str13 * 10 - 1) / 10);
  if (/^[1-4]$/.test(key)) { let list = TEXT13.map((q, i) => i).filter((i) => TEXT13[i][2] === +key - 1), at = list.indexOf(cur13); go13(list[(at + 1) % list.length]); autoOn = false; }
  return false;
}

// やってみよう
// 1. N で打ち消しを切ろう。どの文が間違いに変わる？　反対に、合うようになる文は？
// 2. 「悪くない」は「よい」と同じくらい明るい？　↓ で打ち消しの強さを変えて、点数をくらべよう
// 3. 「感謝しかない」を正しく読むには、どんな規則を足せばいい？　その規則は、ほかの文をこわさない？
// 4. ★ TEXT13 に、友だちなら分かるけれど、この計算では間違える文を足そう（自分で作った文だけにしよう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let v = (s, n, e) => score13(s, n === undefined ? true : n, e || 1).sum;
  check('手計算：「花がきれいで、友だちも好きだ」= 1 + 2 = 3', v(TEXT13[1][0]) === 3 && v('この本は楽しい') === 2);
  check('「〜ない」は、直前のことばの符号を反対にする', v('おいしくない') === -2 && v('おいしくない', false) === 2 && v('悪くない') === 2 && v('こわくなかった') === 2);
  check('打ち消しが 2 回なら、もとの符号にもどる', v('おもしろくないわけではない') === 2 && score13('おもしろくないわけではない', true, 1).t.filter((q) => q.kind === 'not' && q.used).length === 2);
  check('「つまらない」の「ない」は、打ち消しと数えない（長いことばを先に合わせる）', v('つまらない') === -2 && split13('つまらない').length === 1); check('遠くはなれた「ない」は、とどかない', v('楽しい一日のあとで時間がない') === 2);
  let a = TEXT13.map((_, k) => right13(k, true, 1)), b = TEXT13.map((_, k) => right13(k, false, 1)); check('「そのまま」と「打ち消し」の 7 文は全部合い、皮肉と文脈の 5 文は全部間違える', a.slice(0, 7).every((q) => q) && a.slice(7).every((q) => !q) && TEXT13.length === 12);
  check('打ち消しを使わないと、合う文がへる', b.filter((q) => q).length < a.filter((q) => q).length && b.filter((q) => q).length > 0); check('切ったことばをつなぐと、もとの文にもどる', TEXT13.every((q) => split13(q[0]).map((w) => w.w).join('') === q[0])); reportSelfTest();
}

// ==================================================
// ここから下は「感情の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夕暮れと灯り：すみれ色の空、こはく・さんご・うすい空色）
const NIGHT = [30, 24, 54], DUSK = [74, 48, 92];         // 背景の上と下
const CREAM = [250, 241, 228];           // 文字
const AMBERC = [255, 192, 96], CORAL = [255, 134, 116], SKYC = [150, 204, 242], LILAC = [190, 160, 232], OKC = [150, 224, 180], BADC = [255, 110, 110];
const DIMC = [196, 184, 210], PANEL = [44, 35, 72], LINEC = [100, 86, 130];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(p, q, t) { t = clampv(t, 0, 1); return [0, 1, 2].map((i) => mixv(p[i], q[i], t)); }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...CREAM); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(x, y, w, h, 10); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function duskBg() {                      // 夕暮れの空（たてのグラデーション）
  let c = drawingContext, g = c.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, 'rgb(' + NIGHT + ')'); g.addColorStop(1, 'rgb(' + DUSK + ')'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function glowAt(x, y, r, col, a) {       // ぼんやり光る円（a は 0〜1）
  if (!(r > 0.5) || !(a > 0)) return; let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r), s = col.map((v) => Math.round(v)).join(',');
  g.addColorStop(0, 'rgba(' + s + ',' + clampv(a, 0, 1).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + s + ',0)'); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();   // save / restore：p5 の塗りの設定をこわさない
}
function moodCol(v) { return v >= 0 ? mixCol([222, 210, 226], AMBERC, v) : mixCol([222, 210, 226], SKYC, -v); }   // −1（空色）〜 +1（こはく色）。色の意味は、この教材の決めごと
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { note(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', 30, height - 14, autoOn ? AMBERC : DIMC, 13); }
function frameDt() { return Math.min(0.05, deltaTime / 1000); }                    // 1 コマの時間 [秒]
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
