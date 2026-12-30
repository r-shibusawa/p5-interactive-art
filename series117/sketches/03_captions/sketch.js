// ============================================
// 03 字幕の出し方 ─ 朝市で待ち合わせる 3 人の合成の会話に、字幕をつける。1 行の長さ、読む速さ、行の切れ目、出るまでの遅れを変える。
// 1 画面は 2 行まで。出しておく時間 = 字の数 ÷ 読む速さ。前の字幕が消えるまで次は出ないので、読む速さがおそいと、話から遅れていく。
// 声だけでなく、足音・ベル・笑い声も［ ］で書くと、何が起きたかが伝わる。会話の音は、話し手ごとに高さのちがう短い音で代用する。
// 1〜3 行の切り方　← → 読む速さ　↑↓ 1 行の長さ　Z X 出るまでの遅れ　T 音の名前　クリックか Q 音　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const SAY03 = [                          // ★ 合成の会話 [話しはじめる秒, 話し手（−1 は物音）, ことば]
  [0.6, 0, 'きょうの|朝市は、|いつもより|人が|多いね。'], [4.0, -1, '［足音］'], [5.0, 1, 'うん、|あっちの|角に、|焼きたての|パン屋さんが|来ているんだって。'], [9.6, -1, '［自転車のベル］'],
  [10.6, 2, 'わたしは|先に|花を|見てくるから、|あとで|時計台の|下で|会おう。'], [16.2, 0, 'いいよ。|でも、|雨が|降りそうだから、|屋根の|ある|ほうに|しない？'], [21.4, -1, '［笑い声］'], [22.6, 1, 'じゃあ、|十時半に、|図書館の|入口で。']];
const NAME03 = ['はな', 'そら', 'うみ'], BODY03 = [CORAL, SORA, MORI], CUT03 = ['字の数だけで切る', 'ことばの切れ目で', '切れ目で、長さもそろえる'];
const TALK03 = 8, END03 = 27;            // 話す速さ（1 秒に 8 字。この教材で決めた模型）、会話の終わり
let cut03 = 2, rate03 = 6, lim03 = 14, late03 = 0, name03 = true, cues03 = [], now03 = 0, clock03 = 0, rung03 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { cut03 = 2; rate03 = 6; lim03 = 14; late03 = 0; name03 = true; now03 = clock03 = rung03 = 0; cues03 = plan03(SAY03); }

// ---- 行の切り方
function tok03(s) { return s.split('|'); }
function rag03(lines, lim) { let s = 0; for (let l of lines) { let d = lim - l.length; s += d * d; } return s; }   // 行のはしの空きの 2 乗の合計（小さいほど、そろっている）
function greedy03(t, lim) { let o = [''], n = 0; for (let w of t) { if (o[n].length + w.length > lim && o[n]) { o.push(''); n++; } o[n] += w; } return o; }   // 入るだけ入れて、次の行へ
function even03(t, lim) {                // そろえる：後ろから順に、残りをいちばんよく切る（動的計画法）
  let n = t.length, best = Array(n + 1).fill(Infinity), next = Array(n).fill(0); best[n] = 0; for (let i = n - 1; i >= 0; i--) { let len = 0; for (let j = i; j < n; j++) { len += t[j].length; if (len > lim) break; let c = (lim - len) * (lim - len) + best[j + 1]; if (c < best[i]) { best[i] = c; next[i] = j + 1; } } }
  let o = []; for (let i = 0; i < n; i = next[i]) o.push(t.slice(i, next[i]).join('')); return o;
}
function chop03(t, lim) { let s = t.join(''), o = []; for (let i = 0; i < s.length; i += lim) o.push(s.slice(i, i + lim)); return o; }   // 字の数だけで切る
function lines03(t, lim, way) { return way === 0 ? chop03(t, lim) : way === 1 ? greedy03(t, lim) : even03(t, lim); }
function broken03(t, lines) { let ends = new Set(), p = 0; for (let w of t) ends.add((p += w.length)); let n = 0; p = 0; for (let l of lines.slice(0, -1)) if (!ends.has((p += l.length))) n++; return n; }   // とちゅうで切れたことばの数

