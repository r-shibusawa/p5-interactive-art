// ============================================
// 00 年表と検証の状況 ─ 2026 年 10 月〜12 月に公開された、AI を使った 2 つの証明をめぐる出来事を年表にする。
// 出来事をクリックすると「何が主張されたか」「だれが何を確認したと報告しているか」「何がまだか」を 3 段で表示する。
// 【主張】【読み】文面は 2026-12-16 に読んだ資料の範囲だけ。どの原稿も査読前で、状況はその後変わっているかもしれない。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// クリック 出来事を選ぶ　← → 前後の出来事　S 画像を保存
// ============================================

const DAY_A0 = 1, DAY_B0 = 81;           // 年表の左端（10 月 1 日 = 1）と右端（12 月 20 日 = 81）
// ★ 出来事：［通し日, 日付, 側（0 = テータの塔の側、1 = テンソルの側、2 = 読み手）, 見出し, 何が主張されたか, だれが何を確認したと報告しているか, 何がまだか］
const EVENTS0 = [
  { id: 'oct06', day: 6, date: '10 月 6 日', side: 1, head: 'AI の書いた数学原稿の公開が始まる',
    claim: 'OpenAI が、AI の書いた数学の原稿をまとめて GitHub（openai/math）で公開した。',
    checked: 'リポジトリ自身の説明では、原稿は「磨かれた論文というより生の研究データ」で、検証の段階はさまざま。Lean による形式化がないものもある、としている。',
    open: 'どの原稿も査読を経ていない。' },
  { id: 'nov20', day: 51, date: '11 月 20 日', side: 0, head: 'テータの塔の証明（Alpöge–Claude）',
    claim: 'Levent Alpöge が、Claude を使って見つけた、リーマン予想とディリクレ L 関数の一般化リーマン予想（GRH）の、Lean による形式的証明を公開した（Eto の解説による）。証明の中心に「ユニタリ群の上の m 段のテータリフトの塔」がある（Eto の解説による）。',
    checked: 'Lean による形式的証明として公開された、と Eto の解説は書いている。だれが何を確かめたかの報告は、この教材では集めていない。',
    open: '査読を経ていない。専門家の評価は定まっていない。' },
  { id: 'nov24', day: 55, date: '11 月 24 日', side: 1, head: '置かれたテンソルの枠組み（9 本）',
    claim: 'OpenAI が「テンソルの漸近スペクトルの中のユークリッド幾何」など 9 本を公開した。テンソルの添字を平面や空間の点に置き、共有されるラベルの値段が凸包の平均幅で決まる、という枠組み。うち 1 本の題は「行列乗算の指数は 9/4 である」。',
    checked: '確認の報告は、この教材では集めていない。「ω = 9/4」は主張で、それ以前に広く認められていた上界は ω < 2.3714（2024 年）。',
    open: '査読を経ていない。' },
  { id: 'nov25', day: 56, date: '11 月 25 日ごろ', side: 0, head: '短くした Lean の証明',
    claim: 'Luke Sernau らが、11 月 20 日の証明を短くした Lean の証明を公開した（Eto の解説による）。',
    checked: '確認の報告は、この教材では集めていない。',
    open: '査読を経ていない。' },
  { id: 'dec07', day: 68, date: '12 月 7 日', side: 0, head: '追加の結果の告知', skip: true,
    claim: 'Alpöge が、Claude を使った追加の結果（拡張リーマン予想を含む）を告知した。Lean の命題は公開されている。',
    checked: '証明は 12 月 13 日の時点で未公開。',
    open: '証明は未公開のため、この教材では扱わない。' },
  { id: 'dec11', day: 72.5, date: '12 月 11〜12 日', side: 1, head: 'テンソルの証明（OpenAI）',
    claim: 'OpenAI が「算術テンソル幾何」「テンソルとホッジ・フィルトレーションのアデール的比較」「デデキント・ゼータ関数の拡張リーマン予想」など 12 本を公開した（原稿の日付は 11 日、公開は 12 日）。原稿が扱うのは、すべての数体の拡張リーマン予想、有限位数のヘッケ L 関数、アルティン L 関数の帯の中のゼロ点と極（アルティンの正則性予想ではない）。同じ時期に abc 予想、シャヌエル予想などの原稿も公開された。拡張リーマン予想の原稿は、自分たちの議論は Alpöge のものと「大きく異なる」と述べ、優先権は主張しないとしている。',
    checked: '拡張リーマン予想の Lean の証明は、Eto 自身と、ほか 2 つの公開された報告によれば、コンパイルでき、独立したチェッカー（leanchecker、lean4lean、Comparator）に受理され、標準の 3 つの公理だけを使う。Eto は、形式的な命題が教科書の意味の命題と一致することも確認したと述べている。',
    open: '「Lean の証明が論文の議論と一歩ずつ対応すること」は確認していない、と Eto は述べている。算術テンソル幾何の一般的な枠組みは Lean の検証範囲に含まれていない（リポジトリ自身の説明）。どの原稿も査読を経ていない。報道によれば、同じ公開のほかの証明のいくつかには誤りが見つかっている（直せる可能性があるとされる）。専門家の評価は定まっていない。' },
  { id: 'dec13', day: 74, date: '12 月 13 日', side: 2, head: 'Eto の解説プレプリント',
    claim: 'Tokuhiro Eto が、テンソルの証明を読み、テータの塔の証明とくらべる解説プレプリントを公開した。このシリーズの「読みくらべ」は、この解説による読み方【読み】。',
    checked: '上の 12 月 11〜12 日の欄にある確認のうち、Eto 自身のものは、この解説の中で報告されている。',
    open: '解説もプレプリントで、一人の読み手による読み方。ほかの読み方もありうる。' },
  { id: 'dec16', day: 77, date: '12 月 16 日', side: 2, head: 'この教材を書いた日',
    claim: 'この教材は、2026 年 12 月 16 日に、その日に読んだ資料だけをもとに書いた。スケッチが計算するのは、古典的な事実で値が決まる小さな例だけで、証明そのものではない。',
    checked: 'スケッチの中の計算は、起動時の自己テストで確かめている（画面右下）。2 つの証明が正しいかどうかは、スケッチでは確かめられない。',
    open: '査読、専門家による検討、12 月 7 日に告知された証明の公開など。状況はこの日のあとで変わっているかもしれない。' },
];
const SIDE_NAME0 = ['テータの塔の側（Alpöge–Claude）', 'テンソルの側（OpenAI）', '読み手・この教材'];
const LANE0 = [0, 0, 1, 1, 2, 0, 1, 0];  // ★ ラベルを置く段（重ならないように、出来事ごとに決める）
let sel0 = 5;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function sideCol0(s) { return s === 0 ? MADDER : s === 1 ? COBALT : INK; }
function dayX0(d) { return 60 + (width - 120) * (d - DAY_A0) / (DAY_B0 - DAY_A0); }
function eventPos0(k) {                  // 出来事 k の点とラベルの位置（テータの側は軸の上、テンソルの側は下、読み手は上）
  let e = EVENTS0[k], up = e.side !== 1, lane = LANE0[k], ax = 240;
  return { x: dayX0(e.day), y: ax, ly: up ? ax - 44 - lane * 42 : ax + 50 + lane * 42, up };
}

