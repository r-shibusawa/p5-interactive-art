// ============================================
// 03 考えを声に出してもらう ─ 使いながら「いま何を考えているか」を話してもらう。「あれ？」「どこだろう」という迷いの声が多い所に、つまずきがある。
// 人によって進む速さがちがうので、時計の時間で重ねると、つまずきの場所がぼやける。手順でそろえて重ねると、はっきりする。
// 記録は合成：迷いの声は、ふつうの所で 1 秒に 0.04 回、植えつけた 2 か所では 0.30 回。話すと 1.15 倍ゆっくりになる（どれもこの教材で決めた模型）。
// ← → 参加者の数　↑↓ 記録を見る人　Z 時計の時間 ／ 手順でそろえる　T 話してもらう ／ だまって使う　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const BINS03 = 30, BASE03 = [9, 14, 11, 17, 13, 4], BUMP03 = [[7, 8], [17, 18]], CALM03 = 0.04, LOST03 = 0.3;   // 6 つの手順 × 5 区切り、手順の秒数、つまずきの区切り、声の回数
const TALK03 = 1.15;                     // ★ 話すと何倍ゆっくりになるか（模型）
const HMM03 = ['えっと…', 'あれ？', 'どこだろう', 'これでいいの？', 'もどりたい'], FINE03 = ['次は…', 'ここを押す', 'うん', '花がきれい', '2 人で', 'よし'];
let many03 = 9, sel03 = 0, align03 = true, talk03 = true, seed03 = 1, clock03 = 0, mix03 = 1, people03 = [], play03 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { many03 = 9; sel03 = 0; align03 = true; talk03 = true; seed03 = 1; clock03 = 0; mix03 = 1; play03 = 0; fresh03(); }
function fresh03() { people03 = record03(400 + seed03, 14, talk03, true); }

