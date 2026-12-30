// ============================================
// 06 時間は右に長い ─ 作業にかかる時間は、多くの人が短め、少しの人がとても長い。平均は長い人に引っぱられる。まん中の人（中央値）や幾何平均のほうが「ふつうの人」に近い。
// 時間切れで終わらなかった人を捨てると、画面は実際より速く見える。「この時間まではまだ終わっていなかった」という記録を使うのが、カプラン・マイヤーの方法。
// 時間は対数正規分布の合成データ。用事でぬける人は、作業の遅い速いと無関係に帰る、と決めた模型（関係があるときは、この方法でも偏る）。
// 1〜3 終わらなかった人のあつかい　← → 制限時間　↑↓ ばらつき　Z 用事でぬける人　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const WAY06 = ['終わった人だけで計算', 'やめた時間を、終わった時間とする', 'カプラン・マイヤー'], MID06 = 60, N06 = 36;   // ★ 本当の中央値（秒）、参加者の数
let way06 = 0, limit06 = 80, sig06 = 0.7, leave06 = true, seed06 = 14, clock06 = 0, run06 = [], now06 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { way06 = 0; limit06 = 80; sig06 = 0.7; leave06 = true; seed06 = 14; clock06 = 0; fresh06(); }
function fresh06() { run06 = race06(600 + seed06, N06, sig06, limit06, leave06); now06 = 0; }