function draw() {
  paperBg();
  hudTitle('年表と検証の状況：2026 年 10 月〜12 月（2026-12-16 時点）', 'クリック 出来事を選ぶ　← → 前後の出来事　S 画像を保存');
  tierLine('【主張】【読み】文面は 2026-12-16 に読んだ資料の範囲だけ。どの原稿も査読前。どちらが優れているかは述べない');
  // 軸と月
  let ax = 240; stroke(...INK); strokeWeight(2); line(dayX0(DAY_A0), ax, dayX0(DAY_B0), ax);
  for (let [d, nm] of [[1, '10 月'], [32, '11 月'], [62, '12 月']]) { stroke(...INK); strokeWeight(1); line(dayX0(d), ax - 8, dayX0(d), ax + 8); note(nm, dayX0(d) + 5, ax + 22, DIMC, 13); }
  for (let d = 1; d <= DAY_B0; d++) { stroke(...LINEC); line(dayX0(d), ax - 3, dayX0(d), ax + 3); }
  // 出来事
  for (let k = 0; k < EVENTS0.length; k++) {
    let e = EVENTS0[k], P = eventPos0(k), c = sideCol0(e.side), on = k === sel0;
    stroke(...c); strokeWeight(on ? 2.5 : 1); line(P.x, P.y, P.x, P.ly + (P.up ? 6 : -16));
    if (e.skip) { noFill(); stroke(...c); strokeWeight(2); circle(P.x, P.y, on ? 18 : 13); } else { noStroke(); fill(...c); circle(P.x, P.y, on ? 18 : 13); }
    let s = e.date + '　' + e.head; textSize(on ? 14 : 13); let tw = textWidth(s), lx = clampv(P.x - tw / 2, 20, width - tw - 20);
    if (on) { noStroke(); fill(...PANEL); rect(lx - 6, P.ly - 15, tw + 12, 21, 4); }
    note(s, lx, P.ly, on ? c : DIMC, on ? 14 : 13);
  }
  legend(30, 112, [[MADDER, SIDE_NAME0[0]], [COBALT, SIDE_NAME0[1]], [INK, SIDE_NAME0[2] + '　○ = この教材では扱わない']]);
  // 3 段の説明
  let e = EVENTS0[sel0], c = sideCol0(e.side), bx = 30, bw = (width - 60 - 32) / 3, by = 400, bh = height - by - 40;
  note(e.date + '　' + e.head, bx, by - 14, c, 20);
  let cols = [['何が主張されたか', e.claim], ['だれが何を確認したと報告しているか', e.checked], ['何がまだか', e.open]];
  for (let j = 0; j < 3; j++) {
    let x = bx + j * (bw + 16); panelBox(x, by, bw, bh, j === 0 ? c : null);
    note(cols[j][0], x + 16, by + 28, INK, 16);
    para(cols[j][1], x + 16, by + 58, bw - 32, INK, 14, 23);
  }
  note('出来事 ' + (sel0 + 1) + ' / ' + EVENTS0.length + '　日付・名前・状況は、この教材の「確かめた事実の一覧」にあるものだけ', 30, height - 14, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let best = -1, bd = 1e9;
  for (let k = 0; k < EVENTS0.length; k++) {
    let P = eventPos0(k), d = Math.min(Math.hypot(mouseX - P.x, mouseY - P.y), Math.hypot(mouseX - P.x, (mouseY - P.ly + 5) * 2));
    if (d < bd) { bd = d; best = k; }
  }
  if (best >= 0 && bd < 70 && mouseY < 390) sel0 = best;
}
function keyPressed() {
  if (key === RIGHT_ARROW) sel0 = Math.min(EVENTS0.length - 1, sel0 + 1);
  else if (key === LEFT_ARROW) sel0 = Math.max(0, sel0 - 1);
  else if (key === 's' || key === 'S') saveCanvas('timeline_and_status', 'png');
  return false;
}

// やってみよう
// 1. 8 つの出来事を順に開き、「確認したと報告されていること」と「まだのこと」を自分の言葉で 1 行ずつ言ってみよう
// 2. 「Lean の証明がチェッカーに受理された」ことと「論文の議論が正しい」ことは、同じ？ ちがうなら、どこがちがう？（13 で考える）
// 3. 12 月 7 日の出来事だけ ○ になっているのはなぜ？
// 4. この年表は 2026-12-16 に書いた。今日までに変わったことを自分で調べて、★ EVENTS0 に 1 行足してみよう（出どころも書く）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let days = EVENTS0.map((e) => e.day), ids = EVENTS0.map((e) => e.id);
  check('出来事は 8 つで、日付の順に並んでいる', EVENTS0.length === 8 && days.every((d, i) => i === 0 || d > days[i - 1]));
  check('日付は全部 10 月 1 日〜12 月 20 日の中', days.every((d) => d >= DAY_A0 && d <= DAY_B0));
  check('どの出来事にも 3 段（主張・確認の報告・まだのこと）が書いてある', EVENTS0.every((e) => e.claim.length > 10 && e.checked.length > 5 && e.open.length > 5));
  check('出来事の名前は重ならない', new Set(ids).size === ids.length);
  let skips = EVENTS0.filter((e) => e.skip);
  check('「扱わない」印は 12 月 7 日の 1 つだけで、「未公開」と書いてある', skips.length === 1 && skips[0].id === 'dec07' && skips[0].open.indexOf('未公開') >= 0);
  let all = EVENTS0.map((e) => e.claim + e.checked + e.open).join('');
  check('「証明された」「解決した」と言い切る文がない', all.indexOf('証明された') < 0 && all.indexOf('解決し') < 0 && all.indexOf('正しいことが') < 0);
  check('ラベルの段は出来事と同じ数で、どの出来事の点も画面の中', LANE0.length === EVENTS0.length && EVENTS0.every((e, k) => { let P = eventPos0(k); return P.x >= 0 && P.x <= width && P.ly > 90 && P.ly < 390; }));
  check('最初に選ばれている出来事はそのまま（' + EVENTS0[sel0].id + '）', sel0 === 5);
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
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, xs, ys, col, sw) {
  let pts = []; for (let i = 0; i < xs.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