// ---- 合成の記録：区切りごとの秒数と、声（u = 区切りの番号 + その中の位置、hmm = 迷いの声か）
function record03(s, n, talk, bump) {
  rngPush(s); let body3 = rangeN(n).map(() => { let slow = Math.exp(0.32 * randn()), d = rangeN(BINS03).map((b) => { let hot = bump && BUMP03.some((q) => q.includes(b)); return { sec: ((BASE03[Math.floor(b / 5)] / 5) * slow * Math.exp(0.25 * randn()) * (hot ? 1.8 : 1)) * (talk ? TALK03 : 1), hot }; }); return d; }), out = body3.map((d) => { let say = []; d.forEach((q, b) => { [[q.hot ? LOST03 : CALM03, true], [0.11, false]].forEach(([r, h]) => { let k = poisson03(r * q.sec); for (let i = 0; i < k; i++) say.push({ u: b + rnd(), hmm: h, w: rndInt(5) }); }); }); if (!talk) say = []; return { sec: d.map((q) => q.sec), say: say.sort((a, b) => a.u - b.u), all: sumOf(d.map((q) => q.sec)) }; }); rngPop(); return out;
}
function poisson03(m) { let k = 0, p = rnd(), L = Math.exp(-m); while (p > L) { k++; p *= rnd(); } return k; }   // 平均 m 回のポアソン分布
function timeOf03(q, u) { let b = Math.min(BINS03 - 1, Math.floor(u)), t = 0; for (let i = 0; i < b; i++) t += q.sec[i]; return t + q.sec[b] * (u - b); }   // 手順の位置 → はじめからの秒
function stepOf03(q, t) { for (let b = 0; b < BINS03; b++) { if (t < q.sec[b]) return b + t / q.sec[b]; t -= q.sec[b]; } return BINS03 - 1e-6; }   // その逆
function tally03(ps) {                   // 手順でそろえて数える：区切りごとの迷いの声と、かかった秒
  let n = rangeN(BINS03).map(() => 0), sec = n.slice(); for (let q of ps) { q.say.forEach((v) => { if (v.hmm) n[Math.floor(v.u)]++; }); q.sec.forEach((v, b) => (sec[b] += v)); } let rate = sumOf(n) / Math.max(1e-9, sumOf(sec)); return { n, sec, rate, p: n.map((v, b) => tail03(v, rate * sec[b])) };
}
function tail03(k, m) { let p = Math.exp(-m), s = 0; for (let i = 0; i < k; i++) { s += p; p *= m / (i + 1); } return Math.max(0, 1 - s); }   // 平均 m のとき、k 回以上になる確率
function spots03(t) { return rangeN(BINS03).filter((b) => t.p[b] < 0.05 / BINS03); }   // 30 か所も見るので、線引きを 30 分の 1 にきびしくする

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock03 / 4); clock03 += dt; let r = Math.floor(clock03 / 4); if (q !== r) { align03 = r % 2 === 0; if (r % 2 === 0) sel03 = (sel03 + 1) % many03; } } mix03 += ((align03 ? 1 : 0) - mix03) * (1 - Math.exp(-dt / 0.25)); play03 = (play03 + dt * 9) % (people03[sel03].all + 6); let ps = people03.slice(0, many03), P = people03[sel03], pu = stepOf03(P, Math.min(play03, P.all - 1e-6)), tMax = 140;
  noteBg(); hudTitle('考えを声に出してもらう', '← → 参加者の数　↑↓ 見る人　Z 時計の時間 ／ 手順でそろえる　T 話す ／ だまる　N 別の人たち　A 自動　R はじめから　S 画像を保存');
  let y = 86, h = height - y - 34, lw = Math.min(290, width * 0.23); sheet(32, y, lw, h, '参加者 ' + (sel03 + 1) + ' の再生（9 倍速）'); let ph = Math.min(h * 0.6, (lw - 80) / 0.56), pw = ph * 0.56, px = 32 + (lw - pw) / 2, py = y + h - ph - 58, scr = Math.min(5, Math.floor(pu / 5)); appPic(px, py, pw, ph, scr, YUKA, 0.4); handPic(px + pw * (0.5 + 0.3 * Math.sin(pu * 2.3)), py + ph * (0.5 + 0.3 * Math.sin(pu * 1.7)), 20, AKA);
  let word = null; for (let v of P.say) if (v.u <= pu && timeOf03(P, pu) - timeOf03(P, v.u) < 6) word = v; if (word) { fill(...(word.hmm ? PALER : PALEB)); noStroke(); rect(50, y + 44, lw - 36, 56, 16); triangle(80, y + 98, 104, y + 98, 78, y + 116); say(word.hmm ? HMM03[word.w] : FINE03[word.w], 32 + lw / 2, y + 79, word.hmm ? AKA : INK, 19, CENTER); } else say(talk03 ? '（……）' : 'だまって使っている', 32 + lw / 2, y + 78, DIMC, 15, CENTER);
  say('「' + SCR[scr] + '」　' + fmtN(Math.min(play03, P.all), 0) + ' ／ ' + fmtN(P.all, 0) + ' 秒', 32 + lw / 2, y + h - 22, INK, 14, CENTER);
  // ---- 右上：時間の帯
  let sx = 32 + lw + 18, sw = width - sx - 30, bh = h * 0.6; sheet(sx, y, sw, bh, align03 ? '手順でそろえた帯：つまずきが、たてにならぶ' : '時計の時間の帯：人によって、場所がずれる'); let x0 = sx + 46, ww = sw - 68, rh = Math.min(30, (bh - 90) / many03), XA = (q, u) => x0 + ww * (mix03 * (u / BINS03) + (1 - mix03) * (timeOf03(q, u) / tMax));
  ps.forEach((q, i) => { let Y = y + 44 + i * rh; personPic(sx + 28, Y + rh * 0.86, Math.min(20, rh * 0.8), i === sel03 ? AKA : SUMI); for (let k = 0; k < 6; k++) { let a = XA(q, k * 5), b = XA(q, k * 5 + 5 - 1e-9); noStroke(); fill(...(k % 2 ? PALEG : PALEB)); rect(a, Y, Math.max(0, b - a - 1.5), rh - 5, 3); } for (let v of q.say) { let X = XA(q, v.u); noStroke(); fill(...(v.hmm ? AKA : [120, 150, 190])); if (v.hmm) ellipse(X, Y + rh / 2 - 2.5, Math.min(13, rh * 0.5), Math.min(13, rh * 0.5)); else rect(X - 1, Y + rh * 0.3, 2.5, rh * 0.25); } if (i === sel03) { stroke(...INK); strokeWeight(2); let X = XA(q, pu); line(X, Y - 2, X, Y + rh - 3); } });
  let ly = y + bh - 34; if (align03) SCR.forEach((s, k) => say(s, x0 + (ww * (k + 0.5)) / 6, ly, INK, 13, CENTER)); else for (let t = 0; t <= 120; t += 30) say(t + ' 秒', x0 + (ww * t) / tMax, ly, INK, 13, CENTER); noStroke(); fill(...AKA); ellipse(x0 + 6, y + bh - 14, 11, 11); say('迷いの声', x0 + 17, y + bh - 9, AKA, 13); say('｜ ふつうの声', x0 + 92, y + bh - 9, AOI, 13); say(talk03 ? '' : 'だまって使うと、声の記録は残らない（かかった時間はわかる）', x0 + 200, y + bh - 9, AKA, 13);
  // ---- 右下：重ねて数える
  let yy = y + bh + 16, hh = h - bh - 16, gw = sw * 0.62; sheet(sx, yy, gw, hh, align03 ? '迷いの声：1 秒あたりの回数（手順でそろえて）' : '迷いの声の数（時計の時間で重ねて）'); let t = tally03(ps), hot = talk03 ? spots03(t) : [], bx = sx + 46, bw = (gw - 66) / BINS03, H = hh - 82, vals = align03 ? t.n.map((v, b) => v / t.sec[b]) : clockTally03(ps, tMax), top = Math.max(align03 ? 0.25 : 5, ...vals);
  vals.forEach((v, b) => { noStroke(); fill(...(align03 && hot.includes(b) ? AKA : align03 ? PALER : [226, 190, 184])); let q = (H * v) / top; rect(bx + b * bw + 1, yy + 40 + H - q, bw - 2, q, 2); }); stroke(...LINEC); strokeWeight(1); line(bx, yy + 40 + H, bx + bw * BINS03, yy + 40 + H); if (align03) { stroke(...INK); let Y = yy + 40 + H - (H * t.rate) / top; line(bx, Y, bx + bw * BINS03, Y); say('全体の平均', bx + bw * BINS03, Y - 5, INK, 12, RIGHT); SCR.forEach((s, k) => say(s, bx + bw * (k * 5 + 2.5), yy + 58 + H, DIMC, 13, CENTER)); } else [0, 60, 120].forEach((s) => say(s + ' 秒', bx + (bw * BINS03 * s) / tMax, yy + 58 + H, DIMC, 13, CENTER));
  if (!talk03) say('声の記録がないので、数えられない', bx + bw * 15, yy + 40 + H / 2, DIMC, 16, CENTER); else say(align03 ? '赤い棒 = 平均より、偶然とは思えないほど多い所' : 'つまずきの山が、広がってぼやける', bx, yy + hh - 9, align03 ? AKA : DIMC, 13);
  let qx = sx + gw + 16, qw = sw - gw - 16, a = record03(400 + seed03, 14, true, true), b = record03(400 + seed03, 14, false, true), ma = meanOf(a.slice(0, many03).map((q) => q.all)), mb = meanOf(b.slice(0, many03).map((q) => q.all)), names = [...new Set(hot.map((v) => SCR[Math.floor(v / 5)]))]; sheet(qx, yy, qw, hh, 'わかったこと'); sayBox(!talk03 ? '声がないので、どこで迷ったかはわからない。' : names.length ? 'つまずきは「' + names.join('」と「') + '」の画面。' : 'この人数では、まだ決められない。', qx + 16, yy + 52, qw - 30, AKA, 15); say('かかった時間の平均', qx + 16, yy + 116, INK, 14);
  [['話して', ma, AKA], ['だまって', mb, AOI]].forEach(([s, v, c], k) => { let Y = yy + 140 + k * 24; say(s, qx + 16, Y, INK, 13); hbar(qx + 76, Y - 10, qw - 142, 11, v / 130, c); say(fmtN(v, 0) + ' 秒', qx + qw - 12, Y, INK, 13, RIGHT); }); if (hh > 200) say('同じ人たちなら ' + fmtN(ma / mb, 2) + ' 倍（模型）', qx + 16, yy + 190, DIMC, 13);
  say('声も人もすべて合成（マイクは使わない）。話すと行動が変わることもあるので、時間の比較には向かない', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function clockTally03(ps, tMax) { let n = rangeN(BINS03).map(() => 0); for (let q of ps) q.say.forEach((v) => { if (v.hmm) n[Math.min(BINS03 - 1, Math.floor((timeOf03(q, v.u) / tMax) * BINS03))]++; }); return n; }
function keyPressed() {
  if (commonKey('think-aloud', restart03)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { many03 = clampv(many03 + (key === RIGHT_ARROW ? 1 : -1), 1, 14); sel03 = Math.min(sel03, many03 - 1); } else if (key === UP_ARROW || key === DOWN_ARROW) { sel03 = (sel03 + (key === DOWN_ARROW ? 1 : many03 - 1)) % many03; play03 = 0; } else if (key === 'z' || key === 'Z') align03 = !align03; else if (key === 't' || key === 'T') { talk03 = !talk03; fresh03(); } else if (key === 'n' || key === 'N') { seed03++; fresh03(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 参加者を 2 人にして N を何度か。つまずきの画面は、毎回見つかる？
// 2. Z で時計の時間にもどすと、山はどう変わる？ 速い人とゆっくりの人の帯をくらべよう。
// 3. 2 人組で本当にやってみよう。相手がだまったら「いま何を考えていますか？」とだけ聞く。答えは教えない。
// 4. ★ TALK03 を 1.5 に。話すことで、かかる時間のほかに何が変わりそう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let a = record03(1, 12, true, true), t = tally03(a), hot = spots03(t), plant = BUMP03.flat(); check('12 人ぶんで、植えつけた 2 か所（4 区切り）が見つかり、ほかはまちがえない', plant.filter((b) => hot.includes(b)).length >= 3 && hot.every((b) => plant.includes(b)));
  let q = a[0]; check('手順の位置 → 秒 → 手順の位置、でもどる', [0.3, 7.7, 18.2, 29.9].every((u) => near(stepOf03(q, timeOf03(q, u)), u, 1e-9)) && near(timeOf03(q, BINS03 - 1e-9), q.all, 1e-6)); check('そろえても、声の数は変わらない', sumOf(t.n) === sumOf(clockTally03(a, 1e4)) && sumOf(t.n) === sumOf(a.map((p) => p.say.filter((v) => v.hmm).length)));
  let peak = (n) => { let s = sumOf(n); return Math.max(...n) / s; }, win = rangeN(40).filter((s) => { let r = record03(50 + s, 12, true, true); return peak(tally03(r).n) > peak(clockTally03(r, 210)); }).length; check('手順でそろえると、山が高くなる（40 回のうち 30 回以上）', win >= 30);
  let miss = rangeN(200).filter((s) => spots03(tally03(record03(900 + s, 9, true, false))).length > 0).length; check('つまずきを植えなければ、200 回のほとんどで何も見つからない（10 % 以下）', miss <= 20); let r1 = record03(7, 300, true, true), r0 = record03(8, 300, false, true); check('別の 300 人ずつでも、話すと 1.15 倍かかることがもどる', near(meanOf(r1.map((p) => p.all)) / meanOf(r0.map((p) => p.all)), TALK03, 0.12) && r0.every((p) => p.say.length === 0));
  check('ポアソン分布の裾：k = 0 なら 1、平均 2 で 1 回以上は 1 − e^−2', near(tail03(0, 2), 1, 1e-12) && near(tail03(1, 2), 1 - Math.exp(-2), 1e-12)); reportSelfTest();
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
