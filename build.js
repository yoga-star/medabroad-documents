#!/usr/bin/env node
/* ============================================================================
   Builds ONE self-contained HTML file from the sources in this folder.

     node build.js      ->  medabroad-documents.html

   That single file carries the CSS, the JavaScript, the config and the logo
   inside it, so it can be emailed, WhatsApp'd or dropped on a tablet and it
   still works. The four pages become four views inside it, switched by the
   URL hash — only one view is ever in the DOM at a time, which is what keeps
   the duplicate ids and datalists from colliding.

   Edit the normal files, then re-run this. Never hand-edit the output.
   ========================================================================== */

const fs = require('fs');
const path = require('path');

const dir = __dirname;
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');

/* views, in menu order — name, source file, body background */
const VIEWS = [
  { name: 'index',   file: 'index.html',            bg: '#f4f5f7' },
  { name: 'student', file: 'student.html',          bg: '#f4f5f7' },
  { name: 'invoice', file: 'tax-invoice.html',      bg: '#eceef1' },
  { name: 'letter',  file: 'admission-letter.html', bg: '#eceef1' }
];

const logoDataUri = 'data:image/png;base64,' +
  fs.readFileSync(path.join(dir, 'assets', 'logo.png')).toString('base64');

/* Inter, inlined. The hosted build's CSP blocks font CDNs outright, and the
   emailed file has no internet guarantee either — a silent fallback to the
   system sans is exactly the kind of "it looks wrong on my tablet" problem
   this is meant to avoid. One variable woff2 covers every weight we use.
   Latin subset only: ₹ (U+20B9) is not in any Google subset of Inter, so it
   falls back to a system glyph — which is what it already did. */
const fontDataUri = 'data:font/woff2;base64,' +
  fs.readFileSync(path.join(dir, 'assets', 'inter-latin.woff2')).toString('base64');

const fontFace = `@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 400 800;
  font-display: swap;
  src: url(${fontDataUri}) format('woff2');
}`;

