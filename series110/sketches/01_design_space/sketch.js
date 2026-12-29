// ============================================
// 01 デザインの部品表 ─ 形・高さ・色・光・明るさ・台。それぞれは 2〜4 種類しかないのに、組み合わせはかけ算でふえて 648 通りになる。
// 1 個のデザインは、6 けたの番号で書ける（けたごとに何進法かがちがう数）。だから 0〜647 の通し番号と、部品の組が、ぴったり 1 対 1 に対応する。
// 全部は作れないし、全部は見せられない。だから、少ない試作で調べる方法（02）や、見せるものを選ぶ方法（11）がいる。
// 1〜6 その項目を「使う／1 種類に決める」　← → 1 つずつ見る　クリック ランプをえらぶ　A 自動　R 最初から　S 画像を保存
// ============================================

const SEC_LOOK = 10, DAYS_MAKE = 3;        // ★ 1 個を見て答える時間 [秒]、1 個を試作する日数
let used1 = [], now1 = 0, list1 = [], clock1 = 0, turn1 = 0, autoOn = true;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart1(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart1() { used1 = [true, true, true, true, true, true]; now1 = 0; clock1 = 0; turn1 = 0; autoOn = true; relist(); }
function countOf(use) { return ATTRS.reduce((s, a, k) => s * (use[k] ? a[1].length : 1), 1); }       // かけ算だけで数える
function listOf(use) {                     // 使う項目だけを動かして、全部の組み合わせを並べる（使わない項目は 0 番に決める）
  let out = [], d = ATTRS.map(() => 0), k; for (;;) { out.push(d.slice()); for (k = ATTRS.length - 1; k >= 0; k--) { if (!use[k]) continue; if (++d[k] < ATTRS[k][1].length) break; d[k] = 0; } if (k < 0) return out; }
}
function relist() { list1 = listOf(used1); now1 = 0; }
function nextDoors(d) { let out = []; d.forEach((v, k) => ATTRS[k][1].forEach((n, j) => { if (j !== v) { let e = d.slice(); e[k] = j; out.push(e); } })); return out; }   // 1 か所だけちがう「となり」のデザイン
function spanText(sec) { return sec < 3600 ? fmtN(sec / 60, 1) + ' 分' : sec < 86400 ? fmtN(sec / 3600, 1) + ' 時間' : fmtN(sec / 86400, 0) + ' 日'; }

function draw() {
  hudTitle('デザインの部品表：組み合わせは、かけ算でふえる', '1〜6 項目を使う／決める　← → 1 つずつ見る　クリック ランプをえらぶ　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock1 += secStep(); if (autoOn && clock1 > 0.9) { clock1 = 0; turn1++; now1 = (now1 + 37) % list1.length; if (turn1 % 7 === 0) { used1[(5 + 5 * Math.floor(turn1 / 7)) % 6] = !used1[(5 + 5 * Math.floor(turn1 / 7)) % 6]; relist(); } }
  drawParts(32, 104, 330, height - 150); let g = wallGeo(); drawWall(g); drawBig1(width - 312, 104, 280, height - 150);
  footNote('試作に 1 個 ' + DAYS_MAKE + ' 日、見て答えるのに 1 個 ' + SEC_LOOK + ' 秒かかるとしたときの計算'); drawSelfTest();
}
function drawParts(x, y, w, h) {
  let hh = (h - 128) / 6; ATTRS.forEach(([n, lv], k) => {
    let yy = y + k * hh; boardBox(x, yy, w, hh - 8); note((k + 1) + '　' + n, x + 14, yy + 24, used1[k] ? INK : DIMC, 16); note(used1[k] ? '× ' + lv.length : '決めた', x + w - 14, yy + 25, used1[k] ? GLOWC : DIMC, used1[k] ? 20 : 14, RIGHT);
    lv.forEach((t, j) => { let cx = x + 14 + (j * (w - 28)) / 4, on = list1[now1][k] === j; note(t, cx, yy + hh - 22, on ? BRASSC : used1[k] ? DIMC : RIMC, 13); if (on) barH(cx, yy + hh - 16, 58, 2, BRASSC); });
  });
  let n = countOf(used1), yy = y + 6 * hh + 22; note(ATTRS.map((a, k) => (used1[k] ? a[1].length : 1)).join(' × ') + ' =', x, yy, INK, 16); note(n + ' 通り', x + w, yy + 6, GLOWC, 27, RIGHT);
  note('全部を試作すると', x, yy + 40, DIMC, 14); note(n * DAYS_MAKE < 365 ? n * DAYS_MAKE + ' 日' : fmtN((n * DAYS_MAKE) / 365, 1) + ' 年', x + w, yy + 40, INK, 17, RIGHT); note('全部を 1 人に見せると', x, yy + 66, DIMC, 14); note(spanText(n * SEC_LOOK), x + w, yy + 66, INK, 17, RIGHT); note('2 個ずつ全部くらべると', x, yy + 92, DIMC, 14); note(spanText(((n * (n - 1)) / 2) * SEC_LOOK), x + w, yy + 92, INK, 17, RIGHT);
}
function wallGeo() { let x = 386, y = 104, w = width - 386 - 336, h = height - 150, n = list1.length, nc = Math.max(1, Math.ceil(Math.sqrt((n * w) / h * 1.25))), nr = Math.ceil(n / nc), cs = Math.min(w / nc, h / nr / 1.0, 150); while (Math.ceil(n / Math.floor(w / cs)) * cs * 1.22 > h && cs > 8) cs -= 0.5; return { x, y, w, h, nc: Math.floor(w / cs), cw: cs, ch: cs * 1.22 }; }
function drawWall(g) {
  wallBox(g.x, g.y, g.w, g.h); let ox = g.x + (g.w - Math.min(g.nc, list1.length) * g.cw) / 2; list1.forEach((d, i) => stampLamp(lampOfD(d), ox + ((i % g.nc) + 0.5) * g.cw, g.y + (Math.floor(i / g.nc) + 0.93) * g.ch, g.cw * 1.02, 1, g.cw < 40));
  let i = now1; frameSel(ox + (i % g.nc) * g.cw, g.y + Math.floor(i / g.nc) * g.ch, g.cw, g.ch, GLOWC, 2);
}
function drawBig1(x, y, w, h) {
  let d = list1[now1], hh = h - 150; wallBox(x, y, w, hh, y + hh - 62, () => drawLamp(lampOfD(d), x + w / 2, y + hh - 40, Math.min(w * 0.95, hh * 0.72))); note('通し番号 ' + idxOf(d) + ' / ' + (NDES - 1), x, y + hh + 30, GLOWC, 18); note('部品の番号 [' + d.join(' ') + ']', x, y + hh + 56, INK, 15);
  para(desName(d), x, y + hh + 82, w, DIMC, 13); note('1 か所だけちがう「となり」は ' + nextDoors(d).length + ' 個', x, y + hh + 132, DIMC, 13);
}
function mousePressed() {
  let g = wallGeo(), ox = g.x + (g.w - Math.min(g.nc, list1.length) * g.cw) / 2; if (!inBox(ox, g.y, g.nc * g.cw, g.h)) return;
  let i = Math.floor((mouseY - g.y) / g.ch) * g.nc + Math.floor((mouseX - ox) / g.cw); if (i >= 0 && i < list1.length) { now1 = i; autoOn = false; }
}
function keyPressed() {
  if (key >= '1' && key <= '6') { used1[+key - 1] = !used1[+key - 1]; autoOn = false; relist(); }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { now1 = (now1 + (key === RIGHT_ARROW ? 1 : list1.length - 1)) % list1.length; autoOn = false; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock1 = 0; }
  if (key === 'r' || key === 'R') restart1();
  if (key === 's' || key === 'S') saveCanvas('design_space', 'png');
  return false;
}

// やってみよう
// 1. 1〜6 で項目を 1 つずつ「決める」にしよう。数がいちばん大きくへるのは、どの項目？
// 2. もし 7 つめの項目（3 種類）を足したら、何通りになる？　2 個ずつくらべる時間は？
// 3. いちばん左上のランプと、いちばん右下のランプは、何か所ちがう？
// 4. ★ ATTRS（下の道具の中）に「かさの色」を 1 つ足すと、全体はいくつふえる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let all = [true, true, true, true, true, true], L = listOf(all), ids = L.map(idxOf); check('組み合わせの数 = 種類の数のかけ算 = ' + NDES, L.length === NDES && NDES === 3 * 3 * 4 * 3 * 2 * 3 && countOf(all) === NDES);
  check('並べたデザインに同じものはなく、0〜' + (NDES - 1) + ' がちょうど 1 回ずつ', new Set(ids).size === NDES && Math.min(...ids) === 0 && Math.max(...ids) === NDES - 1);
  let ok = true; for (let i = 0; i < NDES; i++) if (idxOf(desOf(i)) !== i || !desOf(i).every((v, k) => v >= 0 && v < ATTRS[k][1].length)) ok = false; check('通し番号 → 部品 → 通し番号で、もとにもどる', ok);
  let bad = 0; for (let m = 0; m < 64; m++) { let u = ATTRS.map((a, k) => ((m >> k) & 1) === 1); if (listOf(u).length !== countOf(u)) bad++; } check('項目の使い方 64 通りのどれでも、数えた数とかけ算が合う', bad === 0);
  let q = nextDoors(desOf(100)); check('となりの数 = Σ(種類の数 − 1) = 12、どれもちょうど 1 か所だけちがう', q.length === 12 && q.every((e) => e.filter((v, k) => v !== desOf(100)[k]).length === 1));
  let pl = new Set(L.map((d) => JSON.stringify(lampOfD(d)))); check('ちがう部品の組は、かならずちがうランプの絵になる', pl.size === NDES);
  reportSelfTest();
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
// ---- デザインの部品表：6 つの項目 × 2〜4 種類 = 648 通り。デザイン d = [形, 高さ, 色, 光, 明るさ, 台] の番号の列
const ATTRS = [['かさの形', ['まるい', 'すそ広がり', 'つつ形']], ['高さ', ['低い', '中くらい', '高い']], ['かさの色', ['生成り', '青磁', 'れんが', '墨']], ['光の色', ['電球色', 'あいだ', '白い光']], ['明るさ', ['ほの暗い', '明るい']], ['台', ['木の三脚', '真ちゅう', '石']]];
const NDES = ATTRS.reduce((s, a) => s * a[1].length, 1);
function desOf(i) { let d = new Array(ATTRS.length); for (let k = ATTRS.length - 1; k >= 0; k--) { let n = ATTRS[k][1].length; d[k] = i % n; i = Math.floor(i / n); } return d; }   // 番号 0〜647 → 部品（けたごとに何進法かがちがう数）
function idxOf(d) { return d.reduce((s, v, k) => s * ATTRS[k][1].length + v, 0); }
function lampOfD(d) {
  let f = [[0.15, 0.31, 0.12], [0.11, 0.4, 0], [0.26, 0.26, 0]][d[0]];
  return { wt: f[0], wb: f[1], bu: f[2], hs: 0.35, ht: [0.62, 0.8, 1][d[1]], col: SHADEC[d[2]], wm: [1, 0.5, 0][d[3]], lum: [0.42, 0.95][d[4]], st: d[5] };
}
function desName(d) { return d.map((v, k) => ATTRS[k][1][v]).join('・'); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? OKC : BADC, 14, RIGHT); }
