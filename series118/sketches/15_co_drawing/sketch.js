// ============================================
// 15 いっしょに描く相棒 ─ だいだいの線は自分、青い線はしくみの提案。描き終わるたびに、しくみが 1 つだけ、控えめに重ねて見せる。受ける・半分だけ・動かす・断る・戻す。自分の線は、決して変えられない。
// 提案は 4 種類：まっすぐに整える・まるく整える・鏡に写す・くり返す。自信は、線がその形にどれだけ近いかから計算し、好みの重み（受けると上がり、断ると下がる）をかける。自信がうすさに出て、境目より小さければ黙っている（00 の考え方）。
// まとめの作品：00 の黙る境目、03 の取り消し、04 の自信の見せ方、10 の部分だけ、11 の「ひろげておく」を 1 枚の絵に。
// ドラッグ = 描く　Y 受ける　E 半分だけ　X 断る　提案をドラッグ = 動かす　Z 戻す　C 白紙　← → 口出しの境目　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const HELP15 = ['まっすぐに整える', 'まるく整える', '鏡に写す', 'くり返す'], ROUGH15 = 0.045;   // ★ 提案の種類と、どれくらいのゆがみまで「その形」とみなすか
let own15 = [], page15 = [], offer15 = null, taste15 = [0, 0, 0, 0], quiet15 = 0.25, held15 = null, grab15 = null, area15 = [0, 0, 1, 1], clock15 = 0, play15 = null, scene15 = 1, tally15 = [0, 0, 0], say15 = '';

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { quiet15 = 0.25; scene15 = 1; blank15(); area15 = [30, 84, (width - 60) * 0.7, height - 124]; for (let i = 0; i < 5; i++) { put15(play15.list[play15.at++]); decide15(); } }
function blank15() { page15 = []; offer15 = null; taste15 = [0, 0, 0, 0]; held15 = null; grab15 = null; tally15 = [0, 0, 0]; say15 = '線を描くと、しくみが提案を考える'; clock15 = 0; play15 = { list: script15(scene15), at: 0, t: 0, mode: 'draw' }; }

