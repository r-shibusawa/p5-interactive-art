// ============================================
// 04 だれが何をする ─ 小さな腰かけを 1 つ作る、8 つの仕事。人とロボットには得意なものがあり、順番の決まりもある。
// 2 人の分け方は 2 の 8 乗（ロボットにはできない仕事があるので、もっと少ない）。全部の分け方について、いちばん早い並べ方を総当たりでさがす。
// 「いちばん早い」だけなら、人の好きな仕事もロボットへ行く。人の「やりたい」を点に入れると、少しおそくても、好きな仕事が人に残る。
// 仕事の秒と「やりたい」は、この教材で決めた合成の数。工具は 1 人が 1 つずつ使い、途中で止めない。
// 仕事をクリック 担当を入れかえ　W その仕事をやりたい　← → やりたいの重み　B いちばんよい分け方　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const JOB04 = [                          // ★ [名前, 人の秒, ロボットの秒（0 = できない）, 先にすませる仕事, やりたい（1 = はい）]
  ['座板を切る', 7, 4, [], 0], ['足を切る', 8, 4, [], 0], ['座板をみがく', 9, 6, [0], 1], ['足をみがく', 8, 6, [1], 0], ['穴をあける', 6, 3, [2], 0], ['もようをほる', 10, 7, [2], 1], ['組み立てる', 7, 9, [3, 4], 1], ['油をぬる', 5, 0, [5, 6], 0]];
const N04 = JOB04.length;
let who04 = [], fond04 = [], wish04 = 0, best04 = null, all04 = null, pick04 = 0, clock04 = 0, turn04 = 0, box04 = [], lane04 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { fond04 = JOB04.map((j) => j[4]); wish04 = 0; clock04 = 0; turn04 = 0; pick04 = 5; solve04(); who04 = best04.who.slice(); lane04 = plan04(who04); }

// ---- 1 つの分け方について、順番の決まりを守る並べ方を全部ためして、いちばん早いものを返す
function plan04(who) {
  let dur = who.map((r, i) => JOB04[i][r ? 2 : 1]), tail = JOB04.map((_, i) => i), best = { T: 1e9, s: null }; for (let i = N04 - 1; i >= 0; i--) { tail[i] = dur[i]; for (let j = i + 1; j < N04; j++) if (JOB04[j][3].includes(i)) tail[i] = Math.max(tail[i], dur[i] + tail[j]); }   // tail = その仕事から終わりまでに、少なくともかかる時間
  let st = new Array(N04).fill(0), en = new Array(N04).fill(0), free = [0, 0], go = (mask, T) => {
    if (T >= best.T) return; if (mask === (1 << N04) - 1) { best = { T, s: st.slice() }; return; }
    for (let i = 0; i < N04; i++) if (!((mask >> i) & 1) && JOB04[i][3].every((p) => (mask >> p) & 1)) { let r = who[i], t = JOB04[i][3].reduce((m, p) => Math.max(m, en[p]), free[r]); if (t + tail[i] >= best.T) continue; let old = free[r]; st[i] = t; en[i] = t + dur[i]; free[r] = en[i]; go(mask | (1 << i), Math.max(T, en[i])); free[r] = old; }
  }; go(0, 0); return best;
}
function table04() { let out = []; for (let m = 0; m < 1 << N04; m++) { let who = JOB04.map((_, i) => (m >> i) & 1); if (who.some((r, i) => r && !JOB04[i][2])) continue; let p = plan04(who); out.push({ who, T: p.T, s: p.s }); } return out; }   // できる分け方を全部
function sad04(who, fond) { return who.reduce((s, r, i) => s + (r && fond[i] ? 1 : 0), 0); }   // やりたいのに、ロボットへ行った仕事の数
function choose04(all, fond, wish) { let b = null, c = 1e9; for (let q of all) { let v = q.T + wish * sad04(q.who, fond); if (v < c - 1e-9 || (Math.abs(v - c) < 1e-9 && sad04(q.who, fond) < sad04(b.who, fond))) { c = v; b = q; } } return b; }
function solve04() { if (!all04) all04 = table04(); best04 = choose04(all04, fond04, wish04); }

