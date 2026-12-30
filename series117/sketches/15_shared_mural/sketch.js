// ============================================
// 15 みんなの壁画 ─ 4 人の合成の描き手と自分が、離れた 3 つの画面で、同じ壁に描く。このシリーズのまとめの作品。
// どのます目も「番号のいちばん新しい 1 筆」だけを見せる規則なので、とどく順がちがっても、最後は同じ絵になる（09 の考え方）。
// 色ごとに形もちがうので、色が見分けにくくても、白黒でも、絵の部分が読める（02 の考え方）。電波が切れても、描き続けられる。
// ドラッグ 描く　1〜6 色と形　7 消す　← → 筆の太さ　O 図書館の電波　G 白黒　N 次の絵　A 描き手を止める・動かす　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const GW15 = 64, GH15 = 40, INKS15 = [[CORAL, 4, 'さんご・星'], [MORI, 2, '深緑・三角'], [HIMA, 0, 'ひまわり・丸'], [SORA, 3, '空・ひし形'], [KURI, 1, '栗・四角'], [[150, 98, 150], 5, 'すみれ・十字']];
const SITE15 = ['広場', '駅', '図書館'], PAINT15 = ['はな', 'そら', 'うみ', 'もり'], EMPTY15 = 6;   // 3 つの画面。描き手 i は、画面 i % 3 の前にいる
let wall15 = [], post15 = [], plan15 = [], hand15 = [], net15 = [true, true, true], look15 = [], pick15 = 0, wide15 = 1, gray15 = false, pic15 = 0, clock15 = 0, idle15 = 0, room15 = [0, 0, 1], total15 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { pic15 = 0; pick15 = 0; wide15 = 1; gray15 = false; clock15 = 0; begin15(); }
function begin15() { seedRng(1500 + pic15); wall15 = [0, 1, 2].map(blank15); post15 = []; net15 = [true, true, true]; idle15 = 0; total15 = 0; let L = scene15(pic15); plan15 = rangeN(4).map((i) => L.filter((o) => o.who === i)); hand15 = rangeN(4).map((i) => ({ k: 0, wait: 0.2 * i, x: 0, y: 0 })); if (typeof createGraphics === 'function') { look15 = look15.length ? look15 : [0, 1, 2].map((i) => { let g = createGraphics(GW15 * (i ? 6 : 14), GH15 * (i ? 6 : 14)); g.pixelDensity(1); return g; }); look15.forEach((_, i) => repaint15(i)); } }

