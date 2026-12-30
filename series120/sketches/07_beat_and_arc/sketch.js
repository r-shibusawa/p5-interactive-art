// ============================================
// 07 身ぶりの語彙 ─ 指す・示す・拍を取る・囲む。同じうでで、4 つの形を描く。うでが短かったり、ひじがあまり曲がらなかったりすると、形はどうなる？
// うでは 3 関節（肩・ひじ・手首）。肩とひじで手の場所を、手首で手の向きを決める。手の場所から角度を出す計算（逆運動学）は、2 本の棒なら余弦定理で正確に解ける。
// 届かない所を、近くの届く点にずらす（切りつめ）と、形がつぶれる。形ごと小さくして動かす（形を保つ）と、小さくても同じ形に見える。関節の範囲は、この教材で決めた模型。
// 1〜4 身ぶり　← → うでの長さ　↑↓ 身ぶりの大きさ　F 切りつめ・形を保つ　T 速さ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const NAME07 = ['指す', '示す', '拍を取る', '囲む'], NOTE07 = ['人さし指を伸ばし、手前から 1 本の線', '手のひらを上に、ゆっくり横へ', '下へ短く 3 回。形より、間が大事', '両手で輪を作るように、まるく'];
const SH07 = [-1.2, 2.2], EL07 = [0.25, 2.5], WR07 = [-1.3, 1.3];   // ★ 肩・ひじ・手首が動ける範囲（ラジアン。肩は 0 = 右、下が正。ひじは 0 = まっすぐ）
let form07, len07, big07, keep07, fast07, u07, tour07, path07, shape07, trace07;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { form07 = 3; len07 = 0.8; big07 = 1; keep07 = true; fast07 = false; tour07 = 0; fresh07(); }
function fresh07() { path07 = wish07(form07, big07); shape07 = keep07 ? fit07(path07, len07) : { pts: path07.map((p) => clamp07(p, len07)), s: 1, dx: 0, dy: 0 }; u07 = 0; trace07 = []; }

// ---- 手の通り道（肩を原点、x は外、y は下。長さ 1 = もとのうで）
function wish07(k, big) {                // 描きたい形（61 点）
  let P = rangeN(61).map((i) => { let u = i / 60, t = 2 * Math.PI * u; return k === 0 ? [0.25 + 0.72 * u, 0.42 - 0.66 * u] : k === 1 ? [0.3 + 0.62 * u, 0.42 - 0.3 * Math.sin(Math.PI * u * 0.8)] : k === 2 ? [0.62 + 0.05 * Math.sin(3 * t), 0.1 + 0.28 * Math.abs(Math.sin(1.5 * t))] : [0.55 + 0.38 * Math.cos(t), 0.1 + 0.38 * Math.sin(t)]; }), c = [meanOf(P.map((p) => p[0])), meanOf(P.map((p) => p[1]))]; return P.map((p) => [c[0] + (p[0] - c[0]) * big, c[1] + (p[1] - c[1]) * big]);
}
function hand07(q, L) { let a = L / 2; return [a * Math.cos(q[0]) + a * Math.cos(q[0] - q[1]), a * Math.sin(q[0]) + a * Math.sin(q[0] - q[1])]; }   // 順運動学：角度 → 手の場所（ひじは上へ曲がる）
function solve07(p, L) {                 // 逆運動学：手の場所 → [肩, ひじ]（余弦定理）
  let a = L / 2, r = Math.hypot(p[0], p[1]), c = clampv((r * r) / (2 * a * a) - 1, -1, 1), e = Math.acos(c); return [Math.atan2(p[1], p[0]) + e / 2, e];
}
function reach07(p, L) { let r = Math.hypot(p[0], p[1]), q = solve07(p, L); return r <= L + 1e-12 && q[1] >= EL07[0] - 1e-9 && q[1] <= EL07[1] + 1e-9 && q[0] >= SH07[0] - 1e-9 && q[0] <= SH07[1] + 1e-9; }
function clamp07(p, L) { let q = solve07(p, L), e = clampv(q[1], EL07[0], EL07[1]), a = Math.atan2(p[1], p[0]) + e / 2; return hand07([clampv(a, SH07[0], SH07[1]), e], L); }   // 角度を範囲に切りつめた手の場所
function fit07(pts, L) {                 // 形を保つ：まん中をずらした候補（格子）ごとに、全部の点が届くいちばん大きい倍率を探す
  let c = [meanOf(pts.map((p) => p[0])), meanOf(pts.map((p) => p[1]))], best = { s: -1 }, few = pts.filter((_, i) => i % 3 === 0);
  let ok = (s, ox, oy, list) => list.every((p) => reach07([ox + (p[0] - c[0]) * s, oy + (p[1] - c[1]) * s], L)); if (ok(1, c[0], c[1], pts)) return { pts: pts.map((p) => p.slice()), s: 1, dx: 0, dy: 0 };
  for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) { let ox = L * (0.1 + 0.06 * i), oy = L * (-0.4 + 0.07 * j); if (!ok(Math.max(0.02, best.s + 1e-6), ox, oy, few)) continue; let lo = 0.02, hi = 1; for (let k = 0; k < 12; k++) { let m = (lo + hi) / 2; if (ok(m, ox, oy, few)) lo = m; else hi = m; } while (lo > 0.02 && !ok(lo, ox, oy, pts)) lo *= 0.98; if (lo > best.s) best = { s: lo, ox, oy }; }
  return { pts: pts.map((p) => [best.ox + (p[0] - c[0]) * best.s, best.oy + (p[1] - c[1]) * best.s]), s: best.s, dx: best.ox - c[0], dy: best.oy - c[1] };
}
function differ07(a, b) {                // 形のちがい：場所と大きさをそろえて（回転はそろえない）残ったずれ。0 = 同じ形、1 = まるでちがう
  let ca = [meanOf(a.map((p) => p[0])), meanOf(a.map((p) => p[1]))], cb = [meanOf(b.map((p) => p[0])), meanOf(b.map((p) => p[1]))], ab = 0, aa = 0, bb = 0; a.forEach((p, i) => { let ux = p[0] - ca[0], uy = p[1] - ca[1], vx = b[i][0] - cb[0], vy = b[i][1] - cb[1]; ab += ux * vx + uy * vy; aa += ux * ux + uy * uy; bb += vx * vx + vy * vy; }); return bb > 1e-12 ? Math.sqrt(Math.max(0, 1 - (ab * ab) / (aa * bb))) : 1;
}
function wrist07(k, q, u) { let want = [-0.55, 0.15, 0.4, Math.PI * 2 * u + Math.PI][k], fore = q[0] - q[1], d = k === 3 ? 0.5 * Math.sin(2 * Math.PI * u) : want - fore; return clampv(d, WR07[0], WR07[1]); }   // 手首：手の向きを、できる範囲でそろえる
function when07(k, t) { return k === 2 ? t : k === 3 ? t : smooth01(t); }   // 拍と輪は同じ速さで、指す・示すは出だしと終わりをゆっくり

