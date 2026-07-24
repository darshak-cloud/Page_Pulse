const form = document.getElementById('audit-form');
const urlInput = document.getElementById('url');
const statusEl = document.getElementById('status');
const errorEl = document.getElementById('error');
const reportEl = document.getElementById('report');

function setError(message) {
  errorEl.textContent = message;
  errorEl.hidden = !message;
}

function renderReport(report) {
  const rows = [
    ['URL', report.url],
    ['HTTP Status', report.httpStatus],
    ['Response Time', `${report.responseTimeMs} ms`],
    ['Page Title', report.title || 'No title found'],
    ['Meta Description', report.metaDescription || 'No meta description found'],
    ['H1 Count', report.h1Count],
    ['Images Missing Alt', report.missingAltImages],
    ['Approx. Word Count', report.approximateWordCount]
  ];

  reportEl.innerHTML = rows
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join('');
  reportEl.hidden = false;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const url = urlInput.value.trim();

  setError('');
  reportEl.hidden = true;
  statusEl.textContent = 'Running audit...';

  try {
    const response = await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });

    const payload = await response.json();
    if (!response.ok || !payload.ok) {
      throw new Error(payload.error || 'Audit failed');
    }

    renderReport(payload.report);
    statusEl.textContent = 'Audit complete.';
  } catch (error) {
    setError(error.message || 'Something went wrong.');
    statusEl.textContent = 'Audit failed.';
  }
});