// ---- 規則：ます目ごとに、番号のいちばん新しい 1 筆だけを残す
function blank15() { return { clock: 0, cells: Array(GW15 * GH15).fill(null) }; }
function later15(a, b) { return !b || a.n > b.n || (a.n === b.n && a.who > b.who); }                 // 番号 = [書いた順の数, 人]。同じ数なら、人の番号の大きいほう
function stamp15(w, who, at, ink) { return { at, ink, n: w.clock + 1, who }; }                       // 見たことのあるどの数よりも、大きい数を付ける
function take15(w, o) { w.clock = Math.max(w.clock, o.n); if (!later15(o, w.cells[o.at])) return false; w.cells[o.at] = o; return true; }
function print15(w) { let h = 0x811c9dc5; for (let c of w.cells) { h ^= c ? c.ink + 1 : 0; h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }   // 絵の指紋（同じ絵なら同じ数）

// ---- 絵の下書き：空・丘・家・花。人ごとに持ち場がちがい、はしは少し重なる
function scene15(k) {
  rngPush(150 + k); let o = [], sunx = 10 + rndInt(40), hills = [rndRange(0.06, 0.1), rndRange(0, 6), rndRange(0.13, 0.2), rndRange(0, 6)], hill = (x) => 21 + 3.2 * Math.sin(x * hills[0] * 2 + hills[1]) + 1.6 * Math.sin(x * hills[2] * 2 + hills[3]), add = (who, x, y, ink) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < GW15 && y >= 0 && y < GH15) o.push({ who, at: y * GW15 + x, ink }); };
  let night = k % 3 === 2, homes = rangeN(3).map((i) => [6 + i * 21 + rndInt(8), 7 + rndInt(3), 6 + rndInt(3)]); for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let d = Math.hypot(x - sunx, (y - 7) * 1.05); if (y < hill(x) + 1) { if (d < 4.6) add(0, x, y, 2); else if (d < 9 && Math.floor(d) % 2 === 0) add(0, x, y, 0); else if ((x * 7 + y * 13) % (night ? 11 : 5) === 0) add(1, x, y, night ? 2 : 3); else if ((x + y * 2) % 3) add(1, x, y, night ? 5 : 3); } if (y >= hill(x)) add(2, x, y, (x * 3 + y * 5) % 11 === 0 ? 4 : 1); }
  for (let [hx, w, h] of homes) { let gy = Math.round(hill(hx + w / 2)) + 3; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) add(3, hx + x, gy - y, y > 1 && y < 4 && (x === 1 || x === w - 2) ? 2 : 4); for (let y = 0; y < Math.ceil(w / 2) + 1; y++) for (let x = y - 1; x <= w - y; x++) add(3, hx + x, gy - h - y, 0); }
  for (let i = 0; i < 26; i++) { let x = 1 + rndInt(GW15 - 3), y = Math.round(hill(x)) + 5 + rndInt(8), c = [0, 5, 2][i % 3]; for (let [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) add(i % 2 ? 0 : 3, x + a, y + b, a || b ? c : c === 2 ? 0 : 2); }
  let top = new Set(o.filter((q) => (q.who === 3 || (q.who === 0 && Math.floor(q.at / GW15) > 20))).map((q) => q.at)), under = (q) => (q.who === 1 || q.who === 2) && top.has(q.at); o = o.filter((q) => !under(q) || (q.at * 7) % 12 === 0);   // 家と花の下は、ほとんどぬらない。少しだけ重ねて、先にぬっておく
  let key1 = o.map((q) => (under(q) ? -99 : 0) + Math.floor((q.at % GW15) / 8 + rnd() * 1.4) + (q.who === 3 ? 3 : 0) + (q.who === 0 && Math.floor(q.at / GW15) > 20 ? 4 : 0)), ix = rangeN(o.length).sort((a, b) => key1[a] - key1[b] || a - b); rngPop(); return ix.map((i) => o[i]);
}

// ---- 描く・とどける
function brush15(i, who, at, ink) { let o = stamp15(wall15[i], who, at, ink); total15++; if (take15(wall15[i], o)) dab15(i, at); for (let j = 0; j < 3; j++) if (j !== i) post15.push({ from: i, to: j, o, t: 0.2 + 1.6 * rnd() }); }
function deliver15(dt) { let keep = []; for (let p of post15) { if (net15[p.from] && net15[p.to]) p.t -= dt; if (p.t > 0) keep.push(p); else if (take15(wall15[p.to], p.o)) dab15(p.to, p.o.at); } post15 = keep; }
function work15(dt) {                    // 合成の描き手
  hand15.forEach((q, i) => { q.wait -= dt; let n = 0; while (q.wait <= 0 && q.k < plan15[i].length && n++ < 4) { let o = plan15[i][q.k++]; brush15(i % 3, i, o.at, o.ink); q.x = o.at % GW15; q.y = Math.floor(o.at / GW15); q.wait += 0.032; } });
}
function dab15(i, at) {                  // 1 ますだけ描き直す
  let g = look15[i]; if (!g) return; let c = g.drawingContext, s = i ? 6 : 14, x = (at % GW15) * s, y = Math.floor(at / GW15) * s, o = wall15[i].cells[at]; c.fillStyle = 'rgb(246,240,226)'; c.fillRect(x, y, s, s); if (!o || o.ink === EMPTY15) return; let [col, k] = INKS15[o.ink]; if (gray15) { let v = unlin(lumOf(col)); col = [v, v, v]; } c.fillStyle = css(mixCol(col, KAMI, 0.45)); c.fillRect(x, y, s, s); c.fillStyle = css(col); let r = s * 0.46, a = x + s / 2, b = y + s / 2; c.beginPath();
  if (k === 0) c.arc(a, b, r, 0, 7); else if (k === 1) c.rect(a - r * 0.9, b - r * 0.9, r * 1.8, r * 1.8); else if (k === 2) { c.moveTo(a, b - r); c.lineTo(a + r, b + r * 0.8); c.lineTo(a - r, b + r * 0.8); } else if (k === 3) { c.moveTo(a, b - r); c.lineTo(a + r * 0.8, b); c.lineTo(a, b + r); c.lineTo(a - r * 0.8, b); } else if (k === 4) { for (let q = 0; q < 10; q++) { let u = q % 2 ? 0.48 * r : 1.08 * r, w = (q * Math.PI) / 5; if (q) c.lineTo(a + u * Math.sin(w), b - u * Math.cos(w)); else c.moveTo(a, b - u); } } else { c.rect(a - r, b - r * 0.32, 2 * r, r * 0.64); c.rect(a - r * 0.32, b - r, r * 0.64, 2 * r); } c.fill();
}
function repaint15(i) { for (let at = 0; at < GW15 * GH15; at++) dab15(i, at); }