// ---- 線 = 点の列（紙の上の 0〜1.4 × 0〜1）。長さで等間隔の 48 点に直してから考える
function even15(p, n) { let L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); let T = L[L.length - 1], r = [], j = 0; if (T <= 0) return rangeN(n).map(() => p[0].slice()); for (let k = 0; k < n; k++) { let s = (T * k) / (n - 1); while (j < p.length - 2 && L[j + 1] < s) j++; let u = L[j + 1] > L[j] ? clampv((s - L[j]) / (L[j + 1] - L[j]), 0, 1) : 0; r.push([p[j][0] + (p[j + 1][0] - p[j][0]) * u, p[j][1] + (p[j + 1][1] - p[j][1]) * u]); } return r; }
function long15(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
function near15(rms, len) { return Math.exp(-((rms / (ROUGH15 * len)) ** 2)); }   // ゆがみ → 形の近さ（0〜1）
function line15(p) {                     // いちばん近い直線（主成分の向き）
  let mx = meanOf(p.map((q) => q[0])), my = meanOf(p.map((q) => q[1])), a = 0, b = 0, c = 0; for (let [x, y] of p) { a += (x - mx) ** 2; b += (x - mx) * (y - my); c += (y - my) ** 2; } let th = 0.5 * Math.atan2(2 * b, a - c), ux = Math.cos(th), uy = Math.sin(th), t = p.map(([x, y]) => (x - mx) * ux + (y - my) * uy), r = Math.sqrt(meanOf(p.map(([x, y]) => ((x - mx) * uy - (y - my) * ux) ** 2))), t0 = t[0], t1 = t[p.length - 1]; return { fit: near15(r, Math.abs(t1 - t0) * 0.45 + 1e-9), pts: p.map((_, i) => { let s = t0 + ((t1 - t0) * i) / (p.length - 1); return [mx + s * ux, my + s * uy]; }) };
}
function ring15(p) {                     // いちばん近い円（x² + y² を 1 次式で合わせる最小 2 乗）。端と端が近くないと、円とはみなさない
  let mx = meanOf(p.map((q) => q[0])), my = meanOf(p.map((q) => q[1])), a = 0, b = 0, c = 0, d = 0, e = 0; for (let [x, y] of p) { let u = x - mx, v = y - my, w = u * u + v * v; a += u * u; b += u * v; c += v * v; d += u * w; e += v * w; } let D = a * c - b * b; if (D < 1e-14) return { fit: 0, pts: p, r: 0 }; let u0 = (d * c - e * b) / D / 2, v0 = (e * a - d * b) / D / 2, R = Math.sqrt(u0 * u0 + v0 * v0 + (a + c) / p.length), cx = mx + u0, cy = my + v0, rms = Math.sqrt(meanOf(p.map(([x, y]) => (Math.hypot(x - cx, y - cy) - R) ** 2))), gap = Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) / Math.max(1e-9, R), s = Math.atan2(p[0][1] - cy, p[0][0] - cx), turn = 0; for (let i = 1; i < p.length; i++) { let A = Math.atan2(p[i - 1][1] - cy, p[i - 1][0] - cx), B = Math.atan2(p[i][1] - cy, p[i][0] - cx); turn += Math.atan2(Math.sin(B - A), Math.cos(B - A)); }
  return { fit: near15(rms, 2.2 * R) * Math.exp(-(gap ** 2)) * (Math.abs(turn) > 4.5 ? 1 : 0), cx, cy, r: R, pts: p.map((_, i) => { let q = s + (Math.sign(turn) * 2 * Math.PI * i) / (p.length - 1); return [cx + R * Math.cos(q), cy + R * Math.sin(q)]; }) };
}
function twin15(p, q) {                  // 2 本の線は、ずらすと重なる？（くり返しの手がかり）
  let dx = meanOf(p.map((v, i) => v[0] - q[i][0])), dy = meanOf(p.map((v, i) => v[1] - q[i][1])), r = Math.sqrt(meanOf(p.map((v, i) => (v[0] - q[i][0] - dx) ** 2 + (v[1] - q[i][1] - dy) ** 2))), far = Math.hypot(dx, dy), len = long15(p); return { fit: near15(r, len * 0.7) * (far > 0.04 && far < 0.7 ? 1 : 0), dx, dy };
}
function taste15of(k, t) { return 1 / (1 + Math.exp(-0.7 * t[k] - 1.1)); }   // 好みの重み（この教材で決めた模型）
function offers15(own, t) {              // 最後の線への、4 つの提案と自信
  let p = own[own.length - 1], L = line15(p), C = ring15(p), xs = p.map((q) => q[0]), side = Math.min(...xs) > 0.72 || Math.max(...xs) < 0.68, best = { fit: 0, dx: 0, dy: 0 }; if (own.length > 1) { let q = twin15(p, own[own.length - 2]); if (q.fit > best.fit) best = q; } let out = p.map((q) => [q[0] + best.dx, q[1] + best.dy]), inn = out.every((q) => q[0] > 0 && q[0] < 1.4 && q[1] > 0 && q[1] < 1);
  let raw = [L.fit * (long15(p) > 0.05 ? 1 : 0), C.fit, side ? 0.55 : 0, inn ? best.fit : 0], pts = [L.pts, C.pts, p.map((q) => [1.4 - q[0], q[1]]), out]; return raw.map((v, k) => ({ kind: k, conf: v * taste15of(k, t), pts: pts[k] }));
}
function put15(p) { let q = even15(p, 48); page15.push({ who: 0, pts: q }); let O = offers15(mine15(), taste15), b = O[argMax(O.map((o) => o.conf))]; offer15 = { ...b, all: O.map((o) => o.conf), half: false, shown: b.conf >= quiet15, base: q, age: 0 }; say15 = offer15.shown ? '提案：' + HELP15[b.kind] + '（自信 ' + fmtN(b.conf * 100, 0) + ' %）' : '自信が境目より小さいので、黙っている'; }
function mine15() { return page15.filter((s) => s.who === 0).map((s) => s.pts); }
function yes15() { if (!offer15 || !offer15.shown) return; page15.push({ who: 1, pts: offer15.pts.map((q) => q.slice()), kind: offer15.kind }); taste15[offer15.kind]++; tally15[offer15.half ? 1 : 0]++; say15 = '受けた：' + HELP15[offer15.kind]; offer15 = null; }
function no15() { if (!offer15 || !offer15.shown) return; taste15[offer15.kind]--; tally15[2]++; say15 = '断った。この種類は、少し控えるようにする'; offer15 = null; }
function half15() { if (!offer15 || !offer15.shown || offer15.half) return; let o = offer15; o.half = true; o.pts = o.kind < 2 ? o.pts.map((q, i) => [(q[0] + o.base[i][0]) / 2, (q[1] + o.base[i][1]) / 2]) : even15(o.pts.slice(0, 24), 48); say15 = o.kind < 2 ? '自分の線との、まん中に' : '前の半分だけに'; }
function undo15() { offer15 = null; if (page15.length) { let s = page15.pop(); say15 = s.who ? 'しくみの線を戻した' : '自分の線を戻した'; } }