function draw() {
  clock04 += frameSec(); if (autoOn) { let k = Math.floor(clock04 / 5) % 4; if (k !== turn04) { turn04 = k; wish04 = [0, 1.5, 3, 6][k]; solve04(); who04 = best04.who.slice(); lane04 = plan04(who04); } }
  let h = height - 130, b = [30, 82, width * 0.62, h]; woodBg(); hudTitle('だれが何をする', '仕事をクリック 担当を入れかえ　W その仕事をやりたい　← → やりたいの重み　B いちばんよい分け方　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene04(b)); side04(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('仕事の秒は、この教材で決めた数', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
const SPOT04 = [[0.12, 0.2], [0.12, 0.6], [0.32, 0.2], [0.32, 0.6], [0.53, 0.42], [0.53, 0.08], [0.72, 0.5], [0.89, 0.26]];   // 札の置き場所
function scene04(b) {
  let [x, y, w, h] = b, H = h * 0.6, now = (clock04 * 4) % (lane04.T + 6); wallBg(b, y + h * 0.66); box04 = []; let P = SPOT04.map((p) => [x + p[0] * w, y + 34 + p[1] * H]), cw = Math.min(118, w * 0.155), ch = 78;
  JOB04.forEach((j, i) => j[3].forEach((p) => { let a = P[p], c = P[i], up = Math.abs(a[1] - c[1]) > ch; if (Math.abs(a[0] - c[0]) < cw) arrowTo(a[0], a[1] + (up ? ch * 0.5 : 0) * Math.sign(c[1] - a[1]), c[0], c[1] - ch * 0.5 * Math.sign(c[1] - a[1]) - 2, BUNAD, 3, 11); else arrowTo(a[0] + cw / 2, a[1], c[0] - cw / 2 - 2, c[1], BUNAD, 3, 11); }));
  JOB04.forEach((j, i) => { let [cx, cy] = P[i], r = who04[i], s = lane04.s[i], d = j[r ? 2 : 1], on = now >= s && now < s + d, fin = now >= s + d; box04.push([cx - cw / 2, cy - ch / 2, cw, ch]); if (i === pick04) { noStroke(); fill(...OUDO); rect(cx - cw / 2 - 4, cy - ch / 2 - 4, cw + 8, ch + 8, 11); } noStroke(); fill(...(r ? TETSU : AKA)); rect(cx - cw / 2, cy - ch / 2, cw, ch, 8); fill(...CHALK); rect(cx - cw / 2 + 5, cy - ch / 2 + 5, cw - 10, ch - 10, 5); if (fin || on) { fill(...(r ? TETSUL : AKAL)); rect(cx - cw / 2 + 5, cy - ch / 2 + 5, (cw - 10) * clampv((now - s) / d, 0, 1), ch - 10, 5); }
    say(j[0], cx, cy - 12, INK, 14, CENTER); say('人 ' + j[1] + ' 秒', cx + (j[1] > 9 ? 1 : -3), cy + 8, r ? DIMC : AKAD, 12, RIGHT); say(j[2] ? '機 ' + j[2] + ' 秒' : '機 ×', cx + (j[1] > 9 ? 8 : 4), cy + 8, r ? TETSUD : DIMC, 12); if (fond04[i]) say('♥ やりたい', cx, cy + 27, AKAD, 12, CENTER); });
  let fy = y + h * 0.985, mx = x + w * 0.5, ty = y + h * 0.86, idle = (r) => !JOB04.some((_, i) => who04[i] === r && now >= lane04.s[i] && now < lane04.s[i] + JOB04[i][r ? 2 : 1]), mv = (r) => (idle(r) ? 0 : 9 * Math.sin(clock04 * 7 + r)); noStroke(); fill(150, 112, 74); rect(mx - w * 0.2, ty, 14, fy - ty); rect(mx + w * 0.2 - 14, ty, 14, fy - ty);
  personSide(mx - w * 0.27, fy, h * 0.31, mx - w * 0.13 + mv(0), ty - 12, 1, 0.12); robotSide(mx + w * 0.27, fy, h * 0.31, mx + w * 0.13 + mv(1), ty - 12, -1, idle(1) ? 0 : 1); plank(mx - w * 0.22, ty, w * 0.44, 13, BUNAL); let done = JOB04.filter((_, i) => now >= lane04.s[i] + JOB04[i][who04[i] ? 2 : 1]).length, u = done / N04; plank(mx - 38, ty - 46 * Math.max(0.3, u) - 8, 76, 9, mixCol(BUNAL, [196, 130, 70], u > 0.95 ? 1 : 0)); if (now > lane04.s[6]) { stroke(...BUNAD); strokeWeight(7); line(mx - 28, ty - 40, mx - 34, ty - 3); line(mx + 28, ty - 40, mx + 34, ty - 3); }
  say('手があいている', mx - w * 0.27, y + h * 0.65, idle(0) ? AKAD : [246, 238, 222], 13, CENTER); say('手があいている', mx + w * 0.27, y + h * 0.65, idle(1) ? TETSUD : [246, 238, 222], 13, CENTER);
}
function side04(x, y, w, h) {
  sheet(x, y, w, h, 'この分け方だと ' + fmtN(lane04.T, 0) + ' 秒'); let fast = Math.min(...all04.map((q) => q.T)), now = (clock04 * 4) % (lane04.T + 6); say('最短 ' + fast + ' 秒', x + w - 16, y + 25, DIMC, 13, RIGHT); laneChart(x + 14, y + 42, w - 30, h * 0.2, 50, JOB04.map((j, i) => [who04[i], lane04.s[i], lane04.s[i] + j[who04[i] ? 2 : 1], j[0].slice(0, 5)]), now);
  let g = { x: x + 44, y: y + 42 + h * 0.2 + 52, w: w - 66, h: h * 0.27, x0: -0.5, x1: 3.5, y0: 20, y1: 60 }, n = fond04.reduce((a, b) => a + b, 0); plotAxes(g, 'やりたいのに、人にのこらない仕事', '終わる時刻（秒）', rangeN(Math.max(1, n + 1)).filter((v) => v < 4), [20, 30, 40, 50, 60]); noStroke(); all04.forEach((q, i) => { fill(...BUNAD, 110); ellipse(gX(g, Math.min(3.4, sad04(q.who, fond04)) + ((i * 0.618) % 1) * 0.5 - 0.25), gY(g, q.T), 5, 5); });
  let mark = (who, T, c, s) => { noStroke(); fill(...c); ellipse(gX(g, Math.min(3.4, sad04(who, fond04))), gY(g, T), s, s); }; mark(best04.who, best04.T, OUDO, 19); mark(who04, lane04.T, INK, 11); let yy = g.y + g.h + 56; say('点 1 つ = 分け方 1 つ（' + all04.length + ' 通り）。黄土 = いちばん', x + 16, yy, DIMC, 13);
  yy += 42; drawKnob('wish', x + 20, yy, w - 40, wish04, 0, 10, '「やりたい」1 つの重み', fmtN(wish04, 1) + ' 秒ぶん'); let cost = lane04.T + wish04 * sad04(who04, fond04), b0 = best04.T + wish04 * sad04(best04.who, fond04); sayBox(cost <= b0 + 1e-9 ? '今の分け方は、この重みで、いちばんよい。' : 'B を押すと、点が ' + fmtN(cost - b0, 1) + ' 秒ぶん良くなる。', x + 16, yy + 34, w - 32, INK, 14);
}
function flip04(i) { if (!JOB04[i][2]) return; who04[i] = 1 - who04[i]; lane04 = plan04(who04); }
function mousePressed() { let k = box04.findIndex((b) => inBox(mouseX, mouseY, b)); if (k >= 0) { pick04 = k; flip04(k); autoOn = false; return false; } if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'wish') { wish04 = Math.round(knobValue('wish') * 2) / 2; solve04(); } return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('task-allocation', restart04)) return false; if (key === RIGHT_ARROW) { wish04 = Math.min(10, wish04 + 0.5); solve04(); } else if (key === LEFT_ARROW) { wish04 = Math.max(0, wish04 - 0.5); solve04(); } else if (key === 'w' || key === 'W') { fond04[pick04] = 1 - fond04[pick04]; solve04(); } else if (key === 'b' || key === 'B') { who04 = best04.who.slice(); lane04 = plan04(who04); } else return false; autoOn = false; return false;
}

