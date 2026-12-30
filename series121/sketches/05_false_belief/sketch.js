// ============================================
// 05 知らないことを知る ─ 見ていない間に、柿が動いた。その人は、前の場所をさがすだろう。ロボットは「本当の場所」と「その人が思っている場所」を、別々の帳面に書く。
// 決まりは 1 つ：その場で見た人の帳面だけを書きかえる。2 段目の帳面「A さんは、B さんがどう思っていると思うか」も、同じ決まりで書ける。
// ずれている人にだけ、そっと教える。知っている人には、言わない。（ロボットが持つのは帳面で、人の心が見えるわけではない）
// 1〜3 柿を動かす（ドラッグでも）　Z 青い人 出入り　X 紫の人 出入り　V 青い人が窓からのぞく　G 青い人がさがす　T 教える・だまる　N 別の話　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const BOX05 = ['かご', '木箱', 'つぼ'], WHO05 = ['青い人', '紫の人'], COL05 = [AOI, SUMIRE], TEL05 = [[0, 1], [1, 0]];
const TALE05 = [                          // ★ 話の筋：[だれ, なに, どこ]
  [[0, 'put', 0], [0, 'out'], [1, 'put', 2], [0, 'in'], [0, 'seek']],
  [[1, 'put', 1], [0, 'out'], [1, 'put', 0], [0, 'window'], [0, 'in'], [0, 'seek']],
  [[0, 'put', 2], [1, 'out'], [0, 'out'], [2, 'put', 1], [1, 'in'], [1, 'seek'], [0, 'in'], [0, 'seek']],
];
let mind05 = null, tell05 = true, tale05 = 0, at05 = 0, tick05 = 0, log05 = [], pos05 = [[0, 0], [0, 0]], talk05 = '', drag05 = false, seek05 = null, fruit05 = null, peek05 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { tell05 = true; tale05 = 0; begin05(); }
function begin05() { mind05 = fresh05(); at05 = 0; tick05 = 0; log05 = ['柿は「かご」にある。2 人とも見ている']; talk05 = ''; seek05 = null; fruit05 = null; pos05 = [[0.36, 0], [0.62, 0]]; }

// ---- 帳面：where = 本当の場所、own[i] = i が思う場所、of[i] = i が「もう 1 人」の思いとして持つ場所。−1 = わからない
function fresh05() { return { where: 0, here: [true, true], own: [0, 0], of: [0, 0] }; }
function event05(m, ev) {                // できごとを 1 つ起こす（元の帳面は変えない）
  let [who, what, box] = ev, q = { where: m.where, here: m.here.slice(), own: m.own.slice(), of: m.of.slice() };
  if (what === 'put') { q.where = box; for (let i = 0; i < 2; i++) if (q.here[i]) { q.own[i] = box; if (q.here[1 - i]) q.of[i] = box; } }
  else if (what === 'out') q.here[who] = false; else if (what === 'in') q.here[who] = true; else if (what === 'window') { if (!q.here[who]) q.own[who] = q.where; }
  else if (what === 'look') { let o = 1 - who, hit = q.where === box; if (hit) q.own[who] = box; else if (q.own[who] === box) q.own[who] = -1; if (q.here[o]) { if (q.own[o] === box) q.of[o] = box; else if (q.of[o] === box) q.of[o] = -1; } }   // 箱を開けて見る。中が見えるのは開けた人だけ
  else if (what === 'tell') { q.own[who] = q.where; let o = 1 - who; if (q.here[o]) { q.of[o] = q.where; q.own[o] = q.where; q.of[who] = q.where; } }   // ロボットが声に出して教える（その場の人は、みんな聞く）
  return q;
}
function wrongs05(m) { return WHO05.map((_, i) => m.own[i] !== m.where); }

