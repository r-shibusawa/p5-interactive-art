// ============================================
// 12 なぜそうしたの？ ─ お茶を運ぶロボットに「なぜ庭を通らないの？」と聞く。答えは「もし○○なら、庭を通りました」。計画が変わる、いちばん少ない条件をさがして、短い理由にする。
// 道ごとの手間 = 長さ + いまの条件で増える分。いちばん小さい道を選ぶ。条件を 1 つ、だめなら 2 つ…と裏返して、聞かれた道がいちばんになる組を、少ない方から全部調べる。
// 6 つの条件の 64 通りを全部調べるので、理由はかならず本当。どう裏返しても選ばれない道なら「どの条件でも選びません」と答える。手間の数は、この教材で決めた模型。
// 1〜6 条件を裏返す　← → たずねる道（クリックでも）　W 理由の世界をのぞく　N 別の日　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const PATH12 = ['庭の飛び石', '縁側', '廊下', '台所'], LEN12 = [4, 5.5, 6, 8.5], COLP12 = [KOKE, KARASHI, AOI, SUMIRE];   // ★ 道と、その長さ（模型）
const IF12 = [                           // ★ 条件：[あるとき, ないとき, 道ごとに増える手間]
  ['雨がふっている', '雨がやんでいる', [6, 2, 0, 0]], ['熱いお茶を持っている', '持ち物が冷たい', [3, 0.4, 0, 1]], ['廊下で昼寝の人がいる', '廊下にだれもいない', [0, 0.8, 5, 0]],
  ['縁側にお客さんがいる', '縁側が空いている', [0.5, 4, 0, 0]], ['台所の床がぬれている', '台所の床がかわいている', [0, 0, 0, 5]], ['外が暗い', '外が明るい', [2.5, 0.7, 0.2, 0]]];
let now12 = [], ask12 = 0, peek12 = false, seed12 = 1, clock12 = 0, walk12 = 0, why12 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { now12 = [true, true, false, true, false, false]; ask12 = 0; peek12 = false; seed12 = 1; clock12 = 0; think12(); }

// ---- 計画と、くらべて作る理由
function costs12(on) { return LEN12.map((L, r) => L + sumOf(IF12.map((c, i) => (on[i] ? c[2][r] : 0)))); }
function plan12(on) { let c = costs12(on), b = 0; for (let i = 1; i < 4; i++) if (c[i] < c[b]) b = i; return b; }        // いちばん手間の小さい道（同じなら番号の小さい道）
function bitsOn12(k) { let n = 0; while (k) { n += k & 1; k >>= 1; } return n; }
function reason12(on, want) {            // want がいちばんになる、いちばん少ない裏返し。同じ数なら全部返す
  if (plan12(on) === want) return { size: 0, sets: [[]] }; let best = 99, sets = []; for (let k = 1; k < 64; k++) { let n = bitsOn12(k); if (n > best) continue; if (plan12(on.map((v, i) => (k & (1 << i) ? !v : v))) === want) { if (n < best) { best = n; sets = []; } sets.push(rangeN(6).filter((i) => k & (1 << i))); } } return sets.length ? { size: best, sets } : { size: -1, sets: [] };
}
function flip12(on, set) { return on.map((v, i) => (set.includes(i) ? !v : v)); }
function words12(on, set) { return 'もし' + set.map((i) => IF12[i][on[i] ? 1 : 0]).join('、しかも') + 'なら'; }
function tell12(on, want) { let w = reason12(on, want), p = plan12(on); if (w.size === 0) return ['ちょうど、' + PATH12[want] + 'を通ります', 'いまの条件では、いちばん手間が小さいからです']; if (w.size < 0) return ['どの条件を変えても、' + PATH12[want] + 'は通りません', 'いつも、もっと手間の小さい道があるからです']; return [words12(on, w.sets[0]) + '、', PATH12[want] + 'を通りました（いまは' + PATH12[p] + '）']; }
function think12() { why12 = reason12(now12, ask12); walk12 = 0; }

