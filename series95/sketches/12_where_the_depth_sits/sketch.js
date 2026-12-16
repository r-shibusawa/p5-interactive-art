// ============================================
// 12 どこが難しいか ─ 2 つの証明は、どちらも 1 つの量を「上から」と「下から」ではさむ。ただし、深い数論がある側が逆になっている、という読み方。
//   テータの塔の証明：下から（消えない側）に、厳密な周期の公式とコホモロジーによる分母の管理がある
//   テンソルの証明：上からの側に、明示公式・ドゥワークの級数・積公式がある。下からの側は幾何（数える素数を使わない）
// 部品をクリックすると、このブロック（シリーズ 89〜95）のどのスケッチでその部品の小さな例を動かせるかが出る。
// 【読み】この図は Eto の解説（2026-12-13）の読み方を、この教材の図にしたもの。【主張】部品が証明の中で実際に働くかどうかは、スケッチでは確かめられない。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// クリック 部品を選ぶ　← → 前後の部品　S 画像を保存
// ============================================

// ★ 部品：［列（0 = テータの塔、1 = テンソル）, 側（0 = 上から、1 = はさまれる量、2 = 下から）, 名前, 説明, 対応するスケッチ（シリーズ, 番号, 題）］
const PARTS12 = [
  [0, 0, '割り切れ：微分が p でたくさん割れる', 'テータ関数の a 回微分が、p の γ_p·a 乗で割れる（端数を除いて）。γ_p = p/(p² − 1) はルジャンドルの公式の奇数の項の傾き。', [[95, 2, '階乗は素数で何回割れるか'], [95, 3, '対数の分母'], [95, 5, '3 つの割り切れの速さ']]],
  [0, 0, '虚数乗法の曲線と、そのままの素数', '虚数乗法をもつ楕円曲線を使う。虚 2 次体の中でそのままの素数では、形式群が高さ 2 になる。', [[95, 4, '虚数乗法と「そのままの素数」'], [94, 12, '楕円曲線の点の数とテータ'], [91, 14, '数の世界を広げる：ガウス整数']]],
  [0, 0, 'テータリフトの塔で m 回くり返す', 'ユニタリ群の上の m 段のテータリフトの塔が、同じ割り切れを m 回くり返す（増幅）。', [[94, 14, 'リフトの塔'], [94, 15, 'いちばん小さいユニタリの組'], [95, 1, '3 つの必要']]],
  [0, 1, 'リフトした形式のグラム行列式', '上からは割り切れと増幅で、下からは「消えないこと」で評価される量。', [[95, 6, 'グラム行列式']]],
  [0, 2, '大きさをぴったり合わせる公式', 'クロネッカーの極限公式で、対象の大きさを最後の定数まで合わせる（厳密な周期の公式）。', [[95, 8, 'クロネッカーの極限公式']]],
  [0, 2, '射影の分母をコホモロジーで抑える', '整数のベクトルをリフトの空間に射影すると分母が出る。それをガロア・コホモロジーで抑える（費用の管理）。', [[95, 7, '射影すると分母が出る']]],
  [1, 0, 'ゼロ点が線の外にあれば、素数が余る', 'リーマンの明示公式：実部が 1/2 より大きいゼロ点があれば、ある窓の中で素数の重みつきの和が余分になる。', [[92, 0, '素数の階段とゼロ点の波'], [92, 1, 'もしゼロ点が線から外れていたら'], [92, 2, '窓の中の素数を重みつきで足す']]],
  [1, 0, 'ドゥワークの級数による割り切れ', 'ドゥワークの級数の係数の割り切れが、速さ d_p = (p − 1)/p² を与える。虚数乗法は使わない。', [[92, 7, 'ドゥワークの級数'], [95, 5, '3 つの割り切れの速さ']]],
  [1, 0, 'テンソルの積公式', '素数ごとの節約の合計を、1 つの大きさとくらべる。数の積公式をテンソルに広げたもの。', [[91, 1, '積公式'], [91, 8, 'テンソルの台帳']]],
  [1, 1, '出力 1 つあたりの過剰', '上からは数論で（ゼロ点が線の外にあれば小さい）、下からは幾何で（大きい）評価される量。', [[92, 15, '両側からはさむ']]],
  [1, 2, '置かれたテンソルと平均幅', '足を平面に置いたテンソルの値段は、凸包の平均幅で決まる。下からの評価はこの幾何で作る。', [[90, 2, '共有ラベルの値段'], [90, 3, '平均幅という見方'], [90, 6, 'コピーの値段']]],
  [1, 2, '鏡と、方向で刻む時計', '鏡の向こうのコピーと、運動量の方向で刻む時計を使って、情報を失わずに組み立てる。', [[92, 12, '鏡の向こうのコピー'], [92, 13, '方向で刻む時計']]],
  [1, 2, '補助の素数 q の桁の計算', '数える素数 p とは別の素数 q を固定し、q 進法の桁で組み立てる。数える素数も、素数の余りも使わない。', [[92, 9, '桁と 2 つの素数'], [89, 13, 'ラベルを足すとランクは増えるか']]],
];
const DEEP12 = [2, 0];                   // 深い数論がある側：テータの塔 = 下から（2）、テンソル = 上から（0）
const COL_NAME12 = ['テータの塔の証明（Alpöge–Claude、11 月 20 日）', 'テンソルの証明（OpenAI、12 月 11–12 日公開）'];
let sel12 = 0, boxes12 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function layout12() {                    // 部品の箱の位置を決める
  let colW = (width - 60 - 340 - 40) / 2, top = 150, bandH = [0, 0, 0], out = [];
  let rowH = 46, gap = 8, yUp = top + 30, yMid = yUp + 3 * (rowH + gap) + 34, yLow = yMid + rowH + 64;
  for (let c = 0; c < 2; c++) {
    let x = 30 + c * (colW + 20), cnt = [0, 0, 0];
    for (let k = 0; k < PARTS12.length; k++) { let P = PARTS12[k]; if (P[0] !== c) continue; let j = P[1], y = (j === 0 ? yUp : j === 1 ? yMid : yLow) + cnt[j] * (rowH + gap); cnt[j]++; out[k] = { x: x + 14, y, w: colW - 28, h: rowH }; }
  }
  return { colW, top, yUp, yMid, yLow, rowH, gap, out };
}

