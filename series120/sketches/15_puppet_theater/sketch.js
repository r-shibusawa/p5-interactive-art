// ============================================
// 15 小さな会話劇 🔊 ─ 2 体のロボットと人が、ことばを使わずに劇をする。使えるのは、視線・うなずき・身ぶり・音・間だけ。台本の札を並べかえて、自分の劇にしよう。
// 札は 1 枚ずつ順番に演じられ、「同時に」の札は、前の札と一緒に始まる。劇の長さ = 組ごとの、いちばん長い札の合計。止まっている時間（間）も、りっぱな演技。
// 舞台の姿は、台本と時刻だけから決まるので、コマの速さが変わっても、同じ劇になる。気持ちを読みとるのは見る人で、ロボットは合図を出しているだけ。
// 1〜3 台本　スペース 止める・進める　← → 札を選ぶ　↑↓ しぐさを変える　W だれが　Z X 札を動かす　I 足す　D 消す　T 同時に　V 間の長さ　Q 音　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const WHO15 = ['ミント', 'すもも', '人'], ACT15 = [   // ★ しぐさと、かかる秒
  { name: '相手を見る', sec: 0.7 }, { name: '星を見る', sec: 0.7 }, { name: '客席を見る', sec: 0.7 }, { name: 'うなずく', sec: 0.9 }, { name: '首を横にふる', sec: 1 }, { name: '指さす', sec: 1.2 }, { name: '手をふる', sec: 1.3 }, { name: 'おじぎ', sec: 1.2 }, { name: 'どうぞ', sec: 1.2 }, { name: '取る', sec: 1 }, { name: '置く', sec: 1 }, { name: '上がる音', sec: 0.5 }, { name: '下がる音', sec: 0.7 }, { name: 'ゆれる音', sec: 0.9 }, { name: '間', sec: 1 }];
const A15 = Object.fromEntries(ACT15.map((a, i) => [a.name, i]));
const PLAY15 = [                         // ★ 台本：[だれ, しぐさ, 同時に]
  ['ゆずりあい', '0 星を見る|1 星を見る +|0 指さす|1 指さす +|0 相手を見る|1 相手を見る +|2 間|0 下がる音|0 どうぞ|1 首を横にふる|1 どうぞ|2 星を見る|2 取る|0 相手を見る|1 相手を見る +|0 上がる音|1 うなずく +|2 おじぎ'],
  ['見つけたよ', '0 客席を見る|0 星を見る|0 上がる音|0 相手を見る|1 相手を見る|0 指さす|0 星を見る +|1 星を見る|1 相手を見る|1 うなずく|0 うなずく +|0 取る|0 どうぞ|1 上がる音|1 おじぎ|2 手をふる'],
  ['すれちがい', '0 相手を見る|0 手をふる|1 星を見る +|0 間|0 下がる音|0 客席を見る|1 相手を見る|1 上がる音|1 間|0 相手を見る|0 ゆれる音|1 おじぎ|0 うなずく|0 手をふる|1 手をふる +|2 うなずく +']];
let play15, card15, plan15, time15, pick15, run15, rest15, fired15, box15 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { rest15 = 0.25; if (audioCtx) hushAll(); open15(0); run15 = true; }
function open15(k) { play15 = k; card15 = read15(PLAY15[k][1]); pick15 = 0; stage15at(0); }
function stage15at(t) { plan15 = compile15(card15, rest15); time15 = t; fired15 = 0; if (audioCtx) hushAll(); }

