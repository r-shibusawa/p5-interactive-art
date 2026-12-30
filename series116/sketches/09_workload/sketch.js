// ============================================
// 09 頭の忙しさ ─ 終わった時間が同じでも、忙しさはちがう。NASA-TLX（ハートとステイブランド 1988）は、6 つの尺度（0〜100）で、感じた負担を答えてもらう。
// 重みつき：6 つから 2 つずつの 15 組で「負担の元になったのはどちら？」と聞き、選ばれた回数（0〜5、合計 15）を重みにする。重みを使わない単純平均もよく使われる。
// もう 1 つのはかり方：主な仕事のあいまに、ランプが光ったら押す。頭が忙しいほど、押すのが遅れる（この教材で決めた模型：1 つの手順が終わるまで気づけない）。
// 1〜3 仕事　← → 忙しさ　W 重みつき ／ 単純平均　N 別の人の選び方　くらべる札をクリック　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const SIDE09 = ['頭を使う', '体を使う', '時間に追われる', 'うまくできなかった', 'がんばった', 'いらいらした'], SCOL09 = [AOI, YUKA, KARA, SUMI, [70, 150, 170], AKA];
const JOB09 = [{ name: '植木の水やり', at: [25, 70, 35, 20, 50, 20], up: [10, 20, 30, 15, 25, 20], lean: [1, 3, 1.5, 0.5, 2.5, 0.8] }, { name: '在庫の計算', at: [70, 10, 30, 30, 55, 35], up: [20, 5, 35, 25, 25, 30], lean: [3, 0.2, 1.6, 1.4, 2.4, 1] }, { name: '混んだ時間の受付', at: [50, 35, 70, 35, 60, 50], up: [20, 15, 25, 25, 25, 30], lean: [1.8, 0.8, 3, 1.2, 2, 2.2] }];   // 合成の答え方と、負担の元の選び方（模型）
const LAG09 = 0.4, STEP09 = 1.2;         // ★ ひまなときの反応（秒）、手順 1 つの長さ（秒）
let job09 = 0, load09 = 0.5, heavy09 = true, seed09 = 1, clock09 = 0, pick09 = [], time09 = 0, lamps09 = [], next09 = 1, cards09 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { job09 = 0; load09 = 0.5; heavy09 = true; seed09 = 1; clock09 = 0; time09 = 0; lamps09 = []; next09 = 1; ask09(); }
function ask09() { pick09 = choose09(JOB09[job09].lean, 30 + seed09 * 3 + job09); }

