// ============================================
// 11 足あとを読む ─ 画面から画面への移り変わりを数えて、割合の表（マルコフ連鎖）にする。離脱の多い画面、ぐるぐる回る所が見えてくる。
// 「できた」と「やめた」は、入ったら終わりの場所（吸収状態）。「最後にできる確率」は、連立方程式を解くとわかる。
// 記録は合成：植えつけた離脱は「名前」の画面、ぐるぐるは「日にち ⇄ 人数」。次の行き先は、いまの画面だけで決まるとした（本当の人は、前のことも覚えている）。
// ← → 画面をえらぶ　F その画面の離脱を半分にしたら？　↑↓ 記録の数　N 別の記録　クリックでも　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const PAGE11 = ['入口', '日にち', '人数', '名前', '支払い', '助け', 'できた', 'やめた'], AT11 = [[0.08, 0.42], [0.27, 0.15], [0.45, 0.6], [0.63, 0.17], [0.81, 0.56], [0.24, 0.8], [0.94, 0.3], [0.62, 0.93]];
const TRUE11 = [[0, 0.82, 0, 0, 0, 0.08, 0, 0.1], [0.04, 0, 0.84, 0, 0, 0.07, 0, 0.05], [0, 0.42, 0, 0.5, 0, 0.04, 0, 0.04], [0, 0, 0.05, 0, 0.62, 0.05, 0, 0.28], [0, 0, 0, 0.07, 0, 0.03, 0.83, 0.07], [0.15, 0.4, 0.2, 0.1, 0, 0, 0, 0.15]];   // ★ 本当の移り変わり（植えつけた答え）
let many11 = 400, sel11 = 3, fix11 = false, seed11 = 1, clock11 = 0, logs11 = [], est11 = null, walk11 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { many11 = 400; sel11 = 3; fix11 = false; seed11 = 1; clock11 = 0; fresh11(); }
function fresh11() { logs11 = stroll11(TRUE11, 1100 + seed11, many11); est11 = fit11(logs11); rngPush(3); walk11 = rangeN(46).map((i) => ({ i: i * 7, k: 0, u: rnd() })); rngPop(); }