// ---- 台本のしくみ
function read15(s) { return s.split('|').map((q) => { let [w, a, p] = q.split(' '); return { who: +w, act: A15[a], same: p === '+' }; }); }
function compile15(cards, rest) {        // 札 → 始まりと終わりの時刻。「同時に」の札は、前の札と同じ時刻に始まる
  let cue = [], from = 0, end = 0; cards.forEach((c, i) => { let sec = ACT15[c.act].sec; if (!(c.same && i)) { from = i ? end + rest : 0; end = from; } cue.push({ ...c, id: i, at: from, sec, to: from + sec }); end = Math.max(end, from + sec); }); return { cue, T: end };
}
function between15(plan, a, b) { return plan.cue.filter((c) => c.at > a && c.at <= b); }   // 時刻 a をすぎて b までに始まる札（はじまり 0 の札は a = −1 から数える）
function owner15(plan, t) { let o = -1; for (let c of plan.cue) if (t >= c.at + c.sec * 0.6) { if (c.act === A15['取る']) o = c.who; else if (c.act === A15['置く'] && o === c.who) o = -1; } return o; }   // 星を持っている人（−1 = 台の上）
function pose15(plan, who, t) {          // その時刻の姿：視線は次に変わるまで残り、うなずきや手は札の間だけ
  let P = { gaze: 2, old: 2, mixv: 1, nod: 0, turn: 0, arm: null, up: 0, sing: 0, bow: 0, finger: false }; for (let c of plan.cue) { if (c.who !== who || t < c.at) continue; let u = (t - c.at) / c.sec, n = ACT15[c.act].name, bell = Math.sin(Math.PI * clampv(u, 0, 1)); if (c.act < 3) { if (P.gaze !== c.act) { P.old = P.gaze; P.gaze = c.act; P.mixv = smooth01(u / 0.6); } continue; } if (u >= 1) continue;
    if (n === 'うなずく') P.nod = Math.max(0, Math.sin(u * 4 * Math.PI)); if (n === '首を横にふる') P.turn = Math.sin(u * 4 * Math.PI) * bell; if (n === 'おじぎ') { P.bow = bell; P.nod = bell; } let hold = smooth01(Math.min(u, 1 - u) / 0.28); if (n === '指さす' || n === '取る' || n === '置く') { P.arm = 'point'; P.up = hold; P.finger = n === '指さす'; } if (n === '手をふる') { P.arm = 'wave'; P.up = hold; P.swing = Math.sin(u * 6 * Math.PI); } if (n === 'どうぞ') { P.arm = 'give'; P.up = hold; } if (n.endsWith('音')) P.sing = bell; } return P;
}
function tune15(c) { let n = ACT15[c.act].name, base = [440, 330, 250][c.who]; if (n === '上がる音') playContour([base, base * 1.12, base * 1.5], 0.4, 0.55); if (n === '下がる音') playContour([base * 1.2, base, base * 0.75], 0.6, 0.5); if (n === 'ゆれる音') playContour(rangeN(19).map((i) => base * (1 - 0.01 * i + 0.07 * Math.sin(i * 1.9))), 0.8, 0.5); if (n === 'うなずく') playContour([base * 0.7, base * 0.66], 0.12, 0.25, 'sine'); if (n === '指さす') playContour([base * 1.5, base * 1.5], 0.09, 0.2, 'sine'); }