// ---- NASA-TLX の計算
const PAIR09 = rangeN(6).flatMap((a) => rangeN(6).filter((b) => b > a).map((b) => [a, b]));   // 15 組
function choose09(lean, s) { rngPush(s); let v = PAIR09.map(([a, b]) => (rnd() < 1 / (1 + Math.exp(-1.6 * (lean[a] - lean[b]))) ? a : b)); rngPop(); return v; }
function weight09(pick) { let w = [0, 0, 0, 0, 0, 0]; pick.forEach((k) => w[k]++); return w; }   // 選ばれた回数
function weighted09(s, w) { return sumOf(s.map((v, i) => v * w[i])) / sumOf(w); }
function score09(j, load) { return JOB09[j].at.map((v, i) => clampv(Math.round((v + JOB09[j].up[i] * (2 * load - 1)) / 5) * 5, 0, 100)); }   // 5 点きざみ
// ---- 二重の仕事：長さ STEP09 の手順と休みのくり返し。手順の中で光ると、終わるまで気づけない
function react09(t, load) { let cyc = STEP09 / load, u = ((t % cyc) + cyc) % cyc; return LAG09 + (u < STEP09 ? STEP09 - u : 0); }
function expect09(load) { return LAG09 + (load * STEP09) / 2; }   // 平均：忙しい割合 × 手順の長さの半分だけ遅れる

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock09 / 5); clock09 += dt; let r = Math.floor(clock09 / 5); if (q !== r) { job09 = r % 3; seed09++; ask09(); heavy09 = Math.floor(r / 3) % 2 === 0; } load09 = 0.5 + 0.35 * Math.sin(clock09 * 0.35); } time09 += dt; let cyc = STEP09 / load09; if (time09 > next09) { lamps09.push({ t: next09, r: react09(next09, load09) }); lamps09 = lamps09.slice(-60); rngPush(Math.floor(next09 * 1000)); next09 = Math.max(time09 - 0.05, next09) + 1.6 + 2.2 * rnd(); rngPop(); }
  let S = score09(job09, load09), W = weight09(pick09), raw = meanOf(S), wt = weighted09(S, W), J = JOB09[job09];
  noteBg(); hudTitle('頭の忙しさ', '1〜3 仕事　← → 忙しさ　W 重みつき ／ 単純平均　N 別の人の選び方　くらべる札をクリック　A 自動　R はじめから　S 画像を保存'); drawChips(JOB09.map((j) => j.name), job09, 32, 80);
  let y = 122, H = height - y - 34, h = H * 0.44, w = width - 62, bw = w * 0.6; sheet(32, y, bw, h, '主な仕事：' + J.name + '　＋　ランプが光ったら押す'); let u = time09 % cyc, busy = u < STEP09, idx = Math.floor(time09 / cyc) % 6, last = lamps09[lamps09.length - 1], lit = last && time09 >= last.t && time09 < last.t + last.r, fy = y + h - 104, jump = busy ? Math.sin((Math.PI * u) / STEP09) : 0;
  noStroke(); fill(236, 226, 204); rect(48, fy, bw - 32, 12, 3); for (let i = 0; i < 6; i++) { let X = 100 + i * (bw - 320) / 5.5, act = i === idx && busy; if (job09 === 0) { noStroke(); fill(...KARA); quad(X - 19, fy - 28, X + 19, fy - 28, X + 13, fy, X - 13, fy); sprig(X, fy - 28, 56 + (act ? 8 * jump : 0), Math.sin(time09 + i) * 0.05); if (act) { fill(...AOI, 170); for (let k = 0; k < 5; k++) ellipse(X - 14 + k * 7, fy - 92 + ((time09 * 90 + k * 17) % 60), 4, 8); } } else if (job09 === 1) { for (let k = 0; k < 3; k++) { noStroke(); fill(...mixCol(KARA, PANEL, act ? 0.1 : 0.45)); rect(X - 20, fy - 26 - k * 25, 40, 23, 3); fill(...PANEL); rect(X - 9, fy - 20 - k * 25, 18, 7, 1); } if (act) say('＝ ?', X, fy - 84, AOI, 17, CENTER); } else { personPic(X, fy, 66, act ? AOI : mixCol(SUMI, PANEL, 0.35)); if (act) { fill(...PALEB); rect(X - 24, fy - 96, 48, 24, 8); say('…？', X, fy - 79, INK, 15, CENTER); } } if (act) { noFill(); stroke(...AOI); strokeWeight(3); arc(X, fy - 40, 112, 112, -Math.PI / 2, -Math.PI / 2 + (6.2 * u) / STEP09 + 0.01); } }
  let lx = 32 + bw - 90, ly = y + 88; if (lit) { let g = drawingContext.createRadialGradient(lx, ly, 4, lx, ly, 66); g.addColorStop(0, 'rgba(236,180,60,0.75)'); g.addColorStop(1, 'rgba(236,180,60,0)'); drawingContext.fillStyle = g; drawingContext.fillRect(lx - 66, ly - 66, 132, 132); } noStroke(); fill(...(lit ? [244, 196, 78] : LINEC)); ellipse(lx, ly, 46, 46); fill(...DIMC); rect(lx - 10, ly + 21, 20, 14, 2); say(lit ? '光った！' : last ? '反応 ' + fmtN(last.r, 2) + ' 秒' : '', lx, ly + 56, lit ? AKA : INK, 15, CENTER);
  let sy = y + h - 68, sw6 = bw - 180, T0 = time09 - 11, X6 = (t) => 118 + ((t - T0) / 11.5) * sw6; say('手順', 48, sy + 13, AOI, 13); say('ランプ', 48, sy + 41, KARA, 13); clipBox(118, sy - 4, sw6, 60, 3, () => { noStroke(); fill(...PALEB, 120); rect(118, sy - 4, sw6, 60); for (let k = Math.floor(T0 / cyc); k * cyc < time09; k++) { fill(...AOI, 190); let a = X6(k * cyc), b = X6(Math.min(time09, k * cyc + STEP09)); rect(a, sy, b - a, 17, 3); } for (let q of lamps09) { if (q.t + q.r < T0) continue; let a = X6(q.t), b = X6(Math.min(time09, q.t + q.r)); stroke(...KARA); strokeWeight(5); line(a, sy + 37, b, sy + 37); noStroke(); fill(...KARA); ellipse(a, sy + 37, 12, 12); if (time09 > q.t + q.r) { fill(...AKA); ellipse(b, sy + 37, 9, 9); } } }); say('黄 = 光った　赤 = 押した', 118 + sw6, sy - 9, DIMC, 12, RIGHT);
  // ---- 右上：反応の遅れ
  let sx = 32 + bw + 18, sw = width - sx - 30, g = { x: sx + 52, y: y + 56, w: sw - 76, h: h - 116, x0: 0, x1: 1, y0: 0, y1: 1.2 }; sheet(sx, y, sw, h, '忙しいほど、押すのが遅れる（模型）'); plotAxes(g, '忙しさ（手順の中にいる割合）', '反応の平均（秒）', [0, 0.5, 1], [0, 0.4, 0.8, 1.2]); let xs = rangeN(21).map((i) => i / 20); drawCurve(g, xs.map(expect09), AKA, 3, xs); noStroke(); fill(...AKA); ellipse(gX(g, load09), gY(g, expect09(load09)), 14, 14); say(fmtN(expect09(load09), 2) + ' 秒', gX(g, load09), gY(g, expect09(load09)) - 14, AKA, 15, CENTER); say('主な仕事の出来が同じでも、のこりの余裕がわかる', sx + 16, y + h - 9, DIMC, 13);
  // ---- 下左：6 つの尺度。棒のはば = 重み
  let yy = y + h + 18, hh = H - h - 18, cw = w * 0.5; sheet(32, yy, cw, hh, heavy09 ? '6 つの尺度：棒のはば = 重み（面積 ÷ 15 = 重みつきの点）' : '6 つの尺度：はばを同じに（単純平均）'); let gx = 74, gw = cw - 170, gh = hh - 108, by = yy + 48 + gh, X = gx; [0, 50, 100].forEach((v) => { stroke(...LINEC); strokeWeight(1); line(gx, by - (gh * v) / 100, gx + gw, by - (gh * v) / 100); say(v, gx - 8, by - (gh * v) / 100 + 4, DIMC, 12, RIGHT); });
  S.forEach((v, i) => { let ww = (gw * (heavy09 ? W[i] : 2.5)) / 15; noStroke(); fill(...SCOL09[i], 210); if (ww > 0) rect(X, by - (gh * v) / 100, ww - 1.5, (gh * v) / 100, 2); if (ww > 22) say(heavy09 ? W[i] : '', X + ww / 2, by - 6, PANEL, 14, CENTER); X += ww; let lx9 = 48 + (i % 3) * (cw - 30) / 3, ly9 = by + 24 + Math.floor(i / 3) * 21; fill(...SCOL09[i]); rect(lx9, ly9 - 10, 11, 11, 2); say(SIDE09[i] + ' ' + v, lx9 + 16, ly9, INK, 13); }); let now = heavy09 ? wt : raw; stroke(...INK); strokeWeight(3); line(gx, by - (gh * now) / 100, gx + gw + 6, by - (gh * now) / 100); say(fmtN(now, 1), gx + gw + 12, by - (gh * now) / 100 + 8, INK, 22);
  // ---- 下右：15 組の札
  let px = 32 + cw + 18, pw = width - px - 30, c3 = (pw - 32) / 3, r5 = (hh - 106) / 5; sheet(px, yy, pw, hh, '負担の元になったのは、どちら？（15 組）'); cards09 = []; PAIR09.forEach(([a, b], k) => { let x0 = px + 16 + (k % 3) * c3, y0 = yy + 38 + Math.floor(k / 3) * r5, half = (c3 - 8) / 2; [a, b].forEach((v, q) => { let on = pick09[k] === v; noStroke(); fill(...(on ? SCOL09[v] : mixCol(SCOL09[v], PANEL, 0.8))); rect(x0 + q * half, y0, half - 2, r5 - 5, 4); say(['頭', '体', '時間', '出来', '努力', 'いらいら'][v], x0 + (q + 0.5) * half, y0 + r5 / 2 + 3, on ? PANEL : DIMC, 13, CENTER); }); cards09.push([x0, y0, c3 - 8, r5 - 4]); });
  say('選ばれた回数：' + W.join(' + ') + ' = ' + sumOf(W), px + 16, yy + hh - 48, INK, 14); say('重みつき ' + fmtN(wt, 1) + '　単純平均 ' + fmtN(raw, 1) + '　差 ' + fmtN(wt - raw, 1), px + 16, yy + hh - 26, AKA, 15); say('15 ÷ 6 は整数ではないので、全部が同じ重みにはならない', px + 16, yy + hh - 8, DIMC, 12);
  say('答えも反応も合成。負担の感じ方は人・日・慣れで変わる。点の高い低いで、人を評価しない', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let c = chipHit(); if (c >= 0) { job09 = c; ask09(); autoOn = false; return false; } let k = cards09.findIndex((b) => inBox(mouseX, mouseY, b)); if (k >= 0) { autoOn = false; pick09[k] = pick09[k] === PAIR09[k][0] ? PAIR09[k][1] : PAIR09[k][0]; } return false; }