function draw() {
  let sec = [1.4, 2.2, 2.4, 2.6][form07] * (fast07 ? 0.5 : 1); u07 += frameSec() / sec; if (u07 > 1.25) { u07 = 0; trace07 = []; if (autoOn && ++tour07 % 2 === 0) { form07 = (form07 + 1) % 4; if (form07 === 0) keep07 = !keep07; fresh07(); } }
  printBg(); hudTitle('身ぶりの語彙', '1〜4 身ぶり　← → うでの長さ　↑↓ 身ぶりの大きさ　F 切りつめ・形を保つ　T 速さ　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.58), H = height - 124; stage07(30, 84, W, H); board07(W + 46, 84, width - W - 76, H); autoBadge(); drawSelfTest();
}
function pose07(pts, u) { let f = clampv(u, 0, 1) * 60, i = Math.min(59, Math.floor(f)), t = f - i, p = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t], q = solve07(p, len07); return { p: hand07(q, len07), q }; }
function stage07(x, y, w, h) {
  theater(x, y, w, h); let s = h * 0.8, fy = y + h * 0.97, rx = x + w * 0.5, sx = s * 0.1, sy = fy - s * 0.52, k = s * 0.36, u = when07(form07, clampv(u07, 0, 1)), a = pose07(shape07.pts, u), P = (p, m) => [rx + m * (sx + p[0] * k), sy + p[1] * k];
  drawingContext.setLineDash([7, 7]); for (let m of form07 === 3 || form07 === 1 ? [1, -1] : [1]) { stroke(255, 236, 190, 190); strokeWeight(2); polyline(path07.map((p) => P(p, m))); } drawingContext.setLineDash([]);
  puppet(rx, fy, s, { bot: true, noArms: true, look: [clampv(a.p[0] - 0.4, -1, 1), clampv(a.p[1], -1, 1)], turn: 0.25, lamp: 0.4 });
  trace07.push(a.p); if (trace07.length > 220) trace07.shift(); let both = form07 === 3 || form07 === 1; for (let m of both ? [1, -1] : [1]) { stroke(...SPOT); strokeWeight(5); polyline(trace07.map((p) => P(p, m))); arm07(P([0, 0], m), a, k, m, s); } if (!both) arm07(P([0, 0], -1), { q: [0.94, -0.0] }, k, -1, s);
  drawChips(NAME07, form07, x + 60, y + 42); say(NOTE07[form07], x + 62, y + 92, KAMI, 14); say('点線：描きたい形　黄色：描けた形', x + w / 2, y + h - 10, KAMI, 13, CENTER);
}
function arm07(o, a, k, m, s) {          // うで 3 関節と、手の形
  let L = (len07 / 2) * k, q = a.q, d = (t) => (m > 0 ? t : Math.PI - t), dk = mixCol(MINT, INK, 0.45), e = [o[0] + L * Math.cos(d(q[0])), o[1] + L * Math.sin(d(q[0]))], f = q[0] - q[1], hnd = [e[0] + L * Math.cos(d(f)), e[1] + L * Math.sin(d(f))], g = a.p ? f + wrist07(form07, q, u07) : f, G = d(g); stroke(...dk); strokeWeight(s * 0.045); line(o[0], o[1], e[0], e[1]); line(e[0], e[1], hnd[0], hnd[1]); noStroke(); fill(...mixCol(dk, INK, 0.4)); ellipse(o[0], o[1], s * 0.055, s * 0.055); ellipse(e[0], e[1], s * 0.05, s * 0.05);
  let hx = hnd[0] + Math.cos(G) * s * 0.03, hy = hnd[1] + Math.sin(G) * s * 0.03; fill(234, 240, 232); ellipse(hx, hy, s * 0.08, s * 0.08); stroke(234, 240, 232); strokeWeight(s * 0.022); let fing = a.p ? (form07 === 0 ? [0] : form07 === 2 ? [] : [-0.5, -0.17, 0.17, 0.5]) : []; for (let b of fing) line(hx, hy, hx + Math.cos(G + b) * s * (form07 === 0 ? 0.095 : 0.07), hy + Math.sin(G + b) * s * (form07 === 0 ? 0.095 : 0.07));
}
function board07(x, y, w, h) {
  sheet(x, y, w, h, '手の届く所'); let cut = path07.map((p) => clamp07(p, len07)), dif = [differ07(path07, cut), differ07(path07, keep07 ? shape07.pts : fitted07())], R = Math.min(w * 0.36, (h - 330) / 1.75), ox = x + w * 0.36, oy = y + 58 + R * 0.95, P = (p) => [ox + p[0] * R, oy + p[1] * R];
  noStroke(); fill(222, 240, 230); beginShape(); let out = [], inn = []; for (let i = 0; i <= 60; i++) { let e = EL07[0], a = SH07[0] + ((SH07[1] - SH07[0]) * i) / 60; out.push(P(hand07([a, e], len07))); inn.push(P(hand07([a, EL07[1]], len07))); } let right = rangeN(21).map((i) => P(hand07([SH07[1], EL07[0] + ((EL07[1] - EL07[0]) * i) / 20], len07))), left = rangeN(21).map((i) => P(hand07([SH07[0], EL07[1] - ((EL07[1] - EL07[0]) * i) / 20], len07))); for (let p of out.concat(right, inn.slice().reverse(), left)) vertex(p[0], p[1]); endShape(CLOSE);
  drawingContext.setLineDash([5, 5]); stroke(...DIMC); strokeWeight(1.5); polyline(path07.map(P)); drawingContext.setLineDash([]); stroke(...ROSE); strokeWeight(keep07 ? 1.5 : 4); polyline(cut.map(P)); stroke(...MINTD); strokeWeight(keep07 ? 4 : 1.5); polyline((keep07 ? shape07.pts : fitted07()).map(P)); let q = pose07(shape07.pts, when07(form07, clampv(u07, 0, 1))).q, e = [(len07 / 2) * Math.cos(q[0]), (len07 / 2) * Math.sin(q[0])], hnd = hand07(q, len07); stroke(...INK); strokeWeight(3); line(...P([0, 0]), ...P(e)); line(...P(e), ...P(hnd)); noStroke(); fill(...INK); for (let p of [[0, 0], e, hnd]) ellipse(...P(p), 9, 9);
  let X = x + 16, y1 = y + 58 + R * 1.98 + 22, row = (n, v, k, c, on) => { say(n, X, y1 + k * 46, on ? INK : DIMC, 14); hbar(X, y1 + 8 + k * 46, w - 100, 9, v, c); say(fmtN(v), x + w - 16, y1 + 17 + k * 46, INK, 15, RIGHT); }; say('形のくずれ（0 = 同じ形）', X, y1 - 26, INK, 15); row('切りつめ', dif[0], 0, ROSE, !keep07); row('形を保つ（大きさ ' + Math.round((keep07 ? shape07.s : fitted07.s) * 100) + ' %）', dif[1], 1, MINTD, keep07);
  let y2 = y1 + 104, deg = (v) => fmtN((v * 180) / Math.PI, 0) + '°'; say('肩 ' + deg(q[0]) + '　ひじ ' + deg(q[1]) + '　うでの長さ ' + fmtN(len07, 2) + '　大きさ ' + fmtN(big07, 1), X, y2, INK, 14); if (y + h - y2 > 80) sayBox('切りつめると、輪の片がわが平らになって、「囲む」に見えなくなる。形ごと小さくすれば、短いうででも、同じ身ぶりに見える。うすい緑は、関節の範囲で届く所。', X, y2 + 28, w - 32, DIMC, 13);
}
function fitted07() { let id = form07 + '/' + big07 + '/' + len07; if (fitted07.id !== id) { let f = fit07(path07, len07); fitted07.id = id; fitted07.pts = f.pts; fitted07.s = f.s; } return fitted07.pts; }   // くらべるために、保った形も 1 度だけ計算して覚えておく
function mousePressed() { let i = chipHit(); if (i >= 0) { form07 = i; autoOn = false; fresh07(); } return false; }
function keyPressed() {
  if (commonKey('gesture-words', restart07)) return false;
  if (key >= '1' && key <= '4') form07 = +key - 1; else if (key === RIGHT_ARROW || key === LEFT_ARROW) len07 = clampv(Math.round((len07 + (key === RIGHT_ARROW ? 0.05 : -0.05)) * 20) / 20, 0.45, 1.2); else if (key === UP_ARROW || key === DOWN_ARROW) big07 = clampv(Math.round((big07 + (key === UP_ARROW ? 0.1 : -0.1)) * 10) / 10, 0.4, 1.5); else if (key === 'f' || key === 'F') keep07 = !keep07; else if (key === 't' || key === 'T') fast07 = !fast07; else return false;
  autoOn = false; fresh07(); return false;
}