/* ---- link + navigation rewrites, applied to markup AND to script text ---- */
function rewire(s) {
  return s
    .replace(/href="index\.html"/g, 'href="#/"')
    .replace(/href="student\.html\?id=/g, 'href="#/student?id=')
    .replace(/href="student\.html"/g, 'href="#/student"')
    .replace(/href="tax-invoice\.html\?sid=/g, 'href="#/invoice?sid=')
    .replace(/href="admission-letter\.html\?sid=/g, 'href="#/letter?sid=')
    .replace(/new URLSearchParams\(location\.search\)/g, 'MAparams()')
    .replace(/location\.href = 'index\.html';/g, "MAgo('#/');")
    .replace(/location\.reload\(\);/g, 'MAreload();')
    .replace(/src="assets\/logo\.png"/g, `src="${logoDataUri}"`);
}

/* ---- scope a page's own <style> so index and student stop fighting over
        .wrap / .top / .lede. No @media or @page lives in these blocks. ---- */
function scopeCss(css, scope) {
  const out = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open === -1) { out.push(css.slice(i)); break; }
    const close = css.indexOf('}', open);
    if (close === -1) { out.push(css.slice(i)); break; }

    const selRaw = css.slice(i, open);
    const lead = selRaw.match(/^\s*/)[0];
    const sel = selRaw.trim();
    const body = css.slice(open, close + 1);

    if (!sel || sel.startsWith('@')) {
      out.push(selRaw + body);                       // leave at-rules alone
    } else {
      const scoped = sel.split(',').map(part => {
        const p = part.trim();
        /* `body { … }` becomes the view container itself */
        return (p === 'body' || p === 'html, body') ? scope : `${scope} ${p}`;
      }).join(', ');
      out.push(lead + scoped + body);
    }
    i = close + 1;
  }
  return out.join('');
}

/* ---- pull the pieces out of a source page ------------------------------- */
function dissect(file) {
  const src = read(file);

  const styles = [...src.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');

  const bodyMatch = src.match(/<body>([\s\S]*)<\/body>/);
  if (!bodyMatch) throw new Error('no <body> in ' + file);

  /* body markup, minus every script tag */
  const body = bodyMatch[1].replace(/<script[\s\S]*?<\/script>/g, '').trim();

  /* the page's own inline script is the last <script> with no src */
  const inline = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  if (!inline.length) throw new Error('no inline script in ' + file);
  let js = inline[inline.length - 1];

  /* unwrap the IIFE so the router can re-run it on every visit */
  js = js.replace(/^\s*\(function \(\) \{/, '').replace(/\}\)\(\);\s*$/, '');

  return { styles, body, js };
}

/* ---- assemble ----------------------------------------------------------- */
const parts = VIEWS.map(v => ({ ...v, ...dissect(v.file) }));

const css =
  fontFace + '\n\n' +
  read('doc.css') + '\n\n' +
  parts.map(p => `/* ===== ${p.name} ===== */\n` +
                 scopeCss(p.styles, `.v-${p.name}`)).join('\n');

const viewHtml = {};
const viewBg = {};
parts.forEach(p => { viewHtml[p.name] = rewire(p.body); viewBg[p.name] = p.bg; });

const config = read('config.js')
  .replace(/logo:\s*'assets\/logo\.png'/, `logo: ${JSON.stringify(logoDataUri)}`);

/* Both outputs are assembled from these same two pieces. They are NOT derived
   from each other by string surgery — an earlier version cut the artifact out
   of the finished file with a regex, which silently swallowed the whole <style>
   block and shipped a completely unstyled page. */
const headBits = `<title>MedAbroad — Student Documents</title>
<style>
${css}
</style>`;

const bodyBits = `<div id="app"></div>

<script>
${config}
</script>

<script>
${read('lib.js')}
</script>

<script>
/* ===================== router =====================================
   One view in the DOM at a time. Re-injecting the markup on every visit
   also gives us reload() semantics for free — no stale event listeners,
   and a document form always comes back with a fresh number.          */
(function () {
  const VIEW_HTML = ${JSON.stringify(viewHtml, null, 1)};
  const VIEW_BG   = ${JSON.stringify(viewBg)};
  window.VIEWS = {};

  function hashBits() {
    const h = location.hash.replace(/^#/, '') || '/';
    const q = h.indexOf('?');
    return {
      name: (q < 0 ? h : h.slice(0, q)).replace(/^\\//, '') || 'index',
      query: q < 0 ? '' : h.slice(q + 1)
    };
  }

  window.MAparams = () => new URLSearchParams(hashBits().query);
  window.MAgo = hash => {
    if (location.hash === hash) render();          // same hash fires no event
    else location.hash = hash;
  };
  window.MAreload = () => render();

  function render() {
    const { name } = hashBits();
    const view = VIEW_HTML[name] ? name : 'index';
    const app = document.getElementById('app');
    app.className = 'v-' + view;
    app.innerHTML = VIEW_HTML[view];
    document.body.style.background = VIEW_BG[view] || '#eceef1';
    window.scrollTo(0, 0);
    try {
      if (window.VIEWS[view]) window.VIEWS[view]();
    } catch (e) {
      console.error('view "' + view + '" failed:', e);
      app.insertAdjacentHTML('afterbegin',
        '<div style="margin:24px;padding:14px;border-radius:8px;background:#fdf0ef;color:#a12020;font:14px/1.5 system-ui">' +
        '<b>This view failed to load.</b><br>' + String(e) + '</div>');
    }
  }

  addEventListener('hashchange', render);
  addEventListener('DOMContentLoaded', render);
  if (document.readyState !== 'loading') render();
})();
</script>

${parts.map(p => `<script>
/* ===================== view: ${p.name} ===================== */
window.VIEWS['${p.name}'] = function () {
${rewire(p.js)}
};
</script>`).join('\n')}`;

/* ---- output 1: the standalone file --------------------------------------- */
const out = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!--
  SELF-CONTAINED BUILD — generated by build.js, do not hand-edit.
  Styles, scripts, config, logo and the Inter font all live in this one file,
  so it can be emailed or copied to another device and still work.
  To change anything, edit the source files and run:  node build.js
-->
${headBits}
</head>
<body>
${bodyBits}
</body>
</html>
`;

const outFile = path.join(dir, 'medabroad-documents.html');
fs.writeFileSync(outFile, out);

const kb = (Buffer.byteLength(out) / 1024).toFixed(0);
console.log(`built medabroad-documents.html  (${kb} KB, self-contained)`);
console.log(`  views: ${parts.map(p => p.name).join(', ')}`);
console.log(`  logo inlined: ${(logoDataUri.length / 1024).toFixed(0)} KB base64`);
console.log(`  Inter inlined: ${(fontDataUri.length / 1024).toFixed(0)} KB base64 — no font CDN in either build`);

/* ---- output 2: the hosted (Artifact) build --------------------------------
   The host wraps this in its own <!doctype>/<head>/<body>, so we emit the head
   bits and the body bits directly — same pieces, no doctype/html/body tags of
   our own. The <style> block MUST come along; without it the page renders as
   naked HTML. */
const artifactOut =
  `<!-- hosted build: generated by build.js, no external requests -->\n` +
  headBits + '\n' + bodyBits + '\n';

fs.writeFileSync(path.join(dir, 'medabroad-artifact.html'), artifactOut);

/* ---- output 3: docs/ — what GitHub Pages serves -------------------------
   Pages needs the entry point to be called index.html, and this folder's
   index.html is already the source hub page. So the built copy goes in its own
   docs/ folder, which is what Pages is pointed at. CNAME binds the custom
   domain; without that file Pages reverts to *.github.io on every deploy.   */
const docsDir = path.join(dir, 'docs');
fs.mkdirSync(docsDir, { recursive: true });
fs.writeFileSync(path.join(docsDir, 'index.html'), out);
fs.writeFileSync(path.join(docsDir, 'CNAME'), 'docs.medabroad.in\n');
fs.writeFileSync(path.join(docsDir, '.nojekyll'), '');
console.log('built docs/index.html            (GitHub Pages -> docs.medabroad.in)');
console.log(`built medabroad-artifact.html   (${(Buffer.byteLength(artifactOut)/1024).toFixed(0)} KB, no external requests)`);

const problems = [];
const leftover = artifactOut.match(/(<!doctype|<html[ >]|<head[ >]|<body[ >]|fonts\.googleapis|fonts\.gstatic)/i);
if (leftover) problems.push(`leftover "${leftover[0]}"`);
/* the bug that shipped an unstyled page: assert the stylesheet survived */
if (!/<style>[\s\S]*\.sheet\s*\{/.test(artifactOut)) problems.push('STYLESHEET MISSING');
if (!artifactOut.includes('@font-face')) problems.push('font missing');
if (!/id="app"/.test(artifactOut)) problems.push('app container missing');
const cssKb = (css.length / 1024).toFixed(0);
console.log(problems.length
  ? '  FAILED: ' + problems.join(', ')
  : `  clean: stylesheet present (${cssKb} KB), font embedded, no external hosts`);
if (problems.length) process.exit(1);