function do05(ev, note) { if ((ev[1] === 'in') === mind05.here[ev[0]] && (ev[1] === 'in' || ev[1] === 'out')) return; mind05 = event05(mind05, ev); let n = ev[0] < 2 ? WHO05[ev[0]] : 'ロボット', t = { put: n + 'が、柿を「' + BOX05[ev[2]] + '」へ', out: n + 'が、部屋を出た', in: n + 'が、もどった', window: n + 'が、窓からそっと見た', look: n + 'が、「' + BOX05[ev[2]] + '」を開けた', tell: 'ロボット：柿は「' + BOX05[mind05.where] + '」です' }[ev[1]]; log05.push(note || t); if (log05.length > 9) log05.shift(); if (ev[1] === 'window') peek05 = 1.8; }
function seekStart05(w) { if (!mind05.here[w]) do05([w, 'in']); seek05 = { w, t: 0, stage: 0 }; talk05 = ''; }
function seekGo05(dt) {                  // さがす：思っている箱へ行く。教える設定なら、ずれている人にだけ先に言う
  let s = seek05; if (!s) return; s.t += dt; let b = mind05.own[s.w];
  if (s.stage === 0 && s.t > 0.9) { if (tell05 && b !== mind05.where) { talk05 = 'その柿は「' + BOX05[mind05.where] + '」へ移りました'; do05([s.w, 'tell']); s.t = -0.9; } else { talk05 = b === mind05.where ? '（知っている。言わなくてよい）' : '（ずれている。「' + (BOX05[b] || '?') + '」をさがすはず）'; } s.stage = 1; }
  else if (s.stage === 1 && s.t > 1.9) { b = mind05.own[s.w]; if (b < 0) b = rangeN(3).find((i) => !(s.seen || []).includes(i)); s.box = b; s.seen = (s.seen || []).concat(b); do05([s.w, 'look', b]); s.stage = 2; s.t = 0; }
  else if (s.stage === 2 && s.t > 1.5) { if (mind05.where === s.box) { talk05 = ''; seek05 = null; } else { s.stage = 1; s.t = 0.8; } }
}