function draw() {
  let dt = frameSec(); if (autoOn) { clock15 += dt; work15(dt); let t = hand15[1].k / Math.max(1, plan15[1].length); if (t > 0.3 && t < 0.62) { if (net15[2] && idle15 >= 0) { net15[2] = false; idle15 = -1; } } else if (idle15 === -1) { net15[2] = true; idle15 = 0; } if (hand15.every((q, i) => q.k >= plan15[i].length) && !post15.length) { idle15 += dt; if (idle15 > 9) { pic15++; begin15(); } } } deliver15(dt);
  boardBg(); hudTitle('みんなの壁画', 'ドラッグ 描く　1〜6 色と形　7 消す　← → 筆の太さ　O 図書館の電波　G 白黒　N 次の絵　A 描き手を止める・動かす　R はじめから　S 画像を保存'); let y = 84, w = width * 0.7, h = height - 130, k = Math.min((w - 40) / GW15, (h - 112) / GH15), gw = k * GW15, gh = k * GH15, ox = 30 + (w - gw) / 2, oy = y + 42; room15 = [ox, oy, k];
  noStroke(); fill(60, 46, 30, 60); rect(34, y + 6, w, h, 8); fill(...KURI); rect(30, y, w, h, 8); fill(...mixCol(KURI, KAMI, 0.25)); rect(38, y + 8, w - 16, h - 16, 5); say('町の壁（広場の画面）', 50, y + 30, INK, 16, LEFT, true); say(['朝', '昼', '夜'][pic15 % 3] + 'の絵　' + total15 + ' 筆', w + 12, y + 30, INK, 14, RIGHT); image(look15[0], ox, oy, gw, gh);
  hand15.forEach((q, i) => { if (q.k >= plan15[i].length || !autoOn || !q.k || !net15[i % 3]) return; let px = ox + (q.x + 0.5) * k, py = oy + (q.y + 0.5) * k; handMark(px, py, 20, [CORAL, SORA, MORI, KURI][i]); noStroke(); fill(...KAMI, 235); rect(px + 13, py + 12, 44, 19, 5); say(PAINT15[i], px + 35, py + 26, INK, 12, CENTER); });
  if (inBox(mouseX, mouseY, [ox, oy, gw, gh])) { let r = wide15 - 1; noFill(); stroke(...INK); strokeWeight(2); rect(ox + (Math.floor((mouseX - ox) / k) - r) * k, oy + (Math.floor((mouseY - oy) / k) - r) * k, (2 * r + 1) * k, (2 * r + 1) * k, 3); }
  let py = oy + gh + 14, pw = (w - 36) / 7; tray15 = INKS15.map((c, i) => { let b = [46 + i * pw, py, pw - 8, Math.min(44, y + h - py - 12)]; noStroke(); fill(...(i === pick15 ? KAMI : [214, 198, 178])); rect(...b, 7); if (i === pick15) { noFill(); stroke(...INK); strokeWeight(2.5); rect(...b, 7); } markShape(c[1], b[0] + 22, b[1] + b[3] / 2, 10, gray15 ? Array(3).fill(unlin(lumOf(c[0]))) : c[0], KAMI); say(i + 1 + ' ' + c[2].split('・')[0], b[0] + 38, b[1] + b[3] / 2 - 1, INK, 12); say(c[2].split('・')[1], b[0] + 38, b[1] + b[3] / 2 + 14, INK, 12); return b; }); let eb = [46 + 6 * pw, py, pw - 8, tray15[0][3]]; tray15.push(eb); noStroke(); fill(...(pick15 === 6 ? KAMI : [214, 198, 178])); rect(...eb, 7); say('7 消す', eb[0] + eb[2] / 2, eb[1] + eb[3] / 2 + 5, INK, 14, CENTER);
  drawSites15(w + 50, y, width - w - 80, h); say('とどく途中の筆 ' + post15.length + '　描き手は合成。あなたの筆は、保存も送信もしない', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
let tray15 = [];
function drawSites15(x, y, w, h) {       // ほかの 2 つの画面と、絵の指紋
  let F = wall15.map(print15), hh = Math.min((w - 28) * GH15 / GW15, (h - 270) / 2); [1, 2].forEach((i, q) => { let y0 = y + q * (hh + 66); sheet(x, y0, w, hh + 54, SITE15[i] + 'の画面', net15[i] ? MORI : AKA); say(net15[i] ? 'つながる' : '電波なし', x + w - 36, y0 + 26, net15[i] ? OKC : BADC, 13, RIGHT, true); let ww = (hh * GW15) / GH15; image(look15[i], x + (w - ww) / 2, y0 + 40, ww, hh); });
  let y0 = y + 2 * (hh + 66), h0 = h - 2 * (hh + 66), same = F[0] === F[1] && F[1] === F[2]; sheet(x, y0, w, h0, '絵の指紋（同じ絵なら同じ数）', HIMA); F.forEach((f, i) => { say(SITE15[i], x + 18, y0 + 52 + i * 22, INK, 13); say(f.toString(16).padStart(8, '0'), x + w - 18, y0 + 52 + i * 22, INK, 14, RIGHT, true); }); if (h0 > 128) { noStroke(); fill(...(same ? MORI : [236, 230, 220])); rect(x + 14, y0 + h0 - 40, w - 28, 30, 6); say(same ? '○ 3 つとも同じ絵' : post15.length ? 'とどくのを待っている…' : '', x + w / 2, y0 + h0 - 20, same ? KAMI : INK, 14, CENTER, true); }
}
function paint15() { let [ox, oy, k] = room15, x = Math.floor((mouseX - ox) / k), y = Math.floor((mouseY - oy) / k), r = wide15 - 1; if (x < 0 || y < 0 || x >= GW15 || y >= GH15) return; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (x + a >= 0 && x + a < GW15 && y + b >= 0 && y + b < GH15) { let at = (y + b) * GW15 + x + a, c = wall15[0].cells[at]; if (!c || c.ink !== pick15 || c.who !== 4) brush15(0, 4, at, pick15); } }
function mousePressed() { let c = tray15.findIndex((b) => inBox(mouseX, mouseY, b)); if (c >= 0) pick15 = c; else paint15(); return false; }
function mouseDragged() { paint15(); return false; }
function keyPressed() {
  if (commonKey('shared-mural', restart15)) return false; let k = key.toLowerCase(); if (key >= '1' && key <= '7') pick15 = +key - 1; else if (key === RIGHT_ARROW) wide15 = Math.min(3, wide15 + 1); else if (key === LEFT_ARROW) wide15 = Math.max(1, wide15 - 1); else if (k === 'o') { net15[2] = !net15[2]; if (idle15 === -1) idle15 = 0; } else if (k === 'g') { gray15 = !gray15; look15.forEach((_, i) => repaint15(i)); } else if (k === 'n') { pic15++; begin15(); } return false;
}

// やってみよう
// 1. O で図書館の電波を切ってから、大きく描こう。つなぐと、図書館の絵はどう追いつく？
// 2. G で白黒にしても、家・花・空は見分けられる？ 形がなかったら？
// 3. 描き手と同じ所をなぞると、どちらが残る？ 規則を「古いほうが勝ち」にすると、どんな壁画になる？
// 4. ★ INKS15 の色と形を変えて、自分の町の壁画にしよう（形は 6 つともちがうように）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let w = blank15(), six = [[0, 5, 0], [1, 5, 1], [2, 5, 2], [0, 6, 3], [3, 6, 4]].map(([who, at, ink], i) => ({ at, ink, n: 1 + Math.floor(i / 2), who })).concat({ at: 5, ink: EMPTY15, n: 2, who: 4 }), perm = (a) => (a.length < 2 ? [a] : a.flatMap((v, i) => perm(a.filter((_, j) => j !== i)).map((q) => [v, ...q]))), run = (L) => { let q = blank15(); L.forEach((o) => take15(q, o)); return print15(q); }, all = perm(six), want = run(six);
  check('同じ 2 ますに重ねた 6 筆の、720 通りのとどき方で、どれも同じ絵', all.length === 720 && all.every((o) => run(o) === want)); check('とどいた順に重ねるだけの規則なら、順番で絵が変わる', new Set(all.map((L) => { let m = {}; L.forEach((o) => (m[o.at] = o.ink)); return m[5] + '/' + m[6]; })).size > 1); check('同じ筆が 2 回とどいても、変わらない', run(six.concat(six)) === want);
  seedRng(15); let L = scene15(0), S = [0, 1, 2].map(blank15), ops = [], box = [[], [], []]; L.forEach((o, i) => { let s = o.who % 3, q = stamp15(S[s], o.who, o.at, o.ink); take15(S[s], q); ops.push(q); for (let j = 0; j < 3; j++) if (j !== s) box[j].push(q); if (i % 5 === 0) for (let j = 0; j < 2; j++) for (let k = 0; k < 6 && box[j].length; k++) take15(S[j], box[j].splice(rndInt(box[j].length), 1)[0]); }); let apart = print15(S[2]) !== print15(S[0]); box.forEach((b, j) => { while (b.length) take15(S[j], b.splice(rndInt(b.length), 1)[0]); });
  check('4 人が描いた ' + ops.length + ' 筆：図書館だけ最後まで電波がなくても、つなげば 3 つとも同じ絵', apart && S.every((q) => print15(q) === print15(S[0])) && ops.length > 1500); let mix2 = true; for (let k = 0; k < 5; k++) { let o = ops.slice(); for (let i = o.length - 1; i > 0; i--) { let j = rndInt(i + 1); [o[i], o[j]] = [o[j], o[i]]; } if (run(o) !== print15(S[0])) mix2 = false; } check('全部の筆を、くじで 5 通りにまぜてとどけても同じ絵', mix2);
  let id = new Set(ops.map((o) => o.n + '-' + o.who + '-' + o.at)); check('同じますの筆の番号は、どれもちがう', id.size === ops.length); check('6 つの色の形は、全部ちがう（白黒でも読める）', new Set(INKS15.map((c) => c[1])).size === 6); check('自分があとから描けば、かならず自分の筆が見える', (() => { let q = stamp15(S[1], 4, ops[9].at, 5); return take15(S[1], q) && S[1].cells[ops[9].at].ink === 5 && w.cells.every((c) => c === null); })()); reportSelfTest();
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
// ---- 色の計算（sRGB は 0〜255）
function linOf(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }   // 画面の数 → 光の強さ
function unlin(v) { v = clampv(v, 0, 1); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }   // その逆
function lumOf(c) { return 0.2126 * linOf(c[0]) + 0.7152 * linOf(c[1]) + 0.0722 * linOf(c[2]); }        // 相対輝度 0〜1
function ratioOf(a, b) { let p = lumOf(a), q = lumOf(b); return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05); }   // コントラスト比 1〜21
function labOf(c) { let r = linOf(c[0]), g = linOf(c[1]), b = linOf(c[2]), f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (t * 24389 / 27 + 16) / 116), X = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.9504700), Y = f(0.2126729 * r + 0.7151522 * g + 0.0721750 * b), Z = f((0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.0888300); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; }   // CIELAB（D65）
function dE(a, b) { let p = labOf(a), q = labOf(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }   // 色の差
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
