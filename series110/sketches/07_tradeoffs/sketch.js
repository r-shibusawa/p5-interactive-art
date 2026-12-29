// ============================================
// 07 あちらを立てれば（両立とパレート）─ 「高級」と「親しみ」。片方を上げると、もう片方が下がりやすい。
// 648 個のうち、「どちらの点数でも負けない相手がいない」候補だけを残す（パレートの列）。ここから先は、何かをあきらめないと何かを得られない。
// 1 つを選ぶには、もう 1 つ決めることがいる：どれくらい「高級」を重く見るか。重みつきの合計で選ぶと、列の「へこんだ所」の候補は、どんな重みでも選ばれない。
// 「理想からの、いちばん大きい不足」を小さくする選び方なら、列のどの候補にも手が届く。
// ← → 重み　M 選び方　クリック 点をえらぶ　W もう 1 つのことばの組　A 自動　R 最初から　S 画像を保存
// ============================================

const DUOS = [[1, 2], [0, 3]];             // ★ くらべることばの組（0 落ちついた、1 高級な、2 親しみやすい、3 新しい）
let duo7 = 0, wt7 = 0.5, way7 = 0, sc7 = [], front7 = [], sel7 = 0, clock7 = 0, autoOn = true, held7 = false;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart7(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart7() { duo7 = 0; way7 = 0; clock7 = 0; autoOn = true; held7 = false; load7(); }
function load7() { sc7 = scoresOf(DUOS[duo7]); front7 = paretoOf(sc7); choose7(); }
function scoresOf(ws) { let o = []; for (let i = 0; i < NDES; i++) { let d = desOf(i); o.push(ws.map((w) => Math.round(1e4 * (sumParts(PLANT4[w], d) + (d[2] === 3 && d[5] === 1 ? 0.15 : 0))) / 1e4)); } return o; }   // 墨 × 真ちゅう だけ、どちらのことばにも少しよい相性。同点を正しく見分けるため、小数 4 けたに丸める
function beats(p, q) { return p[0] >= q[0] && p[1] >= q[1] && (p[0] > q[0] + 1e-12 || p[1] > q[1] + 1e-12); }   // p は q に負けず、どこかで勝っている
function paretoOf(sc) {                    // 1 つめの点数の高い順に見て、2 つめが「いままでの最高」をこえたものだけ残す
  let ord = sc.map((v, i) => i).sort((a, b) => sc[b][0] - sc[a][0] || sc[b][1] - sc[a][1] || a - b), best = -Infinity, out = []; for (let i of ord) if (sc[i][1] > best + 1e-12) { out.push(i); best = sc[i][1]; } return out.reverse();
}
function bySum(sc, w) { return argMax(sc.map((p) => w * p[0] + (1 - w) * p[1])); }
function idealOf(sc) { return [0, 1].map((k) => Math.max(...sc.map((p) => p[k])) + 0.05); }
function byWorst(sc, w, z) { return argMax(sc.map((p) => -Math.max(w * (z[0] - p[0]), (1 - w) * (z[1] - p[1])) - 1e-6 * (z[0] - p[0] + z[1] - p[1]))); }   // 理想 z に足りない分（重みつき）の大きいほうを、できるだけ小さく
function choose7() { sel7 = way7 ? byWorst(sc7, wt7, idealOf(sc7)) : bySum(sc7, wt7); held7 = false; }
function reachSet(sc, way) { let s = new Set(), z = idealOf(sc); for (let k = 1; k < 400; k++) s.add(way ? byWorst(sc, k / 400, z) : bySum(sc, k / 400)); return s; }
let reached = [null, null], reachKey = -1;

function draw() {
  let [a, b] = DUOS[duo7].map((w) => WORD4[w]); hudTitle('あちらを立てれば：「' + a + '」と「' + b + '」', '← → 重み（' + a + ' ' + fmtN(100 * wt7, 0) + ' : ' + fmtN(100 * (1 - wt7), 0) + ' ' + b + '）　M 選び方（' + (way7 ? '不足の最大を小さく' : '重みつきの合計') + '）　クリック 点をえらぶ　W ことばの組　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock7 += secStep(); if (autoOn) { wt7 = clampv(0.5 + 0.46 * Math.sin(clock7 * 0.5), 0.02, 0.98); if (clock7 > 25.2) { clock7 = 0; way7 = 1 - way7; if (!way7) { duo7 = 1 - duo7; load7(); } } choose7(); } if (reachKey !== duo7) { reachKey = duo7; reached = [reachSet(sc7, 0), reachSet(sc7, 1)]; }
  let hB = Math.min(150, height * 0.19), g = geo7(hB); drawCloud7(g, a, b); drawPick7(g.x + g.w + 40, 128, width - g.x - g.w - 72, g.h, a, b); drawRow7(32, height - hB - 44, width - 64, hB); footNote('点数は、この教材で決めた模型。何を重く見るかは、計算ではなく人が決める'); drawSelfTest();
}
function geo7(hB) { let xs = sc7.map((p) => p[0]), ys = sc7.map((p) => p[1]); return { x: 66, y: 128, w: width * 0.56, h: height - 128 - hB - 122, x0: Math.min(...xs) - 0.15, x1: Math.max(...xs) + 0.25, y0: Math.min(...ys) - 0.15, y1: Math.max(...ys) + 0.35 }; }
function drawCloud7(g, a, b) {
  plotAxes(g, '648 個の点数（光っている点 = 負ける相手がいない ' + front7.length + ' 個）', '→ ' + a, [-2, -1, 0, 1, 2].filter((v) => v > g.x0 && v < g.x1), [-2, -1, 0, 1, 2].filter((v) => v > g.y0 && v < g.y1)); note('↑ ' + b, g.x + 8, g.y + 20, DIMC, 13); let c = drawingContext; c.fillStyle = cssRgb(MISTC, 0.4); sc7.forEach((p) => { c.beginPath(); c.arc(gX(g, p[0]), gY(g, p[1]), 2.6, 0, 7); c.fill(); });
  noFill(); stroke(...GLOWC, 130); strokeWeight(1.5); polyline(front7.map((i) => [gX(g, sc7[i][0]), gY(g, sc7[i][1])])); let p = sc7[sel7], z = idealOf(sc7);
  if (!held7) { c.save(); c.beginPath(); c.rect(g.x, g.y, g.w, g.h); c.clip(); c.strokeStyle = cssRgb(CLAYC); c.lineWidth = 2; c.beginPath(); if (!way7) { let Y = (x) => p[1] - (wt7 / (1 - wt7)) * (x - p[0]), px = (x) => g.x + ((x - g.x0) / (g.x1 - g.x0)) * g.w, py = (y) => g.y + g.h - ((y - g.y0) / (g.y1 - g.y0)) * g.h; c.moveTo(px(g.x0), py(Y(g.x0))); c.lineTo(px(g.x1), py(Y(g.x1))); } else { let m = Math.max(wt7 * (z[0] - p[0]), (1 - wt7) * (z[1] - p[1])), X = gX(g, z[0] - m / wt7), Y = gY(g, z[1] - m / (1 - wt7)); c.moveTo(X, g.y); c.lineTo(X, Y); c.lineTo(g.x + g.w, Y); } c.stroke(); c.restore(); }
  front7.forEach((i) => { let q = sc7[i], on = reached[way7].has(i); noStroke(); fill(...(on ? GLOWC : BADC)); circle(gX(g, q[0]), gY(g, q[1]), on ? 10 : 11); }); noFill(); stroke(...INK); strokeWeight(2.5); circle(gX(g, p[0]), gY(g, p[1]), 24); note('● この選び方で選ばれることがある', g.x + 12, g.y + g.h - 30, GLOWC, 13); note('● どんな重みでも選ばれない', g.x + 12, g.y + g.h - 11, BADC, 13);
}
function drawPick7(x, y, w, h, a, b) {
  let p = sc7[sel7], hh = h - 74; wallBox(x, y, w, hh, y + hh - 54, () => drawLamp(lampOfD(desOf(sel7)), x + w / 2, y + hh - 34, Math.min(w * 0.85, hh * 0.76))); note(held7 ? 'クリックでえらんだランプ' : 'いまの重みでえらばれるランプ', x, y - 10, INK, 15); note(a + ' ' + fmtN(p[0], 2), x, y + hh + 26, GLOWC, 17); note(b + ' ' + fmtN(p[1], 2), x + w, y + hh + 26, MISTC, 17, RIGHT); note(desName(desOf(sel7)), x, y + hh + 50, DIMC, 13);
  let n = sc7.filter((q) => beats(q, p)).length; note(n ? 'どちらでも負けない相手が ' + n + ' 個いる' : 'これに両方で勝てるランプはない', x, y + hh + 72, n ? BADC : OKC, 14);
}
function drawRow7(x, y, w, h) { let n = front7.length, cw = w / n; note('負ける相手がいない候補の列（左ほど' + WORD4[DUOS[duo7][1]] + '、右ほど' + WORD4[DUOS[duo7][0]] + '）', x, y - 8, INK, 14); wallBox(x, y, w, h, y + h - 30, () => front7.forEach((i, k) => stampLamp(lampOfD(desOf(i)), x + (k + 0.5) * cw, y + h - 20, Math.min(cw * 1.3, h * 0.8)))); let k = front7.indexOf(sel7); if (k >= 0) frameSel(x + k * cw + 1, y + 3, cw - 2, h - 6, GLOWC, 2.5); }
function mousePressed() {
  let hB = Math.min(150, height * 0.19), g = geo7(hB); if (inBox(g.x, g.y, g.w, g.h)) { let b = 0, bd = 1e9; sc7.forEach((p, i) => { let d = Math.hypot(gX(g, p[0]) - mouseX, gY(g, p[1]) - mouseY) - (front7.includes(i) ? 4 : 0); if (d < bd) { bd = d; b = i; } }); sel7 = b; held7 = true; autoOn = false; }
  if (inBox(32, height - hB - 44, width - 64, hB)) { sel7 = front7[clampv(Math.floor(((mouseX - 32) / (width - 64)) * front7.length), 0, front7.length - 1)]; held7 = true; autoOn = false; }
}
function keyPressed() {
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { wt7 = clampv(wt7 + (key === RIGHT_ARROW ? 0.02 : -0.02), 0.02, 0.98); autoOn = false; choose7(); }
  if (key === 'm' || key === 'M') { way7 = 1 - way7; autoOn = false; choose7(); }
  if (key === 'w' || key === 'W') { duo7 = 1 - duo7; autoOn = false; load7(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock7 = 0; }
  if (key === 'r' || key === 'R') { wt7 = 0.5; restart7(); }
  if (key === 's' || key === 'S') saveCanvas('tradeoffs', 'png');
  return false;
}

// やってみよう
// 1. ← → で重みを変えよう。少し変えても選ばれるランプが同じままだったり、急にとんだりするのはなぜ？
// 2. 赤い点（どんな重みでも選ばれない候補）をクリックしよう。それは、だめなランプ？
// 3. M で選び方を変えると、赤い点はどうなる？
// 4. W で「落ちついた」と「新しい」にすると、列の形はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let S = DUOS.map(scoresOf), F = S.map(paretoOf); check('残した候補どうしは、たがいに負けていない（' + F.map((f) => f.length).join('・') + ' 個）', F.every((f, k) => f.length > 5 && f.every((i) => f.every((j) => !beats(S[k][i], S[k][j])))));
  let ok = S.every((sc, k) => { let set = new Set(F[k]), key = new Set(F[k].map((i) => sc[i].map((v) => v.toFixed(9)).join())); return sc.every((p, i) => { let lose = sc.some((q) => beats(q, p)); return lose ? !set.has(i) : key.has(p.map((v) => v.toFixed(9)).join()); }); }); check('648 × 648 の総当たりでさがした答えと、過不足なく同じ', ok);
  let R0 = S.map((sc) => reachSet(sc, 0)), R1 = S.map((sc) => reachSet(sc, 1)); check('重み（0 と 1 をのぞく）つきの合計が最大の候補は、いつも列の中にある', R0.every((r, k) => r.size > 3 && [...r].every((i) => !S[k].some((q) => beats(q, S[k][i])))));
  let miss = F.map((f, k) => f.filter((i) => !R0[k].has(i)).length); check('逆は正しくない：列の中に、重みつきの合計では選ばれない候補がある（' + miss.join('・') + ' 個）', miss.every((m) => m > 0));
  let all = F.every((f, k) => { let z = idealOf(S[k]); return f.every((i) => { let p = S[k][i], a = 1 / (z[0] - p[0]), b = 1 / (z[1] - p[1]), j = byWorst(S[k], a / (a + b), z); return near(S[k][j][0], p[0], 1e-9) && near(S[k][j][1], p[1], 1e-9); }); }); check('「不足の最大を小さく」なら、重みしだいで列のどの候補も選べる', all);
  let c = true; for (let i = 1; i < F[0].length; i++) if (!(S[0][F[0][i]][0] > S[0][F[0][i - 1]][0] && S[0][F[0][i]][1] < S[0][F[0][i - 1]][1])) c = false; check('列を右へ行くほど、片方は上がり、もう片方は下がる', c);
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
// ---- 植えた答え：ことばごとの、部品の点数（この教材で決めた模型。人についての事実ではない）。項目ごとの合計は 0
const WORD4 = ['落ちついた', '高級な', '親しみやすい', '新しい'];
const PLANT4 = [
  [[0.45, -0.1, -0.35], [0.4, 0, -0.4], [0.35, 0.15, -0.6, 0.1], [0.6, 0, -0.6], [0.5, -0.5], [0.3, -0.3, 0]],
  [[-0.35, 0.05, 0.3], [-0.5, 0.05, 0.45], [-0.25, 0, -0.2, 0.45], [0.25, 0.05, -0.3], [0.3, -0.3], [-0.55, 0.35, 0.2]],
  [[0.5, 0, -0.5], [0.35, 0.1, -0.45], [0.3, -0.05, 0.25, -0.5], [0.45, 0.05, -0.5], [-0.2, 0.2], [0.45, -0.2, -0.25]],
  [[-0.3, -0.25, 0.55], [-0.2, 0, 0.2], [-0.35, 0.4, -0.25, 0.2], [-0.5, 0.05, 0.45], [-0.25, 0.25], [-0.35, 0.1, 0.25]]];   // ★
function sumParts(pw, d) { let s = 0; for (let k = 0; k < d.length; k++) s += pw[k][d[k]]; return s; }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, ttl, xl, xt, yt) {  // 板・題（左上）・横軸の名前（右下）・目もり
  boardBox(g.x, g.y, g.w, g.h); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtN(+v.toPrecision(3), 2).replace(/\.?0+$/, '') || '0', gX(g, v), g.y + g.h + 5);
  textAlign(RIGHT, CENTER); for (let v of yt) text(fmtN(+v.toPrecision(3), 2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), g.x - 6, gY(g, v));
  note(ttl, g.x, g.y - 10, INK, 15); note(xl, g.x + g.w, g.y + g.h + 32, DIMC, 13, RIGHT);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }
function drawCurve(g, f, col, sw, n) { let pts = []; n = n || 160; for (let i = 0; i <= n; i++) { let q = g.x0 + ((g.x1 - g.x0) * i) / n; pts.push([gX(g, q), gY(g, f(q))]); } stroke(...col); strokeWeight(sw || 2); polyline(pts); }
function heatCol(t) { t = clampv(t, 0, 1); return t < 0.5 ? mixCol([44, 52, 62], [150, 92, 62], t * 2) : mixCol([150, 92, 62], [255, 214, 138], t * 2 - 1); }   // 低い（夕方の壁の色）→ 高い（あかりの色）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? OKC : BADC, 14, RIGHT); }