function keyPressed() {
  if (commonKey('workload', restart09)) return false;
  if (key >= '1' && key <= '3') { job09 = +key - 1; ask09(); } else if (key === RIGHT_ARROW || key === LEFT_ARROW) load09 = clampv(Math.round(load09 * 20 + (key === RIGHT_ARROW ? 1 : -1)) / 20, 0.1, 0.95); else if (key === 'w' || key === 'W') heavy09 = !heavy09; else if (key === 'n' || key === 'N') { seed09++; ask09(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 札をクリックして、重みつきの点をいちばん高くしてみよう。どの尺度を選べばよい？
// 2. ランプの光った時間と、手順の帯を見くらべよう。待たされるのはどんな時？
// 3. 「うまくできなかった」は、点が高いほど悪い。向きを読み違えやすいのはなぜ？
// 4. ★ STEP09 を 0.4 に。仕事を小さく切ると、忙しさが同じでも反応は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let P = rangeN(200).map((s) => choose09(JOB09[s % 3].lean, 500 + s)), Ws = P.map(weight09); check('くらべる組は 15、重みの合計はいつも 15、どれも 0〜5', PAIR09.length === 15 && Ws.every((w) => sumOf(w) === 15 && w.every((v) => v >= 0 && v <= 5))); let S = score09(1, 0.6); check('重みを全部同じにすると、単純平均と同じ（式の上での話）', near(weighted09(S, [2.5, 2.5, 2.5, 2.5, 2.5, 2.5]), meanOf(S), 1e-9));
  check('でも、15 組の選び方では全部同じ重みにならない', !Ws.some((w) => new Set(w).size === 1)); check('重みつきの点は、いちばん低い尺度と高い尺度のあいだ', Ws.every((w) => { let v = weighted09(S, w); return v >= Math.min(...S) && v <= Math.max(...S); })); check('全部の尺度が同じ点なら、重みに関係なくその点', Ws.every((w) => near(weighted09([40, 40, 40, 40, 40, 40], w), 40, 1e-9)));
  let ok = [0.2, 0.5, 0.9].every((l) => { rngPush(7); let a = meanOf(rangeN(20000).map(() => react09(rnd() * 5000, l))); rngPop(); return near(a, expect09(l), 0.02); }); check('反応の平均は「ひまな時 + 忙しさ × 手順の長さ ÷ 2」（2 万回の合成と合う）', ok); check('忙しいほど遅く、忙しさ 0 に近ければ、ひまな時と同じ', expect09(0.9) > expect09(0.5) && expect09(0.5) > expect09(0.1) && near(expect09(0), LAG09, 1e-12));
  let top = (j) => argMax(rangeN(6).map((i) => meanOf(rangeN(80).map((s) => weight09(choose09(JOB09[j].lean, 900 + s))[i])))); check('植えつけた「負担の元」が、平均の重みでもいちばん大きい', top(0) === 1 && top(1) === 0 && top(2) === 2); reportSelfTest();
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
