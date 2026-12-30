// ============================================
// 04 スイッチ 1 つで選ぶ ─ 字が順に光り、ほしい所で 1 回押す。手や声や息など、動かせる所 1 つで字が書ける。
// 1 つずつ光る方法だと、50 字なら平均 25.5 回待つ。行を選んでから列を選ぶと、平均 8.5 回。よく使う字を左上へ集めると、もっと短い。
// 光る速さを上げると、待つ時間は減るが、押しそこねが増える。合成の利用者は、光ってから押すまでの時間がばらつく（この教材で決めた模型）。
// 1〜3 並べ方　← → 光る速さ　SPACE か大きなスイッチをクリック 自分で押す　Z 1 字消す　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const ROW04 = 5, COL04 = 10, KANA04 = [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんー、。゛'];
const WAY04 = ['ひとつずつ', '行 → 列', '行 → 列、よく使う字を左上へ'];
const TEXT04 = 'きょうは、あさからよくはれていたので、まちのひろばへいきました。はなをうるひと、ぱんをやくひと、うたをうたうひとがいて、とてもにぎやかでした。ともだちとならんで、あたたかいすーぷをのみました。またらいしゅうもいこうとおもいます。おみせのひとに、ありがとうといいました。';   // 使う回数を数えるための、合成の文
const GOAL04 = ['おはよう', 'ありか゛とう', 'またあした', 'いいてんき'];
const RT04 = 0.32, RS04 = 0.09, FIX04 = 0.8;   // ★ 光ってから押すまでの平均とばらつき（秒）、押しそこねを取り消す時間（模型）
let way04 = 1, step04 = 0.6, live04 = null, typed04 = '', goal04 = 0, clock04 = 0, note04 = [0, ''], freq04 = null, lay04 = [], count04 = [0, 0], hits04 = 0, swBox04 = [0, 0, 1, 1];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { seedRng(404); way04 = 1; step04 = 0.6; clock04 = 0; goal04 = 0; typed04 = ''; count04 = [0, 0]; hits04 = 0; note04 = [0, '']; freq04 = freq04 || freqs04(plain04(TEXT04)); lay04 = layout04(way04); fresh04(); }
function fresh04() { live04 = { stage: 0, r: 0, c: 0, t: 0, wait: -1 }; }

// ---- 並べ方と、かかる回数
function plain04(s) { let o = ''; for (let q of s.normalize('NFD')) o += q === '\u3099' || q === '\u309A' ? '゛' : 'ぁぃぅぇぉっゃゅょ'.includes(q) ? 'あいうえおつやゆよ'['ぁぃぅぇぉっゃゅょ'.indexOf(q)] : q; return o; }   // が → か + ゛、小さな字 → 大きな字
function freqs04(s) { let n = KANA04.map(() => 0.3); for (let q of s) { let i = KANA04.indexOf(q); if (i >= 0) n[i]++; } let t = sumOf(n); return n.map((v) => v / t); }   // 使う割合（一度も出ない字にも、少しだけ）
function layout04(way) { if (way < 2) return KANA04.slice(); let cells = rangeN(ROW04 * COL04).sort((a, b) => cost04(a, 2) - cost04(b, 2) || a - b), o = rangeN(KANA04.length).sort((a, b) => freq04[b] - freq04[a] || a - b), L = []; cells.forEach((c, i) => (L[c] = KANA04[o[i]])); return L; }   // 待つ回数の少ない所へ、よく使う字から順に
function cost04(i, way) { return way === 0 ? i + 1 : Math.floor(i / COL04) + 1 + (i % COL04) + 1; }      // 光る回数：1 つずつなら番号、行 → 列なら 行 + 列
function mean04(L, way, p) { let s = 0; L.forEach((k, i) => { s += p[KANA04.indexOf(k)] * cost04(i, way); }); return s; }
function late04(T) { return 1 - normCdf((T - RT04) / RS04); }                                        // 押すのが間に合わず、次の所が光ってしまう割合
function time04(i, way, T) { let e = late04(T), q = 1 - e; if (way === 0) return (i * T + RT04 + FIX04 * e) / q; let r = Math.floor(i / COL04), c = i % COL04; return (r * T + RT04 + q * (c * T + RT04) + FIX04 * (1 - q * q)) / (q * q); }   // 1 字にかかる秒の平均。そこねたら、取り消してはじめから
function pace04(way, T, L) { let s = 0; (L || layout04(way)).forEach((k, i) => { s += freq04[KANA04.indexOf(k)] * time04(i, way, T); }); return s; }
function bestT04(way) { let b = 0.3, m = Infinity, L = layout04(way); for (let T = 0.3; T <= 1.5; T += 0.02) { let v = pace04(way, T, L); if (v < m) { m = v; b = T; } } return b; }
function voiced04(s) { let o = ''; for (let q of s) o = q === '゛' && /[か-とは-ほ]/.test(o.slice(-1)) ? o.slice(0, -1) + String.fromCharCode(o.slice(-1).charCodeAt(0) + 1) : o + q; return o; }   // か + ゛ → が

