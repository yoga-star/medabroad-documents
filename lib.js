/* ============================================================================
   MedAbroad — Student Document System
   lib.js  ·  shared logic. Do not edit unless you know why.
   ========================================================================== */

window.MA = (function () {
  const C = window.MA_CONFIG;

  /* ---- money ------------------------------------------------------------ */

  const r2 = n => Math.round((Number(n) || 0) * 100) / 100;

  const inr = n => (Number(n) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  });

  const inr0 = n => Math.round(Number(n) || 0).toLocaleString('en-IN');

  /* ---- number to words, Indian system ----------------------------------- */

  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight',
    'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen',
    'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy',
    'Eighty', 'Ninety'];

  function under100(n) {
    if (n < 20) return ONES[n];
    return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  }

  function under1000(n) {
    const h = Math.floor(n / 100), rest = n % 100;
    let s = '';
    if (h) s = ONES[h] + ' Hundred';
    if (rest) s += (s ? ' ' : '') + under100(rest);
    return s;
  }

  function whole(n) {
    n = Math.floor(n);
    if (n === 0) return 'Zero';
    const cr = Math.floor(n / 10000000);
    const lk = Math.floor((n % 10000000) / 100000);
    const th = Math.floor((n % 100000) / 1000);
    const rest = n % 1000;
    const parts = [];
    if (cr) parts.push((cr > 99 ? whole(cr) : under100(cr)) + ' Crore');
    if (lk) parts.push(under100(lk) + ' Lakh');
    if (th) parts.push(under100(th) + ' Thousand');
    if (rest) parts.push(under1000(rest));
    return parts.join(' ');
  }

  /* "Rupees One Lakh Seventy Four Thousand Nine Hundred Ninety Nine Only" */
  function words(amount) {
    const n = r2(amount);
    const rs = Math.floor(n);
    const ps = Math.round((n - rs) * 100);
    let s = 'Rupees ' + whole(rs);
    if (ps) s += ' and ' + under100(ps) + ' Paise';
    return s + ' Only';
  }

  /* ---- GST --------------------------------------------------------------
     Returns a fully reconciled tax block. CGST and SGST are computed as
     equal halves and the total is derived from them, so the printed figures
     always add up to the printed total — no stray paisa.                   */
  function gst(lineTotal, placeOfSupplyCode, inclusive, rate) {
    rate = rate == null ? C.gstRate : rate;
    const gross = r2(lineTotal);
    const taxable = inclusive ? r2(gross / (1 + rate / 100)) : gross;
    const interState = String(placeOfSupplyCode) !== String(C.entity.stateCode);

    let cgst = 0, sgst = 0, igst = 0;
    if (interState) {
      igst = r2(taxable * rate / 100);
    } else {
      cgst = r2(taxable * (rate / 2) / 100);
      sgst = cgst;
    }
    const tax = r2(cgst + sgst + igst);
    const total = r2(taxable + tax);
    const rounded = Math.round(total);
    return {
      taxable, cgst, sgst, igst, tax, total,
      interState, rate,
      halfRate: rate / 2,
      roundOff: r2(rounded - total),
      payable: rounded
    };
  }

  /* ---- financial year ---------------------------------------------------- */

  function fy(d) {
    d = d ? new Date(d) : new Date();
    const y = d.getFullYear();
    const start = d.getMonth() >= 3 ? y : y - 1;      // April = month 3
    const two = n => String(n % 100).padStart(2, '0');
    return two(start) + '-' + two(start + 1);
  }

  const today = () => new Date().toISOString().slice(0, 10);

  function prettyDate(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d)) return iso;
    const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
      'August', 'September', 'October', 'November', 'December'];
    return `${String(d.getDate()).padStart(2, '0')} ${M[d.getMonth()]} ${d.getFullYear()}`;
  }

  /* ---- issue register ---------------------------------------------------
     Sequential, no gaps, never reused. Held in this browser's localStorage,
     so always issue documents from the same machine and export the CSV to
     your shared drive regularly.                                           */

  const KEY = 'ma_register_v2';

  function register() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return []; }
  }

  function saveRegister(rows) {
    localStorage.setItem(KEY, JSON.stringify(rows));
  }

  function prefixFor(type) {
    if (type === 'invoice') return C.numbering.invoicePrefix;
    if (type === 'creator') return C.numbering.creatorPrefix;
    return C.numbering.letterPrefix;
  }

  /* Next unused sequence for this doc type in this financial year. */
  function nextNumber(type, financialYear) {
    const f = financialYear || fy();
    const pre = prefixFor(type);
    const used = register()
      .filter(r => r.type === type && r.fy === f)
      .map(r => parseInt(String(r.no).split('/').pop(), 10))
      .filter(n => !isNaN(n));
    const seq = (used.length ? Math.max.apply(null, used) : 0) + 1;
    return `${pre}/${f}/${String(seq).padStart(C.numbering.pad, '0')}`;
  }

  function isIssued(no) {
    return register().some(r => r.no === no);
  }

  function commit(entry) {
    const rows = register();
    if (rows.some(r => r.no === entry.no)) return false;   // never reuse
    rows.push(Object.assign({ issuedAt: new Date().toISOString() }, entry));
    rows.sort((a, b) => String(a.no).localeCompare(String(b.no)));
    saveRegister(rows);
    return true;
  }

  function registerCsv() {
    const cols = ['no', 'type', 'fy', 'date', 'studentId', 'studentName', 'university',
      'country', 'amount', 'issuedBy', 'issuedAt'];
    const esc = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = [cols.join(',')];
    register().forEach(r => lines.push(cols.map(c => esc(r[c])).join(',')));
    return lines.join('\n');
  }

  function download(filename, text, mime) {
    const blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---- pre-print checks -------------------------------------------------- */

  /* Any «...» left on the page means a field nobody filled in. */
  function findPlaceholders(root) {
    const txt = visibleText(root);
    const out = [];
    const re = /«([^»]*)»/g;
    let m;
    while ((m = re.exec(txt))) out.push(m[0]);
    return Array.from(new Set(out));
  }

  /* Text of the page as printed, minus anything marked data-lint-skip. */
  function visibleText(root) {
    const clone = root.cloneNode(true);
    clone.querySelectorAll('[data-lint-skip]').forEach(n => n.remove());
    return (clone.innerText || clone.textContent || '').replace(/\s+/g, ' ');
  }

  const NEGATOR = /\b(no|not|never|cannot|can't|won't|without|neither|nor|doesn't|don't)\b/i;

  /* True if the sentence containing position i already negates the claim.
     The disclaimer says "gives no assurance of registration ... or licensure",
     and that whole sentence must read as a denial, not a promise — so the
     window is the sentence, not a fixed character count. */
  function negatedAt(low, i) {
    let start = 0;
    for (const mark of ['.', ';', '•', '\n']) {
      const p = low.lastIndexOf(mark, i);
      if (p > start) start = p + 1;
    }
    return NEGATOR.test(low.slice(start, i));
  }

  /* Hard rule 1: nothing on either document may promise an admission or an
     Indian licence. Longest phrase wins at any given spot, so "guaranteed"
     is reported once rather than also matching "guarantee" inside it.      */
  function findBannedPhrases(root) {
    const txt = visibleText(root);
    const low = txt.toLowerCase();
    const phrases = C.bannedPhrases.slice().sort((a, b) => b.length - a.length);
    const taken = [];
    const overlaps = (a, b) => taken.some(r => a < r[1] && b > r[0]);
    const hits = [];

    phrases.forEach(p => {
      let i = 0;
      while ((i = low.indexOf(p, i)) !== -1) {
        const end = i + p.length;
        if (!negatedAt(low, i) && !overlaps(i, end)) {
          taken.push([i, end]);
          hits.push({
            phrase: p,
            context: '…' + txt.slice(Math.max(0, i - 45), end + 45).trim() + '…'
          });
          break;
        }
        i = end;
      }
    });
    return hits;
  }

  /* Runs both checks, paints the banner, returns true if safe to print. */
  function preflight(sheetRoot, bannerEl) {
    const ph = findPlaceholders(sheetRoot);
    const bad = findBannedPhrases(sheetRoot);
    if (!ph.length && !bad.length) {
      bannerEl.className = 'banner ok';
      bannerEl.innerHTML = '<b>Ready to issue.</b> No blank fields, no prohibited wording.';
      return true;
    }
    let html = '';
    if (ph.length) {
      html += `<b>${ph.length} field${ph.length > 1 ? 's' : ''} still blank</b> — fill these in before printing:<ul>` +
        ph.map(p => `<li>${escapeHtml(p)}</li>`).join('') + '</ul>';
    }
    if (bad.length) {
      html += `<b>Prohibited wording found</b> — this language turns a service dispute into a consumer case. Remove it:<ul>` +
        bad.map(b => `<li><code>${escapeHtml(b.phrase)}</code> — ${escapeHtml(b.context)}</li>`).join('') + '</ul>';
    }
    bannerEl.className = 'banner bad';
    bannerEl.innerHTML = html;
    return false;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---- form persistence -------------------------------------------------- */

  function autosave(formEl, key) {
    const K = 'ma_draft_' + key;
    const read = () => {
      const o = {};
      formEl.querySelectorAll('[name]').forEach(el => {
        o[el.name] = el.type === 'checkbox' ? el.checked : el.value;
      });
      return o;
    };
    const write = o => {
      formEl.querySelectorAll('[name]').forEach(el => {
        if (!(el.name in o)) return;
        if (el.type === 'checkbox') el.checked = o[el.name];
        else el.value = o[el.name];
      });
    };
    try {
      const saved = JSON.parse(localStorage.getItem(K));
      if (saved) write(saved);
    } catch (e) { /* ignore a corrupt draft */ }
    formEl.addEventListener('input', () => {
      localStorage.setItem(K, JSON.stringify(read()));
    });
    return {
      clear() { localStorage.removeItem(K); }
    };
  }

  /* ---- misc -------------------------------------------------------------- */

  /* A config value that is still an unfilled «placeholder» reads as empty, so
     the document leaves it out rather than blocking the print. Bank details and
     the printed signatory name are not required by CGST Rule 46, and a
     proprietorship may invoice under its trade name — so a document without
     them is still valid. The home page keeps nagging until they are filled. */
  function cfg(v) {
    return (typeof v === 'string' && v && !/«[^»]*»/.test(v)) ? v : '';
  }

  /* ---- foreign currency --------------------------------------------------
     Universities quote in roubles, dollars, tenge and so on. Staff enter the
     university's own figure and the rate; everything printed in rupees is
     derived from those two, and the letter states both so the arithmetic can
     be checked. The tax invoice never converts — GST is an INR document.   */

  function currency(code) {
    return C.currencies.find(c => c.code === (code || 'INR')) || C.currencies[0];
  }

  /* Format an amount in its own currency, e.g. "₽ 3,50,000" -> no: foreign
     amounts use plain grouping, only rupees use the Indian lakh/crore style. */
  function fmtForeign(amount, code) {
    const c = currency(code);
    const n = Number(amount) || 0;
    const grouped = c.code === 'INR'
      ? n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return c.symbol + ' ' + grouped;
  }

  /* Convert into rupees. A blank or 1 rate on INR is a no-op. */
  function toINR(amount, code, rate) {
    const n = Number(amount) || 0;
    if (!code || code === 'INR') return r2(n);
    const rt = Number(rate) || currency(code).perUnit || 0;
    return r2(n * rt);
  }

  const isForeign = code => !!code && code !== 'INR';

  /* Keeps a sheet on one page. Wraps the sheet's content in a .fit box, then
     scales that box down just enough to sit inside the printable height. An
     invoice charging all five stages needs about 86%; anything already short
     enough is left completely alone at 100%.

     Returns the scale used, so the caller can tell the user when a document
     has been shrunk. Floored at 0.72 — past that it stops being readable and
     a second page is the honest answer. */
  const FIT_FLOOR = 0.72;

  function fitToPage(sheet) {
    if (!sheet) return 1;

    /* wrap once; re-renders replace innerHTML so this runs again each time */
    let fit = sheet.firstElementChild;
    if (!fit || !fit.classList.contains('fit')) {
      fit = document.createElement('div');
      fit.className = 'fit';
      while (sheet.firstChild) fit.appendChild(sheet.firstChild);
      sheet.appendChild(fit);
    }

    /* measure unscaled. offsetHeight is layout-based, so the preview's own
       zoom transform does not skew it. */
    fit.style.setProperty('--fit', 1);
    const savedMin = fit.style.minHeight;
    fit.style.minHeight = '0';
    const natural = fit.offsetHeight;
    fit.style.minHeight = savedMin;

    const usable = 272 / 25.4 * 96;                  // 297mm less margins, less a hair
    let scale = 1;
    if (natural > usable + 1) scale = Math.max(FIT_FLOOR, usable / natural);
    fit.style.setProperty('--fit', scale);
    return scale;
  }

  /* The sheet is a fixed 210mm. On a phone or tablet that is wider than the
     screen, so scale it to fit instead of making people scroll sideways.
     Re-fits on rotate, but backs off the moment the user moves the slider. */
  function fitZoom(slider, label) {
    const stage = document.querySelector('.stage');
    if (!stage) return;
    let userSet = false;

    const A4_PX = 210 / 25.4 * 96;                 // 210mm at 96dpi

    function apply(pct) {
      document.documentElement.style.setProperty('--zoom', pct / 100);
      if (label) label.textContent = Math.round(pct) + '%';
      if (slider) slider.value = Math.round(pct);
    }

    function fit() {
      if (userSet) return;
      const avail = stage.clientWidth - 24;
      const pct = Math.max(30, Math.min(100, (avail / A4_PX) * 100));
      apply(window.innerWidth > 1180 ? Math.min(pct, 72) : pct);
    }

    if (slider) {
      slider.min = 30;
      slider.addEventListener('input', e => { userSet = true; apply(+e.target.value); });
    }
    addEventListener('resize', fit);
    addEventListener('orientationchange', () => setTimeout(fit, 200));
    fit();
  }

  /* The signature area, in one of two modes.

       'offline'  — seal box and a ruled line for a wet signature and stamp.
                    This is the one you print, sign and hand over.
       'verified' — for a PDF that is emailed. No signature line, because
                    nobody is going to sign it; instead an explicit statement
                    that it was issued electronically, plus the reference and
                    timestamp a recipient needs to verify it with you.

     Deliberately NOT an image of a signature. A reproduced signature on an
     emailed PDF is worse than none — it can be lifted and reused. */
  function signBlock(mode, o) {
    const name = cfg(C.signatory.name);
    const who = `
      <div class="who">
        ${mode === 'verified' ? '' : '<span class="line"></span>'}
        ${name ? '<b>' + escapeHtml(name) + '</b><br>' : ''}
        ${escapeHtml(C.signatory.designation)}, ${escapeHtml(C.entity.tradeName)}<br>
        ${o.footer || 'Authorised Signatory'}
        ${mode === 'verified'
          ? '<span class="estamp">Issued electronically — valid without a physical signature</span>'
          : ''}
      </div>`;

    const left = mode === 'verified'
      ? `<div class="vmark">
           <div class="tick">✓</div>
           <div class="body">
             <b>Verified by ${escapeHtml(C.entity.tradeName)}</b>
             Issued electronically on ${escapeHtml(o.issuedOn || '')}<br>
             Reference <span class="ref">${escapeHtml(o.ref || '')}</span><br>
             Confirm with ${escapeHtml(C.entity.email)} or ${escapeHtml(C.entity.phone)},
             quoting that reference.
           </div>
         </div>`
      : `<div class="seal">Company seal</div>`;

    return `<div class="sign avoid">${left}${who}</div>`;
  }

  function stateName(code) {
    const s = C.states.find(x => x[0] === String(code));
    return s ? s[1] : '';
  }

  function fillStates(sel, selected) {
    sel.innerHTML = C.states
      .map(([c, n]) => `<option value="${c}"${c === selected ? ' selected' : ''}>${n} (${c})</option>`)
      .join('');
  }

  /* ---- students ---------------------------------------------------------
     A student is typed in once and then reused by both documents, so nobody
     retypes a passport number onto a letter that has to match an invoice. */

  const SKEY = 'ma_students_v1';

  function students() {
    try {
      const rows = JSON.parse(localStorage.getItem(SKEY)) || [];
      return rows.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    } catch (e) { return []; }
  }

  function getStudent(id) {
    return students().find(s => s.id === id) || null;
  }

  function saveStudent(rec) {
    const rows = students().filter(s => s.id !== rec.id);
    rows.push(rec);
    localStorage.setItem(SKEY, JSON.stringify(rows));
    return rec;
  }

  function deleteStudent(id) {
    localStorage.setItem(SKEY, JSON.stringify(students().filter(s => s.id !== id)));
  }

  /* What this student has already paid us — read off the register, so staff
     never type a running balance and it can never disagree with the file.
     Counts only our own service fee: pure-agent money is the university's,
     so it must not flow into our outstanding balance. */
  function paidForStudent(id, excludeDocNo) {
    return r2(register()
      .filter(r => r.type === 'invoice' && r.studentId === id && r.no !== excludeDocNo)
      .reduce((s, r) => s + (Number(r.svcAmount != null ? r.svcAmount : r.amount) || 0), 0));
  }

  function docsForStudent(id) {
    return register().filter(r => r.studentId === id);
  }

  /* Which payment stages this student has already been invoiced for. Read off
     the register so the schedule strip can never disagree with what was
     actually issued. Older entries have no `stages` recorded and simply do not
     contribute — the strip shows them as pending rather than inventing a fact. */
  function stagesPaidFor(id, excludeDocNo) {
    const out = new Set();
    register()
      .filter(r => r.type === 'invoice' && r.studentId === id && r.no !== excludeDocNo)
      .forEach(r => (r.stages || []).forEach(n => out.add(Number(n))));
    return out;
  }

  function nextStudentId() {
    const year = new Date().getFullYear();
    const pre = `${C.numbering.studentPrefix}-${year}-`;
    const used = register().map(r => String(r.studentId || ''))
      .concat(students().map(s => String(s.id || '')))
      .filter(s => s.startsWith(pre))
      .map(s => parseInt(s.split('-').pop(), 10))
      .filter(n => !isNaN(n));
    const seq = (used.length ? Math.max.apply(null, used) : 0) + 1;
    return pre + String(seq).padStart(C.numbering.pad, '0');
  }

  /* Everything in one file, so a backup restores students *and* numbering. */
  function backupAll() {
    return JSON.stringify({
      version: 2, exportedAt: new Date().toISOString(),
      students: students(), register: register()
    }, null, 2);
  }

  function restoreAll(json) {
    const data = JSON.parse(json);
    const inStudents = Array.isArray(data) ? [] : (data.students || []);
    const inRegister = Array.isArray(data) ? data : (data.register || []);

    const seenR = new Set(register().map(r => r.no));
    const addR = inRegister.filter(r => r && r.no && !seenR.has(r.no));
    const seenS = new Set(students().map(s => s.id));
    const addS = inStudents.filter(s => s && s.id && !seenS.has(s.id));

    if (addR.length) {
      saveRegister(register().concat(addR)
        .sort((a, b) => String(a.no).localeCompare(String(b.no))));
    }
    if (addS.length) {
      localStorage.setItem(SKEY, JSON.stringify(students().concat(addS)));
    }
    return { students: addS.length, register: addR.length };
  }

  return {
    C, r2, inr, inr0, words, gst, fy, today, prettyDate,
    register, nextNumber, isIssued, commit, registerCsv, download,
    preflight, findPlaceholders, findBannedPhrases, escapeHtml,
    autosave, stateName, fillStates, nextStudentId, cfg, fitZoom, fitToPage, signBlock,
    currency, fmtForeign, toINR, isForeign,
    students, getStudent, saveStudent, deleteStudent,
    paidForStudent, docsForStudent, stagesPaidFor, backupAll, restoreAll
  };
})();