// ---- 時間の計画：2 行ずつの画面に分け、前が消えてから次を出す
function plan03(script) {
  let out = [], free = 0; for (let [at, who, s] of script) { if (who < 0 && !name03) continue; let t = tok03(s), L = lines03(t, lim03, cut03), p = 0; for (let i = 0; i < L.length; i += 2) { let two = L.slice(i, i + 2), n = sumOf(two.map((l) => l.length)), said = at + p / TALK03, on = Math.max(said + late03, free), off = on + Math.max(n / rate03, n / TALK03, 0.8); out.push({ who, lines: two, n, said, on, off, broken: i === 0 ? broken03(t, L) : 0 }); free = off; p += n; } } return out;
}
function lag03(c) { return c.on - c.said; }

function draw() {
  let dt = frameSec(), before = now03; now03 += dt; let end = Math.max(END03, cues03.length ? cues03[cues03.length - 1].off : 0) + 1.5; if (now03 > end) { now03 = before = 0; }
  if (autoOn) { clock03 += dt; let k = Math.floor(clock03 / 9) % 4, v = [[2, 6, 14, 0, true], [0, 6, 14, 0, true], [2, 4, 14, 0, true], [2, 6, 18, 2, false]][k]; if (v.join() !== [cut03, rate03, lim03, late03, name03].join()) { [cut03, rate03, lim03, late03, name03] = v; cues03 = plan03(SAY03); } }
  ring03(before, now03); boardBg(); hudTitle('字幕の出し方', '1〜3 行の切り方　← → 読む速さ　↑↓ 1 行の長さ　Z X 出るまでの遅れ　T 音の名前　クリックか Q 音（音量は小さめから）　A 自動　R はじめから　S 画像を保存'); drawChips(CUT03, cut03, 30, 84);
  let y = 126, w = width * 0.64, h = height - 172, sh = h * 0.68; drawStage03(30, y, w, sh); drawTime03(30, y + sh + 16, w, h - sh - 16, end); drawSet03(w + 50, y, width - w - 80, h); soundBadge(); autoBadge(); drawSelfTest();
}
function drawStage03(x, y, w, h) {       // 朝市の広場と、字幕
  let ev = SAY03.find((s) => now03 >= s[0] && now03 < s[0] + Math.max(1, s[2].replaceAll('|', '').length / TALK03)), cue = cues03.find((c) => now03 >= c.on && now03 < c.off); noStroke(); fill(60, 46, 30, 46); rect(x + 3, y + 5, w, h, 6);
  clipBox(x, y, w, h, 6, () => {
    noStroke(); fill(214, 228, 232); rect(x, y, w, h); fill(226, 210, 182); rect(x, y + h * 0.56, w, h); for (let i = 0; i < 4; i++) { let bx = x + w * (0.03 + i * 0.25), bw = w * 0.2, by = y + h * 0.2; fill(...KURI); rect(bx + 6, by + 20, 6, h * 0.38); rect(bx + bw - 12, by + 20, 6, h * 0.38); fill(...mixCol(KURI, KAMI, 0.4)); rect(bx, y + h * 0.44, bw, h * 0.13, 4); for (let k = 0; k < 6; k++) { fill(...(k % 2 ? KAMI : [CORAL, MORI, HIMA, SORA][i])); rect(bx + (k * bw) / 6, by, bw / 6 + 1, h * 0.09, 0, 0, 8, 8); } for (let k = 0; k < 7; k++) markShape((i + k) % 5, bx + 16 + k * ((bw - 30) / 6), y + h * 0.42, 7, [HIMA, CORAL, KAMI, MORI][(k + i) % 4]); }
    for (let i = 0; i < 3; i++) { let px = x + w * (0.24 + i * 0.26), py = y + h * 0.8 + (i === 1 ? 8 : 0), s = h * 0.5, on = ev && ev[1] === i; folk(px, py, s, BODY03[i], [4, 1, 2][i], i === 2 ? -1 : 1); if (on) { let bx = px + 16, by = py - s - 40; balloon(bx, by, 86, 36, KAMI, px + 12, py - s * 0.92); for (let k = 0; k < 5; k++) { let a = 5 + 9 * Math.abs(Math.sin(now03 * 7 + k * 1.3)); fill(...BODY03[i]); rect(bx + 16 + k * 12, by + 18 - a / 2, 6, a, 3); } } }
    if (ev && ev[1] < 0) { let u = now03 - ev[0], k = SAY03.indexOf(ev); if (k === 1) for (let i = 0; i < 5; i++) { fill(90, 74, 56, 220 - 40 * i); ellipse(x + w * (0.9 - 0.045 * Math.min(4, Math.floor(u * 4))) + i * 24, y + h * 0.79 + (i % 2) * 12, 18, 9); } else { let cx = x + w * (k === 3 ? 0.9 : 0.5), cy = y + h * 0.34; noFill(); stroke(...AKA); strokeWeight(3); for (let i = 0; i < 3; i++) arc(cx, cy, 30 + i * 22, 30 + i * 22, -0.8, 0.8); noStroke(); markShape(k === 3 ? 0 : 4, cx, cy, 11, HIMA, INK); } }
    if (cue) { let fs = Math.min(25, (w - 190) / Math.max(10, lim03)), lh = fs * 1.42, bh = cue.lines.length * lh + 16, bw = Math.max(...cue.lines.map((l) => l.length)) * fs + 34, bx = x + w / 2 - bw / 2 + 34, by = y + h - bh - 12; fill(24, 24, 24, 232); rect(bx - 84, by, bw + 84, bh, 8); if (cue.who >= 0) { markShape([4, 1, 2][cue.who], bx - 66, by + bh / 2, 9, mixCol(BODY03[cue.who], KAMI, 0.35)); say(NAME03[cue.who], bx - 50, by + bh / 2 + 6, KAMI, 16, LEFT, true); } else say('音', bx - 66, by + bh / 2 + 6, HIMA, 16, LEFT, true); cue.lines.forEach((l, i) => say(l, bx + 8, by + 8 + (i + 0.76) * lh, cue.who < 0 ? HIMA : KAMI, fs)); }
  });
}
function drawTime03(x, y, w, h, end) {   // 上 = 話している時間、下 = 字幕が出ている時間
  sheet(x, y, w, h, '話と字幕の時間（線のかたむき = 遅れ）', HIMA); let X = (t) => x + 74 + ((w - 94) * t) / end, a = y + 44, b = y + h - 48, rh = 22; say('話', x + 18, a + 16, INK, 14); say('字幕', x + 18, b + 16, INK, 14);
  for (let [at, who, s] of SAY03) patBox(who < 0 ? 2 : [0, 1, 3][who], X(at), a, Math.max(5, (s.replaceAll('|', '').length / TALK03) * (w - 94) / end), rh, who < 0 ? KURI : BODY03[who]); for (let c of cues03) { patBox(c.who < 0 ? 2 : [0, 1, 3][c.who], X(c.on), b, Math.max(3, X(c.off) - X(c.on) - 2), rh, c.who < 0 ? KURI : BODY03[c.who]); stroke(...(lag03(c) > 2 ? AKA : DIMC)); strokeWeight(1.5); line(X(c.said), a + rh + 1, X(c.on), b - 1); }
  stroke(...INK); strokeWeight(2); line(X(now03), y + 34, X(now03), y + h - 22); noStroke(); for (let t = 0; t <= end; t += 5) say(t + ' 秒', X(t), y + h - 8, DIMC, 12, CENTER);
}
function drawSet03(x, y, w, h) {
  sheet(x, y, w, h, 'いまの字幕', SORA); let q = [['読む速さ', '1 秒に ' + rate03 + ' 字', (rate03 - 3) / 7], ['1 行の長さ', lim03 + ' 字まで', (lim03 - 10) / 12], ['出るまでの遅れ', fmtN(late03, 1) + ' 秒', late03 / 4]]; q.forEach(([a, b, v], i) => { let yy = y + 62 + i * 52; say(a, x + 18, yy, DIMC, 14); say(b, x + w - 18, yy, INK, 16, RIGHT, true); hbar(x + 18, yy + 10, w - 36, 10, v, [MORI, SORA, CORAL][i]); });
  let L = cues03.map(lag03), mx = Math.max(...L), br = sumOf(cues03.map((c) => c.broken)), yy = y + 232; [['いちばん大きい遅れ', fmtN(mx, 1) + ' 秒', mx > 3], ['とちゅうで切れたことば', br + ' か所', br > 0], ['書かれない物音', (name03 ? 0 : 3) + ' つ', !name03]].forEach(([a, b, bad], i) => { say(a, x + 18, yy + i * 34, DIMC, 14); say(b, x + w - 18, yy + i * 34, bad ? BADC : OKC, 17, RIGHT, true); });
  say('切り方をくらべる（2 つめの話）', x + 18, yy + 122, INK, 14, LEFT, true); let t = tok03(SAY03[2][2]), fs = Math.min(15, (w - 60) / lim03); [0, 1, 2].forEach((k) => { let ls = lines03(t, lim03, k), y0 = yy + 134 + k * 70; noStroke(); fill(...(k === cut03 ? [250, 228, 160] : [240, 234, 224])); rect(x + 14, y0, w - 28, 65, 5); ls.slice(0, 3).forEach((l, i) => say(l, x + 40, y0 + 20 + i * 20, INK, fs)); say(k + 1, x + 24, y0 + 20, DIMC, 13); });
  if (h > 610) sayBox('ことばを省かず、読む速さも守ると、早口の所では遅れる。どれをゆずるかは、使う人と場面で決める。', x + 18, yy + 354, w - 36, DIMC, 13);
}
function ring03(a, b) { if (!soundOn) return; SAY03.forEach(([at, who, s], k) => { if (who >= 0) { let p = 0; for (let t of tok03(s)) { let q = at + p / TALK03; if (q >= a && q < b) blip([330, 247, 415][who] * (1 + 0.03 * (t.length % 3)), (0.7 * t.length) / TALK03, 0.35, 'triangle'); p += t.length; } } else if (at >= a && at < b) { if (k === 1) for (let i = 0; i < 4; i++) blip(105, 0.07, 0.6, 'triangle', i * 0.24); else if (k === 3) for (let i = 0; i < 2; i++) blip(1500, 0.3, 0.25, 'sine', i * 0.3); else for (let i = 0; i < 5; i++) blip(520 - 30 * i, 0.09, 0.3, 'triangle', i * 0.14); } }); }
function mousePressed() { firstClick(); let c = chipHit(); if (c >= 0) { cut03 = c; autoOn = false; cues03 = plan03(SAY03); } return false; }
function keyPressed() {
  if (commonKey('captions', restart03)) return false; let k = key.toLowerCase(), d = key === RIGHT_ARROW ? 1 : key === LEFT_ARROW ? -1 : 0, u = key === UP_ARROW ? 1 : key === DOWN_ARROW ? -1 : 0, z = k === 'x' ? 0.5 : k === 'z' ? -0.5 : 0; if (k === 'q') { toggleSound(); return false; }
  if (key >= '1' && key <= '3') cut03 = +key - 1; else if (d) rate03 = clampv(rate03 + d, 3, 10); else if (u) lim03 = clampv(lim03 + u, 10, 22); else if (z) late03 = clampv(late03 + z, 0, 4); else if (k === 't') name03 = !name03; else return false; autoOn = false; cues03 = plan03(SAY03); return false;
}