// やってみよう
// 1. F で切りかえて、短いうで（0.55）の「囲む」をくらべよう。どちらが「囲む」に見える？
// 2. 3 の拍は、小さくしても意味が変わりにくい。1 の「指す」は、小さくすると何に見える？
// 3. T で速くすると、同じ形でも感じが変わる。どの身ぶりが、いちばん変わる？
// 4. ★ EL07 を [0.25, 1.2] にして、ひじがあまり曲がらないうでにしよう。届く所はどんな形？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(31); let ik = true, lim = true, idem = true, n = 0;
  for (let i = 0; i < 500; i++) { let L = rndRange(0.45, 1.2), p = [rndRange(-1.2, 1.2), rndRange(-1.2, 1.2)], q = solve07(p, L), z = clamp07(p, L); if (reach07(p, L)) { n++; let r = hand07(q, L); if (!near(r[0], p[0], 1e-9) || !near(r[1], p[1], 1e-9)) ik = false; if (!near(z[0], p[0], 1e-9) || !near(z[1], p[1], 1e-9)) idem = false; } if (!reach07([z[0], z[1]], L)) lim = false; }
  check('届く点なら、逆運動学の答えで、手がその点に来る', ik && n > 60); check('切りつめた点は、かならず関節の範囲で届く', lim); check('はじめから届く点は、切りつめても動かない', idem); let safe = true, same = true, worse = true, one = true;
  for (let k = 0; k < 4; k++) for (let L of [0.5, 0.7, 0.9, 1.1]) { let w = wish07(k, 1), f = fit07(w, L), c = w.map((p) => clamp07(p, L)); if (!f.pts.every((p) => reach07(p, L))) safe = false; if (differ07(w, f.pts) > 1e-6) same = false; if (differ07(w, c) + 1e-9 < differ07(w, f.pts) - 1e-6) worse = false; if (w.every((p) => reach07(p, L)) && f.s !== 1) one = false; }
  check('形を保つやり方では、全部の点が届き、形のくずれは 0（16 通り）', safe && same); check('はじめから全部届くなら、形も大きさもそのまま', one); check('短いうでで「囲む」を切りつめると、形がはっきりくずれる', differ07(wish07(3, 1), wish07(3, 1).map((p) => clamp07(p, 0.6))) > 0.15 && worse);
  let S = [0.5, 0.7, 0.9].map((L) => fit07(wish07(3, 1), L).s); check('うでが長いほど、保てる大きさは大きい', S[0] < S[1] && S[1] < S[2]); let a = wish07(3, 1), b = a.map((p) => [3 + 0.4 * p[0], -2 + 0.4 * p[1]]); check('「形のくずれ」は、動かしたり縮めたりしても 0 のまま', near(differ07(a, b), 0, 1e-6) && differ07(a, wish07(0, 1)) > 0.3); rngPop(); reportSelfTest();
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