function draw() {
  paperBg();
  hudTitle('どこが難しいか：1 つの量を上と下からはさむ。深い数論がある側が逆', 'クリック 部品を選ぶ　← → 前後の部品　S 画像を保存');
  tierLine('【読み】この図は Eto の解説の読み方を、この教材の図にしたもの。どちらが優れているかは述べない');
  let L = layout12(); boxes12 = L.out;
  for (let c = 0; c < 2; c++) {
    let x = 30 + c * (L.colW + 20), col = c === 0 ? MADDER : COBALT, bottom = L.yLow + 3 * (L.rowH + L.gap) + 6;
    note(COL_NAME12[c], x, 126, col, 15);
    // 上の枠と下の枠（はさむ 2 つの側）
    for (let j of [0, 2]) {
      let y0 = (j === 0 ? L.yUp : L.yLow) - 26, hh = 3 * (L.rowH + L.gap) + 30, deep = DEEP12[c] === j;
      stroke(...(deep ? col : LINEC)); strokeWeight(deep ? 2.5 : 1); fill(...PANEL); rect(x, y0, L.colW, hh, 8);
      note(j === 0 ? '上から評価する側' : '下から評価する側（消えないこと）', x + 14, y0 + 18, DIMC, 12);
      if (deep) { textSize(12); let s = '◆ 深い数論がある側', tw = textWidth(s); note(s, x + L.colW - tw - 14, y0 + 18, col, 12); }
    }
    // はさむ矢印
    stroke(...INK); strokeWeight(2); let mx = x + L.colW / 2;
    arrowLine(mx - 60, L.yMid - 30, mx - 60, L.yMid - 4, 9); arrowLine(mx + 60, L.yMid - 30, mx + 60, L.yMid - 4, 9);
    arrowLine(mx - 60, L.yLow - 30, mx - 60, L.yMid + L.rowH + 4, 9); arrowLine(mx + 60, L.yLow - 30, mx + 60, L.yMid + L.rowH + 4, 9);
    noteC('量 ≤ 上', mx, L.yMid - 12, DIMC, 12); noteC('下 ≤ 量', mx, L.yMid + L.rowH + 22, DIMC, 12);
  }
  for (let k = 0; k < PARTS12.length; k++) {
    let P = PARTS12[k], b = boxes12[k], col = P[0] === 0 ? MADDER : COBALT, on = k === sel12, mid = P[1] === 1;
    stroke(...col); strokeWeight(on ? 3 : 1); fill(...(on ? [255, 255, 255] : mid ? [238, 235, 228] : PANEL)); rect(b.x, b.y, b.w, b.h, 6);
    noStroke(); fill(...(on ? col : INK)); textSize(mid ? 15 : 14); textAlign(LEFT, CENTER); text(P[2], b.x + 12, b.y + b.h / 2); textAlign(LEFT, BASELINE);
  }
  // 右：選んだ部品
  let P = PARTS12[sel12], rx = width - 370, ry = 110, col = P[0] === 0 ? MADDER : COBALT;
  panelBox(rx, ry, 340, height - ry - 44, col);
  note(P[0] === 0 ? 'テータの塔の証明' : 'テンソルの証明', rx + 16, ry + 28, col, 14);
  note(['上から評価する側', 'はさまれる量', '下から評価する側'][P[1]], rx + 16, ry + 50, DIMC, 13);
  let y = para(P[2], rx + 16, ry + 84, 308, INK, 17, 26);
  y = para(P[3], rx + 16, y + 10, 308, INK, 14, 23);
  note('小さな例を動かせるスケッチ', rx + 16, y + 24, DIMC, 13); y += 50;
  for (let [s, n, t] of P[4]) { y = para('シリーズ ' + s + ' の ' + (n < 10 ? '0' : '') + n + '「' + t + '」', rx + 16, y, 308, col, 14, 22) + 4; }
  para('【読み】どの部品がどちらの側にあるか、という配置は Eto の解説による。スケッチの例は古典的な計算で、証明そのものではない。', rx + 16, Math.max(y + 16, height - 150), 308, DIMC, 12, 19);
  drawSelfTest();
}
function mousePressed() { for (let k = 0; k < boxes12.length; k++) { let b = boxes12[k]; if (b && hitBox(b.x, b.y, b.w, b.h)) sel12 = k; } }
function keyPressed() {
  if (key === RIGHT_ARROW) sel12 = (sel12 + 1) % PARTS12.length;
  else if (key === LEFT_ARROW) sel12 = (sel12 + PARTS12.length - 1) % PARTS12.length;
  else if (key === 's' || key === 'S') saveCanvas('where_the_depth_sits', 'png');
  return false;
}

