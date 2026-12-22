/* Interactive figures for the graph Laplacian note. Plain SVG, no libraries.
   Each figure writes its own English / Vietnamese text (it re-renders on "langchange"). */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var NAMES = ['An', 'Bình', 'Chi', 'Dũng'];
  var POS = [[140, 70], [140, 230], [270, 150], [400, 150]];
  var R = 28;
  var E = [[0, 1], [0, 2], [1, 2], [2, 3]];            // the friendship network, tail -> head
  var PAIRS = [[0, 1], [0, 2], [1, 2], [2, 3], [0, 3], [1, 3]];   // every possible pair of the four people
  var SUB = '₀₁₂₃₄₅₆₇₈₉';

  function lang() { return document.documentElement.getAttribute('data-lang') === 'vi' ? 'vi' : 'en'; }
  function T(en, vi) { return lang() === 'vi' ? vi : en; }
  function num(x, d) {
    var r = Math.round(x * Math.pow(10, d == null ? 2 : d)) / Math.pow(10, d == null ? 2 : d);
    if (Math.abs(r) < 1e-9) r = 0;
    var s = String(r).replace('-', '−');
    return lang() === 'vi' ? s.replace('.', ',') : s;
  }
  function sgn(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x); }
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  // value in [-1, 1] -> colour from the theme (negative = blue, positive = orange, 0 = neutral)
  function tone(v) {
    v = Math.max(-1, Math.min(1, v));
    return 'color-mix(in srgb, var(' + (v < 0 ? '--viz-neg' : '--viz-pos') + ') ' + Math.round(Math.abs(v) * 85) + '%, var(--viz-mid))';
  }

  /* ---- drawing a small graph -------------------------------------------------------------- */
  // o.edges: [{a, b, on, label, arrow}], o.fill(i) -> css colour, o.lines(i) -> [{t, cls}] text beside the node
  function draw(svg, o) {
    svg.innerHTML = '';
    var defs = el('defs', {}, svg);
    var mk = el('marker', { id: 'ah-' + svg.id, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '5', markerHeight: '5', orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0 0L10 5L0 10z', style: 'fill:var(--muted)' }, mk);
    o.edges.forEach(function (e, k) {
      var A = POS[e.a], B = POS[e.b], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.sqrt(dx * dx + dy * dy), ux = dx / L, uy = dy / L;
      var pad = e.arrow ? R + 6 : 0;
      var g = el('g', {}, svg);
      var line = el('line', { x1: A[0] + ux * pad, y1: A[1] + uy * pad, x2: B[0] - ux * pad, y2: B[1] - uy * pad }, g);
      line.style.stroke = e.on ? 'var(--text)' : 'var(--border)';
      line.style.strokeWidth = e.on ? '2.6' : '1.6';
      if (!e.on) line.setAttribute('stroke-dasharray', '4 5');
      if (e.arrow && e.on) line.setAttribute('marker-end', 'url(#ah-' + svg.id + ')');
      if (e.label != null) {
        var mx = (A[0] + B[0]) / 2 - uy * 15, my = (A[1] + B[1]) / 2 + ux * 15;
        var t = el('text', { x: mx, y: my + 4, 'text-anchor': 'middle', 'font-size': '14', 'font-weight': '700' }, g, e.label);
        t.style.fill = 'var(--viz-grad)'; t.style.stroke = 'var(--viz-bg)'; t.style.strokeWidth = '5px'; t.style.paintOrder = 'stroke';
      }
      if (o.onEdge) {
        var hit = el('line', { x1: A[0], y1: A[1], x2: B[0], y2: B[1], 'stroke-width': '22', 'stroke-linecap': 'round' }, g);
        hit.style.stroke = 'transparent'; hit.style.cursor = 'pointer';
        hit.addEventListener('click', function () { o.onEdge(k); });
      }
    });
    NAMES.forEach(function (n, i) {
      var p = POS[i];
      var c = el('circle', { cx: p[0], cy: p[1], r: R }, svg);
      c.style.fill = o.fill(i); c.style.stroke = 'var(--text)'; c.style.strokeWidth = '2';
      var t = el('text', { x: p[0], y: p[1] + 5, 'text-anchor': 'middle', 'font-size': '15', 'font-weight': '700' }, svg, n);
      t.style.fill = 'var(--text)';
      var lines = o.lines ? o.lines(i) : [];
      lines.forEach(function (ln, j) {
        var left = i < 2;
        var tx = left ? p[0] - R - 10 : p[0], ty = left ? p[1] - 2 + j * 17 : p[1] + R + 18 + j * 17;
        var tt = el('text', { x: tx, y: ty, 'text-anchor': left ? 'end' : 'middle', 'font-size': '15', 'font-weight': ln.b ? '700' : '400' }, svg, ln.t);
        tt.style.stroke = 'var(--viz-bg)'; tt.style.strokeWidth = '5px'; tt.style.paintOrder = 'stroke';
        tt.style.fill = ln.c || 'var(--muted)';
      });
    });
  }

  function deg() { return [2, 2, 3, 1]; }
  function lap(f) {                                  // L f for the friendship network
    var out = [0, 0, 0, 0];
    E.forEach(function (e) { var d = f[e[0]] - f[e[1]]; out[e[0]] += d; out[e[1]] -= d; });
    return out;
  }

  /* ---- Figure 1: the network and its degrees --------------------------------------------- */
  function initNet(fig) {
    var svg = fig.querySelector('svg');
    function render() {
      var D = deg();
      draw(svg, {
        edges: E.map(function (e) { return { a: e[0], b: e[1], on: true }; }),
        fill: function () { return 'var(--card)'; },
        lines: function (i) { return [{ t: T('degree ' + D[i], 'bậc ' + D[i]), b: true, c: 'var(--accent)' }]; }
      });
    }
    render(); document.addEventListener('langchange', render);
  }

  /* ---- Figures 2 and 3: scores on the people, L f, and differences along the edges ---------- */
  function initLap(fig) {
    var mode = fig.getAttribute('data-mode');          // 'nodes' or 'edges'
    var svg = fig.querySelector('svg'), ctl = fig.querySelector('.lap-ctl'), out = fig.querySelector('.lap-out');
    var f = [8, 6, 7, 3];
    ctl.innerHTML = NAMES.map(function (n, i) {
      return '<label class="ctl grow"><span class="nm">' + n + '</span> <output></output><input type="range" min="0" max="10" step="1" value="' + f[i] + '"></label>';
    }).join('') + '<button type="button" class="vbtn sm lap-eq"></button><button type="button" class="vbtn sm lap-reset"></button>';
    var ranges = ctl.querySelectorAll('input'), outs = ctl.querySelectorAll('output');
    ranges.forEach(function (r, i) { r.addEventListener('input', function () { f[i] = +r.value; render(); }); });
    ctl.querySelector('.lap-eq').addEventListener('click', function () { var m = f[0]; f = [m, m, m, m]; sync(); render(); });
    ctl.querySelector('.lap-reset').addEventListener('click', function () { f = [8, 6, 7, 3]; sync(); render(); });
    function sync() { ranges.forEach(function (r, i) { r.value = f[i]; }); }

    function render() {
      var D = deg(), Lf = lap(f), g = E.map(function (e) { return f[e[1]] - f[e[0]]; });
      ctl.querySelector('.lap-eq').textContent = T('Make all scores equal', 'Cho mọi điểm bằng nhau');
      ctl.querySelector('.lap-reset').textContent = T('Reset', 'Đặt lại');
      outs.forEach(function (o, i) { o.textContent = f[i]; });
      var mx = Math.max.apply(null, f), mn = Math.min.apply(null, f), mid = (mx + mn) / 2, half = Math.max((mx - mn) / 2, 1);
      draw(svg, {
        edges: E.map(function (e, k) {
          return { a: e[0], b: e[1], on: true, arrow: mode === 'edges', label: mode === 'edges' ? 'e' + SUB[k + 1] + ': ' + sgn(g[k]).replace('+', '+') : null };
        }),
        fill: function (i) { return tone((f[i] - mid) / half); },
        lines: function (i) {
          var l = [{ t: T('score ' + f[i], 'điểm ' + f[i]), b: true, c: 'var(--text)' }];
          if (mode === 'nodes') l.push({ t: 'Lf = ' + sgn(Lf[i]).replace('+', '+'), b: true, c: Lf[i] > 0 ? 'var(--viz-pos)' : Lf[i] < 0 ? 'var(--viz-neg)' : 'var(--muted)' });
          else l.push({ t: T('(Lf) = ', '(Lf) = ') + sgn(Lf[i]), c: 'var(--muted)' });
          return l;
        }
      });
      var h = '';
      if (mode === 'nodes') {
        h += '<div class="table-wrap"><table class="data"><thead><tr><th>' + T('person', 'người') + '</th><th>' + T('friends', 'bạn bè') + '</th><th>' + T('average score of friends', 'điểm trung bình của bạn') + '</th><th>' + T('degree × (score − average)', 'bậc × (điểm − trung bình)') + '</th><th>(Lf)<sub>i</sub></th></tr></thead><tbody>';
        NAMES.forEach(function (n, i) {
          var fr = [];
          E.forEach(function (e) { if (e[0] === i) fr.push(e[1]); else if (e[1] === i) fr.push(e[0]); });
          var avg = fr.reduce(function (s, j) { return s + f[j]; }, 0) / fr.length;
          h += '<tr><td>' + n + '</td><td>' + fr.map(function (j) { return NAMES[j]; }).join(', ') + '</td><td class="num">' + num(avg) + '</td><td class="num">' + D[i] + ' × (' + f[i] + ' − ' + num(avg) + ') = ' + num(D[i] * (f[i] - avg)) + '</td><td class="num"><b>' + num(Lf[i], 0) + '</b></td></tr>';
        });
        h += '</tbody></table></div>';
        var allEq = f.every(function (v) { return v === f[0]; });
        h += '<p class="readout">' + (allEq ? T('Everybody has the same score, nobody stands out from their friends, so <b>Lf = 0</b> everywhere.', 'Mọi người có cùng điểm, không ai nổi bật so với bạn mình, nên <b>Lf = 0</b> ở mọi nơi.')
          : T('The four numbers in Lf always add up to <b>0</b>: what one person gains over their friends, the friends lose.', 'Bốn số trong Lf luôn cộng lại bằng <b>0</b>: phần một người hơn bạn mình chính là phần bạn mình thua người đó.')) + '</p>';
      } else {
        var M = [[-1, -1, 0, 0], [1, 0, -1, 0], [0, 1, 1, -1], [0, 0, 0, 1]];
        h += '<div class="table-wrap"><table class="data"><thead><tr><th>' + T('edge', 'cạnh') + '</th><th>' + T('from → to', 'từ → đến') + '</th><th>' + T('(Mᵀf) = score(to) − score(from)', '(Mᵀf) = điểm(đến) − điểm(từ)') + '</th></tr></thead><tbody>';
        E.forEach(function (e, k) { h += '<tr><td>e' + SUB[k + 1] + '</td><td>' + NAMES[e[0]] + ' → ' + NAMES[e[1]] + '</td><td class="num">' + f[e[1]] + ' − ' + f[e[0]] + ' = <b>' + num(g[k], 0) + '</b></td></tr>'; });
        h += '</tbody></table></div>';
        h += '<div class="table-wrap"><table class="data"><thead><tr><th>' + T('person', 'người') + '</th><th>' + T('row of M times (Mᵀf)', 'hàng của M nhân với (Mᵀf)') + '</th><th>(Lf)<sub>i</sub></th></tr></thead><tbody>';
        NAMES.forEach(function (n, i) {
          var terms = [];
          M[i].forEach(function (m, k) { if (m) terms.push('(' + sgn(m) + ')(' + num(g[k], 0) + ')'); });
          h += '<tr><td>' + n + '</td><td class="num">' + terms.join(' + ') + ' = ' + num(Lf[i], 0) + '</td><td class="num"><b>' + num(Lf[i], 0) + '</b></td></tr>';
        });
        h += '</tbody></table></div>';
        var rough = g.reduce(function (s, v) { return s + v * v; }, 0);
        h += '<p class="readout">' + T('Roughness fᵀLf = sum of squared differences = ', 'Độ gồ ghề fᵀLf = tổng bình phương các hiệu = ') + g.map(function (v) { return '(' + num(v, 0) + ')²'; }).join(' + ') + ' = <b>' + rough + '</b>. ' +
          (rough === 0 ? T('No edge has different scores at its ends: the scores are perfectly smooth.', 'Không cạnh nào có hai đầu khác điểm: các điểm hoàn toàn trơn.') : T('Make a score equal to its friends\' and the roughness drops.', 'Cho một điểm bằng điểm của bạn mình thì độ gồ ghề giảm đi.')) + '</p>';
      }
      out.innerHTML = h;
    }
    render(); document.addEventListener('langchange', render);
  }

  /* ---- Figure 4: eigenvalues and eigenvectors of any network on four people ------------------ */
  function jacobi(A) {                                  // symmetric matrix -> eigenpairs sorted by eigenvalue
    var n = A.length, a = A.map(function (r) { return r.slice(); }), v = [], i, j, k;
    for (i = 0; i < n; i++) { v[i] = []; for (j = 0; j < n; j++) v[i][j] = i === j ? 1 : 0; }
    for (var sweep = 0; sweep < 60; sweep++) {
      var off = 0; for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
      if (off < 1e-24) break;
      for (var p = 0; p < n - 1; p++) for (var q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        var th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c, x, y;
        for (k = 0; k < n; k++) { x = a[k][p]; y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
        for (k = 0; k < n; k++) { x = a[p][k]; y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
        for (k = 0; k < n; k++) { x = v[k][p]; y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
      }
    }
    var pairs = [];
    for (i = 0; i < n; i++) {
      var vec = []; for (k = 0; k < n; k++) vec.push(v[k][i]);
      var first = 0; while (first < n && Math.abs(vec[first]) < 1e-6) first++;
      if (first < n && vec[first] < 0) vec = vec.map(function (z) { return -z; });
      pairs.push({ val: Math.abs(a[i][i]) < 1e-9 ? 0 : a[i][i], vec: vec.map(function (z) { return Math.abs(z) < 1e-9 ? 0 : z; }) });
    }
    pairs.sort(function (p1, p2) { return p1.val - p2.val; });
    return pairs;
  }

  function initSpec(fig) {
    var svg = fig.querySelector('svg'), ctl = fig.querySelector('.spec-ctl'), out = fig.querySelector('.spec-out');
    var on = [1, 1, 1, 1, 0, 0], sel = 1;
    var PRESETS = [
      { en: 'Friends network', vi: 'Mạng bạn bè', on: [1, 1, 1, 1, 0, 0] },
      { en: 'Remove Chi–Dũng', vi: 'Bỏ cạnh Chi–Dũng', on: [1, 1, 1, 0, 0, 0] },
      { en: 'Dũng also knows An', vi: 'Dũng cũng quen An', on: [1, 1, 1, 1, 1, 0] },
      { en: 'Everybody knows everybody', vi: 'Ai cũng quen ai', on: [1, 1, 1, 1, 1, 1] }
    ];
    ctl.innerHTML = '<div class="ctl"><span class="lb-pre"></span><div class="seg pre" role="group"></div></div><div class="ctl"><span class="lb-eig"></span><div class="seg eig" role="group"></div></div>';
    var pre = ctl.querySelector('.pre'), eigBox = ctl.querySelector('.eig');
    PRESETS.forEach(function (p, i) {
      var b = document.createElement('button'); b.type = 'button';
      b.addEventListener('click', function () { on = p.on.slice(); render(); }); pre.appendChild(b);
    });
    [0, 1, 2, 3].forEach(function (i) {
      var b = document.createElement('button'); b.type = 'button';
      b.addEventListener('click', function () { sel = i; render(); }); eigBox.appendChild(b);
    });

    function render() {
      var Lm = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
      PAIRS.forEach(function (p, k) { if (on[k]) { Lm[p[0]][p[0]]++; Lm[p[1]][p[1]]++; Lm[p[0]][p[1]]--; Lm[p[1]][p[0]]--; } });
      var ev = jacobi(Lm), cur = ev[sel];
      ctl.querySelector('.lb-pre').textContent = T('Choose a network (or click a line in the picture to add or remove a friendship)', 'Chọn một mạng (hoặc bấm vào một đường trong hình để thêm hay bỏ một mối quen biết)');
      ctl.querySelector('.lb-eig').textContent = T('Show the pattern (eigenvector) of', 'Hiện mẫu (vector riêng) của');
      PRESETS.forEach(function (p, i) {
        var b = pre.children[i]; b.textContent = T(p.en, p.vi);
        b.setAttribute('aria-pressed', String(p.on.every(function (v, k) { return v === on[k]; })));
      });
      ev.forEach(function (e, i) {
        var b = eigBox.children[i]; b.textContent = 'λ' + SUB[i] + ' = ' + num(e.val, 2);
        b.setAttribute('aria-pressed', String(i === sel));
      });
      var m = Math.max.apply(null, cur.vec.map(Math.abs)) || 1;
      draw(svg, {
        edges: PAIRS.map(function (p, k) { return { a: p[0], b: p[1], on: !!on[k] }; }),
        onEdge: function (k) { on[k] = on[k] ? 0 : 1; render(); },
        fill: function (i) { return tone(cur.vec[i] / m); },
        lines: function (i) { return [{ t: num(cur.vec[i], 2), b: true, c: 'var(--text)' }]; }
      });
      var zeros = ev.filter(function (e) { return e.val < 1e-8; }).length;
      var h = '<div class="mats"><div><p class="mcap">L</p><table class="mat"><tbody>' + Lm.map(function (r, i) {
        return '<tr><th>' + NAMES[i] + '</th>' + r.map(function (z) { return '<td>' + num(z, 0) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
      h += '<div><p class="mcap">' + T('eigenvalues of L', 'trị riêng của L') + '</p><table class="mat nob"><tbody><tr>' + ev.map(function (e) { return '<td>' + num(e.val, 2) + '</td>'; }).join('') + '</tr></tbody></table></div></div>';
      var Lf = Lm.map(function (r) { return r.reduce(function (s, z, j) { return s + z * cur.vec[j]; }, 0); });
      h += '<p class="readout">' + T('Selected pattern f', 'Mẫu đang chọn f') + ' = (' + cur.vec.map(function (z) { return num(z, 2); }).join('; ') + ')<br>' +
        'Lf = (' + Lf.map(function (z) { return num(z, 2); }).join('; ') + ')<br>' +
        'λf = ' + num(cur.val, 2) + ' · f = (' + cur.vec.map(function (z) { return num(cur.val * z, 2); }).join('; ') + ')</p>';
      var pos = [], neg = [], zer = [];
      cur.vec.forEach(function (z, i) { (z > 1e-6 ? pos : z < -1e-6 ? neg : zer).push(NAMES[i]); });
      h += '<p class="readout">';
      h += T('Number of zero eigenvalues = <b>' + zeros + '</b> = number of separate pieces in the network (β₀). ', 'Số trị riêng bằng 0 là <b>' + zeros + '</b> = số mảnh rời của mạng (β₀). ');
      if (sel === 1) {
        if (zeros > 1) h += T('Here λ₁ = 0: the network is already in pieces, so the second pattern just separates two pieces from each other.', 'Ở đây λ₁ = 0: mạng đã đứt thành nhiều mảnh, nên mẫu thứ hai chỉ tách hai mảnh khỏi nhau.');
        else h += T('This is the <b>Fiedler vector</b>. Positive side: ' + (pos.join(', ') || '—') + '; negative side: ' + (neg.join(', ') || '—') + '; on the border (0): ' + (zer.join(', ') || '—') + '. λ₁ = ' + num(ev[1].val, 2) + ' says how firmly the network holds together.', 'Đây là <b>vector Fiedler</b>. Phía dương: ' + (pos.join(', ') || '—') + '; phía âm: ' + (neg.join(', ') || '—') + '; nằm ở ranh giới (0): ' + (zer.join(', ') || '—') + '. λ₁ = ' + num(ev[1].val, 2) + ' cho biết mạng gắn kết chặt đến đâu.');
      }
      h += '</p>';
      out.innerHTML = h;
    }
    render(); document.addEventListener('langchange', render);
  }

  /* ---- Figure 5: filling the triangle changes the number of holes ------------------------- */
  function initBetti(fig) {
    var svg = fig.querySelector('svg'), out = fig.querySelector('.betti-out'), btn = fig.querySelector('.betti-btn');
    var filled = false;
    btn.addEventListener('click', function () { filled = !filled; render(); });
    function render() {
      btn.textContent = filled ? T('Remove the filling of triangle An–Bình–Chi', 'Bỏ phần lấp của tam giác An–Bình–Chi') : T('Fill triangle An–Bình–Chi', 'Lấp tam giác An–Bình–Chi');
      draw(svg, {
        edges: E.map(function (e) { return { a: e[0], b: e[1], on: true }; }),
        fill: function () { return 'var(--card)'; },
        lines: function () { return []; }
      });
      if (filled) {
        var poly = el('polygon', { points: [0, 1, 2].map(function (i) { return POS[i].join(','); }).join(' ') });
        poly.style.fill = 'color-mix(in srgb, var(--accent) 28%, transparent)'; poly.style.stroke = 'none';
        svg.insertBefore(poly, svg.children[1]);
      }
      var F = filled ? 1 : 0, b0 = 1, b1 = filled ? 0 : 1;
      out.innerHTML = '<div class="table-wrap"><table class="data"><tbody>' +
        '<tr><td>' + T('vertices − edges + faces', 'đỉnh − cạnh + mặt') + '</td><td class="num">4 − 4 + ' + F + ' = <b>' + (F) + '</b></td></tr>' +
        '<tr><td>β₀ − β₁ + β₂</td><td class="num">' + b0 + ' − ' + b1 + ' + 0 = <b>' + (b0 - b1) + '</b></td></tr>' +
        '<tr><td>' + T('pieces β₀', 'số mảnh β₀') + '</td><td class="num"><b>' + b0 + '</b></td></tr>' +
        '<tr><td>' + T('loops (holes) β₁', 'số vòng (lỗ) β₁') + '</td><td class="num"><b>' + b1 + '</b></td></tr></tbody></table></div>' +
        '<p class="readout">' + (filled ? T('With the triangle filled in, the loop An → Bình → Chi → An is the edge of a face, so it no longer counts as a hole: β₁ = 0.', 'Khi tam giác được lấp đầy, vòng An → Bình → Chi → An là viền của một mặt, nên không còn được tính là lỗ: β₁ = 0.')
          : T('The three friends form a closed loop with nothing inside it: one hole, β₁ = 1.', 'Ba người bạn tạo thành một vòng khép kín mà bên trong trống rỗng: một lỗ, β₁ = 1.')) + '</p>';
    }
    render(); document.addEventListener('langchange', render);
  }

  document.querySelectorAll('[data-fig="net"]').forEach(initNet);
  document.querySelectorAll('[data-fig="lap"]').forEach(initLap);
  document.querySelectorAll('[data-fig="spec"]').forEach(initSpec);
  document.querySelectorAll('[data-fig="betti"]').forEach(initBetti);
})();
