// ============================================
// 00 使える人が変わる場面 ─ 町の案内板を 8 つの場面で使う。まぶしい外、片手がふさがる、音が出せない、細かい字が見えにくい…。
// 場面ごとに「使えなくなること」があり、それが要る道は通れない。受けとる道と、伝える道が 1 本ずつ残れば使える。
// 道が 1 本だけの設計は、1 つの場面で行き止まりになる。どの道を足せばよいかは、256 通りの設計を全部調べてさがす。
// 1〜8 道をつける・はずす　← → 場面　Z X 設計の見本　N おすすめの道を足す　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const CAN00 = ['細かく見る', '見る', '聞く', '声を出す', '細かく押す', '手で押す', '両手', '指でふれる'];   // 場面によって、できなくなること
const WAY00 = [                          // ★ 道 [名前 2 行, 要ること, 受けとる 0／伝える 1]
  ['小さな', '字', [0, 1], 0], ['大きな', '字', [1], 0], ['読み', '上げ', [2], 0], ['ふれて', '読む印', [7], 0], ['小さな', 'ボタン', [4, 5], 1], ['大きな', 'ボタン', [5], 1], ['両手で', '広げる', [5, 6], 1], ['声で', '頼む', [3], 1]];
const SCENE00 = [                        // ★ 場面 [名前, 使えなくなること, 説明]
  ['いつもどおり', [], 'どの道も使える'], ['まぶしい外', [0], '日ざしで、細かい字が読めない'], ['片手がふさがる', [4, 6], '荷物や赤ちゃんを抱いている'], ['静かな図書館', [2, 3], '音も声も出せない'], ['手袋をしている', [4, 7], '指先の細かい動きと感じがとどかない'],
  ['細かい字が見えにくい', [0], 'その時だけでも、ずっとでも、要る道は同じ'], ['画面が見えない', [0, 1], '画面を見ないで使う'], ['手で押せない', [4, 5, 6, 7], '声などで使う']];
const PLAN00 = [['字とボタンだけ', 0b00010001], ['大きな字とボタン', 0b00100010], ['声だけでやりとり', 0b10000100], ['二本ずつ', 0b10100110], ['ぜんぶ', 0b11111111]];   // 設計の見本（ビット i = 道 i）
let plan00 = 0, scene00 = 1, preset00 = 0, clock00 = 0, cells00 = [], rowsBox00 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { preset00 = 0; plan00 = PLAN00[0][1]; scene00 = 1; clock00 = 0; }

// ---- 計算：場面 = 使えなくなることの集まり（ビットの列）
function lost00(list) { return list.reduce((m, i) => m | (1 << i), 0); }
function wayOpen00(w, lost) { return (lost00(WAY00[w][2]) & lost) === 0; }               // 要ることが 1 つも欠けていなければ、通れる
function openWays00(plan, lost) { return rangeN(8).filter((w) => (plan >> w) & 1 && wayOpen00(w, lost)); }
function usable00(plan, lost) { let o = openWays00(plan, lost); return o.some((w) => WAY00[w][3] === 0) && o.some((w) => WAY00[w][3] === 1); }   // 受けとる道と伝える道が、1 本ずつ
function works00(plan) { return SCENE00.filter((s) => usable00(plan, lost00(s[1]))).length; }
function pairs00(plan) { let n = 0; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (usable00(plan, lost00(SCENE00[i][1]) | lost00(SCENE00[j][1]))) n++; return n; }   // 2 つの場面が重なったとき（28 組）
function bitsOf00(m) { let n = 0; while (m) { n += m & 1; m >>= 1; } return n; }
function smallest00() { let ok = rangeN(256).filter((p) => works00(p) === 8), k = Math.min(...ok.map(bitsOf00)); return ok.filter((p) => bitsOf00(p) === k); }   // 全部の場面で使える、いちばん少ない設計
function advise00(plan) { let b = -1, v = works00(plan) * 100 + pairs00(plan); for (let w = 0; w < 8; w++) if (!((plan >> w) & 1)) { let q = plan | (1 << w), u = works00(q) * 100 + pairs00(q); if (u > v) { v = u; b = w; } } return b; }   // 1 本足すなら
function twoStep00(plan) { let a = advise00(plan); if (a >= 0 || works00(plan) === 8) return a; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (works00(plan | (1 << i) | (1 << j)) > works00(plan) && !((plan >> i) & 1)) return i; return -1; }