// やってみよう
// 1. 左の列（テータの塔）の 6 つの部品を順に開き、対応するスケッチを 1 つ動かしてみよう
// 2. ◆ のついた枠は、左と右で上下が逆になっている。それぞれの枠の中の部品の名前を読み上げてみよう
// 3. 右の列の「下から評価する側」には、数える素数 p が出てこない。それはどの部品の説明から分かる？
// 4. この図は一人の読み手の読み方。原稿や解説を自分で読んで、部品を 1 つ足すなら何を足す？（★ PARTS12 に 1 行）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let cnt = [[0, 0, 0], [0, 0, 0]]; for (let P of PARTS12) cnt[P[0]][P[1]]++;
  check('どちらの列にも、上から 3 つ・はさまれる量 1 つ・下から 2 つ以上の部品がある（' + cnt[0].join(', ') + ' ／ ' + cnt[1].join(', ') + '）', cnt.every((c) => c[0] === 3 && c[1] === 1 && c[2] >= 2 && c[2] <= 3));
  check('深い数論がある側は、2 つの列で逆（テータの塔 = 下から、テンソル = 上から）', DEEP12[0] === 2 && DEEP12[1] === 0 && DEEP12[0] !== DEEP12[1]);
  let refs = []; for (let P of PARTS12) for (let r of P[4]) refs.push(r);
  check('対応するスケッチは全部シリーズ 89〜95、番号 00〜15 の中（' + refs.length + ' 個）', refs.length >= 20 && refs.every((r) => r[0] >= 89 && r[0] <= 95 && r[1] >= 0 && r[1] <= 15 && r[2].length > 0));
  check('どの部品にも説明と、対応するスケッチが 1 つ以上ある', PARTS12.every((P) => P[3].length > 10 && P[4].length >= 1));
  let seen = {}; for (let r of refs) { let k = r[0] + '-' + r[1]; if (seen[k] && seen[k] !== r[2]) seen.bad = true; seen[k] = r[2]; }
  check('同じスケッチは、どこでも同じ題で呼ばれている', !seen.bad);
  let all = PARTS12.map((P) => P[2] + P[3]).join('');
  check('評価の言葉（優れ・劣・美し・簡単・すぐれ）を使っていない', ['優れ', '劣', '美し', '簡単', 'すぐれ', 'すばらし', 'エレガント'].every((w) => all.indexOf(w) < 0));
  let L = layout12();
  check('部品の箱は全部画面の中にあり、重ならない', L.out.length === PARTS12.length && L.out.every((b, i) => b.x >= 0 && b.x + b.w <= width - 360 && b.y > 120 && b.y + b.h < height && L.out.every((c, j) => j <= i || b.x + b.w <= c.x || c.x + c.w <= b.x || b.y + b.h <= c.y || c.y + c.h <= b.y)));
  check('はじめの状態はそのまま', sel12 === 0);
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