// ---- マルコフ連鎖
function stroll11(P, s, n) { rngPush(s); let out = rangeN(n).map(() => { let a = 0, path = [0]; while (a < 6 && path.length < 200) { let u = rnd(), b = 0; while (b < 7 && (u -= P[a][b]) > 0) b++; path.push(b); a = b; } return path; }); rngPop(); return out; }
function fit11(logs) { let c = rangeN(6).map(() => rangeN(8).map(() => 0)); for (let p of logs) for (let i = 1; i < p.length; i++) c[p[i - 1]][p[i]]++; return { c, P: c.map((r) => { let s = sumOf(r); return r.map((v) => (s ? v / s : 0)); }) }; }   // 数えて割る
function reach11(P) { let A = rangeN(6).map((i) => rangeN(6).map((j) => (i === j ? 1 : 0) - P[i][j])); return solveLin(A, P.map((r) => r[6])); }   // 各画面から「できた」に着く確率：(I − Q)·b = できたへの割合
function visits11(P) { let A = rangeN(6).map((i) => rangeN(6).map((j) => (i === j ? 1 : 0) - P[j][i])); return solveLin(A, [1, 0, 0, 0, 0, 0]); }   // 入口から始めて、各画面に平均何回来るか
function mend11(P, k) { return P.map((r, i) => { if (i !== k) return r.slice(); let q = r[7], rest = 1 - q; return r.map((v, j) => (j === 7 ? q / 2 : (v * (1 - q / 2)) / rest)); }); }   // 画面 k の離脱を半分に（減ったぶんは、ほかの行き先へ同じ割合で）
function loops11(logs) { let m = {}; for (let p of logs) for (let i = 2; i < p.length; i++) if (p[i] === p[i - 2] && p[i] < 6) { let a = Math.min(p[i], p[i - 1]), b = Math.max(p[i], p[i - 1]); m[a + ',' + b] = (m[a + ',' + b] || 0) + 1; } return Object.entries(m).sort((x, y) => y[1] - x[1]); }   // 行って、すぐもどった回数

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock11 / 2.6); clock11 += dt; let r = Math.floor(clock11 / 2.6); if (q !== r) { sel11 = [3, 3, 1, 1, 4, 4, 0, 0][r % 8]; fix11 = r % 2 === 1; } } let P = fix11 ? mend11(est11.P, sel11) : est11.P, b0 = reach11(est11.P), b = reach11(P), V = visits11(est11.P);
  noteBg(); hudTitle('足あとを読む', '← → 画面をえらぶ　F その離脱を半分に　↑↓ 記録の数　N 別の記録　画面をクリック　A 自動　R はじめから　S 画像を保存');
  let y = 86, h = height - y - 34, bw = (width - 62) * 0.66; sheet(32, y, bw, h, '画面から画面へ（線の太さ = 1 回来た人が通る数の割合）'); let pt = (k) => [32 + 24 + AT11[k][0] * (bw - 48), y + 34 + AT11[k][1] * (h - 88)], pw = Math.min(66, h * 0.105), ph = pw * 1.5;
  let curve = (i, j) => { let a = pt(i), c = pt(j), dx = c[0] - a[0], dy = c[1] - a[1], L = Math.hypot(dx, dy), k = 0.17; return [a, [(a[0] + c[0]) / 2 + dy * k, (a[1] + c[1]) / 2 - dx * k], c, L]; }, bz = (q, u) => [0, 1].map((d) => (1 - u) * (1 - u) * q[0][d] + 2 * u * (1 - u) * q[1][d] + u * u * q[2][d]), lp = loops11(logs11), lk = lp.length ? lp[0][0].split(',').map(Number) : [];
  let tags = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { let f = P[i][j] * V[i]; if (f < 0.012) continue; let q = curve(i, j), loop = lk.includes(i) && lk.includes(j), col = j === 7 ? AKA : loop ? KARA : [120, 146, 190]; noFill(); stroke(...col, i === sel11 || j === sel11 ? 215 : 110); strokeWeight(1 + 13 * Math.sqrt(f) * 0.9); polyline(rangeN(17).map((k) => bz(q, k / 16))); let m = bz(q, 0.62), n = bz(q, 0.57), an = Math.atan2(m[1] - n[1], m[0] - n[0]), s = 6 + 6 * Math.sqrt(f); push(); translate(m[0], m[1]); rotate(an); noStroke(); fill(...col); triangle(s, 0, -s * 0.7, -s * 0.8, -s * 0.7, s * 0.8); pop(); if (i === sel11 && P[i][j] > 0.03) { let t = bz(q, 0.4), z = fmtN(100 * P[i][j], 0) + ' %'; tags.push([z, t, col]); } }
  for (let w of walk11) { w.u += dt * 0.75; let p = logs11[w.i % logs11.length]; if (w.u >= 1) { w.u -= 1; w.k++; if (w.k >= p.length - 1) { w.k = 0; w.i += 46; p = logs11[w.i % logs11.length]; } } let q = bz(curve(p[w.k], p[Math.min(p.length - 1, w.k + 1)]), smooth01(w.u)); personPic(q[0], q[1] + 8, 17, p[p.length - 1] === 6 ? YUKA : AKA); }
  PAGE11.forEach((s, k) => { let [X, Y] = pt(k), on = k === sel11; if (k < 6) { if (on) { noStroke(); fill(...KARA, 90); rect(X - pw / 2 - 12, Y - ph / 2 - 12, pw + 24, ph + 40, 12); } if (k === 5) { noStroke(); fill(...SUMI); ellipse(X, Y, pw, pw); say('？', X, Y + 11, PANEL, 30, CENTER); } else appPic(X - pw / 2, Y - ph / 2, pw, ph, k, on ? AKA : AOI, k === 3 ? 0.9 : 0); { let z = s + (fix11 && on ? '（直した）' : ''); textSize(15); let q = textWidth(z); noStroke(); fill(...PANEL, 225); rect(X - q / 2 - 4, Y + (k === 5 ? pw : ph) / 2 + 6, q + 8, 19, 4); } say(s + (fix11 && on ? '（直した）' : ''), X, Y + (k === 5 ? pw : ph) / 2 + 20, on ? AKA : INK, 15, CENTER); } else { noStroke(); fill(...(k === 6 ? YUKA : AKA)); ellipse(X, Y, 62, 62); say(s, X, Y + 5, PANEL, 15, CENTER); let n = logs11.filter((p) => p[p.length - 1] === k).length; say(n + ' 人', X + (k === 7 ? 58 : 0), Y + (k === 7 ? 5 : 50), k === 6 ? OKC : AKA, 15, CENTER); } });
  for (let [z, t, col] of tags) { noStroke(); fill(...PANEL, 240); rect(t[0] - 21, t[1] - 11, 42, 20, 5); say(z, t[0], t[1] + 5, col, 14, CENTER); }
  say(many11 + ' 人ぶんの記録　緑の人 = 最後にできた、赤の人 = やめた', 48, y + h - 12, DIMC, 13);
  // ---- 右上：選んだ画面
  let sx = 32 + bw + 18, sw = width - sx - 30, h1 = h * 0.33; sheet(sx, y, sw, h1, '入口から「できた」まで'); say(fmtN(100 * b[0], 0) + ' %', sx + 18, y + 72, fix11 ? OKC : INK, 38); if (fix11) say('いま ' + fmtN(100 * b0[0], 0) + ' % → +' + fmtN(100 * (b[0] - b0[0]), 1) + ' ポイント', sx + 126, y + 70, OKC, 14); else say('連立方程式で計算', sx + 126, y + 70, DIMC, 14); let ob = logs11.filter((p) => p[p.length - 1] === 6).length / logs11.length; say('数えた割合 ' + fmtN(100 * ob, 0) + ' %（同じ記録なので一致）', sx + 18, y + 98, DIMC, 13); say('「' + PAGE11[sel11] + '」：1 人平均 ' + fmtN(V[sel11], 1) + ' 回来る', sx + 18, y + 130, AKA, 15); say('来るたびに、' + fmtN(100 * est11.P[sel11][7], 0) + ' % がやめる' + (fix11 ? '（直すと ' + fmtN(50 * est11.P[sel11][7], 0) + ' %）' : ''), sx + 18, y + 156, INK, 14);
  // ---- 右中：直すと、いちばん効くのは
  let y2 = y + h1 + 16, h2 = h * 0.4; sheet(sx, y2, sw, h2, '離脱を半分にしたら、何ポイント上がる？'); let gain = rangeN(6).map((k) => reach11(mend11(est11.P, k))[0] - b0[0]), best = argMax(gain), r6 = (h2 - 62) / 6; gain.forEach((v, k) => { let Y = y2 + 56 + k * r6; say(PAGE11[k], sx + 18, Y, k === sel11 ? AKA : INK, 14); hbar(sx + 74, Y - 11, sw - 148, 12, v / Math.max(0.12, gain[best]), k === best ? AKA : [150, 170, 204]); say('+' + fmtN(100 * v, 1), sx + sw - 14, Y, INK, 14, RIGHT); });
  // ---- 右下：ぐるぐる
  let y3 = y2 + h2 + 16, h3 = h - h1 - h2 - 32; sheet(sx, y3, sw, h3, 'ぐるぐる回る所'); if (lk.length) { say(PAGE11[lk[0]] + ' ⇄ ' + PAGE11[lk[1]] + '：' + lp[0][1] + ' 回', sx + 18, y3 + 56, KARA, 19); sayBox('行って、すぐもどった回数がいちばん多い。人数を決めてから日にちを変えたくなる？ 理由は、記録だけではわからない。', sx + 18, y3 + 84, sw - 34, INK, 13); }
  say('記録は合成。数は「どこで」を教えるが、「なぜ」は聞いてみないとわからない（03 へ）', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let bw = (width - 62) * 0.66, h = height - 120, k = AT11.findIndex((a, i) => i < 6 && Math.abs(56 + a[0] * (bw - 48) - mouseX) < 50 && Math.abs(120 + a[1] * (h - 88) - mouseY) < 62); if (k >= 0) { sel11 = k; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('log-paths', restart11)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) sel11 = (sel11 + (key === RIGHT_ARROW ? 1 : 5)) % 6; else if (key === 'f' || key === 'F') fix11 = !fix11; else if (key === UP_ARROW || key === DOWN_ARROW) { let N = [30, 100, 400, 1500], i = N.indexOf(many11); many11 = N[clampv(i + (key === UP_ARROW ? 1 : -1), 0, 3)]; fresh11(); } else if (key === 'n' || key === 'N') { seed11++; fresh11(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 離脱の割合が高い画面と、直すといちばん効く画面。いつも同じ？ 来る人の数も見よう。
// 2. 記録を 30 人にして N を何度も。いちばん効く画面は、毎回同じ？
// 3. 「助け」の画面は、なくしたほうがよい？ 入る線と出る線を見て考えよう。
// 4. ★ TRUE11 の「人数」の行の 0.42 を 0.1 に（合計を 1 に直す）。「できた」は何 % になる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let one = (P) => P.every((r) => near(sumOf(r), 1, 1e-9) && r.every((v) => v >= 0)); check('どの行も、合計は 1（本当の表、数えた表、直した表）', one(TRUE11) && one(fit11(stroll11(TRUE11, 1, 400)).P) && one(mend11(TRUE11, 3))); let L = stroll11(TRUE11, 5, 20000), b = reach11(TRUE11), f = L.filter((p) => p[p.length - 1] === 6).length / 20000; check('「できる確率」は、連立方程式の答えと 2 万人の合成が合う', near(f, b[0], 0.015));
  let q = reach11(TRUE11.map((r) => { let s = r.slice(); s[6] = r[7]; s[7] = r[6]; return s; })); check('「できる」と「やめる」の確率の合計は 1', b.every((v, i) => near(v + q[i], 1, 1e-9))); let V = visits11(TRUE11), cnt = rangeN(6).map((k) => sumOf(L.map((p) => p.filter((v) => v === k).length)) / 20000); check('平均で来る回数も合う', V.every((v, k) => near(v, cnt[k], 0.05))); let e = fit11(L).P; check('数えて割ると、植えつけた表がもどる', e.every((r, i) => r.every((v, j) => near(v, TRUE11[i][j], 0.03))));
  let s = stroll11(TRUE11, 77, 400), E = fit11(s).P, g = rangeN(6).map((k) => reach11(mend11(E, k))[0] - reach11(E)[0]); check('400 人の記録から、植えつけた離脱「名前」とぐるぐる「日にち ⇄ 人数」が見つかる', argMax(g) === 3 && loops11(s)[0][0] === '1,2'); check('どの画面の離脱を減らしても、できる確率は下がらない', g.every((v) => v >= -1e-12)); check('数えた表で解いた確率は、その記録で数えた割合と同じ', near(reach11(E)[0], s.filter((p) => p[p.length - 1] === 6).length / 400, 1e-9)); reportSelfTest();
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
// ---- 連立方程式
function solveLin(m0, b0) {              // 連立 1 次方程式（ガウスの消去法、行の入れかえつき）
  let n = b0.length, m = m0.map((r, i) => r.concat(b0[i]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r, i) => r[n] / r[i]);
}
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