// やってみよう
// 1. 札をクリックして、自分で最短をめざそう。式の答え（B）と何秒ちがう？
// 2. 重みを上げて B。何秒おそくなると、好きな仕事が全部のこる？ それは高い？ 安い？
// 3. 得意なほうに全部まかせると、いちばん早くなる？ 手があく人はだれ？
// 4. JOB04 を、文化祭の準備に書きかえよう。「やりたい」は、だれがどうやって聞く？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; if (!all04) all04 = table04(); let fond = JOB04.map((j) => j[4]), dur = (who, i) => JOB04[i][who[i] ? 2 : 1]; check('できる分け方は 2 の 7 乗（ロボットにできない仕事が 1 つ）', all04.length === 128);
  check('どの予定も、先の仕事が終わってから始まる', all04.every((q) => JOB04.every((j, i) => j[3].every((p) => q.s[i] >= q.s[p] + dur(q.who, p) - 1e-9)))); check('1 人が同時に 2 つの仕事をしない', all04.every((q) => rangeN(N04).every((i) => rangeN(i).every((j) => q.who[i] !== q.who[j] || q.s[i] >= q.s[j] + dur(q.who, j) - 1e-9 || q.s[j] >= q.s[i] + dur(q.who, i) - 1e-9))));
  let low = (who) => { let L = JOB04.map(() => 0); JOB04.forEach((j, i) => (L[i] = dur(who, i) + Math.max(0, ...j[3].map((p) => L[p])))); return Math.max(...L, ...[0, 1].map((r) => sumOf(who.map((q, i) => (q === r ? dur(who, i) : 0))))); }; check('終わる時刻は、いちばん長い道と、1 人ぶんの合計より短くならない', all04.every((q) => q.T >= low(q.who) - 1e-9));
  let fast = Math.min(...all04.map((q) => q.T)), ws = [0, 1, 2, 4, 8, 50], ch = ws.map((w) => choose04(all04, fond, w)); check('重み 0 なら、いちばん早い分け方', ch[0].T === fast); check('重みを上げると、のこらない仕事はへり、時間はへらない', ws.every((_, i) => !i || (sad04(ch[i].who, fond) <= sad04(ch[i - 1].who, fond) && ch[i].T >= ch[i - 1].T - 1e-9)) && sad04(ch[0].who, fond) > 0 && sad04(ch[5].who, fond) === 0);
  rngPush(4); let lucky = 1e9; for (let k = 0; k < 3000; k++) { let who = JOB04.map((j) => (j[2] ? rndInt(2) : 0)), free = [0, 0], en = [], left = rangeN(N04); while (left.length) { let ok = left.filter((i) => JOB04[i][3].every((p) => en[p] !== undefined)), i = ok[rndInt(ok.length)], t = Math.max(free[who[i]], ...JOB04[i][3].map((p) => en[p])); en[i] = free[who[i]] = t + dur(who, i); left.splice(left.indexOf(i), 1); } lucky = Math.min(lucky, Math.max(...en)); } rngPop(); check('でたらめに 3000 回ためしても、総当たりの答えより早くならない', lucky >= fast - 1e-9 && lucky < fast * 1.3); reportSelfTest();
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
let bgWood = null;
function woodBg() {                      // 作業台：ブナの板を横に並べる（大きさが変わったときだけ描き直す）
  if (!bgWood || bgWood.width !== width || bgWood.height !== height) {
    if (bgWood) bgWood.remove(); bgWood = createGraphics(width, height); let c = bgWood.drawingContext, q = 7; const nx = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < height; y += 92) { c.fillStyle = css(mixCol([238, 222, 196], [230, 210, 180], nx())); c.fillRect(0, y, width, 92); c.strokeStyle = 'rgba(176,136,92,0.13)'; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { let h = y + 6 + nx() * 80, a = 2 + nx() * 5, p = nx() * 7; c.beginPath(); for (let x = 0; x <= width; x += 24) c.lineTo(x, h + a * Math.sin(x / 170 + p)); c.stroke(); } c.fillStyle = 'rgba(120,86,50,0.22)'; c.fillRect(0, y + 90.5, width, 1.5); }
  }
  image(bgWood, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（木のだぼ 2 本 = 人とロボット）と、操作の説明
  noStroke(); fill(...AKA); rect(28, 20, 10, 25, 4); fill(...TETSU); rect(40, 20, 10, 25, 4); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(90, 60, 30, 50); rect(x + 3, y + 4, w, h, 7); fill(...CHALK); rect(x, y, w, h, 7);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(247, 242, 230); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...CHALK); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...TETSU); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : TETSU)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 絵の道具：人・ロボット・板・矢印
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function wallBg(b, floorY) {             // 工房の壁と床。b = 窓、floorY = 床の高さ
  noStroke(); fill(246, 238, 222); rect(b[0], b[1], b[2], b[3]); stroke(228, 214, 190); strokeWeight(1); for (let x = b[0] + 46; x < b[0] + b[2]; x += 46) line(x, b[1], x, floorY); noStroke(); fill(...BUNA); rect(b[0], floorY, b[2], b[1] + b[3] - floorY); fill(...BUNAD, 120); rect(b[0], floorY, b[2], 3);
}
function elbowOf(x0, y0, x1, y1, a, bend) {   // 同じ長さ a の 2 本の腕で (x0, y0) と (x1, y1) をつなぐ、ひじの位置（bend = 曲がる向き ±1）
  let dx = x1 - x0, dy = y1 - y0, d = Math.max(1e-6, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, a * a - (d * d) / 4)); return [(x0 + x1) / 2 - (dy / d) * h * bend, (y0 + y1) / 2 + (dx / d) * h * bend];
}
function limb(x0, y0, x1, y1, a, bend, sw, col) { let e = elbowOf(x0, y0, x1, y1, a, bend); noFill(); stroke(...col); strokeWeight(sw); strokeJoin(ROUND); strokeCap(ROUND); beginShape(); vertex(x0, y0); vertex(e[0], e[1]); vertex(x1, y1); endShape(); return e; }
function personSide(x, y, s, hx, hy, dir, lean) {   // 人を横から。(x, y) = 足もと、s = 背の高さ、(hx, hy) = 手、dir = 向き ±1、lean = 前かがみ（ラジアン）
  lean = (lean || 0) * dir; let px = x, py = y - s * 0.47, sx = px + Math.sin(lean) * s * 0.33, sy = py - Math.cos(lean) * s * 0.33, qx = px + Math.sin(lean) * s * 0.46, qy = py - Math.cos(lean) * s * 0.46;
  stroke(92, 78, 72); strokeWeight(s * 0.075); strokeCap(ROUND); line(px, py, x - s * 0.06, y - 4); line(px, py, x + s * 0.06, y - 4); stroke(...AKA); strokeWeight(s * 0.15); line(px, py, sx, sy); noStroke(); fill(236, 196, 160); ellipse(qx, qy, s * 0.14, s * 0.15); fill(86, 62, 50); arc(qx, qy - s * 0.015, s * 0.155, s * 0.15, Math.PI, 2 * Math.PI);
  limb(sx, sy, hx, hy, Math.max(s * 0.2, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.055, AKAD); noStroke(); fill(236, 196, 160); ellipse(hx, hy, s * 0.065, s * 0.065);
}
function robotSide(x, y, s, hx, hy, dir, lit) {     // ロボットを横から：台・柱・2 本の腕・灯り。(x, y) = 床の上のまん中、dir = 腕の曲がる向き
  noStroke(); fill(...TETSUD); rect(x - s * 0.17, y - s * 0.12, s * 0.34, s * 0.12, s * 0.03); fill(...TETSU); rect(x - s * 0.075, y - s * 0.62, s * 0.15, s * 0.52, s * 0.03); let sx = x, sy = y - s * 0.6, e = limb(sx, sy, hx, hy, Math.max(s * 0.34, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.07, TETSU);
  noStroke(); fill(...TETSUD); rect(x - s * 0.11, y - s * 0.76, s * 0.22, s * 0.17, s * 0.04); fill(...(lit === 0 ? [150, 160, 168] : OUDO)); ellipse(x + (hx > x ? 1 : -1) * s * 0.04, y - s * 0.675, s * 0.07, s * 0.07); fill(...TETSUL); for (let q of [[sx, sy], e]) ellipse(q[0], q[1], s * 0.05, s * 0.05); fill(...TETSUD); rect(hx - s * 0.045, hy - s * 0.03, s * 0.09, s * 0.06, 3);
}
function plank(x, y, w, h, col) {        // 1 枚の木の板（木目つき）
  noStroke(); fill(90, 60, 30, 40); rect(x + 2, y + 3, w, h, 3); fill(...(col || BUNA)); rect(x, y, w, h, 3); let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = 'rgba(140,98,56,0.32)'; c.lineWidth = 1; let v = w < h, L = v ? h : w, D = v ? w : h, n = Math.max(1, Math.round(D / 9)); for (let i = 0; i < n; i++) { let q = ((i + 0.5) / n) * D; c.beginPath(); for (let u = 0; u <= L; u += 10) { let a = q + 1.6 * Math.sin(u / 28 + i * 1.7); if (v) c.lineTo(x + a, y + u); else c.lineTo(x + u, y + a); } c.stroke(); } c.restore();
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || CHALK)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 2 本の帯の時間表：bars = [[だれ 0 人 / 1 ロボット, 始め, 終わり, 名前], …]
function laneChart(x, y, w, h, T, bars, now, names) {   // T = 右はしの時刻（秒）、now = 今の時刻（なければ −1）
  let L = 58, W = w - L, bh = (h - 22) / 2; [names ? names[0] : '人', names ? names[1] : 'ロボット'].forEach((s, i) => { say(s, x, y + bh * (i + 0.5) + 5, i ? TETSUD : AKAD, 13); noStroke(); fill(238, 229, 212); rect(x + L, y + i * bh + 3, W, bh - 6, 4); });
  let gap = T <= 14 ? 2 : T <= 40 ? 5 : T <= 90 ? 10 : 20; for (let t = 0; t <= T + 1e-9; t += gap) { let X = x + L + (t / T) * W; stroke(...LINEC); strokeWeight(1); line(X, y, X, y + 2 * bh); say(String(t), X, y + 2 * bh + 15, DIMC, 12, CENTER); }
  for (let b of bars) { if (b[1] >= T) continue; let X = x + L + (b[1] / T) * W, Q = (Math.min(T, b[2]) - b[1]) / T * W; noStroke(); fill(...(b[4] || (b[0] ? TETSU : AKA))); rect(X, y + b[0] * bh + 5, Math.max(1.5, Q - 1), bh - 10, 3); if (b[3]) { textSize(12); if (textWidth(b[3]) < Q - 4) say(b[3], X + Q / 2, y + b[0] * bh + bh / 2 + 4, [255, 255, 255], 12, CENTER); } }
  if (now >= 0 && now <= T) { let X = x + L + (now / T) * W; stroke(...OUDOD); strokeWeight(2); line(X, y - 4, X, y + 2 * bh + 2); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKAD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