// ---- 自動デモの手（合成の描き手）：少しふるえた線で、庭の絵を描く
function script15(seed) {
  rngPush(seed * 271 + 3); let wob = (f, n, a) => { let c = rangeN(6).map(() => [randn() * a, randn() * a]); return rangeN(n + 1).map((i) => { let u = i / n, p = f(u); for (let k = 0; k < 6; k++) { p[0] += (c[k][0] * Math.sin((k + 1) * Math.PI * u * 1.3 + k)) / (k + 1); p[1] += (c[k][1] * Math.sin((k + 1) * Math.PI * u * 1.7 + 2 * k)) / (k + 1); } return p; }); }, ci = (x, y, r) => wob((u) => [x + r * Math.cos(2 * Math.PI * u - 1.5), y + r * Math.sin(2 * Math.PI * u - 1.5)], 60, 0.007), li = (a, b, c, d) => wob((u) => [a + (c - a) * u, b + (d - b) * u], 30, 0.006), arcs = (x, y, w, h) => wob((u) => [x + w * u, y - h * Math.sin(Math.PI * u)], 40, 0.01 * w), petal = (x, y, a, s) => wob((u) => { let q = Math.sin(Math.PI * u), v = 2 * Math.PI * u; return [x + s * (Math.cos(a) * q * 1.2 - Math.sin(a) * 0.35 * Math.sin(v)), y + s * (Math.sin(a) * q * 1.2 + Math.cos(a) * 0.35 * Math.sin(v))]; }, 40, 0.003);
  let e = rndRange(-0.02, 0.02), L = [li(0.08, 0.8 + e, 1.32, 0.8 - e), ci(1.08, 0.24, 0.11), arcs(0.08, 0.79, 0.5, 0.26), li(0.32, 0.8, 0.32, 0.44 + e), ci(0.32, 0.37, 0.055), petal(0.35, 0.33, -0.7, 0.1), petal(0.32, 0.31, -1.57, 0.1), petal(0.28, 0.34, -2.4, 0.1), arcs(0.62, 0.86, 0.12, 0.05), arcs(0.78, 0.86, 0.12, 0.05), arcs(1.1, 0.87, 0.12, 0.05), li(0.5, 0.25, 0.62, 0.2), arcs(0.52, 0.17, 0.1, 0.05), arcs(0.62, 0.17, 0.1, 0.05), li(0.44, 0.8, 0.44, 0.58), ci(0.44, 0.52, 0.045)]; rngPop(); return L;
}
function decide15() { if (!offer15 || !offer15.shown) { offer15 = null; return; } rngPush(scene15 * 97 + play15.at * 13); let u = rnd(); rngPop(); if (offer15.kind === 0 && play15.at === 4) half15(); if (u < 0.35 + 0.6 * offer15.conf) yes15(); else no15(); }   // 合成の人：自信が高い提案ほど受けやすい（模型）
function auto15(dt) { let q = play15; q.t += dt; if (q.at >= q.list.length) { if (q.t > 6) { scene15++; blank15(); } return; } if (q.mode === 'draw') { let u = q.t / 1.1, p = q.list[q.at], n = Math.max(2, Math.ceil(clampv(u, 0, 1) * p.length)); held15 = p.slice(0, n); if (u >= 1) { held15 = null; put15(p); q.at++; q.mode = 'look'; q.t = 0; } } else if (q.t > (offer15 && offer15.shown ? 1.9 : 0.7)) { decide15(); q.mode = 'draw'; q.t = 0; } }