function draw() {
  if (autoOn) { clock00 += frameSec(); let q = Math.floor(clock00 / 2.2); scene00 = (1 + q) % 8; let p = Math.floor((1 + q) / 8) % PLAN00.length; if (p !== preset00) { preset00 = p; plan00 = PLAN00[p][1]; } }
  boardBg(); hudTitle('使える人が変わる場面', '1〜8 道をつける・はずす（表の上をクリックでも）　← → 場面　Z X 設計の見本　N おすすめの道を足す　A 自動　R はじめから　S 画像を保存');
  let y = 88, h = height - 134, w = width * 0.4; drawKiosk00(30, y, w, h); drawTable00(w + 52, y, width - w - 82, h);
  say('場面も「できなくなること」も、この教材で決めた模型。同じ場面でも、できることは人によってちがう', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function drawKiosk00(x, y, w, h) {       // 案内板と、使う人
  sheet(x, y, w, h, '場面：' + SCENE00[scene00][0], SORA); let lost = lost00(SCENE00[scene00][1]), ok = usable00(plan00, lost), gx = x + 14, gy = y + 42, gw = w - 28, gh = h * 0.56;
  clipBox(gx, gy, gw, gh, 6, () => {
    let sky = [[206, 224, 226], [255, 232, 160], [214, 226, 206], [226, 212, 192], [214, 226, 240], [232, 222, 230], [206, 216, 222], [222, 226, 206]][scene00]; noStroke(); fill(...sky); rect(gx, gy, gw, gh); fill(...mixCol(sky, KURI, 0.3)); rect(gx, gy + gh * 0.84, gw, gh * 0.2);
    let bx = gx + gw * 0.72, by = gy + gh * 0.42;
    if (scene00 === 1) { let c = [gx + gw * 0.2, gy + gh * 0.2]; for (let k = 0; k < 12; k++) { let a = (k * Math.PI) / 6 + frameCount * 0.002; stroke(...HIMA); strokeWeight(6); line(c[0] + 44 * Math.cos(a), c[1] + 44 * Math.sin(a), c[0] + 66 * Math.cos(a), c[1] + 66 * Math.sin(a)); } noStroke(); fill(...HIMA); ellipse(c[0], c[1], 70, 70); }
    if (scene00 === 3) for (let k = 0; k < 3; k++) for (let i = 0; i < 11; i++) { fill(...mixCol([CORAL, MORI, SORA, HIMA, KURI][(i * 3 + k) % 5], KAMI, 0.3)); let hh = 38 + ((i * 7 + k * 5) % 4) * 5; rect(gx + 14 + i * 16, gy + 74 + k * 74 - hh, 13, hh, 2); } 
    if (scene00 === 4) for (let i = 0; i < 40; i++) { fill(255); ellipse(gx + ((i * 97 + 20 * Math.sin(frameCount * 0.01 + i)) % gw), gy + ((i * 61 + frameCount * 0.5) % (gh * 0.84)), 5, 5); }
    noStroke(); fill(...KURI); rect(bx - 8, by, 16, gh * 0.48); rect(gx + gw * 0.47, gy + gh * 0.1, gw * 0.5, gh * 0.52, 8); fill(...KAMI); rect(gx + gw * 0.49, gy + gh * 0.13, gw * 0.46, gh * 0.46, 5);
    drawPanel00(gx + gw * 0.49, gy + gh * 0.13, gw * 0.46, gh * 0.46, lost);
    let px = gx + gw * 0.24, py = gy + gh * 0.95, s = gh * 0.62; folk(px, py, s, CORAL, 4, 1);
    if (scene00 === 2) { fill(...HIMA); rect(px - s * 0.24, py - s * 0.6, s * 0.2, s * 0.3, 5); fill(...KAMI); ellipse(px - s * 0.14, py - s * 0.6, s * 0.13, s * 0.13); }
    if (scene00 === 4) { fill(...MORI); ellipse(px + s * 0.2, py - s * 0.42, s * 0.14, s * 0.16); ellipse(px - s * 0.2, py - s * 0.42, s * 0.14, s * 0.16); }
    if (scene00 === 6) { stroke(...KAMI); strokeWeight(5); line(px + s * 0.17, py - s * 0.45, px + s * 0.42, py); noStroke(); }
    if (scene00 === 3) { balloon(px - 40, py - s - 44, 84, 34, KAMI, px, py - s * 0.98); say('しずかに', px + 2, py - s - 22, INK, 14, CENTER); }
    if (scene00 === 7) { balloon(px - 44, py - s - 44, 88, 34, KAMI, px, py - s * 0.98); say('声で使う', px, py - s - 22, INK, 14, CENTER); }
  });
  let yy = gy + gh + 30; say(SCENE00[scene00][2], x + 18, yy, INK, 15); let L = SCENE00[scene00][1]; say(L.length ? '使えなくなること：' + L.map((i) => CAN00[i]).join('・') : '使えなくなることはない', x + 18, yy + 26, AKA, 13);
  let o = openWays00(plan00, lost), io = [0, 1].map((k) => o.filter((v) => WAY00[v][3] === k)); ['受けとる道', '伝える道'].forEach((s, k) => { let yk = yy + 58 + k * 34; say(s, x + 18, yk, DIMC, 14); say(io[k].length ? '残る ' + io[k].length + ' 本：' + io[k].map((v) => WAY00[v][0] + WAY00[v][1]).join('、') : '1 本もない', x + 100, yk, io[k].length ? OKC : BADC, 14, LEFT, true); });
  noStroke(); fill(...(ok ? MORI : AKA)); rect(x + 18, y + h - 62, w - 36, 44, 8); markShape(ok ? 0 : 5, x + 44, y + h - 40, 10, KAMI); say(ok ? 'この場面でも使える' : '行き止まり：' + (io[0].length ? '伝える' : io[1].length ? '受けとる' : 'どちらの') + '道がない', x + 66, y + h - 34, KAMI, 17, LEFT, true);
}
function drawPanel00(x, y, w, h, lost) { // 案内板の画面：いまの設計にある道だけが並ぶ
  let on = (k) => (plan00 >> k) & 1, tone = (k) => (wayOpen00(k, lost) ? INK : [196, 188, 178]), u = w / 100;
  if (on(1)) say('朝市 9 時', x + 6 * u, y + h * 0.28, tone(1), Math.min(30, 17 * u), LEFT, true); if (on(0)) for (let i = 0; i < 3; i++) say('くわしい場所と持ち物はこちら', x + 6 * u, y + h * 0.4 + i * 15, tone(0), 9);
  if (on(3)) for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i * 5 + j * 3 + i * j) % 3) { noStroke(); fill(...tone(3)); ellipse(x + 66 * u + i * 5.2 * u, y + h * 0.4 + j * 5, 3.6, 3.6); }
  if (on(2)) for (let i = 0; i < 3; i++) { noFill(); stroke(...tone(2)); strokeWeight(3); arc(x + 78 * u, y + h * 0.18, (10 + i * 9) * u, (10 + i * 9) * u, -0.9, 0.9); } noStroke();
  if (on(4)) { fill(...tone(4)); for (let i = 0; i < 4; i++) rect(x + (6 + i * 7) * u, y + h * 0.88, 4 * u, 4 * u, 2); } if (on(5)) { fill(...(wayOpen00(5, lost) ? CORAL : [206, 198, 188])); rect(x + 38 * u, y + h * 0.72, 30 * u, h * 0.22, 6); say('決める', x + 53 * u, y + h * 0.865, wayOpen00(5, lost) ? INK : DIMC, 14, CENTER, true); }
  if (on(6)) { stroke(...tone(6)); strokeWeight(2); arrowTo(x + 82 * u, y + h * 0.8, x + 73 * u, y + h * 0.9, tone(6), 2); arrowTo(x + 84 * u, y + h * 0.78, x + 93 * u, y + h * 0.68, tone(6), 2); } if (on(7)) { noStroke(); fill(...tone(7)); rect(x + 90 * u, y + h * 0.3, 5 * u, h * 0.16, 3 * u); rect(x + 92 * u, y + h * 0.46, 1.2 * u, h * 0.1); }
}
function drawTable00(x, y, w, h) {
  sheet(x, y, w, h, '設計：' + (PLAN00[preset00][1] === plan00 ? PLAN00[preset00][0] : '自分で選んだ道') + '（' + bitsOf00(plan00) + ' 本）'); let nx = x + 156, cw = (w - 156 - 62) / 8, ty = y + 116, rh = Math.min(44, (h - 280) / 8); cells00 = []; rowsBox00 = [];
  say('受けとる道', nx + cw * 2, y + 52, SORA, 13, CENTER, true); say('伝える道', nx + cw * 6, y + 52, AKA, 13, CENTER, true);
  WAY00.forEach((v, i) => { let on = (plan00 >> i) & 1, b = [nx + i * cw + 2, y + 60, cw - 4, 46]; cells00.push(b); noStroke(); fill(...(on ? (v[3] ? AKA : mixCol(SORA, INK, 0.25)) : [236, 230, 220])); rect(...b, 5); say(i + 1 + ' ' + v[0], b[0] + b[2] / 2, b[1] + 19, on ? KAMI : DIMC, 12, CENTER); say(v[1], b[0] + b[2] / 2, b[1] + 36, on ? KAMI : DIMC, 12, CENTER); });
  SCENE00.forEach((s, j) => { let lost = lost00(s[1]), yy = ty + j * rh, ok = usable00(plan00, lost); rowsBox00.push([x + 8, yy, w - 16, rh]); if (j === scene00) { noStroke(); fill(...HIMA, 110); rect(x + 8, yy + 1, w - 16, rh - 2, 5); } say(s[0], x + 16, yy + rh / 2 + 5, INK, 13); for (let i = 0; i < 8; i++) { let cx = nx + (i + 0.5) * cw, cy = yy + rh / 2; if (!((plan00 >> i) & 1)) { noStroke(); fill(...LINEC); ellipse(cx, cy, 5, 5); } else if (wayOpen00(i, lost)) markShape(0, cx, cy, 9, WAY00[i][3] ? AKA : SORA); else { stroke(...DIMC); strokeWeight(2.5); line(cx - 7, cy - 7, cx + 7, cy + 7); line(cx + 7, cy - 7, cx - 7, cy + 7); } } say(ok ? '使える' : '×', x + w - 16, yy + rh / 2 + 5, ok ? OKC : BADC, ok ? 13 : 18, RIGHT, true); });
  let by = ty + 8 * rh + 30, n = works00(plan00), m = pairs00(plan00), a = twoStep00(plan00); say('使える場面', x + 16, by, DIMC, 13); hbar(x + 156, by - 11, w - 300, 14, n / 8, MORI); say(n + ' / 8', x + w - 16, by, INK, 15, RIGHT, true); say('場面が 2 つ重なったら', x + 16, by + 28, DIMC, 13); hbar(x + 156, by + 17, w - 300, 14, m / 28, HIMA); say(m + ' / 28 組', x + w - 16, by + 28, INK, 15, RIGHT, true);
  sayBox(a >= 0 ? 'もう 1 本足すなら（N）：' + WAY00[a][0] + WAY00[a][1] + '。　全部の場面で使えるいちばん少ない設計は ' + bitsOf00(smallMemo00()[0]) + ' 本で、' + smallMemo00().length + ' 通りある。' : n === 8 ? '8 つの場面では、これで行き止まりなし。それでも、重なる場面では道がなくなることがある。人に頼める道も残しておこう。' : 'これ以上は、いまの道だけでは増やせない。', x + 16, by + 60, w - 32, INK, 14);
}
let memo00 = null; function smallMemo00() { return memo00 || (memo00 = smallest00()); }
function mousePressed() { let c = cells00.findIndex((b) => inBox(mouseX, mouseY, b)), r = rowsBox00.findIndex((b) => inBox(mouseX, mouseY, b)); if (c >= 0) { plan00 ^= 1 << c; autoOn = false; } else if (r >= 0) { scene00 = r; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('situations', restart00)) return false; let d = key === RIGHT_ARROW ? 1 : key === LEFT_ARROW ? 7 : 0, z = key === 'x' || key === 'X' ? 1 : key === 'z' || key === 'Z' ? PLAN00.length - 1 : 0;
  if (key >= '1' && key <= '8') plan00 ^= 1 << (+key - 1); else if (d) scene00 = (scene00 + d) % 8; else if (z) { preset00 = (preset00 + z) % PLAN00.length; plan00 = PLAN00[preset00][1]; } else if (key === 'n' || key === 'N') { let a = twoStep00(plan00); if (a >= 0) plan00 |= 1 << a; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 「字とボタンだけ」から N を何回押すと、8 つの場面で使えるようになる？
// 2. 4 本だけで、8 つの場面を通れる設計を自分で見つけよう
// 3. 「画面が見えない」と「静かな図書館」が重なったとき、残る道はどれ？
// 4. ★ SCENE00 に、自分が最近こまった場面を 1 つ足そう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let P = rangeN(256), L = SCENE00.map((s) => lost00(s[1]));
  let brute = (p, lost) => { let inn = false, out = false; WAY00.forEach((w, i) => { if (!(Math.floor(p / 2 ** i) % 2)) return; let can = true; for (let c of w[2]) if (Math.floor(lost / 2 ** c) % 2) can = false; if (can && w[3]) out = true; if (can && !w[3]) inn = true; }); return inn && out; };
  check('256 の設計 × 8 の場面が、1 つずつ数えた答えと合う', P.every((p) => L.every((l) => usable00(p, l) === brute(p, l)))); check('道を足して、使えなくなることはない', P.every((p) => rangeN(8).every((w) => L.every((l) => !usable00(p, l) || usable00(p | (1 << w), l)))));
  check('使えなくなることが増えて、使えるようになることはない', P.every((p) => L.every((a) => L.every((b) => !usable00(p, a | b) || (usable00(p, a) && usable00(p, b))))));
  let single = true; for (let a = 0; a < 4; a++) for (let b = 4; b < 8; b++) if (works00((1 << a) | (1 << b)) === 8) single = false; check('受けとる道と伝える道が 1 本ずつの設計は、どれもどこかの場面で行き止まり', single);
  let S = smallest00(), k = bitsOf00(S[0]); check('いちばん少ない設計は、どの 1 本をはずしても行き止まりができる', k > 2 && S.every((p) => rangeN(8).every((w) => !((p >> w) & 1) || works00(p & ~(1 << w)) < 8))); check('全部の道があれば 8 場面で使え、道がなければ 0', works00(255) === 8 && works00(0) === 0);
  let up = true; for (let p of [17, 34, 132]) { for (let i = 0; i < 8 && works00(p) < 8; i++) { let a = twoStep00(p); if (a < 0) break; p |= 1 << a; } if (works00(p) !== 8) up = false; } check('おすすめを足していくと、どの見本からも 8 場面にとどく', up); reportSelfTest();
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
let boardTile = null;
function boardBg() {                     // 掲示板の地：うすい丸・三角・四角の模様
  background(...BOARD); let c = drawingContext;
  if (!boardTile) { let t = document.createElement('canvas'); t.width = 120; t.height = 80; let g = t.getContext('2d'); g.fillStyle = 'rgba(120,100,76,0.10)'; g.beginPath(); g.arc(20, 20, 5, 0, 7); g.fill(); g.fillRect(56, 56, 9, 9); g.beginPath(); g.moveTo(100, 14); g.lineTo(106, 25); g.lineTo(94, 25); g.fill(); g.beginPath(); g.moveTo(20, 54); g.lineTo(26, 60); g.lineTo(20, 66); g.lineTo(14, 60); g.fill(); boardTile = t; }
  c.save(); c.fillStyle = c.createPattern(boardTile, 'repeat'); c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...CORAL); rect(0, 18, 12, 28); textWrap(CHAR); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 30, 41); textStyle(NORMAL);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl, pin) {   // 1 枚の張り紙（ttl = 見出し、pin = 画びょうの色）
  noStroke(); fill(60, 46, 30, 46); rect(x + 3, y + 5, w, h, 6); fill(...KAMI); rect(x, y, w, h, 6);
  fill(60, 46, 30, 60); ellipse(x + w - 16, y + 17, 12, 12); fill(...(pin || CORAL)); ellipse(x + w - 18, y + 14, 12, 12); fill(255, 255, 255, 150); ellipse(x + w - 20, y + 12, 4, 4);
  if (ttl) say(ttl, x + 16, y + 26, INK, 15, LEFT, true);
}
function say(s, x, y, col, sz, al, bold) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); if (bold) textStyle(BOLD); text(s, x, y); textAlign(LEFT, BASELINE); if (bold) textStyle(NORMAL); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- 形と模様（色だけに頼らないしるし）
function markShape(k, x, y, r, col, edge) {   // k = 0 丸　1 四角　2 三角　3 ひし形　4 星　5 十字
  if (edge) { stroke(...edge); strokeWeight(Math.max(1, r * 0.16)); } else noStroke(); fill(...col); k = k % 6;
  if (k === 0) ellipse(x, y, 2 * r, 2 * r); else if (k === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.15);
  else { let p = k === 2 ? [[0, -1.1], [1.06, 0.8], [-1.06, 0.8]] : k === 3 ? [[0, -1.2], [1.05, 0], [0, 1.2], [-1.05, 0]] : k === 4 ? rangeN(10).map((i) => { let q = i % 2 ? 0.52 : 1.2, a = (i * Math.PI) / 5; return [q * Math.sin(a), -q * Math.cos(a)]; }) : [[-0.36, -1], [0.36, -1], [0.36, -0.36], [1, -0.36], [1, 0.36], [0.36, 0.36], [0.36, 1], [-0.36, 1], [-0.36, 0.36], [-1, 0.36], [-1, -0.36], [-0.36, -0.36]]; beginShape(); for (let q of p) vertex(x + q[0] * r, y + q[1] * r); endShape(CLOSE); }
  noStroke();
}
function patBox(k, x, y, w, h, col, ground) {   // 模様つきの四角。k = 0 無地　1 ななめ線　2 点　3 横線　4 格子　5 逆のななめ線
  if (w <= 0 || h <= 0) return; let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(ground || mixCol(col, KAMI, 0.62)); c.fillRect(x, y, w, h); c.strokeStyle = css(col); c.fillStyle = css(col); c.lineWidth = 3; k = k % 6; if (k === 0) c.fillRect(x, y, w, h);
  c.beginPath(); if (k === 1 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); } if (k === 5 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); } if (k === 3) for (let j = 4; j < h; j += 8) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke();
  if (k === 2) for (let j = 5, r = 0; j < h + 4; j += 8, r++) for (let i = r % 2 ? 9 : 4; i < w + 4; i += 10) { c.beginPath(); c.arc(x + i, y + j, 2.4, 0, 7); c.fill(); } c.restore();
}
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
// ---- 絵の道具：人・ふきだし・矢印のしるし
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function folk(x, y, s, col, k, look) {   // 合成の人（顔はかかない）。(x, y) = 足もと、s = 背の高さ、k = 胸のしるしの形、look = 向き（−1〜1）
  noStroke(); fill(60, 46, 30, 40); ellipse(x, y, s * 0.42, s * 0.09); fill(...mixCol(col, INK, 0.45)); rect(x - s * 0.11, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03); rect(x + s * 0.025, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03);
  fill(...col); rect(x - s * 0.17, y - s * 0.68, s * 0.34, s * 0.44, s * 0.1); fill(236, 208, 178); ellipse(x + (look || 0) * s * 0.02, y - s * 0.82, s * 0.27, s * 0.29); fill(...mixCol(KURI, INK, 0.5)); arc(x + (look || 0) * s * 0.02, y - s * 0.85, s * 0.3, s * 0.28, Math.PI, 2 * Math.PI); if (k !== undefined && k !== null) markShape(k, x, y - s * 0.48, s * 0.075, KAMI);
}
function balloon(x, y, w, h, col, tx, ty) { noStroke(); fill(...col); triangle(x + w * 0.36, y + h - 2, x + w * 0.5, y + h - 2, tx, ty); rect(x, y, w, h, 12); }   // ふきだし。(tx, ty) = しっぽの先
function handMark(x, y, s, col) {        // 矢印のしるし
  push(); translate(x, y); fill(...col); stroke(...KAMI); strokeWeight(1.5); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function arrowTo(x1, y1, x2, y2, col, sw) { let d = Math.hypot(x2 - x1, y2 - y1) || 1, u = (x2 - x1) / d, v = (y2 - y1) / d, s = 5 + (sw || 2) * 2; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - u * s, y2 - v * s); noStroke(); fill(...col); triangle(x2, y2, x2 - u * s - v * s * 0.6, y2 - v * s + u * s * 0.6, x2 - u * s + v * s * 0.6, y2 - v * s - u * s * 0.6); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
