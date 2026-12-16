// ============================================
// 14 主張を読む練習 ─ 短い文を 1 つずつ読み、【古典】（教科書にある確かな数学）、【主張】（2026 年のプレプリントや告知の主張）、
// 【読み】（一人の読み手による解釈）のどれにあたるかを自分で選んでから、答えと「何が確認済みで、何がまだか」を見る。全部で 10 問。
// 文は、この教材の「確かめた事実の一覧」（2026-12-16 時点）から作った。状況はその後変わっているかもしれない。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// 1 古典　2 主張　3 読み（クリックでも選べる）　→ または スペース 次の問題　N 順番を変えてはじめから　S 画像を保存
// ============================================

const TIERS14 = ['【古典】', '【主張】', '【読み】'];
// ★ 問題：id、出どころ（事実の一覧のどの部分か）、正解の段、文、理由、確認済みのこと、まだのこと
const ITEMS14 = [
  { id: 'cauchy', src: 'classical', tier: 0, text: '凸図形の周の長さは、π ×（平均幅）に等しい。', why: 'コーシーの公式（1841）。教科書にある古典。', done: '証明は教科書にある。シリーズ 90 の 03 で数値でも確かめられる。', open: 'とくになし。' },
  { id: 'omega', src: 'status', tier: 1, text: '行列乗算の指数 ω は 9/4 である。', why: '2026 年 11 月 24 日に公開された原稿の 1 本の題。プレプリントの主張。', done: '確認の報告は、この教材では集めていない。それ以前に広く認められていた上界は ω < 2.3714（2024 年）。', open: '査読を経ていない。' },
  { id: 'chebyshev', src: 'eto', tier: 2, text: '2 つの証明は、同じ古い原理（割り切れることが分かっている整数の大きさで、素数の和を抑える）を、別の道具で実現している。', why: '原理そのもの（チェビシェフ、1852）は古典。しかし「2 つの証明がそうなっている」というのは、Eto の解説による読み方。', done: '原理の小さな例は、シリーズ 91 の 02 で確かめられる。', open: '一人の読み手の読み方。ほかの読み方もありうる。' },
  { id: 'erh', src: 'status', tier: 1, text: 'どの数体のデデキント・ゼータ関数についても、帯 0 < Re s < 1 の中のゼロ点は、Re s = 1/2 の線の上にある。', why: '拡張リーマン予想。2026 年 12 月 11〜12 日に公開された OpenAI の原稿の主張。', done: 'Lean の証明は、Eto 自身とほか 2 つの公開された報告によれば、コンパイルでき、独立したチェッカーに受理され、標準の 3 つの公理だけを使う。Eto は、形式的な命題が教科書の意味の命題と一致することも確認したと述べている。', open: '査読を経ていない。Lean の証明と論文の議論の一歩ずつの対応は確認していない、と Eto は述べている。専門家の評価は定まっていない。' },
  { id: 'legendre', src: 'classical', tier: 0, text: 'a! が素数 p で割れる回数は、⌊a/p⌋ + ⌊a/p²⌋ + ⌊a/p³⌋ + … である。', why: 'ルジャンドルの公式。教科書にある古典。', done: '02 の自己テストで、a ≤ 500、p ≤ 13 について数え上げと一致。', open: 'とくになし。' },
  { id: 'nov20', src: 'timeline', tier: 1, text: 'リーマン予想と、ディリクレ L 関数の一般化リーマン予想には、Lean による形式的証明がある。', why: '2026 年 11 月 20 日に、Levent Alpöge が Claude を使って見つけた証明として公開した（Eto の解説による）。公開された証明の主張。', done: 'だれが何を確かめたかの報告は、この教材では集めていない。', open: '査読を経ていない。専門家の評価は定まっていない。' },
  { id: 'inversion', src: 'eto', tier: 2, text: '2 つの証明はどちらも 1 つの量を上と下からはさむが、深い数論がある側が逆になっている。', why: 'Eto の解説による読み方（12 の図）。', done: 'それぞれの部品の小さな例は、このブロックのスケッチで動かせる。', open: '一人の読み手の読み方。部品が証明の中で実際にそう働くかは、スケッチでは確かめられない。' },
  { id: 'strassen', src: 'classical', tier: 0, text: '2 × 2 の行列の掛け算は、7 回の掛け算でできる。', why: 'シュトラッセン（1969）。教科書にある古典。', done: 'シリーズ 89 の 07 で、種つきの整数行列で確かめられる。', open: 'とくになし。' },
  { id: 'howe', src: 'classical', tier: 0, text: 'ハウ双対性予想は、一般の場合まで証明されている。', why: 'ヴァルトスパージェ（1990、p ≠ 2）、ガンと高瀬（2016、一般）。この教材では古典に入れている。', done: 'いちばん小さい例は、シリーズ 94 の 09 で確かめられる。', open: 'とくになし。' },
  { id: 'quadratic', src: 'eto', tier: 2, text: 'テータの塔の費用と、テンソルの信号の費用は、どちらも「m の 2 乗」の形をしている。', why: 'Eto の解説による読み方（11 の図）。', done: '曲線の場合（ボンビエリ）の数は、09 と 11 で確かめられる。', open: '2 つが同じ 1 つの制約なのかどうかは分からない、と Eto の解説は書いている。' },
];
let seed14 = 1, order14 = [], pos14 = 0, picked14 = -1, score14 = 0, answered14 = 0, btn14 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  startQuiz14(seed14);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function shuffled14(seed) {              // 種で決まる順番（フィッシャー–イェーツ）
  seedRng(1400 + seed); let a = ITEMS14.map((_, i) => i);
  for (let i = a.length - 1; i > 0; i--) { let j = rndInt(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function orderHash14(ord) { let h = 0x811c9dc5; for (let i of ord) for (let ch of ITEMS14[i].id + '|') { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }   // 順番の指紋
function startQuiz14(seed) { order14 = shuffled14(seed); pos14 = 0; picked14 = -1; score14 = 0; answered14 = 0; }
function pick14(t) { if (picked14 >= 0 || pos14 >= order14.length) return; picked14 = t; answered14++; if (t === ITEMS14[order14[pos14]].tier) score14++; }
function next14() { if (pos14 >= order14.length) return; if (picked14 < 0) return; pos14++; picked14 = -1; }

function draw() {
  paperBg();
  hudTitle('主張を読む練習：【古典】【主張】【読み】のどれ？', '1 古典　2 主張　3 読み（クリックでも選べる）　→ または スペース 次の問題　N 順番を変えてはじめから　S 画像を保存');
  tierLine('文は 2026-12-16 時点の「確かめた事実の一覧」から作った。状況はその後変わっているかもしれない');
  let bx = 60, bw = width - 120; btn14 = [];
  note('正解 ' + score14 + ' / ' + answered14 + '　　順番の種 ' + seed14, width - 300, 84, DIMC, 14);
  if (pos14 >= order14.length) {
    panelBox(bx, 130, bw, 300); note('10 問おわり：正解 ' + score14 + ' / 10', bx + 30, 190, INK, 28);
    para('3 つの段は、文の「正しさ」ではなく「確かさの出どころ」を分けている。【主張】や【読み】が正しくないという意味ではないし、【古典】でも自分で確かめる価値はある。N で順番を変えてもう一度。', bx + 30, 240, bw - 60, INK, 16, 27);
    drawSelfTest(); return;
  }
  let it = ITEMS14[order14[pos14]];
  note('問題 ' + (pos14 + 1) + ' / 10', bx, 124, DIMC, 15);
  panelBox(bx, 136, bw, 130, INK);
  para(it.text, bx + 26, 182, bw - 52, INK, 21, 34);
  // 3 つのボタン
  let w3 = (bw - 40) / 3;
  for (let t = 0; t < 3; t++) {
    let x = bx + t * (w3 + 20), y = 290, isAns = picked14 >= 0 && t === it.tier, isPick = picked14 === t;
    stroke(...(isAns ? OKC : isPick ? BADC : INK)); strokeWeight(isAns || isPick ? 3 : 1.5); fill(...(isAns ? [226, 240, 232] : PANEL)); rect(x, y, w3, 64, 8);
    noStroke(); fill(...INK); textAlign(CENTER, CENTER); textSize(22); text((t + 1) + '　' + TIERS14[t], x + w3 / 2, y + 24);
    textSize(12); fill(...DIMC); text(['教科書にある確かな数学', '2026 年のプレプリントや告知の主張', '一人の読み手による解釈'][t], x + w3 / 2, y + 48); textAlign(LEFT, BASELINE);
    btn14.push({ x, y, w: w3, h: 64, t });
  }
  if (picked14 < 0) { note('どれだと思う？　選ぶと、答えと説明が出る', bx, 396, DIMC, 15); drawSelfTest(); return; }
  let right = picked14 === it.tier, y = 396;
  note((right ? '正解　' : 'ちがう　') + '答えは ' + TIERS14[it.tier], bx, y, right ? OKC : BADC, 20);
  y = para(it.why, bx, y + 34, bw, INK, 15, 25);
  let hw = (bw - 20) / 2, hh = height - y - 70;
  panelBox(bx, y + 6, hw, hh); note('確認済みのこと（報告されていること）', bx + 16, y + 32, INK, 15); para(it.done, bx + 16, y + 60, hw - 32, INK, 14, 23);
  panelBox(bx + hw + 20, y + 6, hw, hh); note('まだのこと', bx + hw + 36, y + 32, INK, 15); para(it.open, bx + hw + 36, y + 60, hw - 32, INK, 14, 23);
  note('→ または スペースで次へ', bx, height - 14, DIMC, 14);
  drawSelfTest();
}
function mousePressed() { for (let b of btn14) if (hitBox(b.x, b.y, b.w, b.h)) pick14(b.t); }
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') pick14(Number(key) - 1);
  else if (key === RIGHT_ARROW || key === ' ' || key === ENTER) next14();
  else if (key === 'n' || key === 'N') { seed14++; startQuiz14(seed14); }
  else if (key === 's' || key === 'S') saveCanvas('reading_a_claim', 'png');
  return false;
}

// やってみよう
// 1. 10 問を解こう。まちがえた問題は、「理由」と「まだのこと」を声に出して読もう
// 2. 【主張】の 3 問をくらべよう。「確認済みのこと」の量はどうちがう？ それは主張の正しさを決める？
// 3. 【読み】の文は、どこまでが古典で、どこからが読み手の解釈？ 1 問えらんで線を引いてみよう
// 4. 最近ニュースで見た「〜が証明された」「〜を AI が解いた」という文を 1 つ思い出し、この 3 つの段で分けてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ids = ITEMS14.map((it) => it.id), cnt = [0, 0, 0]; for (let it of ITEMS14) cnt[it.tier]++;
  check('問題は 10 問で、名前は重ならない', ITEMS14.length === 10 && new Set(ids).size === 10);
  check('どの問題も正解の段はちょうど 1 つ（古典 ' + cnt[0] + '、主張 ' + cnt[1] + '、読み ' + cnt[2] + '）', ITEMS14.every((it) => [0, 1, 2].filter((t) => t === it.tier).length === 1) && cnt.join(',') === '4,3,3');
  check('どの問題にも出どころ（事実の一覧のどの部分か）がある：古典 → classical、読み → eto、主張 → timeline か status', ITEMS14.every((it) => (it.tier === 0 && it.src === 'classical') || (it.tier === 2 && it.src === 'eto') || (it.tier === 1 && (it.src === 'timeline' || it.src === 'status'))));
  check('どの問題にも、理由・確認済みのこと・まだのことが書いてある', ITEMS14.every((it) => it.why.length > 5 && it.done.length > 3 && it.open.length > 3));
  let o1 = shuffled14(1), o1b = shuffled14(1), diff = 0; for (let s = 2; s <= 6; s++) if (orderHash14(shuffled14(s)) !== orderHash14(o1)) diff++;
  check('順番は種で決まる：同じ種なら同じ指紋（' + orderHash14(o1).toString(16) + '）、ちがう種 5 つのうち ' + diff + ' つでちがう順番', orderHash14(o1) === orderHash14(o1b) && diff >= 4);
  check('どの種でも、10 問が 1 回ずつ出る（種 1〜20）', (() => { for (let s = 1; s <= 20; s++) { let o = shuffled14(s).slice().sort((a, b) => a - b); if (o.join(',') !== '0,1,2,3,4,5,6,7,8,9') return false; } return true; })());
  let claims = ITEMS14.filter((it) => it.tier === 1);
  check('【主張】の 3 問は「査読を経ていない」と書いてあり、言い切りの言葉を使っていない', claims.length === 3 && claims.every((it) => it.open.indexOf('査読を経ていない') >= 0 && (it.why + it.done).indexOf('証明された') < 0));
  check('自己テストのあと、乱数の順番は使っていない（はじめの状態）', pos14 === 0 && picked14 === -1 && score14 === 0);
  reportSelfTest();
}

// ==================================================
// ここから下は「読みくらべの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（二色刷り：あたたかい灰色の紙、黒に近い文字、コバルト = テンソルの証明の側、茜色 = テータの塔の証明の側）
const PAPERC = [233, 230, 224];          // 背景（紙）
const INK = [30, 30, 34];                // 文字
const COBALT = [0, 71, 171];             // テンソルの証明（OpenAI、12 月 11–12 日公開）の色
const MADDER = [176, 40, 52];            // テータの塔の証明（Alpöge–Claude、11 月 20 日）の色
const DIMC = [108, 105, 100], PANEL = [246, 244, 239], LINEC = [196, 192, 184], OKC = [36, 118, 80], BADC = [190, 96, 0];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function paperBg() { background(...PAPERC); }
function hudTitle(t, sub) {              // 左上の見出しと操作の説明
  noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); text(sub, 30, 62);
}
function tierLine(s, x, y) {             // 確かさの段のラベル（【古典】【主張】【読み】）を 1 行で
  noStroke(); fill(...INK); textSize(13); textAlign(LEFT, BASELINE); text(s, x === undefined ? 30 : x, y === undefined ? 84 : y);
}
function panelBox(x, y, w, h, col) { stroke(...(col || LINEC)); strokeWeight(col ? 2 : 1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
const wrapCache = {};                    // 折り返しの結果を覚えておく（毎フレーム測り直さない）
function wrapLines(s, w, sz) {           // 日本語の文を幅 w で 1 文字ずつ折り返す（行のはじめに 、。）などを置かない）
  let k = sz + '|' + w + '|' + s; if (wrapCache[k]) return wrapCache[k];
  textSize(sz); let out = [], cur = '';
  for (let ch of s) {
    if (ch === '\n') { out.push(cur); cur = ''; continue; }
    if (textWidth(cur + ch) > w && cur.length && '、。）」』】・：'.indexOf(ch) < 0) {
      let last = cur[cur.length - 1], carry = '「（『【'.indexOf(last) >= 0 && cur.length > 1 ? last : '';
      if (!carry && isAsciiWord(ch) && isAsciiWord(last)) { let i = cur.length - 1; while (i >= 0 && isAsciiWord(cur[i])) i--; if (i >= 0 && cur.length - 1 - i <= 14) carry = cur.slice(i + 1); }   // 数や英字のまん中では折らない
      out.push(carry ? cur.slice(0, cur.length - carry.length) : cur); cur = carry + ch;
    } else cur += ch;
  }
  if (cur.length) out.push(cur);
  wrapCache[k] = out; return out;
}
function isAsciiWord(c) { let k = c.charCodeAt(0); return k > 32 && k < 127; }
function para(s, x, y, w, col, sz, lead) {   // 折り返した段落を描き、次の行の y を返す
  sz = sz || 13; lead = lead || Math.round(sz * 1.55);
  let L = wrapLines(s, w, sz); noStroke(); fill(...(col || INK)); textSize(sz); textAlign(LEFT, BASELINE);
  for (let i = 0; i < L.length; i++) text(L[i], x, y + i * lead);
  return y + L.length * lead;
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hitBox(x, y, w, h) { return mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列）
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
function rndIntIn(a, b) { return a + rndInt(b - a + 1); }   // a 以上 b 以下の整数
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