function draw() {
  let dt = frameSec(); area15 = [30, 84, (width - 60) * 0.7, height - 124]; if (offer15) offer15.age += dt; if (autoOn) auto15(dt); printBg(); hudTitle('いっしょに描く相棒', 'ドラッグ = 描く　Y 受ける　E 半分だけ　X 断る　提案をドラッグ = 動かす　Z 戻す　C 白紙　← → 口出しの境目　A 自動　R はじめから　S 画像を保存');
  let [x, y, w, h] = area15; sheet(x, y, w, h); clipBox(x, y, w, h, 8, () => { dotFill(x, y, w, h, [232, 222, 202], 1.2, 16); inkOver(() => { for (let s of page15) ink15(s.pts, s.who ? [116, 152, 214] : [246, 160, 84], s.who ? 7 : 6); if (held15) ink15(held15, [246, 160, 84], 6); }); if (offer15 && offer15.shown) { let a = offer15.conf * smooth01(offer15.age / 0.5); drawingContext.setLineDash([2, 9]); ink15(offer15.pts, INKB, 4.5, 0.25 + 0.75 * a); drawingContext.setLineDash([]); ink15(offer15.pts, INKB, 9, 0.35 * a); } if (held15 && held15.length) { let [hx, hy] = scr15(held15[held15.length - 1]); handMark(hx, hy, 20, INKO); } });
  if (!page15.length && !held15) say('ここに描く', x + w / 2, y + h / 2, [180, 170, 156], 20, CENTER); sayFit(say15, x + 18, y + h - 18, w * 0.7, INK, 15); side15(x + w + 18, y, width - x - w - 48, h); autoBadge(); drawSelfTest();
}
function scr15(p) { let [x, y, w, h] = area15, k = Math.min(w / 1.4, h); return [x + (w - 1.4 * k) / 2 + p[0] * k, y + (h - k) / 2 + p[1] * k]; }
function pap15(mx, my) { let [x, y, w, h] = area15, k = Math.min(w / 1.4, h); return [(mx - x - (w - 1.4 * k) / 2) / k, (my - y - (h - k) / 2) / k]; }
function ink15(p, col, sw, a) { if (p.length < 2) return; let c = drawingContext; c.save(); c.strokeStyle = css(col, a); c.lineWidth = sw; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => { let [X, Y] = scr15(q); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.stroke(); c.restore(); }
function side15(x, y, w, h) {
  sheet(x, y, w, h, 'しくみの考え'); let X = x + 18, bw = w - 36, o = offer15; say(o ? (o.shown ? '提案しています' : '黙っています') : '待っています', X, y + 54, o && o.shown ? INKB : DIMC, 15); HELP15.forEach((s, k) => { let Y = y + 88 + k * 48, c = o ? o.all[k] : 0, me = o && o.kind === k && o.shown; if (me) { noStroke(); fill(...PALB); rect(x + 10, Y - 18, w - 20, 44, 8); } say(s, X, Y, INK, 14); say(o ? fmtN(c * 100, 0) + ' %' : '―', x + w - 18, Y, me ? INKB : DIMC, 14, RIGHT); noStroke(); fill(...LINEC); rect(X, Y + 7, bw, 11, 5); if (c > 0.01) { fill(...(c >= quiet15 ? INKB : [168, 184, 212])); rect(X, Y + 7, bw * c, 11, 5); } stroke(...INKO); strokeWeight(2); line(X + bw * quiet15, Y + 4, X + bw * quiet15, Y + 21); });
  let Y = y + 296; say('口出しの境目 ' + fmtN(quiet15 * 100, 0) + ' %（だいだいの線）', X, Y, TXO, 14); say('好みの重み', X, Y + 36, INK, 14); HELP15.forEach((s, k) => { let yy = Y + 60 + k * 24; say(s, X, yy, DIMC, 13); hbar(X + 124, yy - 10, bw - 172, 11, taste15of(k, taste15), INKM); say(fmtN(taste15of(k, taste15), 2), x + w - 18, yy, INK, 13, RIGHT); });
  let y2 = Y + 186, a = page15.filter((s) => !s.who).length, b = page15.length - a; say('自分の線 ' + a + ' 本　受けた線 ' + b + ' 本', X, y2, INK, 14); say('受けた ' + tally15[0] + '　半分だけ ' + tally15[1] + '　断った ' + tally15[2], X, y2 + 24, DIMC, 13); sayBox('近い形をさがすだけの、小さな計算。何を描いているかは知らない。線の意味を決めるのは、描く人。', X, y2 + 58, bw, DIMC, 13);
}
function mousePressed() {
  if (!inBox(mouseX, mouseY, area15)) return false; if (autoOn) { autoOn = false; held15 = null; offer15 = null; } let q = pap15(mouseX, mouseY), tr = offer15 && offer15.shown && offer15.pts.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.02); if (tr) grab15 = q; else { offer15 = null; held15 = [q]; } return false;
}
function mouseDragged() { let q = pap15(mouseX, mouseY); if (grab15 && offer15) { let dx = q[0] - grab15[0], dy = q[1] - grab15[1]; offer15.pts = offer15.pts.map((p) => [p[0] + dx, p[1] + dy]); grab15 = q; } else if (held15 && !autoOn) { let l = held15[held15.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.004 && held15.length < 1500) held15.push([clampv(q[0], -0.1, 1.5), clampv(q[1], -0.05, 1.05)]); } return false; }
function mouseReleased() { if (held15 && !autoOn) { if (held15.length > 4 && long15(held15) > 0.03) put15(held15); held15 = null; } grab15 = null; }
function keyPressed() {
  if (key === 'a' || key === 'A') { if (!autoOn) { blank15(); autoOn = true; } else { autoOn = false; held15 = null; if (play15.mode === 'draw') play15.t = 0; } return false; }
  if (commonKey('co-drawing', restart15)) return false; let hand = true; if (key === 'y' || key === 'Y' || key === ENTER) yes15(); else if (key === 'e' || key === 'E') half15(); else if (key === 'x' || key === 'X') no15(); else if (key === 'z' || key === 'Z') undo15(); else if (key === 'c' || key === 'C') blank15(); else if (key === RIGHT_ARROW) quiet15 = Math.min(0.95, quiet15 + 0.05); else if (key === LEFT_ARROW) quiet15 = Math.max(0, quiet15 - 0.05); else hand = false;
  if (hand) { autoOn = false; held15 = null; } return !hand ? undefined : false;
}