function draw() {
  let dt = frameSec(); peek05 = Math.max(0, peek05 - dt); seekGo05(dt); if (autoOn && !seek05) { tick05 += dt; if (tick05 > 2.1) { tick05 = 0; let T = TALE05[tale05 % TALE05.length]; if (at05 < T.length) { let e = T[at05++]; if (e[1] === 'seek') seekStart05(e[0]); else do05(e); } else { tale05++; if (tale05 % 3 === 0) tell05 = !tell05; let k = tale05; begin05(); tale05 = k; } } }
  shojiBg(); hudTitle('知らないことを知る', '1〜3 柿を動かす（ドラッグでも）　Z 青い人 出入り　X 紫の人 出入り　V 青い人が窓からのぞく　G 青い人がさがす　T 教える・だまる　N 別の話　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.64, y0 = 100, h = height - y0 - 40; stage05(30, y0, lw, h); book05(48 + lw, y0, W - lw - 18, h); autoBadge(); drawSelfTest();
}
let spot05 = [];
function kaki05(x, y, s, col, a) { noStroke(); fill(...(col || KAKI), a === undefined ? 255 : a); ellipse(x, y, s, s * 0.86); if (!col) { fill(...KOKE); for (let i = 0; i < 4; i++) { push(); translate(x, y - s * 0.36); rotate(i * 1.57 + 0.4); ellipse(s * 0.13, 0, s * 0.26, s * 0.13); pop(); } } }
function box05(i, x, y, s, open) {       // かご・木箱・つぼ
  noStroke(); fill(...KAGE, 40); ellipse(x + 6, y, s * 1.15, s * 0.16); let c = [KIR, mixCol(KIR, INK, 0.35), mixCol(AOI, INK, 0.35)][i]; fill(...c); if (i === 0) { quad(x - s * 0.5, y - s * 0.55, x + s * 0.5, y - s * 0.55, x + s * 0.38, y, x - s * 0.38, y); stroke(...mixCol(c, INK, 0.3)); strokeWeight(1.5); for (let k = 1; k < 5; k++) line(x - s * (0.5 - 0.025 * k), y - s * 0.55 + k * s * 0.11, x + s * (0.5 - 0.025 * k), y - s * 0.55 + k * s * 0.11); for (let k = -3; k <= 3; k++) line(x + k * s * 0.13, y - s * 0.55, x + k * s * 0.1, y); noStroke(); } else if (i === 1) { rect(x - s * 0.5, y - s * 0.6, s, s * 0.6, 3); stroke(...mixCol(c, INK, 0.35)); strokeWeight(1.5); line(x - s * 0.5, y - s * 0.3, x + s * 0.5, y - s * 0.3); noStroke(); } else { ellipse(x, y - s * 0.34, s * 0.92, s * 0.7); rect(x - s * 0.24, y - s * 0.76, s * 0.48, s * 0.16, 3); }
  fill(...mixCol(c, PANEL, 0.25)); if (i < 2) rect(x - s * 0.54, y - s * (0.68 + (open ? 0.35 : 0)), s * 1.08, s * 0.12, 3); else rect(x - s * 0.28, y - s * (0.84 + (open ? 0.35 : 0)), s * 0.56, s * 0.1, 3); say(BOX05[i], x, y + 24, INK, 15, CENTER);
}
function think05(x, y, w, b, col, ttl) {  // 頭の中の影：思っている箱に、柿の影
  let h = w * 0.42; noStroke(); fill(...PANEL, 235); rect(x - w / 2, y - h, w, h, h * 0.4); ellipse(x - 6, y + 8, 13, 11); ellipse(x - 2, y + 19, 7, 6); say(ttl, x, y - h + 17, col, 12, CENTER); for (let i = 0; i < 3; i++) { let X = x + (i - 1) * w * 0.27, Y = y - h * 0.16; fill(...KAGE, 80); if (i === 2) ellipse(X, Y - w * 0.045, w * 0.13, w * 0.12); else rect(X - w * 0.075, Y - w * 0.1, w * 0.15, w * 0.1, i ? 1 : 4); if (i === b) kaki05(X, Y - w * 0.13, w * 0.1); } if (b < 0) say('?', x, y - h * 0.42, col, 18, CENTER);
}
function stage05(x, y, w, h) {
  sheet(x, y, w, h); let m = mind05, fl = y + h * 0.76, wall = x + w * 0.22, S = h * 0.36; clipBox(x + 10, y + 10, w - 20, h - 20, 4, () => {
    noStroke(); fill(205, 218, 224); rect(x, y, w * 0.24, h); fill(...KOKE, 150); for (let i = 0; i < 6; i++) ellipse(x + 14 + i * 26, fl + 4, 60, 40 + 13 * (i % 3)); fill(192, 200, 170); rect(x, fl, w * 0.24, h); fill(236, 230, 216); rect(wall, y, w, h); fill(214, 208, 180); rect(wall, fl, w, h); fill(...mixCol(INK, KIR, 0.35)); rect(wall - 5, y, 10, h); rect(wall, y + h * 0.1, w, 7); rect(wall, fl - 3, w, 5);
    let wx = x + w * 0.42, wy = y + h * 0.16; fill(205, 218, 224); rect(wx, wy, w * 0.2, h * 0.2); if (peek05 > 0) personSide(wx + w * 0.1, wy + h * 0.4, S * 1.02, COL05[0], 0, null); fill(...mixCol(INK, KIR, 0.35)); rect(wx - 5, wy + h * 0.2, w * 0.2 + 10, 8); rect(wx - 5, wy - 6, w * 0.2 + 10, 7); rect(wx - 5, wy, 6, h * 0.2); rect(wx + w * 0.2 - 1, wy, 6, h * 0.2); fill(236, 230, 216); rect(wx - 20, wy + h * 0.2 + 8, w * 0.24, fl - 3 - wy - h * 0.2 - 8);
  });
  spot05 = BOX05.map((_, i) => [x + w * (0.4 + 0.2 * i), y + h * 0.88]); let out = seek05 && seek05.stage === 2 ? seek05.box : -1;
  let tgt = WHO05.map((_, i) => (!m.here[i] ? [x + w * (0.07 + 0.08 * i), fl + 6] : seek05 && seek05.w === i && seek05.stage >= 1 && (seek05.stage === 2 || seek05.t > 0.4) ? [(spot05[Math.max(0, seek05.stage === 2 ? seek05.box : m.own[i])] || spot05[1])[0] - 34, fl + 10] : [x + w * (i ? 0.72 : 0.32), fl + 6])); pos05 = pos05.map((p, i) => { let q = p[1] ? p : tgt[i], d = tgt[i][0] - q[0], v = frameSec() * w * 0.42; return [Math.abs(d) < v ? tgt[i][0] : q[0] + Math.sign(d) * v, tgt[i][1]]; });
  WHO05.forEach((n, i) => { if (i === 0 && peek05 > 0) return; let mv = Math.abs(tgt[i][0] - pos05[i][0]) > 1; personSide(pos05[i][0], pos05[i][1], S, COL05[i], mv ? Math.sign(tgt[i][0] - pos05[i][0]) : m.here[i] ? (i ? -1 : 1) : -1, mv ? pos05[i][0] * 0.09 : null); });
  robotSide(x + w * 0.9, fl + 14, h * 0.24, -1, 0.85); BOX05.forEach((_, i) => box05(i, ...spot05[i], h * 0.12, i === out || (drag05 && Math.abs(mouseX - spot05[i][0]) < w * 0.09)));
  let f = [spot05[m.where][0], spot05[m.where][1] - h * 0.2]; if (!fruit05) fruit05 = f.slice(); fruit05 = drag05 ? [mouseX, mouseY] : fruit05.map((v, i) => v + (f[i] - v) * Math.min(1, frameSec() * 6)); kaki05(fruit05[0], fruit05[1], h * 0.062); noFill(); stroke(...KAKID); strokeWeight(1.5); ellipse(fruit05[0], fruit05[1], h * 0.09, h * 0.09);
  WHO05.forEach((n, i) => { if (peek05 > 0 && i === 0) return; think05(clampv(pos05[i][0] + (m.here[i] ? 0 : i ? 40 : 6), x + 74, x + w - 70), pos05[i][1] - S - 22 - (m.here[i] ? 0 : i * 74), 128, m.own[i], COL05[i], n + 'の思い'); }); if (talk05 && seek05) sayTag(talk05, x + w * 0.86, fl + 6 - h * 0.23, INK, PALK); say('丸の中の柿 = 本当の場所（人には見えない）', x + w - 22, y + h - 18, DIMC, 12, RIGHT);
}
function book05(x, y, w, h) {
  sheet(x, y, w, h, 'ロボットの帳面'); let m = mind05, R = [['本当の場所', m.where, INK], ['青い人が思う場所', m.own[0], AOID], ['紫の人が思う場所', m.own[1], SUMIRE], ['青い人が思う「紫の人の思い」', m.of[0], AOID], ['紫の人が思う「青い人の思い」', m.of[1], SUMIRE]], bw = (w - 36) / 3, rh = Math.min(62, h * 0.105), Y = y + 48; BOX05.forEach((n, i) => say(n, x + 18 + (i + 0.5) * bw, Y, DIMC, 13, CENTER));
  R.forEach(([n, b, c], r) => { let Y1 = Y + 14 + r * rh, bad = r > 0 && b !== (r < 3 ? m.where : m.own[r === 3 ? 1 : 0]); say(n, x + 18, Y1 + 12, c, 13); if (bad) say('ずれ', x + w - 18, Y1 + 12, BADC, 13, RIGHT); for (let i = 0; i < 3; i++) { stroke(...(bad ? BADC : LINEC)); strokeWeight(1); fill(...(r ? [240, 238, 232] : PANEL)); rect(x + 18 + i * bw + 3, Y1 + 18, bw - 6, rh - 26, 3); if (i === b) kaki05(x + 18 + (i + 0.5) * bw, Y1 + 18 + (rh - 26) / 2, Math.min(26, rh - 32), r ? KAGE : null, r ? 170 : 255); } if (b < 0) say('わからない', x + w / 2, Y1 + 16 + (rh - 20) / 2 + 3, DIMC, 13, CENTER); });
  let y2 = Y + 30 + 5 * rh; noStroke(); fill(...(tell05 ? PALK : [232, 230, 224])); rect(x + 14, y2, w - 28, 30, 4); say(tell05 ? 'T 教える：ずれている人にだけ、先に言う' : 'T だまる：さがす場所を、予想するだけ', x + 26, y2 + 20, tell05 ? KAKID : DIMC, 13); say('できごと', x + 18, y2 + 56, INK, 14); let n = Math.max(1, Math.floor((y + h - y2 - 66) / 19)); log05.slice(-n).forEach((s, i, a) => sayFit(s, x + 18, y2 + 77 + i * 19, w - 36, i === a.length - 1 ? INK : DIMC, 13));
}
function mousePressed() { if (fruit05 && Math.hypot(mouseX - fruit05[0], mouseY - fruit05[1]) < 34) { drag05 = true; autoOn = false; seek05 = null; } return false; }
function mouseReleased() { if (drag05) { drag05 = false; let i = argMax(spot05.map((s) => -Math.abs(s[0] - mouseX))); put05(i); } }
function put05(b) { seek05 = null; let w = mind05.here[1] ? 1 : mind05.here[0] ? 0 : 2; do05([w, 'put', b]); }
function keyPressed() {
  if (commonKey('false-belief', restart05)) return false; let k = key.toLowerCase(), io = (i) => { seek05 = null; do05([i, mind05.here[i] ? 'out' : 'in']); };
  if (key >= '1' && key <= '3') put05(+key - 1); else if (k === 'z') io(0); else if (k === 'x') io(1); else if (k === 'v') { seek05 = null; if (mind05.here[0]) do05([0, 'out']); do05([0, 'window']); } else if (k === 'g') seekStart05(0); else if (k === 't') tell05 = !tell05; else if (k === 'n') { let q = (tale05 + 1) % 3; begin05(); tale05 = q; autoOn = true; return false; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. Z で青い人を外へ出し、3 で柿をつぼへ。Z でもどして G。青い人は、どこを開ける？
// 2. 同じことを、V（窓からのぞく）を入れてやってみよう。青い人はもう知っている。紫の人の帳面は？
// 3. T でだまるにすると、ロボットは予想だけする。教えるのと、だまって見ているの、どちらがいつ親切？
// 4. 「知っていることを言われる」と、どんな感じがする？ ロボットが何でも言わない方がよい場面は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(15); let run = (L) => L.reduce((m, e) => event05(m, e), fresh05()), a = run([[0, 'put', 0], [0, 'out'], [1, 'put', 2]]); check('見ていない間に動くと、その人の思いだけがずれる', a.own[0] === 0 && a.own[1] === 2 && a.where === 2); check('窓から見ると、ずれは消える', run([[0, 'out'], [1, 'put', 2], [0, 'window']]).own[0] === 2);
  let c = run([[0, 'out'], [1, 'put', 2], [0, 'window']]); check('そっと見たときは、紫の人の「青い人の思い」は古いまま', c.of[1] === 0 && c.own[0] === 2); check('動かしてもどしたなら、見ていなくても思いは当たっている', !wrongs05(run([[0, 'out'], [1, 'put', 2], [1, 'put', 0]]))[0]);
  let ok = true, tellOk = true, lookOk = true, seen = 0; for (let r = 0; r < 400; r++) { let L = [], m = fresh05(), last = [0, 0]; for (let i = 0; i < 12; i++) { let w = rndInt(2), t = rndInt(4), e = t === 0 ? [w, m.here[w] ? 'out' : 'in'] : t === 3 ? [w, 'window'] : [2, 'put', rndInt(3)]; m = event05(m, e); L.push(e); if (e[1] === 'put') for (let j = 0; j < 2; j++) if (m.here[j]) last[j] = e[2]; if (e[1] === 'window' && !m.here[w]) last[w] = m.where; if (m.own[0] !== last[0] || m.own[1] !== last[1]) ok = false; if (wrongs05(m)[0]) seen++; } let q = event05(m, [0, 'tell']); if (q.own[0] !== m.where) tellOk = false; let b = m.own[0], z = event05(m, [0, 'look', b]); if (b === m.where ? z.own[0] !== b : z.own[0] !== -1) lookOk = false; }
  check('思いは、いつも「最後に見た場所」（400 の話、4800 のできごと）', ok && seen > 500); check('教えたあとは、本当の場所と同じになる', tellOk); check('思っていた箱が空なら「わからない」に変わる', lookOk); let m0 = fresh05(), s = JSON.stringify(m0); event05(m0, [1, 'put', 2]); check('予想のために帳面をためし書きしても、元の帳面は変わらない', JSON.stringify(m0) === s); rngPop(); reportSelfTest();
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
function angDiff(a, b) { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d <= -Math.PI) d += 2 * Math.PI; return d; }   // 向きの差（−π〜π）
let shojiPic = null;
function shojiBg() {                     // 障子ごしの光：紙、組子の影、枝の影（大きさが変わったときだけ描き直す）
  if (!shojiPic || shojiPic.width !== width || shojiPic.height !== height) {
    if (shojiPic) shojiPic.remove(); shojiPic = createGraphics(width, height); shojiPic.background(...WASHI); let c = shojiPic.drawingContext, W = width, H = height, g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,252,242,0.9)'); g.addColorStop(1, 'rgba(196,200,210,0.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(66,72,94,0.075)'; for (let x = W * 0.045; x < W; x += W / 11) c.fillRect(x, 0, 7, H); for (let y = 24; y < H; y += H / 5.6) c.fillRect(0, y, W, 6);
    let twig = (x, y, a, L, w) => { if (L < 24) return; let X = x + L * Math.cos(a), Y = y + L * Math.sin(a); c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (L < 30) { c.beginPath(); c.ellipse(X, Y, 17, 6, a + 0.5, 0, 7); c.fill(); } twig(X, Y, a + 0.5, L * 0.66, w * 0.66); twig(X, Y, a - 0.32, L * 0.8, w * 0.66); };
    c.strokeStyle = c.fillStyle = 'rgba(66,72,94,0.055)'; c.lineCap = 'round'; twig(W + 10, H * 0.02, 2.75, W * 0.12, 13);
  }
  image(shojiPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな障子の印）と、操作の説明
  noStroke(); fill(...INK); rect(28, 20, 22, 26, 2); fill(...PANEL); for (let i = 0; i < 4; i++) rect(30.5 + (i % 2) * 9, 22.5 + (i >> 1) * 11, 8, 10); fill(...KAKI); rect(39.5, 33.5, 8, 10); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い紙と、やわらかい影（ttl = 見出し）
  noStroke(); fill(...KAGE, 22); rect(x + 7, y + 8, w, h, 4); fill(...KAGE, 26); rect(x + 3, y + 4, w, h, 4); fill(...PANEL); rect(x, y, w, h, 4);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
// ---- 部屋を上から見る：v = { x, y, k }。(x, y) = 部屋の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 部屋（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function tatami(b, v, wm, hm) {          // たたみの部屋（広さ wm × hm メートル、1 枚は 2 × 1 m）
  noStroke(); fill(214, 214, 186); rect(mX(v, 0), mY(v, 0), wm * v.k, hm * v.k); let c = drawingContext; c.save(); c.beginPath(); c.rect(mX(v, 0), mY(v, 0), wm * v.k, hm * v.k); c.clip();
  for (let j = 0; j < hm; j++) for (let i = -1; i < wm / 2 + 1; i++) { let x = i * 2 + (j % 2), X = mX(v, x), Y = mY(v, j); c.fillStyle = (i + j) % 2 ? 'rgba(255,255,240,0.16)' : 'rgba(120,128,90,0.05)'; c.fillRect(X, Y, 2 * v.k, v.k); c.fillStyle = 'rgba(70,84,84,0.42)'; c.fillRect(X, Y, 2 * v.k, 0.045 * v.k); c.fillRect(X, Y + 0.955 * v.k, 2 * v.k, 0.045 * v.k); } c.restore();
}
function lightGrid(v, wm, hm) { noStroke(); fill(255, 250, 232, 46); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) quad(mX(v, wm * (0.12 + 0.13 * i) + j * hm * 0.1), mY(v, hm * (0.08 + 0.2 * j)), mX(v, wm * (0.235 + 0.13 * i) + j * hm * 0.1), mY(v, hm * (0.08 + 0.2 * j)), mX(v, wm * (0.235 + 0.13 * i) + (j + 0.9) * hm * 0.1), mY(v, hm * (0.26 + 0.2 * j)), mX(v, wm * (0.12 + 0.13 * i) + (j + 0.9) * hm * 0.1), mY(v, hm * (0.26 + 0.2 * j))); }   // 床に落ちる、障子ごしの光
// ---- 絵の道具：人（青ねずみ）とロボット（あんどんの形）。Top = 上から、Side = 横から。th = 向き（ラジアン）
function castShade(x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = css(KAGE, 0.2); c.lineCap = 'round'; c.lineWidth = r * 1.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 2.6, y + r * 1.8); c.stroke(); c.restore(); }
function personTop(x, y, th, k, col, gait) {   // 上から見た人。(x, y) = 画面の場所、k = 1 m のピクセル数、gait = 足の動き
  castShade(x, y, 0.18 * k); push(); translate(x, y); rotate(th); noStroke(); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.14 * k; fill(...INK); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || AOI)); ellipse(0, 0, 0.29 * k, 0.54 * k); fill(56, 52, 56); ellipse(0.01 * k, 0, 0.25 * k, 0.24 * k); fill(...PANEL); triangle(0.22 * k, 0, 0.1 * k, -0.06 * k, 0.1 * k, 0.06 * k); pop();
}
function robotTop(x, y, th, k, lit) {    // 上から見たロボット：四角いあんどん。lit = 明かりの強さ 0〜1
  castShade(x, y, 0.25 * k); if (lit === undefined) lit = 0.7; let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y, 0.1 * k, x, y, 0.62 * k); g.addColorStop(0, 'rgba(255,190,110,' + 0.6 * lit + ')'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 0.62 * k, 0, 7); c.fill(); c.restore();
  push(); translate(x, y); rotate(th); noStroke(); fill(...INK); rect(-0.27 * k, -0.27 * k, 0.54 * k, 0.54 * k, 0.09 * k); fill(...mixCol(KAKI, [255, 214, 150], lit * 0.5)); rect(-0.22 * k, -0.22 * k, 0.44 * k, 0.44 * k, 0.05 * k); fill(...INK); rect(-0.22 * k, -0.02 * k, 0.3 * k, 0.04 * k); rect(0.08 * k, -0.22 * k, 0.05 * k, 0.44 * k); fill(255, 250, 230); ellipse(0.17 * k, -0.1 * k, 0.07 * k, 0.1 * k); ellipse(0.17 * k, 0.1 * k, 0.07 * k, 0.1 * k); pop();
}
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。(x, y) = 足もと、s = 高さ、dir = −1 左向き、1 右向き、0 正面、2 うしろ姿
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.11, back = dir === 2, d = back ? 0 : dir || 0; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.075); line(x - s * 0.03, y - s * 0.36, x - s * 0.05 - q, y - s * 0.03); line(x + s * 0.03, y - s * 0.36, x + s * 0.05 + q, y - s * 0.03); noStroke();
  fill(...(col || AOI)); beginShape(); vertex(x - s * 0.1, y - s * 0.76); vertex(x + s * 0.1, y - s * 0.76); vertex(x + s * 0.16, y - s * 0.28); vertex(x - s * 0.16, y - s * 0.28); endShape(CLOSE); stroke(...mixCol(col || AOI, INK, 0.25)); strokeWeight(s * 0.06); line(x + d * s * 0.02, y - s * 0.68, x + d * s * 0.09 + q * 0.6, y - s * 0.4); noStroke();
  fill(238, 208, 182); ellipse(x, y - s * 0.87, s * 0.2, s * 0.23); fill(56, 52, 56); if (back) ellipse(x, y - s * 0.88, s * 0.22, s * 0.23); arc(x - d * s * 0.012, y - s * 0.885, s * 0.22, s * 0.23, Math.PI, 2 * Math.PI); if (d) triangle(x - d * s * 0.108, y - s * 0.885, x - d * s * 0.108, y - s * 0.78, x - d * s * 0.01, y - s * 0.885);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：車のついた、あんどん
  let d = dir || 0, w = s * 0.46; if (lit === undefined) lit = 0.7; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.6, s * 0.08); let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y - s * 0.5, s * 0.1, x, y - s * 0.5, s * 0.75); g.addColorStop(0, 'rgba(255,186,104,' + 0.5 * lit + ')'); g.addColorStop(1, 'rgba(255,186,104,0)'); c.fillStyle = g; c.fillRect(x - s, y - s * 1.3, s * 2, s * 1.4); c.restore();
  fill(...INK); ellipse(x - w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); ellipse(x + w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); rect(x - w * 0.56, y - s * 0.16, w * 1.12, s * 0.08, 3); rect(x - w * 0.5, y - s * 0.86, w, s * 0.72, 4); rect(x - w * 0.6, y - s * 0.9, w * 1.2, s * 0.07, 3); fill(...mixCol(KAKI, [255, 216, 156], lit * 0.75)); rect(x - w * 0.42, y - s * 0.81, w * 0.84, s * 0.62, 2);
  stroke(...INK, 120); strokeWeight(1.2); line(x - w * 0.42, y - s * 0.4, x + w * 0.42, y - s * 0.4); line(x - w * 0.14, y - s * 0.4, x - w * 0.14, y - s * 0.19); line(x + w * 0.14, y - s * 0.4, x + w * 0.14, y - s * 0.19); noStroke(); fill(...INK); ellipse(x + d * w * 0.16 - w * 0.16, y - s * 0.6, s * 0.05, s * 0.1); ellipse(x + d * w * 0.16 + w * 0.16, y - s * 0.6, s * 0.05, s * 0.1);
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 4); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function beliefBars(x, y, w, h, b, names, cols, mark) {   // 推定（確率）を影の柱で。mark = 本当の番号
  let n = b.length, bw = w / n; for (let i = 0; i < n; i++) { noStroke(); fill(...KAGE, 20); rect(x + i * bw + 3, y, bw - 6, h, 2); fill(...cols[i % cols.length]); let hh = Math.max(2, h * b[i]); rect(x + i * bw + 3, y + h - hh, bw - 6, hh, 2); say(names[i], x + (i + 0.5) * bw, y + h + 16, i === mark ? INK : DIMC, 12, CENTER); if (i === mark) { noFill(); stroke(...INK); strokeWeight(1.6); rect(x + i * bw + 3, y, bw - 6, h, 2); } }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKID : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