// ---- 光を 1 つ進める・押す
function litNext04() { let v = live04; if (way04 === 0) v.c = (v.c + 1) % 50; else if (v.stage === 0) v.r = (v.r + 1) % ROW04; else v.c = (v.c + 1) % COL04; }
function press04() { let v = live04; count04[0]++; if (way04 && v.stage === 0) { v.stage = 1; v.c = 0; v.t = 0; v.wait = -1; return -1; } let i = way04 === 0 ? v.c : v.r * COL04 + v.c; fresh04(); return i; }
function auto04(dt) {                    // 合成の利用者：ほしい所が光ったら、少し遅れて押す
  let v = live04, w = GOAL04[goal04], want = w[typed04.length]; if (want === undefined) { note04[0] -= dt; if (note04[0] < -1.4) { typed04 = ''; goal04 = (goal04 + 1) % GOAL04.length; fresh04(); } return; } let at = lay04.indexOf(want), r = Math.floor(at / COL04), on = way04 === 0 ? v.c === at : v.stage === 0 ? v.r === r : v.c === at % COL04; if (on && v.wait < 0) v.wait = Math.max(0.08, RT04 + RS04 * randn()); if (v.wait >= 0) { v.wait -= dt; if (v.wait <= 0) { let row = v.r, first = way04 && v.stage === 0, i = press04(); if (first && row !== r) { count04[1]++; note04 = [1, 'となりの行を選んだ。はじめから']; fresh04(); } else if (!first && i !== at) { count04[1]++; note04 = [1, '「' + lay04[i] + '」を選んだ。取り消して、はじめから']; } else if (!first) { typed04 += want; note04 = [0.8, '']; } } }
}
function run04(T, n, way) { let e = 0, tot = 0, L = layout04(way); for (let k = 0; k < n; k++) { let u = rnd(), i = 0, s = 0; for (; i < 49; i++) { s += freq04[KANA04.indexOf(L[i])]; if (u < s) break; } let need = way === 0 ? [i] : [Math.floor(i / COL04), i % COL04], done = 0; while (done < need.length) { let rt = RT04 + RS04 * randn(); tot += need[done] * T + rt; if (rt > T) { e++; tot += FIX04; done = 0; } else done++; } } return tot / n; }   // 種つきの試し

