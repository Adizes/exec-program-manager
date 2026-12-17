/*
 * Adizes Executive Program - Program Progress Report
 * Draws the participant report with jsPDF (tested with 2.5.1, the version the page uses today).
 *
 *   const doc = AdizesReport.generate(window.jspdf.jsPDF, data, { showPayment: true });
 *   doc.save('report.pdf');
 *
 * showPayment: false -> Version A (current information)
 * showPayment: true  -> Version B (adds the payment bar; needs data.paymentPercent, 0-100)
 * Needs adizes-report-assets.js loaded first (logo + Montserrat).
 *
 * Design: Program Report Kit (Adizes Executive Program team, Dec 2026). Changes for the platform:
 * opts.lang ('en' | 'es') translates every label and the phase names; the rest is the kit as delivered.
 */
(function (root) {
  'use strict';

  // ---------- Brand and rules: change them here ----------
  var C = {
    navy: '#00365B', gold: '#C49543', green: '#003F14', red: '#D02020',
    cream: '#F6F1E7', ink: '#222222', gray: '#666666', line: '#DDDDDD',
    track: '#E7E4DD', caseGray: '#8A8A8A', white: '#FFFFFF'
  };
  var PHASES = [
    { n: 1, name: 'Understanding Change, Leadership & Organizational Dynamics', from: 1, to: 4, color: C.gold, tint: '#F6EFE3' },
    { n: 2, name: 'Organizational Alignment & Problem Solving', from: 5, to: 7, color: C.green, tint: '#E3EAE5' },
    { n: 3, name: 'Strategy, Structure & Organizational Design', from: 8, to: 10, color: C.navy, tint: '#E3E9ED' }
  ];
  var PHASE_ES = { 1: 'Comprender el cambio, el liderazgo y las dinámicas organizacionales', 2: 'Alineación organizacional y solución de problemas', 3: 'Estrategia, estructura y diseño organizacional' };
  var TXT = {
    en: { title: 'PROGRAM PROGRESS REPORT', date: 'REPORT DATE', current: 'CURRENT COURSE', phase: 'PHASE', journey: 'PROGRAM JOURNEY', completed: 'Completed', currentL: 'Current', upcoming: 'Upcoming',
      attendance: 'ATTENDANCE', lms: 'LMS PROGRESS', rating: 'EXPERIENCE RATING', sessions: 'sessions', lmsNote: 'Completed courses only', ratingNote: 'Average of your session surveys', min: 'Min.',
      payment: 'PAYMENT STATUS', paid: 'paid', remaining: 'remaining', payDone: 'Payment completed', byCourse: 'PROGRESS BY COURSE', course: 'COURSE', courseFb: 'COURSE FEEDBACK',
      submitted: 'Submitted', notSubmitted: 'Not submitted', na: 'Not yet applicable', comments: 'COMMENTS', footer: 'Adizes Institute · Adizes Executive Program', docTitle: 'Program Progress Report' },
    es: { title: 'REPORTE DE AVANCE DEL PROGRAMA', date: 'FECHA DEL REPORTE', current: 'CURSO ACTUAL', phase: 'FASE', journey: 'RECORRIDO DEL PROGRAMA', completed: 'Completado', currentL: 'Actual', upcoming: 'Próximo',
      attendance: 'ASISTENCIA', lms: 'AVANCE EN EL LMS', rating: 'CALIFICACIÓN', sessions: 'sesiones', lmsNote: 'Solo cursos completados', ratingNote: 'Promedio de tus encuestas de sesión', min: 'Mín.',
      payment: 'ESTADO DE PAGO', paid: 'pagado', remaining: 'pendiente', payDone: 'Pago completado', byCourse: 'AVANCE POR CURSO', course: 'CURSO', courseFb: 'FEEDBACK DEL CURSO',
      submitted: 'Enviado', notSubmitted: 'No enviado', na: 'Aún no aplica', comments: 'COMENTARIOS', footer: 'Adizes Institute · Adizes Executive Program', docTitle: 'Reporte de avance del programa' },
  };
  var MIN = { attendance: 70, lms: 80 }; // certificate minimums, %
  var W = 595.28, H = 841.89, M = 40, CW = W - M * 2;
  // -------------------------------------------------------

  function phaseOf(course) {
    return PHASES.filter(function (p) { return course >= p.from && course <= p.to; })[0] || null;
  }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function clamp(v) { return Math.max(0, Math.min(100, v)); }
  // 99.6 must never read as "100%" while something is still missing
  function pct(v) {
    var r = Math.round(v);
    if (r === 100 && v < 100) r = 99;
    if (r === 0 && v > 0) r = 1;
    return r + '%';
  }

  function generate(JsPDF, data, opts) {
    opts = opts || {};
    var pay = !!opts.showPayment, es = opts.lang === 'es', L = TXT[es ? 'es' : 'en'];
    var pname = function (p) { return es ? PHASE_ES[p.n] : p.name; };
    if (pay && !isNum(data.paymentPercent)) throw new Error('paymentPercent (0-100) is required when showPayment is true');

    var A = root.ADIZES_REPORT_ASSETS;
    var doc = new JsPDF({ unit: 'pt', format: 'a4', compress: true });
    [['regular', 'normal'], ['semibold', 'semibold'], ['bold', 'bold']].forEach(function (f) {
      doc.addFileToVFS('Montserrat-' + f[0] + '.ttf', A.fonts[f[0]]);
      doc.addFont('Montserrat-' + f[0] + '.ttf', 'Montserrat', f[1]);
    });
    doc.setProperties({ title: L.docTitle + ' - ' + data.participant, author: 'Adizes Institute' });

    // ---- helpers
    function text(s, x, y, size, weight, color, align) {
      doc.setFont('Montserrat', weight || 'normal'); doc.setFontSize(size); doc.setTextColor(color || C.ink);
      doc.text(String(s), x, y, { align: align || 'left' });
    }
    function width(s, size, weight) {
      doc.setFont('Montserrat', weight || 'normal'); doc.setFontSize(size); return doc.getTextWidth(String(s));
    }
    function fit(s, max, size, weight, min) { // largest size that fits in max
      while (size > (min || 6) && width(s, size, weight) > max) size -= 0.25;
      return size;
    }
    function rect(x, y, w, h, color) { if (w > 0) { doc.setFillColor(color); doc.rect(x, y, w, h, 'F'); } }
    function bar(x, y, w, h, value, color) {
      rect(x, y, w, h, C.track); rect(x, y, w * clamp(value) / 100, h, color);
    }
    function title(s, y) { text(s, M, y, 10, 'bold', C.navy); rect(M, y + 5, 26, 2, C.red); }
    function card(x, y, w, h, top) { rect(x, y, w, h, C.cream); rect(x, y, w, 3, top); }
    function star(cx, cy, r, color) {
      var p = [], i, a, q;
      for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; q = i % 2 ? r * 0.4 : r; p.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); }
      var d = []; for (i = 1; i < 10; i++) d.push([p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]]);
      doc.setFillColor(color); doc.lines(d, p[0][0], p[0][1], [1, 1], 'F', true);
    }
    function header() {
      rect(0, 0, W, 74, C.navy); rect(0, 74, W, 4, C.red);
      doc.addImage(A.logo, 'PNG', M - 2, 18, 113, 37.9, 'logo', 'FAST');
      text(L.title, W - M, 39, fit(L.title, CW - 140, 15, 'bold', 10), 'bold', C.white, 'right');
      rect(W - M - 36, 48, 36, 2, C.white);
    }

    var y, cur = data.currentCourse;

    // ---- header and participant
    header();
    text(data.participant, M, 109, fit(data.participant, CW - 120, 19, 'bold', 11), 'bold', C.navy);
    text(data.cohort, M, 124, 9, 'normal', C.gray);
    text(L.date, W - M, 100, 6.5, 'semibold', C.gray, 'right');
    text(data.reportDate, W - M, 113, 10, 'bold', C.ink, 'right');

    var course = data.courses.filter(function (c) { return c.number === cur; })[0];
    var ph = phaseOf(cur);
    card(M, 136, CW, 40, ph ? ph.color : C.navy);
    text(L.current, M + 12, 152, 6.5, 'semibold', C.gray);
    var cname = course ? course.number + '. ' + course.name : (data.currentLabel || '-');
    text(cname, M + 12, 167, fit(cname, 310, 10.5, 'bold', 7), 'bold', C.ink);
    if (ph) {
      text(L.phase + ' ' + ph.n, W - M - 12, 152, 6.5, 'bold', ph.n === 1 ? C.ink : ph.color, 'right');
      doc.setFont('Montserrat', 'normal'); doc.setFontSize(6.8);
      var pl = doc.splitTextToSize(pname(ph), 165), py = pl.length > 1 ? 161 : 165;
      pl.forEach(function (l, i) { text(l, W - M - 12, py + i * 8, 6.8, 'normal', C.gray, 'right'); });
    }

    // ---- journey
    y = pay ? 199 : 203;
    title(L.journey, y);
    function node(x, yy, state, color, r) {
      doc.setLineWidth(1.4);
      if (state === 'completed') { doc.setFillColor(color); doc.circle(x, yy, r, 'F'); }
      else if (state === 'current') {
        doc.setFillColor(C.white); doc.setDrawColor(C.red); doc.setLineWidth(r * 0.4); doc.circle(x, yy, r * 1.4, 'FD');
        doc.setFillColor(C.red); doc.circle(x, yy, r * 0.48, 'F');
      } else { doc.setFillColor(C.white); doc.setDrawColor('#B5B5B5'); doc.circle(x, yy, r - 0.5, 'FD'); }
    }
    var lx = W - M - 168;
    [['completed', L.completed, 0], ['current', L.currentL, 66], ['upcoming', L.upcoming, 118]].forEach(function (l) {
      node(lx + l[2], y - 2.5, l[0], C.ink, 3.6);
      text(l[1], lx + l[2] + 8, y, 7, 'normal', C.gray);
    });
    var ny = y + 29, J = data.journey, x0 = M + 10, step = (CW - 20) / (J.length - 1), curIdx = -1;
    J.forEach(function (s, i) { if (s.state === 'current') curIdx = i; });
    doc.setDrawColor(C.line); doc.setLineWidth(1.5); doc.line(x0, ny, x0 + step * (J.length - 1), ny);
    if (curIdx > 0) { doc.setDrawColor(C.caseGray); doc.line(x0, ny, x0 + step * curIdx, ny); }
    J.forEach(function (s, i) {
      var m = /^C(\d+)$/.exec(s.code), p = m ? phaseOf(+m[1]) : null;
      node(x0 + step * i, ny, s.state, p ? p.color : C.caseGray, 5.4);
      text(s.code, x0 + step * i, ny + 18, 7.2, s.state === 'current' ? 'bold' : 'normal', s.state === 'upcoming' ? C.gray : C.ink, 'center');
    });
    PHASES.forEach(function (p) {
      var ix = [];
      J.forEach(function (s, i) { var m = /^C(\d+)$/.exec(s.code); if (m && phaseOf(+m[1]) === p) ix.push(i); });
      if (!ix.length) return;
      var a = x0 + step * ix[0] - 11, b = x0 + step * ix[ix.length - 1] + 11;
      rect(a, ny + 25, b - a, 3, p.color);
      text(L.phase + ' ' + p.n, (a + b) / 2, ny + 37, 6.5, 'bold', C.ink, 'center');
    });

    // ---- metric cards
    y = ny + (pay ? 49 : 54);
    var gap = 12, cw = (CW - gap * 2) / 3, ch = 68;
    function metric(x, label, value, min, note) {
      card(x, y, cw, ch, C.navy);
      text(label, x + 11, y + 20, fit(label, cw - 80, 7.2, 'bold', 5.5), 'bold', C.ink);
      text(isNum(value) ? pct(value) : '—', x + cw - 11, y + 23, 15, 'bold', !isNum(value) ? C.gray : value >= min ? C.green : C.red, 'right');
      var bw = cw - 22, by = y + 33, tx = x + 11 + bw * min / 100;
      bar(x + 11, by, bw, 9, value || 0, C.navy);
      // minimum marker: white halo so it reads over the filled bar too
      rect(tx - 1.8, by - 3, 3.6, 15, C.cream); rect(tx - 0.8, by - 3, 1.6, 15, C.red);
      text(note, x + 11, y + 58, 7, 'normal', C.gray);
      text(L.min + ' ' + min + '%', x + cw - 11, y + 58, 7, 'semibold', C.red, 'right');
    }
    metric(M, L.attendance, data.attendance.percent, MIN.attendance, data.attendance.attended + ' / ' + data.attendance.held + ' ' + L.sessions);
    metric(M + cw + gap, L.lms, data.lmsPercent, MIN.lms, L.lmsNote);
    var rx = M + (cw + gap) * 2, rated = isNum(data.rating);
    card(rx, y, cw, ch, C.navy);
    text(L.rating, rx + 11, y + 20, fit(L.rating, cw - 80, 7.2, 'bold', 5.5), 'bold', C.ink);
    text(rated ? data.rating.toFixed(2) : '—', rx + cw - 11, y + 23, 15, 'bold', C.navy, 'right');
    for (var i = 0; i < 5; i++) {
      var sx = rx + 18 + i * 18, sy = y + 38, f = rated ? Math.max(0, Math.min(1, data.rating - i)) : 0;
      star(sx, sy, 7.6, '#D9D4C8');
      if (f > 0) {
        doc.saveGraphicsState(); doc.rect(sx - 7.6, sy - 9, 15.2 * f, 18, null); doc.clip(); doc.discardPath();
        star(sx, sy, 7.6, C.gold); doc.restoreGraphicsState();
      }
    }
    text(L.ratingNote, rx + 11, y + 58, 7, 'normal', C.gray);
    y += ch;

    // ---- payment (Version B)
    if (pay) {
      y += 10;
      var v = clamp(data.paymentPercent), done = v >= 100;
      card(M, y, CW, 46, done ? C.green : C.gold);
      text(L.payment, M + 11, y + 19, 7.2, 'bold', C.ink);
      if (done) text(L.payDone, W - M - 11, y + 20, 10, 'bold', C.green, 'right');
      else {
        var left = (100 - parseInt(pct(v), 10)) + '% ' + L.remaining, lw = width(left, 8, 'normal');
        text(left, W - M - 11, y + 20, 8, 'normal', C.gray, 'right');
        text(pct(v) + ' ' + L.paid, W - M - 11 - lw - 10, y + 20, 10, 'bold', C.ink, 'right');
      }
      bar(M + 11, y + 28, CW - 22, 9, v, done ? C.green : C.gold);
      y += 46;
    }

    // ---- table
    y += pay ? 24 : 30;
    title(L.byCourse, y);
    var rh = pay ? 18.6 : 20.4, gh = pay ? 16 : 18;
    var X = { n: M + 9, c: M + 26, a: M + 262, ab: M + 292, f: M + 354, l: M + 436, lb: M + 466 }, bw2 = 48;
    y += 21;
    text('#', X.n, y, 7, 'bold', C.gray); text(L.course, X.c, y, 7, 'bold', C.gray);
    text(L.attendance, X.a, y, 7, 'bold', C.gray); text(L.courseFb, X.f, y, fit(L.courseFb, X.l - X.f - 6, 7, 'bold', 5.5), 'bold', C.gray); text(L.lms, X.l, y, fit(L.lms, W - M - X.l, 7, 'bold', 5.5), 'bold', C.gray);
    y += 6;
    PHASES.forEach(function (p) {
      var rows = data.courses.filter(function (c) { return phaseOf(c.number) === p; });
      if (!rows.length) return;
      var top = y;
      rect(M, y, CW, gh, p.tint);
      text(L.phase + ' ' + p.n, X.n, y + gh / 2 + 2.4, 7.2, 'bold', C.ink);
      text(pname(p), X.n + 44, y + gh / 2 + 2.4, 7.2, 'normal', C.ink);
      y += gh;
      rows.forEach(function (c, i) {
        var b = y + rh / 2 + 2.7, isCur = c.number === cur, on = isNum(c.attendance) || isNum(c.lms), col = on ? C.ink : C.gray;
        text(c.number, X.n, b, 8.2, isCur ? 'bold' : 'normal', isCur ? C.red : col);
        text(c.name, X.c, b, fit(c.name, X.a - X.c - 8, 8.2, isCur ? 'bold' : 'normal', 6), isCur ? 'bold' : 'normal', col);
        [[c.attendance, X.a, X.ab], [c.lms, X.l, X.lb]].forEach(function (k) {
          if (isNum(k[0])) { text(pct(k[0]), k[1], b, 8.2, 'bold', C.ink); bar(k[2], y + rh / 2 - 3, bw2, 6, k[0], p.color); }
          else text('—', k[1], b, 8.2, 'normal', C.gray);
        });
        var fb = { submitted: L.submitted, not_submitted: L.notSubmitted, not_applicable: L.na }[c.feedback] || '—';
        text(fb, X.f, b, 7.4, c.feedback === 'submitted' ? 'bold' : c.feedback === 'not_submitted' ? 'semibold' : 'normal', c.feedback === 'submitted' ? C.green : c.feedback === 'not_submitted' ? C.ink : C.gray);
        y += rh;
        if (i < rows.length - 1) { doc.setDrawColor(C.line); doc.setLineWidth(0.5); doc.line(M + 3, y, W - M, y); }
      });
      rect(M, top, 3, y - top, p.color);
    });

    // ---- comments (moves to a second page only when the text does not fit)
    if (data.comments) {
      doc.setFont('Montserrat', 'normal'); doc.setFontSize(8.2);
      var lines = doc.splitTextToSize(data.comments, CW - 26), lh = 11.4, bottom = H - 34;
      var need = 30 + lines.length * lh;
      y += pay ? 11 : 16;
      if (y + need > bottom) { doc.addPage(); header(); y = 100; }
      while (lines.length) {
        var part = lines.splice(0, Math.floor((bottom - y - 30) / lh));
        card(M, y, CW, 30 + part.length * lh, C.red);
        text(L.comments, M + 13, y + 18, 7.2, 'bold', C.navy);
        part.forEach(function (l, i) { text(l, M + 13, y + 31 + i * lh, 8.2, 'normal', C.ink); });
        if (lines.length) { doc.addPage(); header(); y = 100; }
      }
    }

    // ---- footer
    var total = doc.getNumberOfPages();
    for (var pg = 1; pg <= total; pg++) {
      doc.setPage(pg);
      text(L.footer, M, H - 18, 7, 'normal', C.gray);
      text(pg + ' / ' + total, W - M, H - 18, 7, 'normal', C.gray, 'right');
    }
    return doc;
  }

  root.AdizesReport = { generate: generate };
})(typeof window !== 'undefined' ? window : globalThis);