// ---- 合成の記録：need = 本当に要る時間、t = 見ていた時間、done = 終わったか
function race06(s, n, sig, limit, leave) { rngPush(s); let out = rangeN(n).map(() => { let need = MID06 * Math.exp(sig * randn()), go = -260 * Math.log(1 - rnd()), stop = Math.min(limit, leave ? go : Infinity); return { need, t: Math.min(need, stop), done: need <= stop, left: !(need <= stop) && stop < limit }; }); rngPop(); return out; }
function guess06(r, way) {               // 3 つの方法での「まん中の時間」
  if (way === 0) { let d = r.filter((q) => q.done).map((q) => q.t); return d.length ? quantOf(d, 0.5) : NaN; } if (way === 1) return quantOf(r.map((q) => q.t), 0.5); return kmMedian(kmCurve(r.map((q) => q.t), r.map((q) => q.done)));
}
function geoMean06(a) { return Math.exp(meanOf(a.map((v) => Math.log(v)))); }   // 幾何平均 = 対数の平均をもどす
function stay06(t, sig) { return t <= 0 ? 1 : 1 - normCdf(Math.log(t / MID06) / sig); }   // 本当の「まだ終わっていない割合」

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock06 / 3.6); clock06 += dt; let r = Math.floor(clock06 / 3.6); way06 = r % 3; if (q !== r && r % 3 === 0) { limit06 = [80, 60, 130][(r / 3) % 3]; seed06++; fresh06(); } } now06 = Math.min(limit06, now06 + dt * 42); let tMax = 180;
  noteBg(); hudTitle('時間は右に長い', '1〜3 終わらなかった人のあつかい　← → 制限時間　↑↓ ばらつき　Z 用事でぬける人　N 別の人たち　A 自動　R はじめから　S 画像を保存'); drawChips(WAY06, way06, 32, 80);
  let y = 122, H = height - y - 34, h = H * 0.5, w = width - 62, x0 = 96, ww = w - 100, X = (t) => x0 + (ww * Math.min(t, tMax)) / tMax; sheet(32, y, w, h, N06 + ' 人が作業中（進んだ道のり = たった時間）'); let rh = (h - 82) / N06, over = (t) => X(t);
  noStroke(); fill(...PALER, 160); rect(over(limit06), y + 36, X(tMax) - over(limit06), h - 74, 4); [0, 30, 60, 90, 120, 150, 180].forEach((t) => { stroke(...LINEC); strokeWeight(1); line(X(t), y + 38, X(t), y + h - 40); say(t + ' 秒', X(t), y + h - 22, DIMC, 13, CENTER); });
  let ord = rangeN(N06).sort((a, b) => run06[a].need - run06[b].need); ord.forEach((i, k) => { let q = run06[i], t = Math.min(q.t, now06), Y = y + 42 + rh * k, end = now06 >= q.t, c = !end ? AOI : q.done ? YUKA : q.left ? KARA : AKA, big = Math.min(18, rh * 2.3), use = !end || q.done || way06 > 0; stroke(...c, use ? 150 : 40); strokeWeight(Math.max(1.5, rh * 0.36)); line(X(0), Y + rh / 2, X(t), Y + rh / 2); if (end && !q.done && way06 === 2) { drawingContext.setLineDash([4, 5]); stroke(...c, 130); line(X(t), Y + rh / 2, X(Math.min(tMax, t + 60)), Y + rh / 2); drawingContext.setLineDash([]); } personPic(X(t), Y + rh / 2 + big * 0.45, big, c, use ? 255 : 60); if (end && q.done && rh > 5) say('✓', X(t) + 10, Y + rh / 2 + 5, OKC, 12); });
  stroke(...AKA); strokeWeight(3); line(X(limit06), y + 34, X(limit06), y + h - 40); say('制限時間 ' + limit06 + ' 秒', X(limit06) + 8, y + 50, AKA, 14); let out = run06.filter((q) => !q.done), lf = out.filter((q) => q.left).length; say('緑 = 終わった ' + (N06 - out.length) + ' 人　赤 = 時間切れ ' + (out.length - lf) + ' 人　黄 = 用事でぬけた ' + lf + ' 人', w + 16, y + 26, INK, 14, RIGHT);
  // ---- 下左：時間の形
  let yy = y + h + 18, hh = H - h - 18, bw = w * 0.44, dens = (t) => (t <= 0 ? 0 : Math.exp(-0.5 * Math.pow(Math.log(t / MID06) / sig06, 2)) / (t * sig06 * Math.sqrt(2 * Math.PI))), ts = rangeN(121).map((i) => i * 2), mode = MID06 * Math.exp(-sig06 * sig06), g = { x: 52, y: yy + 48, w: bw - 40, h: hh - 104, x0: 0, x1: 240, y0: 0, y1: dens(mode) * 1.12 }; sheet(32, yy, bw, hh, '本当の時間の形：右に長い'); plotAxes(g, '', '', [0, 60, 120, 180, 240], []); noStroke(); fill(...PALEB); beginShape(); vertex(gX(g, 0), g.y + g.h); ts.forEach((t) => vertex(gX(g, t), gY(g, dens(t)))); vertex(gX(g, 240), g.y + g.h); endShape(CLOSE); drawCurve(g, ts.map(dens), AOI, 2.5, ts);
  let avg = MID06 * Math.exp((sig06 * sig06) / 2); [[MID06, YUKA, '中央値 = 幾何平均 ' + MID06, 0], [avg, AKA, '平均 ' + fmtN(avg, 0), 1]].forEach(([v, c, s, k]) => { stroke(...c); strokeWeight(3); line(gX(g, v), g.y, gX(g, v), g.y + g.h); say(s, gX(g, Math.max(v, avg)) + 10, g.y + 22 + k * 22, c, 14); }); let all = run06.map((q) => q.need); say('全員が終わるまで待てたら：平均 ' + fmtN(meanOf(all), 0) + '　幾何平均 ' + fmtN(geoMean06(all), 0) + '　中央値 ' + fmtN(quantOf(all, 0.5), 0), 48, yy + hh - 12, DIMC, 13);
  // ---- 下右：まだ終わっていない割合
  let sx = 50 + bw, sw = width - sx - 30, km = kmCurve(run06.map((q) => q.t), run06.map((q) => q.done)), s = { x: sx + 50, y: yy + 48, w: sw * 0.56, h: hh - 104, x0: 0, x1: 140, y0: 0, y1: 1 }; sheet(sx, yy, sw, hh, 'まだ終わっていない割合'); plotAxes(s, '', '', [0, 40, 80, 120], [0, 0.5, 1]); let tt = rangeN(141); drawCurve(s, tt.map((t) => stay06(t, sig06)), AOI, 2, tt); let end6 = Math.max(...run06.map((q) => q.t)), xs = tt.filter((t) => t <= Math.min(now06, end6)), fin = run06.filter((q) => q.done).map((q) => q.t);
  drawCurve(s, xs.map((t) => (way06 === 2 ? kmAt(km, t) : way06 === 1 ? run06.filter((q) => q.t > t).length / N06 : fin.filter((v) => v > t).length / Math.max(1, fin.length))), AKA, 3.5, xs); stroke(...KARA); strokeWeight(1.5); line(s.x, gY(s, 0.5), s.x + s.w, gY(s, 0.5)); say('秒', s.x + s.w, s.y + s.h + 34, DIMC, 13, RIGHT); say('青 = 本当　赤 = 見つもり', s.x, yy + hh - 12, DIMC, 13);
  let rx = s.x + s.w + 20, rw = sx + sw - rx - 14; say('まん中の時間', rx, yy + 56, DIMC, 13); WAY06.forEach((name, k) => { let v = guess06(run06, k), Y = yy + 82 + k * 30; say(['終わった人だけ', 'やめた = 終わり', 'カプラン・マイヤー'][k], rx, Y, k === way06 ? AKA : INK, 13); say(v === Infinity ? '半分まで届かず' : fmtN(v, 0) + ' 秒', rx + rw, Y, k === way06 ? AKA : INK, k === way06 ? 17 : 14, RIGHT); }); say('本当（植えつけた値）', rx, yy + 176, AOI, 13); say(MID06 + ' 秒', rx + rw, yy + 176, AOI, 16, RIGHT); sayBox(['遅い人ほど消えるので、速く見える。', 'ぬけた人も終わり扱い。速く見える。', '「ここまでは未完了」も使う。'][way06], rx, yy + 200, rw, way06 === 2 ? OKC : AKA, 13);
  say('参加者は合成。1 回ごとのゆれもあるので、N で何度もためして、偏りの向きを見よう', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way06 = c; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('time-is-skewed', restart06)) return false;
  if (key >= '1' && key <= '3') way06 = +key - 1; else if (key === RIGHT_ARROW || key === LEFT_ARROW) { limit06 = clampv(limit06 + (key === RIGHT_ARROW ? 10 : -10), 30, 170); fresh06(); now06 = limit06; } else if (key === UP_ARROW || key === DOWN_ARROW) { sig06 = clampv(Math.round(sig06 * 10 + (key === UP_ARROW ? 1 : -1)) / 10, 0.2, 1); fresh06(); } else if (key === 'z' || key === 'Z') { leave06 = !leave06; fresh06(); } else if (key === 'n' || key === 'N') { seed06++; fresh06(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 制限時間を 40 秒にしよう。「終わった人だけ」だと、何秒に見える？ カプラン・マイヤーは何と答える？
// 2. Z で用事でぬける人をなくすと、2 番と 3 番の答えはどうなる？
// 3. ↑ でばらつきを 1 に。平均と中央値は、どれだけ離れる？
// 4. 「平均 80 秒で終わります」と書いてある画面。ふつうの人は、80 秒より早い？ 遅い？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let a = race06(1, 20000, 0.7, 1e9, false).map((q) => q.need), g = geoMean06(a); check('幾何平均 = exp(対数の平均) は、中央値に近い（2 万人）', near(g, 60, 1.5) && near(quantOf(a, 0.5), 60, 1.8)); check('平均は中央値より長い：exp(σ² ÷ 2) 倍', near(meanOf(a) / 60, Math.exp(0.245), 0.05)); check('幾何平均は、足し算の平均をこえない', [2, 3, 4].every((s) => { let b = race06(s, 30, 0.7, 1e9, false).map((q) => q.need); return geoMean06(b) < meanOf(b); }) && near(geoMean06([2, 8]), 4, 1e-9));
  let full = race06(5, 60, 0.7, 1e9, false), k = kmCurve(full.map((q) => q.t), full.map((q) => q.done)); check('だれもぬけないなら、カプラン・マイヤー = ふつうに数えた割合', [20, 45, 60, 90, 150].every((t) => near(kmAt(k, t), full.filter((q) => q.t > t).length / 60, 1e-9)));
  let lim = race06(6, 200, 0.7, 80, false), kl = kmCurve(lim.map((q) => q.t), lim.map((q) => q.done)); check('制限時間が同じ 1 つだけなら、その手前では、やはり数えた割合と同じ', [20, 50, 79].every((t) => near(kmAt(kl, t), lim.filter((q) => q.need > t).length / 200, 1e-9)));
  let R = rangeN(40).map((s) => race06(100 + s, 300, 0.7, 80, true)), M = [0, 1, 2].map((w) => meanOf(R.map((r) => guess06(r, w)))); check('終わった人だけだと、15 秒以上速く見える（300 人 × 40 回の平均）', M[0] < 45); check('やめた時間を使っても、速く見える', M[1] < 57); check('カプラン・マイヤーは、本当の 60 秒の近くにもどる', near(M[2], 60, 2.5)); reportSelfTest();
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
// ---- 生き残りの曲線（カプラン・マイヤー）。ts = 時間、done = 終わったか（false は、そこで見るのをやめた）
function kmCurve(ts, done) {             // 返り値 [[時間, まだ終わっていない割合], …]
  let id = rangeN(ts.length).sort((a, b) => ts[a] - ts[b] || (done[b] ? 1 : 0) - (done[a] ? 1 : 0)), s = 1, out = [[0, 1]], risk = ts.length; for (let i of id) { if (done[i]) { s *= (risk - 1) / risk; out.push([ts[i], s]); } risk--; } return out;
}
function kmAt(c, t) { let s = 1; for (let p of c) { if (p[0] > t) break; s = p[1]; } return s; }
function kmMedian(c) { for (let p of c) if (p[1] <= 0.5 + 1e-12) return p[0]; return Infinity; }   // 半分が終わる時間（そこまで見えていなければ ∞）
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