function draw() {
  let dt = frameSec(); if (autoOn) { clock04 += dt; let q = Math.floor(clock04 / 14) % 3, w = [1, 2, 0][q]; if (w !== way04) set04(w); } if (note04[0] > 0) note04[0] -= dt;
  if (!(autoOn && note04[0] > 0 && note04[1])) { live04.t += dt; while (live04.t >= step04) { live04.t -= step04; litNext04(); } if (autoOn) auto04(dt); }
  boardBg(); hudTitle('スイッチ 1 つで選ぶ', '1〜3 並べ方　← → 光る速さ　SPACE か大きなスイッチをクリック 自分で押す　Z 1 字消す　A 自動　R はじめから　S 画像を保存'); drawChips(WAY04, way04, 30, 84);
  let y = 126, w = width * 0.6, h = height - 172; drawPad04(30, y, w, h); drawGraph04(w + 50, y, width - w - 80, h); say('押すまでの時間も、取り消しの時間も、この教材で決めた模型。人によって、日によってもちがう', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function set04(w) { way04 = w; lay04 = layout04(w); fresh04(); }
function drawPad04(x, y, w, h) {
  sheet(x, y, w, h, null, MORI); noStroke(); fill(240, 234, 222); rect(x + 18, y + 18, w - 60, 56, 8); say(voiced04(typed04) + (frameCount % 60 < 30 ? '｜' : ''), x + 34, y + 56, INK, 28, LEFT, true); if (autoOn) say('書きたいことば：' + voiced04(GOAL04[goal04]), x + w - 60, y + 52, DIMC, 14, RIGHT);
  let gx = x + 18, gy = y + 90, cw = (w - 36) / COL04, ch = Math.min(64, (h - 220) / ROW04), v = live04, pm = Math.max(...freq04); for (let i = 0; i < 50; i++) { let r = Math.floor(i / COL04), c = i % COL04, bx = gx + c * cw, by = gy + r * ch, lit = way04 === 0 ? i === v.c : v.stage === 0 ? r === v.r : r === v.r && c === v.c, near1 = way04 && v.stage === 1 && r === v.r, p = freq04[KANA04.indexOf(lay04[i])] / pm; noStroke(); fill(...(lit ? HIMA : near1 ? [250, 232, 184] : mixCol([246, 241, 232], [198, 216, 204], p))); rect(bx + 2, by + 2, cw - 4, ch - 4, 6); if (lit) { noFill(); stroke(...INK); strokeWeight(3); rect(bx + 3, by + 3, cw - 6, ch - 6, 6); } say(lay04[i], bx + cw / 2, by + ch / 2 + 9, INK, 24, CENTER, lit); }
  let by = gy + ROW04 * ch + 14, bh = y + h - by - 14, cx = x + 112, cy = by + bh / 2, dn = note04[0] > 0.55; swBox04 = [cx - 78, by, 156, bh]; noStroke(); fill(...KURI); rect(cx - 74, cy - 2, 148, bh / 2, 10); fill(...mixCol(CORAL, INK, 0.35)); ellipse(cx, cy + 6, 122, 52); fill(...CORAL); ellipse(cx, cy + (dn ? 4 : -8), 122, 50); say('押す', cx, cy + (dn ? 10 : -2), INK, 17, CENTER, true);
  say(note04[0] > 0 && note04[1] ? '× ' + note04[1] : autoOn ? '合成の利用者が、スイッチ 1 つで書いている' : '光った所で押す。書いた字：' + voiced04(typed04).length + '（あなたの記録。保存しない）', x + 208, by + 26, note04[0] > 0 && note04[1] ? BADC : INK, 14, LEFT, !!note04[1]); if (autoOn) say('押した回数 ' + count04[0] + '　押しそこね ' + count04[1], x + 208, by + 50, DIMC, 13); say('地の緑がこい字ほど、よく使う字', x + 208, by + 74, DIMC, 13);
}
let gmemo04 = null;
function drawGraph04(x, y, w, h) {
  if (!gmemo04) { let Ts = rangeN(45).map((i) => 0.32 + i * 0.027); gmemo04 = { Ts, cv: [0, 1, 2].map((k) => { let L = layout04(k); return Ts.map((T) => pace04(k, T, L)); }), st: [0, 1, 2].map((k) => mean04(layout04(k), k, freq04)), bt: [0, 1, 2].map(bestT04) }; } let G = gmemo04;
  sheet(x, y, w, h, '1 字を選ぶまでに、光る回数（使う割合で平均）', HIMA); G.st.forEach((v, k) => { let yy = y + 50 + k * 34; say(['ひとつずつ', '行 → 列', '左上へ集める'][k], x + 18, yy + 13, k === way04 ? AKA : INK, 13, LEFT, k === way04); patBox([0, 1, 4][k], x + 112, yy, ((w - 180) * v) / 26, 18, [SORA, CORAL, MORI][k]); say(fmtN(v, 1), x + 120 + ((w - 180) * v) / 26, yy + 14, INK, 14, LEFT, true); });
  let g = { x: x + 48, y: y + 192, w: w - 68, h: h - 400, x0: 0.3, x1: 1.5, y0: 0, y1: 20 }; plotAxes(g, '1 か所が光っている時間（秒）', '1 字にかかる秒', [0.4, 0.8, 1.2], [0, 5, 10, 15, 20]); G.cv.forEach((c, k) => { let q = c.map((v) => (v > 20.4 ? NaN : v)); drawCurve(g, q, [SORA, CORAL, MORI][k], k === way04 ? 4.5 : 2, G.Ts); markShape(k, gX(g, G.bt[k]), gY(g, pace04(k, G.bt[k])), 7, [SORA, CORAL, MORI][k], INK); });
  let xx = gX(g, step04); stroke(...INK); strokeWeight(1.5); line(xx, g.y, xx, g.y + g.h); noStroke(); let yy = g.y + g.h + 62, e = late04(step04); say('いま：' + fmtN(step04, 2) + ' 秒ずつ', x + 18, yy, INK, 15, LEFT, true); say('押しそこね　' + fmtN(e * 100, 1) + ' %（1 回押すごと）', x + 18, yy + 25, e > 0.1 ? BADC : DIMC, 13); say('1 字に平均　' + fmtN(pace04(way04, step04, lay04), 1) + ' 秒', x + 18, yy + 48, DIMC, 13);
  sayBox('しるしは、いちばん速く書ける所（この模型で）。左は、そこねてやり直しが増える。右は、待つ時間が長い。', x + 18, yy + 76, w - 36, DIMC, 13);
}
function mine04() { if (autoOn) { autoOn = false; typed04 = ''; step04 = Math.max(step04, 0.8); fresh04(); note04 = [0, '']; } let i = press04(); note04 = [0.8, '']; if (i >= 0 && typed04.length < 16) typed04 += lay04[i]; }
function mousePressed() { let c = chipHit(); if (c >= 0) { set04(c); autoOn = false; } else if (inBox(mouseX, mouseY, swBox04)) mine04(); return false; }
function keyPressed() {
  if (commonKey('scanning', restart04)) { if (autoOn && typed04 !== GOAL04[goal04].slice(0, typed04.length)) typed04 = ''; return false; } if (key === ' ') { mine04(); return false; } if (key >= '1' && key <= '3') { set04(+key - 1); typed04 = ''; } else if (key === RIGHT_ARROW) step04 = Math.max(0.32, step04 - 0.04); else if (key === LEFT_ARROW) step04 = Math.min(1.5, step04 + 0.04); else if (key === 'z' || key === 'Z') typed04 = typed04.slice(0, -1); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. SPACE だけで「おはよう」を書いてみよう。1〜3 のどれが書きやすい？
// 2. 速さを上げていくと、どこから押しそこねが気になる？
// 3. よく使う字を集めると速い。その代わり、何がむずかしくなる？（字をさがす時間）
// 4. ★ RS04（ばらつき）を 0.15 にすると、いちばんよい速さはどちらへ動く？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; freq04 = freqs04(plain04(TEXT04)); let even = KANA04.map(() => 1 / 50), sum = (k) => meanOf(rangeN(50).map((i) => cost04(i, k))); check('50 字。1 つずつは平均 (n + 1) ÷ 2 = 25.5 回、行 → 列は (行 + 1) ÷ 2 +（列 + 1）÷ 2 = 8.5 回', KANA04.length === 50 && new Set(KANA04).size === 50 && near(sum(0), 25.5) && near(sum(1), (ROW04 + 1) / 2 + (COL04 + 1) / 2) && near(mean04(KANA04, 1, even), 8.5, 1e-9)); check('使う割合の合計は 1', near(sumOf(freq04), 1, 1e-9));
  let walk = true; way04 = 1; for (let i = 0; i < 50; i += 7) { fresh04(); let n = 1; while (live04.r !== Math.floor(i / COL04)) { litNext04(); n++; } press04(); n++; while (live04.c !== i % COL04) { litNext04(); n++; } if (press04() !== i || n !== cost04(i, 1)) walk = false; } way04 = 0; fresh04(); let n0 = 1; while (live04.c !== 33) { litNext04(); n0++; } if (press04() !== 33 || n0 !== 34) walk = false; check('光を本当に進めて数えた回数も、式と同じ', walk);
  let p = [0.3, 0.24, 0.18, 0.13, 0.1, 0.05], cs = (o) => sumOf(o.map((it, i) => p[it] * (Math.floor(i / 3) + (i % 3) + 2))), perm = (a) => (a.length < 2 ? [a] : a.flatMap((v, i) => perm(a.filter((_, j) => j !== i)).map((q) => [v, ...q]))), best = Math.min(...perm(rangeN(6)).map(cs)), cells = rangeN(6).sort((a, b) => Math.floor(a / 3) + (a % 3) - Math.floor(b / 3) - (b % 3) || a - b), mine = []; cells.forEach((c, i) => (mine[c] = i)); check('左上へななめに集める並べ方は、2 × 3 の 720 通りの中でいちばん短い（横に順に並べるより短い）', near(cs(mine), best, 1e-12) && cs(rangeN(6)) > best);
  let L = layout04(2), m = mean04(L, 2, freq04), ex = true; for (let i = 0; i < 50; i++) for (let j = i + 1; j < 50; j++) { let q = L.slice(); [q[i], q[j]] = [q[j], q[i]]; if (mean04(q, 2, freq04) < m - 1e-12) ex = false; } check('どの 2 字を入れかえても、これ以上は短くならない。字は 1 つも失わない', ex && L.slice().sort().join() === KANA04.slice().sort().join() && m < mean04(KANA04, 1, freq04));
  seedRng(44); let okk = [0, 1, 2].every((k) => [0.4, 0.7].every((T) => { let a = run04(T, 9000, k), b = pace04(k, T); return Math.abs(a / b - 1) < 0.04; })); check('1 字にかかる時間：式と、9000 字の種つきの試しが合う', okk); let bt = bestT04(1); check('速すぎても遅すぎても遅くなる。押すまでの平均より長い所に、いちばんよい速さがある', bt > RT04 && bt < 1 && pace04(1, 0.33) > pace04(1, bt) && pace04(1, 1.4) > pace04(1, bt) && late04(0.4) > late04(0.6)); reportSelfTest();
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
let boardTile = null;
function boardBg() {                     // 掲示板の地：うすい丸・三角・四角の模様
  background(...BOARD); let c = drawingContext;
  if (!boardTile) { let t = document.createElement('canvas'); t.width = 120; t.height = 80; let g = t.getContext('2d'); g.fillStyle = 'rgba(120,100,76,0.10)'; g.beginPath(); g.arc(20, 20, 5, 0, 7); g.fill(); g.fillRect(56, 56, 9, 9); g.beginPath(); g.moveTo(100, 14); g.lineTo(106, 25); g.lineTo(94, 25); g.fill(); g.beginPath(); g.moveTo(20, 54); g.lineTo(26, 60); g.lineTo(20, 66); g.lineTo(14, 60); g.fill(); boardTile = t; }
  c.save(); c.fillStyle = c.createPattern(boardTile, 'repeat'); c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...CORAL); rect(0, 18, 12, 28); textWrap(CHAR); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 30, 41); textStyle(NORMAL);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl, pin) {   // 1 枚の張り紙（ttl = 見出し、pin = 画びょうの色）
  noStroke(); fill(60, 46, 30, 46); rect(x + 3, y + 5, w, h, 6); fill(...KAMI); rect(x, y, w, h, 6);
  fill(60, 46, 30, 60); ellipse(x + w - 16, y + 17, 12, 12); fill(...(pin || CORAL)); ellipse(x + w - 18, y + 14, 12, 12); fill(255, 255, 255, 150); ellipse(x + w - 20, y + 12, 4, 4);
  if (ttl) say(ttl, x + 16, y + 26, INK, 15, LEFT, true);
}
function say(s, x, y, col, sz, al, bold) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); if (bold) textStyle(BOLD); text(s, x, y); textAlign(LEFT, BASELINE); if (bold) textStyle(NORMAL); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...MORI); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MORI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CORAL : MORI)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 形と模様（色だけに頼らないしるし）
function markShape(k, x, y, r, col, edge) {   // k = 0 丸　1 四角　2 三角　3 ひし形　4 星　5 十字
  if (edge) { stroke(...edge); strokeWeight(Math.max(1, r * 0.16)); } else noStroke(); fill(...col); k = k % 6;
  if (k === 0) ellipse(x, y, 2 * r, 2 * r); else if (k === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.15);
  else { let p = k === 2 ? [[0, -1.1], [1.06, 0.8], [-1.06, 0.8]] : k === 3 ? [[0, -1.2], [1.05, 0], [0, 1.2], [-1.05, 0]] : k === 4 ? rangeN(10).map((i) => { let q = i % 2 ? 0.52 : 1.2, a = (i * Math.PI) / 5; return [q * Math.sin(a), -q * Math.cos(a)]; }) : [[-0.36, -1], [0.36, -1], [0.36, -0.36], [1, -0.36], [1, 0.36], [0.36, 0.36], [0.36, 1], [-0.36, 1], [-0.36, 0.36], [-1, 0.36], [-1, -0.36], [-0.36, -0.36]]; beginShape(); for (let q of p) vertex(x + q[0] * r, y + q[1] * r); endShape(CLOSE); }
  noStroke();
}
function patBox(k, x, y, w, h, col, ground) {   // 模様つきの四角。k = 0 無地　1 ななめ線　2 点　3 横線　4 格子　5 逆のななめ線
  if (w <= 0 || h <= 0) return; let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(ground || mixCol(col, KAMI, 0.62)); c.fillRect(x, y, w, h); c.strokeStyle = css(col); c.fillStyle = css(col); c.lineWidth = 3; k = k % 6; if (k === 0) c.fillRect(x, y, w, h);
  c.beginPath(); if (k === 1 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); } if (k === 5 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); } if (k === 3) for (let j = 4; j < h; j += 8) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke();
  if (k === 2) for (let j = 5, r = 0; j < h + 4; j += 8, r++) for (let i = r % 2 ? 9 : 4; i < w + 4; i += 10) { c.beginPath(); c.arc(x + i, y + j, 2.4, 0, 7); c.fill(); } c.restore();
}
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(250, 246, 237); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