// やってみよう
// 1. 音を切ったまま見よう。T で音の名前を消すと、何が分からなくなる？
// 2. 読む速さを 4 にすると、最後の約束「十時半」はいつ出る？
// 3. 1 の切り方で、いちばん読みにくい行をさがそう
// 4. ★ SAY03 に、自分の会話を足そう（ことばの切れ目に | を入れる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let T = SAY03.map((s) => tok03(s[2])), all = [cut03, rate03, lim03, late03, name03], lens = true, kept = true, slow = true, noover = true, whole = true;
  for (let way of [0, 1, 2]) for (let lim of [10, 14, 22]) for (let r of [3, 6, 10]) { cut03 = way; lim03 = lim; rate03 = r; late03 = way; name03 = true; let c = plan03(SAY03); if (c.some((q) => q.lines.length > 2 || q.lines.some((l) => l.length > lim || !l.length))) lens = false; if (c.map((q) => q.lines.join('')).join('') !== T.map((t) => t.join('')).join('')) kept = false; if (c.some((q) => q.n / (q.off - q.on) > r + 1e-9)) slow = false; if (c.some((q, i) => q.on < q.said + late03 - 1e-9 || (i && q.on < c[i - 1].off - 1e-9))) noover = false; if (way && T.some((t) => broken03(t, lines03(t, lim, way)))) whole = false; }
  check('どの行も長さの上限まで、1 画面は 2 行まで', lens); check('ことばは 1 つも欠けず、順番も同じ', kept); check('1 秒に出る字は、読む速さをこえない', slow); check('字幕は重ならず、話より先に出ない', noover); check('ことばの切れ目で切る方法は、ことばを割らない（字の数だけの方法は割る）', whole && T.some((t) => broken03(t, lines03(t, 10, 0)) > 0));
  let brute = true; for (let t of T) for (let lim of [10, 13, 16]) { let best = Infinity; for (let m = 0; m < 1 << (t.length - 1); m++) { let L = [''], n = 0; t.forEach((w, i) => { L[n] += w; if (i < t.length - 1 && (m >> i) & 1) { L.push(''); n++; } }); if (L.every((l) => l.length <= lim)) best = Math.min(best, rag03(L, lim)); } if (rag03(even03(t, lim), lim) !== best || best > rag03(greedy03(t, lim), lim)) brute = false; } check('そろえる切り方は、全部の切り方の中でいちばん空きがそろう', brute);
  cut03 = 2; lim03 = 14; late03 = 0; let W = [3, 4, 5, 6, 8].map((r) => { rate03 = r; return Math.max(...plan03(SAY03).map(lag03)); }); check('読む速さがはやいほど、遅れは大きくならない。話す速さと同じなら、物音のほかで遅れない', W.every((v, i) => !i || v <= W[i - 1] + 1e-9) && W[0] > 3 && W[4] < 0.5); [cut03, rate03, lim03, late03, name03] = all; reportSelfTest();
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
// ---- 絵の道具：人・ふきだし・矢印のしるし
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function folk(x, y, s, col, k, look) {   // 合成の人（顔はかかない）。(x, y) = 足もと、s = 背の高さ、k = 胸のしるしの形、look = 向き（−1〜1）
  noStroke(); fill(60, 46, 30, 40); ellipse(x, y, s * 0.42, s * 0.09); fill(...mixCol(col, INK, 0.45)); rect(x - s * 0.11, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03); rect(x + s * 0.025, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03);
  fill(...col); rect(x - s * 0.17, y - s * 0.68, s * 0.34, s * 0.44, s * 0.1); fill(236, 208, 178); ellipse(x + (look || 0) * s * 0.02, y - s * 0.82, s * 0.27, s * 0.29); fill(...mixCol(KURI, INK, 0.5)); arc(x + (look || 0) * s * 0.02, y - s * 0.85, s * 0.3, s * 0.28, Math.PI, 2 * Math.PI); if (k !== undefined && k !== null) markShape(k, x, y - s * 0.48, s * 0.075, KAMI);
}
function balloon(x, y, w, h, col, tx, ty) { noStroke(); fill(...col); triangle(x + w * 0.36, y + h - 2, x + w * 0.5, y + h - 2, tx, ty); rect(x, y, w, h, 12); }   // ふきだし。(tx, ty) = しっぽの先
function handMark(x, y, s, col) {        // 矢印のしるし
  push(); translate(x, y); fill(...col); stroke(...KAMI); strokeWeight(1.5); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function arrowTo(x1, y1, x2, y2, col, sw) { let d = Math.hypot(x2 - x1, y2 - y1) || 1, u = (x2 - x1) / d, v = (y2 - y1) / d, s = 5 + (sw || 2) * 2; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - u * s, y2 - v * s); noStroke(); fill(...col); triangle(x2, y2, x2 - u * s - v * s * 0.6, y2 - v * s + u * s * 0.6, x2 - u * s + v * s * 0.6, y2 - v * s - u * s * 0.6); }
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
function blip(f, dur, vol, kind, after) {   // 短い音。f = 高さ、dur = 秒、vol = 0〜1、kind = 波の形。だんだん大きく → 小さく
  if (!audioCtx || !soundOn) return; let t = audioCtx.currentTime + (after || 0), o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = kind || 'sine'; o.frequency.value = clampv(f, 60, 4000);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.6, vol), t + Math.min(0.02, dur / 3)); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g); g.connect(masterOut.inlet); o.start(t); o.stop(t + dur + 0.02);
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? MORI : DIMC, 13); }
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
