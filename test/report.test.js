const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeHtml, normalizeTargetUrl } = require('../src/report');

test('analyzeHtml extracts the expected fields', () => {
  const html = `
    <!doctype html>
    <html>
      <head>
        <title> Sample Page </title>
        <meta name="description" content="A small sample page">
      </head>
      <body>
        <h1>One</h1>
        <h1>Two</h1>
        <p>Hello world from the sample page.</p>
        <img src="/one.png" alt="One">
        <img src="/two.png">
      </body>
    </html>
  `;

  const report = analyzeHtml(html, 'text/html; charset=utf-8');
  assert.equal(report.title, 'Sample Page');
  assert.equal(report.metaDescription, 'A small sample page');
  assert.equal(report.h1Count, 2);
  assert.equal(report.missingAltImages, 1);
  assert.equal(report.approximateWordCount, 10);
});

test('analyzeHtml rejects empty html', () => {
  assert.throws(() => analyzeHtml('', 'text/html'), /Empty HTML response/);
});

test('analyzeHtml rejects non-html content type', () => {
  assert.throws(() => analyzeHtml('<json>{}</json>', 'application/json'), /Non-HTML response/);
});

test('normalizeTargetUrl adds https and validates input', () => {
  assert.equal(normalizeTargetUrl('example.com'), 'https://example.com/');
});

test('normalizeTargetUrl rejects blank input', () => {
  assert.throws(() => normalizeTargetUrl('   '), /URL is required/);
});

test('normalizeTargetUrl rejects non-host strings', () => {
  assert.throws(() => normalizeTargetUrl('not-a-url'), /Invalid URL/);
});