// やってみよう
// 1. わざとゆがんだ丸と、ていねいな丸を描いて、自信（青い線のこさ）をくらべよう
// 2. 同じ形をとなりにもう 1 つ描くと、「くり返す」が出る？ 3 つめ、4 つめは？
// 3. 同じ種類の提案を何度も断ると、いつ黙る？ その学び方は、うれしい？ 困る？（14 へ）
// 4. ★ 5 つめの提案を offers15 に足そう。自信は、何から計算する？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(15); let keep = [page15, offer15, taste15, quiet15, held15, grab15, clock15, play15, scene15, tally15, say15]; quiet15 = 0.25; scene15 = 3; blank15(); let L = play15.list, safe = true, lock = [];
  for (let i = 0; i < 60; i++) { let u = rnd(); if (u < 0.35 || !offer15) { put15(L[rndInt(L.length)]); lock.push(JSON.stringify(page15[page15.length - 1].pts)); } else if (u < 0.5) half15(); else if (u < 0.75) yes15(); else if (u < 0.95) no15(); else offer15.pts.forEach((p) => (p[0] += 0.1)); if (JSON.stringify(mine15()) !== '[' + lock.join() + ']') safe = false; } check('受けても、直しても、断っても、自分の線は 1 点も変わらない', safe && lock.length > 15);
  blank15(); let circ = (a) => { let c = rangeN(48).map(() => randn() * a); return even15(rangeN(61).map((i) => { let q = (2 * Math.PI * i) / 60, r = 0.15 + c[i % 48]; return [0.5 + r * Math.cos(q), 0.4 + r * Math.sin(q)]; }), 48); }, C = ring15(circ(0)); check('円をさがす計算が、植えたまん中と半径をもどす', near(C.cx, 0.5, 0.004) && near(C.cy, 0.4, 0.004) && near(C.r, 0.15, 0.002) && C.fit > 0.95);
  let st = (a) => even15(rangeN(31).map((i) => [0.1 + 0.02 * i, 0.2 + 0.015 * i + randn() * a]), 48), m = (f) => meanOf(rangeN(12).map(f)); check('線がゆがむほど、自信は下がる（円も直線も）', m(() => ring15(circ(0.004)).fit) > m(() => ring15(circ(0.02)).fit) + 0.1 && m(() => line15(st(0.003)).fit) > m(() => line15(st(0.02)).fit) + 0.1 && line15(st(0)).fit > 0.99 && line15(circ(0)).fit < 0.05 && ring15(st(0)).fit === 0);
  let p = even15(L[8], 48), q = p.map((v) => [v[0] + 0.16, v[1] + 0.02]), T = twin15(q, p); check('同じ形をずらして描くと、ずれの大きさがもどり、次はその先に出る', near(T.dx, 0.16, 1e-9) && near(T.dy, 0.02, 1e-9) && T.fit > 0.999 && near(offers15([p, q], [0, 0, 0, 0])[3].pts[0][0], p[0][0] + 0.32, 1e-9)); let mr = offers15([even15(L[4], 48)], [0, 0, 0, 0])[2].pts.map((v) => [1.4 - v[0], v[1]]); check('鏡に 2 回写すと、もとの線', mr.every((v, i) => near(v[0], even15(L[4], 48)[i][0], 1e-9)));
  put15(L[1]); let B = JSON.stringify(page15), ok = offer15 && offer15.shown; yes15(); let n = page15.length; undo15(); check('受けてから戻すと、受ける前の絵にもどる', ok && n === 2 && JSON.stringify(page15) === B); check('断ると、その種類の自信だけが下がる', (() => { let a = offers15([even15(L[1], 48)], [0, 0, 0, 0]), b = offers15([even15(L[1], 48)], [0, -3, 0, 0]); return b[1].conf < a[1].conf * 0.7 && [0, 2, 3].every((k) => a[k].conf === b[k].conf); })()); let cnt = [0, 0.3, 0.6, 0.9].map((v) => { quiet15 = v; return L.filter((s) => { put15(s); return offer15.shown; }).length; }); check('境目を上げるほど、口を出す回数は減る', cnt.every((v, i) => !i || v <= cnt[i - 1]) && cnt[0] > cnt[3]);
  [page15, offer15, taste15, quiet15, held15, grab15, clock15, play15, scene15, tally15, say15] = keep; rngPop(); reportSelfTest();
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
function printBg() {                    // 刷りものの紙：左下に青、右上にだいだいの網点（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); bgPrint.background(...PAPER); let c = bgPrint.drawingContext, D = Math.hypot(width, height);
    for (let [col, ox, oy, ang] of [[INKB, 0, height, 0.26], [INKO, width, 0, 1.31]]) { c.fillStyle = css(col, 0.2); let ca = Math.cos(ang), sa = Math.sin(ang), n = Math.ceil(D / 11); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { let x = ox + (i * ca - j * sa) * 11, y = oy + (i * sa + j * ca) * 11, r = 4.4 * (1 - Math.hypot(x - ox, y - oy) / (D * 0.34)); if (r > 0.3 && x > -6 && y > -6 && x < width + 6 && y < height + 6) { c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); } } }
  }
  image(bgPrint, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（2 色の版が少しずれて重なる）
  noStroke(); drawingContext.save(); drawingContext.globalCompositeOperation = 'multiply'; fill(130, 160, 216); rect(0, 15, 14, 30); fill(247, 172, 104); rect(5, 20, 14, 30); drawingContext.restore();
  textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(80, 60, 40, 46); rect(x + 3, y + 4, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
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
// ---- 絵の道具：人・しくみ・ふきだし・網点
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function inkOver(f) { let c = drawingContext; c.save(); c.globalCompositeOperation = 'multiply'; f(); c.restore(); }   // 重なりがこくなる刷り方（かけ算）
function personMark(x, y, s, col) {      // 人（合成の利用者）。(x, y) = 足もと、s = 高さ
  noStroke(); fill(...(col || INKO)); ellipse(x, y - s * 0.79, s * 0.36, s * 0.36); beginShape(); for (let i = 0; i <= 12; i++) { let a = Math.PI + (Math.PI * i) / 12; vertex(x + s * 0.31 * Math.cos(a), y - s * 0.22 + s * 0.34 * Math.sin(a)); } vertex(x + s * 0.31, y); vertex(x - s * 0.31, y); endShape(CLOSE);
}
function machineMark(x, y, s, col) {     // しくみ（機械）。(x, y) = 下のまん中、s = 高さ
  col = col || INKB; stroke(...col); strokeWeight(Math.max(1.5, s * 0.05)); line(x, y - s * 0.7, x, y - s * 0.9); noStroke(); fill(...INKO); ellipse(x, y - s * 0.93, s * 0.13, s * 0.13); fill(...col); rect(x - s * 0.38, y - s * 0.72, s * 0.76, s * 0.72, s * 0.14); fill(...KAMI); rect(x - s * 0.26, y - s * 0.58, s * 0.52, s * 0.28, s * 0.06); fill(...col); rect(x - s * 0.16, y - s * 0.5, s * 0.08, s * 0.12); rect(x + s * 0.08, y - s * 0.5, s * 0.08, s * 0.12);
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + 2, y + h * 0.4, x + 2, y + h * 0.75, x - 11, y + h * 0.62); if (side > 0) triangle(x + w - 2, y + h * 0.4, x + w - 2, y + h * 0.75, x + w + 11, y + h * 0.62); }   // ふきだし（side = しっぽの向き −1 左、1 右）
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function dotFill(x, y, w, h, col, r, gap) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(col); c.beginPath(); for (let j = 0, Y = y; Y < y + h + gap; j++, Y += gap * 0.8) for (let X = x + (j % 2 ? gap / 2 : 0); X < x + w + gap; X += gap) { c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 2 * Math.PI); } c.fill(); c.restore(); }   // 網点でぬる
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TXO : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