function draw() {
  let dt = frameSec(); walk12 += dt; if (autoOn) { let a = Math.floor(clock12 / 5.2); clock12 += dt; let b = Math.floor(clock12 / 5.2); peek12 = clock12 % 5.2 > 2.8; if (a !== b) { if (b % 3 === 0) { seed12++; day12(); } let p = plan12(now12); do ask12 = (ask12 + 1) % 4; while (ask12 === p); think12(); } }
  shojiBg(); hudTitle('なぜそうしたの？', '1〜6 条件を裏返す　← → たずねる道（クリックでも）　W 理由の世界をのぞく　N 別の日　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.6, h = height - 124; house12(30, 84, lw, h); side12(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function day12() { rngPush(7000 + seed12); now12 = rangeN(6).map(() => rnd() < 0.45); rngPop(); }
let route12 = [], card12 = [];
function house12(x, y, w, h) {            // 家の見取り図：左の台所から、右のお客さんへ、4 本の道
  sheet(x, y, w, h); let set = why12.sets[0] || [], see = peek12 && why12.size > 0, on = see ? flip12(now12, set) : now12, p = plan12(on), X0 = x + w * 0.13, X1 = x + w * 0.87, my = y + h * 0.44, H = h * 0.69, wet = on[0], dark = on[5]; route12 = [[0.12], [0.37], [0.62], [0.87]].map(([v], i) => { let Y = y + 14 + H * v; return [[X0, my], [x + w * 0.22, Y], [x + w * 0.78, Y], [X1, my]]; });
  clipBox(x + 10, y + 10, w - 20, H + 8, 4, () => {
    noStroke(); fill(...(dark ? [116, 128, 116] : [196, 208, 176])); rect(x, y, w, h); fill(...(dark ? [160, 142, 118] : [214, 186, 146])); rect(x, y + 14 + H * 0.25, w, H * 0.25); fill(236, 230, 214); rect(x, y + 14 + H * 0.5, w, h); fill(206, 190, 166); rect(x, y + 14 + H * 0.53, w, H * 0.19); fill(220, 216, 206); rect(x, y + 14 + H * 0.76, w, H * 0.3); fill(...INK, 200); for (let v of [0.25, 0.5, 0.74]) rect(x, y + 12 + H * v, w, 4);
    for (let i = 0; i < 9; i++) { fill(150, 148, 142); ellipse(x + w * (0.24 + 0.065 * i), y + 14 + H * 0.12 + (i % 2) * 8, w * 0.045, H * 0.06); } for (let i = 0; i < 5; i++) { fill(...KOKE, 190); ellipse(x + w * (0.16 + 0.19 * i), y + 22 + (i % 2) * 14, 58, 36); } if (wet) { stroke(120, 146, 176, 190); strokeWeight(1.6); let t = millis() / 1000; for (let i = 0; i < 60; i++) { let X = x + ((i * 0.618) % 1) * w, Y = y + ((i * 0.37 + t * 0.9) % 1) * H * 0.25; line(X, Y, X - 3, Y + 11); } noStroke(); } if (on[4]) { fill(120, 160, 194, 150); for (let i = 0; i < 5; i++) ellipse(x + w * (0.34 + 0.09 * i), y + 14 + H * (0.87 + 0.03 * (i % 2)), 62, 16); } if (dark) { fill(30, 34, 60, 70); rect(x, y, w, H * 0.5 + 12); } });
  let tag = [0.12, 0.37, 0.62, 0.87]; route12.forEach((R, i) => { let ch = i === p, asked = i === ask12, c = drawingContext; c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; if (asked) c.setLineDash([3, 11]); c.strokeStyle = css(ch ? KAKI : asked ? KAKID : COLP12[i], ch ? 0.95 : asked ? 0.9 : 0.35); c.lineWidth = ch ? 8 : asked ? 5 : 3; c.beginPath(); R.forEach((q, j) => (j ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); c.restore(); let Y = R[1][1]; noStroke(); textSize(14); let s = PATH12[i], ww = textWidth(s) + 20; fill(...PANEL, 235); rect(x + w * 0.24 - 8, Y - 32, ww, 22, 4); say(s, x + w * 0.24 + 2, Y - 16, ch ? KAKID : INK, 14); });
  if (on[2]) { let X = x + w * 0.56, Y = route12[2][1][1] + 4; noStroke(); fill(...SUMIRE); rect(X - 34, Y - 10, 60, 20, 9); fill(238, 208, 182); ellipse(X + 34, Y, 18, 18); fill(56, 52, 56); arc(X + 36, Y, 19, 19, -1.57, 1.57); say('すう…', X + 40, Y - 14, DIMC, 13); } if (on[3]) for (let i = 0; i < 2; i++) personSide(x + w * (0.55 + 0.07 * i), route12[1][1][1] + 12, H * 0.2, FIVE[2 + i], i ? -1 : 1, null);
  let R = route12[p], L = [], tot = 0; for (let i = 1; i < 4; i++) { let d = Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); L.push(d); tot += d; } let s = (Math.min(1, ((see ? Math.max(0, walk12 - 0.4) : walk12) % 4.6) / 3.8)) * tot, q = R[3], i = 0; while (i < 3 && s > L[i]) s -= L[i++]; if (i < 3) q = [R[i][0] + ((R[i + 1][0] - R[i][0]) * s) / L[i], R[i][1] + ((R[i + 1][1] - R[i][1]) * s) / L[i]]; personSide(x + w * 0.93, my + H * 0.14, H * 0.3, AOI, -1, null); robotSide(q[0], q[1] + H * 0.09, H * 0.2, 1, dark ? 1 : 0.7); if (on[1]) { noFill(); stroke(...PANEL); strokeWeight(2); for (let j = -1; j <= 1; j++) line(q[0] + j * 6, q[1] - H * 0.12, q[0] + j * 6 + 2, q[1] - H * 0.16); } if (see) say('もしもの世界', x + w - 28, y + 38, BADC, 16, RIGHT);
  let ty = y + H + 28, T = tell12(now12, ask12); sayBubble12(x + 90, ty, w * 0.56, 34, PALA, 'なぜ「' + PATH12[ask12] + '」を通らないの？', AOID, 15); personSide(x + 52, ty + 46, 54, AOI, 1, null); let by = ty + 52; sayBubble12(x + w * 0.2, by, w * 0.66, 62, PALK, T[0], KAKID, 17, T[1]); robotSide(x + w - 56, by + 62, 62, -1, 0.9); if (why12.sets.length > 1) sayFit('ほかにも、同じ少なさの理由が ' + (why12.sets.length - 1) + ' 通り：' + words12(now12, why12.sets[1]), x + w * 0.2 + 4, by + 84, w * 0.78 - 20, DIMC, 13); else say(why12.size > 1 ? '1 つだけ変えても、計画は変わらない。' + why12.size + ' つそろって、はじめて変わる' : ' ', x + w * 0.2 + 4, by + 84, DIMC, 13);
}
function sayBubble12(x, y, w, h, c, s, col, sz, s2) { noStroke(); fill(...c); rect(x, y, w, h, 6); sayFit(s, x + 16, y + (s2 ? 26 : 23), w - 28, col, sz); if (s2) sayFit(s2, x + 16, y + 48, w - 28, INK, 14); }
function side12(x, y, w, h) {
  let set = why12.sets[0] || [], see = peek12 && why12.size > 0, on = see ? flip12(now12, set) : now12; sheet(x, y, w, h, see ? 'もしもの世界の条件' : 'いまの条件（クリックで裏返す）'); card12 = []; IF12.forEach((c, i) => { let b = [x + 14 + (i % 2) * ((w - 28) / 2 + 3), y + 40 + Math.floor(i / 2) * 38, (w - 28) / 2 - 3, 32]; card12.push(b); let key2 = set.includes(i) && why12.size > 0; noStroke(); fill(...(on[i] ? AOI : [240, 238, 232])); rect(...b, 4); if (key2) { noFill(); stroke(...KAKI); strokeWeight(3); rect(...b, 4); } sayFit(i + 1 + ' ' + c[on[i] ? 0 : 1], b[0] + 9, b[1] + 21, b[2] - 14, on[i] ? PANEL : DIMC, 13); });
  let y2 = y + 180, C = costs12(on), p = argMax(C.map((v) => -v)), mx = 22, bw = w - 176; say('道ごとの手間（うすい所 = 長さ、こい所 = 条件の分）', x + 16, y2, INK, 13); PATH12.forEach((n, r) => { let Y = y2 + 24 + r * 30, X = x + 104; say(n, x + 16, Y + 6, r === p ? KAKID : INK, 13); noStroke(); fill(...mixCol(COLP12[r], PANEL, 0.6)); rect(X, Y - 8, (LEN12[r] / mx) * bw, 18, 2); let at = (LEN12[r] / mx) * bw; IF12.forEach((c, i) => { if (!on[i] || !c[2][r]) return; let ww = (c[2][r] / mx) * bw; fill(...COLP12[r]); rect(X + at, Y - 8, ww - 1, 18, 1); if (ww > 14) say(String(i + 1), X + at + ww / 2, Y + 6, PANEL, 12, CENTER); at += ww; }); say(fmtN(C[r], 1) + (r === p ? ' ◀' : ''), X + at + 8, Y + 6, r === p ? KAKID : DIMC, 13); });
  let y3 = y2 + 168, cs = Math.min((w - 40) / 16, (y + h - y3 - 90) / 4), cur = sumOf(now12.map((v, i) => (v ? 1 << i : 0))), alt = set.length ? sumOf(flip12(now12, set).map((v, i) => (v ? 1 << i : 0))) : -1; say('64 通りの世界で、選ばれる道', x + 16, y3, INK, 14); let cnt = [0, 0, 0, 0], ox = x + 20; for (let k = 0; k < 64; k++) { let r = plan12(rangeN(6).map((i) => !!(k & (1 << i)))), X = ox + (k % 16) * cs, Y = y3 + 12 + Math.floor(k / 16) * cs; cnt[r]++; noStroke(); fill(...COLP12[r], 215); rect(X + 1, Y + 1, cs - 2, cs - 2, 2); if (k === cur || k === alt) { noFill(); stroke(...(k === cur ? INK : KAKI)); strokeWeight(3); rect(X + 1, Y + 1, cs - 2, cs - 2, 2); } }
  let y4 = y3 + 12 + 4 * cs + 22; PATH12.forEach((n, i) => { let X = x + 18 + (i % 2) * (w / 2 - 10), Y = y4 + Math.floor(i / 2) * 20; noStroke(); fill(...COLP12[i]); rect(X, Y - 10, 11, 11, 2); say(n + '：' + cnt[i], X + 18, Y, INK, 13); }); say('黒いわく = いま、柿色のわく = 理由の世界', x + 18, y4 + 42, DIMC, 12);
}
function mousePressed() { let i = card12.findIndex((b) => inBox(mouseX, mouseY, b)); if (i >= 0) { autoOn = false; peek12 = false; now12 = now12.map((v, j) => (j === i ? !v : v)); think12(); return false; } let r = route12.findIndex((R) => mouseX > R[1][0] - 30 && mouseX < R[2][0] + 30 && Math.abs(mouseY - R[1][1]) < 34); if (r >= 0) { autoOn = false; ask12 = r; peek12 = false; think12(); } return false; }
function keyPressed() {
  if (commonKey('explain-plan', restart12)) return false;
  if (key >= '1' && key <= '6') { let j = +key - 1; now12 = now12.map((v, i) => (i === j ? !v : v)); peek12 = false; think12(); } else if (key === RIGHT_ARROW) { ask12 = (ask12 + 1) % 4; peek12 = false; think12(); } else if (key === LEFT_ARROW) { ask12 = (ask12 + 3) % 4; peek12 = false; think12(); } else if (key === 'w' || key === 'W') peek12 = !peek12; else if (key === 'n' || key === 'N') { seed12++; day12(); think12(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 条件をいじって、理由が 2 つ必要になる日を見つけよう
// 2. 「条件を全部言う」説明と、「決め手だけ」の説明。聞くなら、どちらがよい？ いつも？
// 3. LEN12 の台所を 14 にすると、「どの条件でも選びません」が出る。それは、よい答え？
// 4. ロボットの理由が本当かどうか、W で確かめられる。確かめられない理由と、何がちがう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let real = true, least = true, none = true, sizes = [0, 0, 0, 0, 0, 0, 0], full = 0; for (let k = 0; k < 64; k++) for (let w = 0; w < 4; w++) { let on = rangeN(6).map((i) => !!(k & (1 << i))), r = reason12(on, w); if (r.size === 0) { full++; if (plan12(on) !== w) real = false; continue; } if (r.size < 0) { for (let q = 0; q < 64; q++) if (plan12(rangeN(6).map((i) => !!(q & (1 << i)))) === w) none = false; continue; } sizes[r.size]++; for (let s of r.sets) { if (plan12(flip12(on, s)) !== w || s.length !== r.size) real = false; for (let q = 0; q < (1 << s.length) - 1; q++) if (plan12(flip12(on, s.filter((_, i) => q & (1 << i)))) === w) least = false; } }
  check('名前をあげた条件を裏返すと、計画が本当に、聞かれた道に変わる（全 256 問）', real); check('理由から 1 つでも抜くと、もう変わらない（むだな条件がない）', least); check('「どの条件でも」と答えるのは、64 通りのどこでも選ばれない道だけ', none); check('理由が 1 つで足りる問いも、2 つ要る問いもある', sizes[1] > 20 && sizes[2] > 10); check('いま通る道を聞いたら、理由は 0 こ（どの世界でも道は 1 つ）', full === 64);
  let on = [true, true, false, true, false, false], c = costs12(on); check('手間は、長さと、いまある条件の分の足し算', near(c[0], 4 + 6 + 3 + 0.5) && near(c[2], 6)); let mono = true; for (let k = 0; k < 64; k++) for (let i = 0; i < 6; i++) if (!(k & (1 << i))) { let a = costs12(rangeN(6).map((j) => !!(k & (1 << j)))), b = costs12(rangeN(6).map((j) => !!((k | (1 << i)) & (1 << j)))); if (b.some((v, r) => v < a[r])) mono = false; } check('条件が増えて、手間がへる道はない（この模型）', mono); let L = LEN12.slice(); LEN12[3] = 40; let far = reason12(on, 3).size; LEN12[3] = L[3]; check('とても遠い道は「どの条件でも選びません」になる', far === -1); reportSelfTest();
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