function draw() {
  if (run15) { let old = time15 === 0 && !fired15 ? -1 : time15; time15 += frameSec(); for (let c of between15(plan15, old, time15)) { fired15++; tune15(c); if (autoOn) pick15 = c.id; } if (time15 > plan15.T + 2) { if (autoOn) open15((play15 + 1) % PLAY15.length); else stage15at(0); } }
  printBg(); hudTitle('小さな会話劇', '1〜3 台本　スペース 止める・進める　← → 札を選ぶ　↑↓ しぐさを変える　W だれが　Z X 札を動かす　I 足す　D 消す　T 同時に　V 間の長さ　Q 音　A 自動　R はじめから　S 画像を保存');
  let H = height - 124, h1 = H * 0.66; scene15(30, 84, width - 60, h1); cards15(30, 84 + h1 + 14, width - 60, H - h1 - 14); soundBadge(); autoBadge(); drawSelfTest();
}
function scene15(x, y, w, h) {
  theater(x, y, w, h); let s = h * 0.72, t = time15, X = [x + w * 0.25, x + w * 0.75, x + w * 0.5], own = owner15(plan15, t), sx = x + w * 0.5, sy = y + h * 0.66, shut = clampv(t < 0.7 ? 1 - t / 0.7 : t > plan15.T + 1 ? (t - plan15.T - 1) / 0.8 : 0, 0, 1); let starAt = [sx, sy];
  let order = [2, 0, 1]; order.forEach((i) => {
    let P = pose15(plan15, i, t), S = i === 2 ? s * 0.72 : s, fy = i === 2 ? y + h * 0.8 : y + h * 0.95, m = i === 0 ? 1 : -1, near1 = i === 2 ? [Math.sin(t * 0.7) > 0 ? 0.9 : -0.9, 0.1] : [0.95 * m, 0], G = (g) => (g === 0 ? near1 : g === 1 ? (i === 2 ? [0, 1] : [0.8 * m, 0.55]) : [0, 0.12]), a = G(P.old), b = G(P.gaze), L = [a[0] + (b[0] - a[0]) * P.mixv, a[1] + (b[1] - a[1]) * P.mixv];
    let rest = [0.94, 1.39], to = P.arm === 'point' ? [0.35, 0.2] : P.arm === 'wave' ? [-0.3, -1.3 + 0.35 * (P.swing || 0)] : P.arm === 'give' ? [0.75, 0.05] : rest, ar = [rest[0] + (to[0] - rest[0]) * P.up, rest[1] + (to[1] - rest[1]) * P.up], flip = (q) => q.map((v) => Math.PI - v), o = { bot: i < 2, col: [MINT, [186, 130, 184], SPOT][i], look: L, turn: L[0] * 0.5 + 0.7 * P.turn, nod: clampv(P.nod + L[1] * 0.3, -1, 1), talk: P.sing, lamp: i < 2 ? 0.12 + 0.88 * P.sing : 0, lampCol: SPOT };
    if (own === i && P.arm !== 'give') { ar = [0.7, -0.35]; } if (m > 0) o.armR = ar; else o.armL = flip(ar); if (P.finger && P.up > 0.5) o.finger = m > 0 ? 'R' : 'L'; let r = puppet(X[i], fy + P.bow * S * 0.04, S * (1 - 0.05 * P.bow), o); if (own === i) starAt = m > 0 ? [r.handR[0] + 4, r.handR[1] - S * 0.06] : [r.handL[0] - 4, r.handL[1] - S * 0.06]; if (P.sing > 0.05) { let c = plan15.cue.find((q) => q.who === i && t >= q.at && t < q.to && ACT15[q.act].name.endsWith('音')), nm = c ? ACT15[c.act].name : '', u = c ? (t - c.at) / c.sec : 0; stroke(...SPOT, 255 * Math.min(1, P.sing * 2)); strokeWeight(4); let pts = []; for (let k = 0; k <= 24 * u; k++) { let v = k / 24; pts.push([X[i] + S * 0.12 + v * 80, fy - S * 1.03 - (nm === '上がる音' ? 1 : nm === '下がる音' ? -1 : 0) * 26 * (v - 0.5) + (nm === 'ゆれる音' ? 9 * Math.sin(v * 20) : 0)]); } polyline(pts); }
    if (i === 2) { noStroke(); fill(96, 58, 56); rect(sx - 46, sy + 18, 92, h * 0.2, 6); fill(126, 78, 70); rect(sx - 54, sy + 12, 108, 12, 5); }
  });
  glow(starAt[0], starAt[1], 44, SPOT, 0.8); toy(3, starAt[0], starAt[1], 17, [255, 222, 120]); if (shut > 0) { let c = drawingContext; clipBox(x, y, w, h, 12, () => { let d = (w / 2) * shut; drapes(c, x, y, d, h, [96, 30, 62], [154, 58, 92], 26); drapes(c, x + w - d, y, d, h, [96, 30, 62], [154, 58, 92], 26); }); }
  let now = plan15.cue.filter((c) => t >= c.at && t < c.to); noStroke(); fill(40, 16, 44, 190); rect(x + w / 2 - 190, y + h - 40, 380, 28, 14); say(now.length ? now.map((c) => (c.act === A15['間'] ? '（間）' : WHO15[c.who] + '：' + ACT15[c.act].name)).join('　') : t > plan15.T ? 'おしまい' : '…', x + w / 2, y + h - 21, KAMI, 15, CENTER); drawChips(PLAY15.map((p) => p[0]), play15, x + 92, y + 40); if (!run15) say('止めています（スペースで進める）', x + w - 90, y + 60, SPOT, 14, RIGHT);
}
function cards15(x, y, w, h) {           // 台本の札（時間の順。横の長さ = かかる秒）
  sheet(x, y, w, h, '台本'); let T = plan15.T, X = x + 74, W = w - 90, U = (t) => X + (W * t) / T, y0 = y + 38, rh = (h - 70) / 3, cols = [MINT, [200, 160, 200], SPOT]; box15 = []; say('全部で ' + fmtN(T, 1) + ' 秒　札 ' + card15.length + ' 枚　札と札の間 ' + fmtN(rest15) + ' 秒', x + 74, y + 25, DIMC, 14); let q = plan15.cue[pick15]; if (q) say('選んだ札：' + WHO15[q.who] + ' が「' + ACT15[q.act].name + '」' + (q.same && pick15 ? '（前と同時に）' : ''), x + w - 16, y + 25, INK, 15, RIGHT);
  WHO15.forEach((n, i) => { noStroke(); fill(246, 237, 224); rect(X, y0 + i * rh, W, rh - 4, 4); say(n, x + 14, y0 + i * rh + rh * 0.6, INK, 14); });
  plan15.cue.forEach((c, i) => { let bx = [U(c.at), y0 + c.who * rh, U(c.to) - U(c.at) - 2, rh - 4], twin = plan15.cue.filter((o) => o.who === c.who && o.at === c.at), still = c.act === A15['間']; if (twin.length > 1) { bx[3] = (rh - 4) / twin.length - 1; bx[1] += (bx[3] + 1) * twin.indexOf(c); } noStroke(); fill(...(still ? [226, 214, 206] : cols[c.who])); rect(bx[0], bx[1], bx[2], bx[3], 5); if (i === pick15) { noFill(); stroke(...INK); strokeWeight(3); rect(bx[0] + 1, bx[1] + 1, bx[2] - 2, bx[3] - 2, 5); } let nm = ACT15[c.act].name, thin = twin.length > 1, two = nm.length > 3 && twin.length < 2, sz = 12; textSize(sz); say(two ? nm.slice(0, Math.ceil(nm.length / 2)) : thin && nm.length > 3 && bx[2] < 66 ? nm.slice(0, 3) : nm, bx[0] + bx[2] / 2, bx[1] + (two ? rh * 0.38 : bx[3] / 2 + 5), INK, sz, CENTER); if (two) say(nm.slice(Math.ceil(nm.length / 2)), bx[0] + bx[2] / 2, bx[1] + rh * 0.38 + 14, INK, sz, CENTER); box15.push(bx); });
  let u = U(Math.min(T, time15)); stroke(...ROSED); strokeWeight(2); line(u, y0 - 4, u, y0 + 3 * rh); say('札をクリックすると選べる。台本の札は 26 枚まで。', x + 14, y + h - 10, DIMC, 13);
}
function edit15(f) { autoOn = false; f(); pick15 = clampv(pick15, 0, card15.length - 1); let at = compile15(card15, rest15).cue[pick15].at; stage15at(Math.max(0, at - 0.6)); fired15 = 1; run15 = true; }   // 直したら、その札の少し前から演じる
function swap15(d) { let j = pick15 + d; if (j < 0 || j >= card15.length) return; let c = card15[pick15]; card15[pick15] = card15[j]; card15[j] = c; pick15 = j; }
function mousePressed() { if (!soundOn) startAudio(); let k = chipHit(), i = box15.findIndex((b) => inBox(mouseX, mouseY, b)); if (k >= 0) { autoOn = false; open15(k); run15 = true; } else if (i >= 0) { pick15 = i; autoOn = false; } return false; }
function keyPressed() {
  if (key === 'q' || key === 'Q') { toggleSound(); if (soundOn) playContour([440, 520], 0.15, 0.4); return false; } if (commonKey('puppet-theater', restart15)) { if (autoOn) run15 = true; return false; }
  if (key >= '1' && key <= '3') { open15(+key - 1); run15 = true; } else if (key === ' ') { run15 = !run15; if (!run15 && audioCtx) hushAll(); } else if (key === RIGHT_ARROW || key === LEFT_ARROW) pick15 = clampv(pick15 + (key === RIGHT_ARROW ? 1 : -1), 0, card15.length - 1); else if (key === UP_ARROW || key === DOWN_ARROW) edit15(() => (card15[pick15].act = (card15[pick15].act + (key === UP_ARROW ? ACT15.length - 1 : 1)) % ACT15.length)); else if (key === 'w' || key === 'W') edit15(() => (card15[pick15].who = (card15[pick15].who + 1) % 3));
  else if (key === 'z' || key === 'Z') edit15(() => swap15(-1)); else if (key === 'x' || key === 'X') edit15(() => swap15(1)); else if (key === 't' || key === 'T') edit15(() => (card15[pick15].same = !card15[pick15].same)); else if (key === 'i' || key === 'I') edit15(() => { if (card15.length < 26) { card15.splice(pick15 + 1, 0, { who: card15[pick15].who, act: A15['間'], same: false }); pick15++; } }); else if (key === 'd' || key === 'D') edit15(() => { if (card15.length > 1) card15.splice(pick15, 1); }); else if (key === 'v' || key === 'V') edit15(() => (rest15 = rest15 >= 0.9 ? 0 : rest15 + 0.25)); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 3 番の「すれちがい」で、4 枚めの「間」を D で消そう。さびしさは、どう変わる？
// 2. V で札と札の間を 0 にすると、同じ札なのに、別の劇に見える？
// 3. 「相手を見る → 星を見る → 相手を見る」（02 のいっしょに見る）を、自分の劇に入れよう
// 4. ★ PLAY15 に、自分の台本を 1 つ足そう。題名は、見た人につけてもらおう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(15); let len = true, once = true, seq = true, cont = true, star = true, keep = true, still = true;
  for (let i = 0; i < 40; i++) {
    let n = 1 + rndInt(20), cards = i < 3 ? read15(PLAY15[i][1]) : rangeN(n).map(() => ({ who: rndInt(3), act: rndInt(ACT15.length), same: rnd() < 0.3 })), rest = rndInt(4) * 0.25, P = compile15(cards, rest), sum = 0, g = 0, groups = 0; cards.forEach((c, k) => { let s = ACT15[c.act].sec; if (c.same && k) g = Math.max(g, s); else { sum += g; g = s; groups++; } }); sum += g + rest * (groups - 1); if (!near(P.T, sum, 1e-9)) len = false;
    for (let dt of [0.016, 0.1, 0.37]) { let hit = cards.map(() => 0), last = -1; for (let t = 0; last < P.T; t += dt) { for (let c of between15(P, last, t)) hit[c.id]++; last = t; } if (hit.some((v) => v !== 1)) once = false; } P.cue.forEach((c, k) => { if (k && (c.at < P.cue[k - 1].at - 1e-12 || (cards[k].same ? c.at !== P.cue[k - 1].at : c.at < P.cue[k - 1].to + rest - 1e-9))) seq = false; });
    for (let w = 0; w < 3; w++) for (let t = 0; t < P.T; t += 0.23) { let a = pose15(P, w, t), b = pose15(P, w, t); if (a.nod !== b.nod || a.up !== b.up || !(a.nod >= 0 && a.nod <= 1 && Math.abs(a.turn) <= 1 && a.up >= 0 && a.up <= 1 && a.mixv >= 0 && a.mixv <= 1)) cont = false; let o = owner15(P, t); if (![-1, 0, 1, 2].includes(o)) star = false; }
  }
  check('劇の長さ = 組ごとのいちばん長い札 + 間（40 本の台本）', len); check('どのコマの速さでも、札は 1 枚もぬけず、2 度も演じない', once); check('札の順番が守られ、「同時に」の札は前の札と同じ時刻', seq); check('姿は時刻だけで決まり、どの値も決めた範囲の中', cont); check('星は、いつも 1 か所（台の上か、だれか 1 人の手）', star);
  card15 = read15(PLAY15[0][1]); pick15 = 3; rest15 = 0.25; let code = (a) => a.map((c) => c.who * 100 + c.act * 2 + (c.same ? 1 : 0)), before = code(card15); swap15(1); swap15(1); if (code(card15).slice().sort((a, b) => a - b).join() !== before.slice().sort((a, b) => a - b).join()) keep = false; swap15(-1); swap15(-1); check('札を動かしても中身は減らず、もどせば、もとの台本', keep && code(card15).join() === before.join() && pick15 === 3);
  for (let p of PLAY15) { let c = read15(p[1]); if (c.length < 8 || c.some((q) => q.act === undefined || q.who > 2)) still = false; let P = compile15(c, 0.25); if (P.T < 8 || P.T > 30) still = false; } check('用意した 3 つの台本は、知らないしぐさがなく、8〜30 秒', still); let g = compile15(read15('2 取る|2 置く|0 取る'), 0); check('取る → 置く → 別の人が取る、で星が移る', owner15(g, 0.2) === -1 && owner15(g, 1.2) === 2 && owner15(g, 1.9) === -1 && owner15(g, 3) === 0); rngPop(); reportSelfTest();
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
let bgPrint = null;
function printBg() {                    // うしろの幕：たてのひだ（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); drapes(bgPrint.drawingContext, 0, 0, width, height, VELVD, [54, 26, 56], 46);
  }
  image(bgPrint, 0, 0);
}
function drapes(c, x, y, w, h, dark, lite, fold) {   // 幕のひだ：こい色とうすい色を、なめらかにくり返す
  let g = c.createLinearGradient(x, 0, x + w, 0), n = Math.max(2, Math.round(w / fold)); for (let i = 0; i <= n * 4; i++) g.addColorStop(i / (n * 4), css(mixCol(dark, lite, 0.5 + 0.5 * Math.sin((i * Math.PI) / 2 + 0.6))));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...SPOT); rect(0, 16, 14, 30, 0, 6, 6, 0); textWrap(CHAR); fill(...IVO); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(214, 194, 208); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(20, 6, 24, 110); rect(x + 3, y + 5, w, h, 10); fill(...KAMI); rect(x, y, w, h, 10);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(255, 252, 243); stroke(...LINEC); strokeWeight(1); rect(x, y, w, 28, 14); noStroke(); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MINTD); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? INK : MINTD)); ellipse(x + w * u, y, 16, 16);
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(255, 252, 243); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：舞台、人形（人とロボット）、ふきだし、上から見た頭
let theaterG = null;
function theater(x, y, w, h, floorAt) {  // 小さな舞台：うしろの壁、木の床、両わきの幕、上のかざり幕。floorAt = 床の線の高さ（0〜1）
  w = Math.round(w); h = Math.round(h); floorAt = floorAt || 0.74;
  if (!theaterG || theaterG.width !== w || theaterG.height !== h) {
    if (theaterG) theaterG.remove(); theaterG = createGraphics(w, h); let c = theaterG.drawingContext, f = h * floorAt;
    c.beginPath(); c.roundRect(0, 0, w, h, 12); c.clip(); let g = c.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.62); g.addColorStop(0, 'rgb(142,92,132)'); g.addColorStop(1, 'rgb(76,40,78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createLinearGradient(0, f, 0, h); g.addColorStop(0, 'rgb(138,92,70)'); g.addColorStop(1, 'rgb(182,128,90)'); c.fillStyle = g; c.fillRect(0, f, w, h - f);
    c.strokeStyle = 'rgba(80,40,40,0.35)'; c.lineWidth = 1.5; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(w / 2 + (i * w) / 22, f); c.lineTo(w / 2 + (i * w) / 11, h); c.stroke(); }
    g = c.createRadialGradient(w / 2, f + (h - f) * 0.5, 10, w / 2, f + (h - f) * 0.5, w * 0.42); g.addColorStop(0, 'rgba(255,220,150,0.38)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    let cw = Math.min(46, w * 0.07); drapes(c, 0, 0, cw, h, [96, 30, 62], [154, 58, 92], 18); drapes(c, w - cw, 0, cw, h, [96, 30, 62], [154, 58, 92], 18);
    let n = Math.round(w / 74), d = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? 'rgb(150,54,88)' : 'rgb(132,44,78)'; c.beginPath(); c.moveTo(i * d, 0); c.lineTo((i + 1) * d, 0); c.quadraticCurveTo((i + 0.5) * d, 44, i * d, 0); c.fill(); c.strokeStyle = 'rgb(236,190,104)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * d, 1); c.quadraticCurveTo((i + 0.5) * d, 44, (i + 1) * d, 1); c.stroke(); }
  }
  image(theaterG, x, y);
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function glow(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); c.restore(); }   // やわらかい光
function limb(x, y, a1, a2, len, col, sw) {   // うで：肩 (x, y) から 2 本の棒。角度は画面の向き（0 = 右、π/2 = 下）。手の場所を返す
  let ex = x + len * Math.cos(a1), ey = y + len * Math.sin(a1), hx = ex + len * Math.cos(a2), hy = ey + len * Math.sin(a2); noFill(); stroke(...col); strokeWeight(sw); line(x, y, ex, ey); line(ex, ey, hx, hy); return [hx, hy];
}
function puppet(x, y, s, o) {            // 人形。(x, y) = 足もと、s = 高さ。o = { bot: ロボットか, look: 目 [−1〜1, −1〜1], turn: 首の左右 −1〜1, nod: 首の上下 −1〜1, armL, armR: [上うで, 前うで] の角度, talk: 口 0〜1, lamp: 光 0〜1, finger: 指を出す手 'L'・'R', col: 服の色, noArms: うでを描かない }
  o = o || {}; let bot = !!o.bot, look = o.look || [0, 0], turn = clampv(o.turn || 0, -1, 1), nod = clampv(o.nod || 0, -1, 1), col = o.col || (bot ? MINT : SPOT), skin = bot ? [234, 240, 232] : [250, 226, 178], dk = mixCol(col, INK, 0.45);
  let hw = s * 0.19, hy = y - s * 0.77 + nod * s * 0.02, hx = x + turn * s * 0.025, sy = y - s * 0.52, sw = s * 0.052;
  noStroke(); fill(30, 10, 30, 60); ellipse(x, y, s * 0.52, s * 0.07);
  let aL = o.armL || [2.2, 1.75], aR = o.armR || [0.94, 1.39], hands = [];
  let arm = (i) => { if (o.noArms) { hands[i] = [x, sy]; return; } let a = i ? aR : aL, h = limb(x + (i ? 1 : -1) * s * 0.1, sy, a[0], a[1], s * 0.17, dk, sw); hands[i] = h; noStroke(); fill(...skin); ellipse(h[0], h[1], s * 0.085, s * 0.085); if (o.finger === (i ? 'R' : 'L')) { stroke(...skin); strokeWeight(s * 0.026); line(h[0], h[1], h[0] + s * 0.085 * Math.cos(a[1]), h[1] + s * 0.085 * Math.sin(a[1])); } };
  let front = [aL, aR].map((a) => Math.sin(a[0]) + Math.sin(a[1]) < 0.9); front.forEach((f, i) => { if (!f) arm(i); });   // 上げた手は、体より手前に描く
  noStroke(); fill(...col); beginShape(); vertex(x - s * 0.1, y - s * 0.57); vertex(x + s * 0.1, y - s * 0.57); vertex(x + s * 0.21, y - s * 0.03); for (let i = 0; i <= 10; i++) vertex(x + s * (0.21 - 0.042 * i), y - s * (i % 2 ? 0 : 0.03)); vertex(x - s * 0.21, y - s * 0.03); endShape(CLOSE);
  fill(...mixCol(col, KAMI, 0.75)); for (let i = -2; i <= 2; i++) ellipse(x + i * s * 0.045, y - s * 0.555, s * 0.06, s * 0.06); fill(...dk); ellipse(x, y - s * 0.4, s * 0.026, s * 0.026); ellipse(x, y - s * 0.3, s * 0.026, s * 0.026);
  if (bot) { stroke(...dk); strokeWeight(s * 0.014); line(hx, hy - s * 0.15, hx, hy - s * 0.215); if (o.lamp) glow(hx, hy - s * 0.23, s * 0.16, o.lampCol || SPOT, 0.75 * o.lamp); noStroke(); fill(...mixCol([120, 96, 116], o.lampCol || SPOT, o.lamp || 0)); ellipse(hx, hy - s * 0.23, s * 0.055, s * 0.055); fill(...dk); rect(hx - hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); rect(hx + hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); fill(...skin); rect(hx - hw, hy - s * 0.155, hw * 2, s * 0.31, s * 0.09); }
  else { noStroke(); fill(...mixCol(col, INK, 0.62)); ellipse(hx, hy - s * 0.02, hw * 2.16, s * 0.37); fill(...skin); ellipse(hx + turn * s * 0.012, hy + s * 0.022, hw * 1.9, s * 0.305); }
  let fx = hx + turn * s * 0.075, fy = hy + nod * s * 0.045, eyes = [];
  for (let k of [-1, 1]) { let ex = fx + k * s * 0.075 * (1 - 0.18 * Math.abs(turn)), ey = fy - s * 0.012, er = s * 0.052; noStroke(); fill(255); stroke(...dk); strokeWeight(Math.max(1, s * 0.008)); ellipse(ex, ey, er * 2, er * 2.1); noStroke(); fill(...INK); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5, ey + clampv(look[1], -1, 1) * er * 0.5, er * 1.05, er * 1.05); fill(255); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5 - er * 0.18, ey + clampv(look[1], -1, 1) * er * 0.5 - er * 0.2, er * 0.3, er * 0.3); eyes.push([ex, ey]); }
  let t = clampv(o.talk || 0, 0, 1); noStroke(); if (bot) { for (let k = -2; k <= 2; k++) { fill(...mixCol([190, 196, 190], MINTD, t * (1 - Math.abs(k) * 0.2))); rect(fx + k * s * 0.024 - s * 0.008, fy + s * 0.082 - s * 0.012 - t * s * 0.014 * (2 - Math.abs(k)), s * 0.016, s * 0.024 + t * s * 0.028 * (2 - Math.abs(k)), 2); } }
  else { fill(...ROSED); ellipse(fx, fy + s * 0.092, s * 0.06, s * (0.014 + 0.05 * t)); fill(...ROSE, 90); ellipse(fx - s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); ellipse(fx + s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); }
  front.forEach((f, i) => { if (f) arm(i); });
  return { eye: [(eyes[0][0] + eyes[1][0]) / 2, eyes[0][1]], handL: hands[0], handR: hands[1], head: [hx, hy] };
}
function headTop(x, y, r, headA, eyeA, col) {   // 上から見た頭：鼻の向き = 首、黒目の向き = 目（角度は画面の向き）
  push(); translate(x, y); noStroke(); fill(30, 10, 30, 60); ellipse(2, 4, r * 3.1, r * 2.2); push(); rotate(headA); fill(...mixCol(col, INK, 0.35)); rect(-r * 0.75, -r * 1.5, r * 1.2, r * 3, r * 0.6); fill(...col); ellipse(0, 0, r * 2, r * 2); triangle(r * 0.88, -r * 0.28, r * 0.88, r * 0.28, r * 1.32, 0); pop();
  for (let k of [-1, 1]) { let ex = r * 0.62 * Math.cos(headA) - k * r * 0.45 * Math.sin(headA), ey = r * 0.62 * Math.sin(headA) + k * r * 0.45 * Math.cos(headA); fill(255); ellipse(ex, ey, r * 0.62, r * 0.62); fill(...INK); ellipse(ex + r * 0.15 * Math.cos(eyeA), ey + r * 0.15 * Math.sin(eyeA), r * 0.32, r * 0.32); } pop();
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + w * 0.2, y + h - 2, x + w * 0.36, y + h - 2, x + w * 0.16, y + h + 13); if (side > 0) triangle(x + w * 0.64, y + h - 2, x + w * 0.8, y + h - 2, x + w * 0.84, y + h + 13); }   // ふきだし（side = しっぽ：−1 左下、1 右下）
function toy(kind, x, y, r, col) {       // 小さな物：0 丸　1 四角　2 三角　3 星
  stroke(...mixCol(col, INK, 0.5)); strokeWeight(Math.max(1, r * 0.1)); fill(...col); if (kind === 0) ellipse(x, y, r * 2, r * 2); else if (kind === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.16); else if (kind === 2) triangle(x, y - r, x + r, y + r * 0.8, x - r, y + r * 0.8); else { beginShape(); for (let i = 0; i < 10; i++) { let q = i % 2 ? r * 0.48 : r * 1.08; vertex(x + q * Math.sin((i * Math.PI) / 5), y - q * Math.cos((i * Math.PI) / 5)); } endShape(CLOSE); }
}
// ---- 音の道具（Web Audio）。クリックか Q で始まり、Q で切れる。全体の音量は小さく、上限つき
const MASTER = 0.09;                     // ★ 全体の音量（0.12 より大きくしても 0.12 で止まる）
let audioCtx = null, masterOut = null, soundOn = false;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.12, MASTER), audioCtx.currentTime, 0.04);
}
let liveNotes = [];                      // 鳴っている音（R や Q ですぐ止めるため）
function hushAll() { if (!audioCtx) return; for (let n of liveNotes) { try { n.g.gain.cancelScheduledValues(audioCtx.currentTime); n.g.gain.setTargetAtTime(0, audioCtx.currentTime, 0.02); n.o.stop(audioCtx.currentTime + 0.12); } catch (e) {} } liveNotes = []; }
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; hushAll(); masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.03); } }
function playContour(hz, sec, vol, type) {   // 高さの列 hz を sec 秒で鳴らす（はじめと終わりはなめらかに）
  if (!soundOn || !audioCtx) return; let t = audioCtx.currentTime + 0.02, o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = type || 'triangle'; vol = Math.min(0.8, vol === undefined ? 0.6 : vol); sec = Math.max(0.08, sec);
  hz.forEach((f, i) => { let q = clampv(f, 80, 2000), at = t + (sec * i) / Math.max(1, hz.length - 1); if (i) o.frequency.linearRampToValueAtTime(q, at); else o.frequency.setValueAtTime(q, at); });
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, sec / 3)); g.gain.setValueAtTime(vol, t + sec * 0.7); g.gain.linearRampToValueAtTime(0, t + sec); o.connect(g); g.connect(masterOut.inlet); o.start(t); o.stop(t + sec + 0.05); let me = { o, g }; liveNotes.push(me); o.onended = () => { liveNotes = liveNotes.filter((v) => v !== me); };
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? OKC : [214, 194, 208], 13); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SPOT : [214, 194, 208], 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
