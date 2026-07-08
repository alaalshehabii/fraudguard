/**
 * Print-based report generator · opens a formatted, branded document and
 * triggers the print dialog, where the user can "Save as PDF". No dependencies.
 */

function esc(v) {
  return String(v ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}
function fmtAmt(n, c) {
  try { return new Intl.NumberFormat('en-BH', { style: 'currency', currency: c || 'BHD', maximumFractionDigits: 0 }).format(n); }
  catch { return `${n} ${c || 'BHD'}`; }
}
function fmtDate(d) {
  return d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
}
const LEVEL_COLOR = { low: '#17b881', medium: '#d98a10', high: '#e5484d', critical: '#7c5cfc' };

function shell(title, subtitle, bodyHtml) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, 'Segoe UI', Roboto, sans-serif; color: #0f2036; margin: 0; padding: 40px; }
    .head { display: flex; align-items: center; gap: 12px; border-bottom: 3px solid #0c2144; padding-bottom: 16px; margin-bottom: 22px; }
    .logo { width: 42px; height: 42px; border-radius: 11px; background: linear-gradient(145deg,#2ea6df,#1b4a86); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:800; font-size:18px; }
    .brand { font-size: 20px; font-weight: 800; letter-spacing: -0.3px; }
    .brandsub { font-size: 11px; color: #5a6b82; }
    .doc-title { font-size: 22px; font-weight: 700; margin: 4px 0 2px; }
    .doc-sub { font-size: 13px; color: #5a6b82; margin-bottom: 22px; }
    .section { margin-bottom: 22px; }
    .section h2 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #5a6b82; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 5px 0; font-size: 13px; vertical-align: top; }
    td.l { color: #5a6b82; width: 190px; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 700; color: #fff; }
    .pill { display:inline-block; background:#eef2f8; border:1px solid #e2e8f0; border-radius: 6px; padding: 4px 10px; font-size: 12px; margin: 0 6px 6px 0; }
    .note { background:#f4f8fd; border:1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; font-size: 13px; line-height: 1.6; }
    .tl { list-style: none; padding: 0; margin: 0; }
    .tl li { font-size: 12.5px; padding: 4px 0; color: #0f2036; }
    .tl span { color: #94a3b8; }
    .foot { margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 10.5px; color: #94a3b8; }
    @media print { body { padding: 24px; } }
  </style></head><body>
    <div class="head">
      <div class="logo">F</div>
      <div style="flex:1">
        <div class="brand">FraudGuard</div>
        <div class="brandsub">Manama, Kingdom of Bahrain · Fraud Operations</div>
      </div>
      <div style="text-align:right; font-size:11px; color:#5a6b82">Generated<br>${esc(fmtDate(new Date()))}</div>
    </div>
    <div class="doc-title">${esc(title)}</div>
    <div class="doc-sub">${esc(subtitle)}</div>
    ${bodyHtml}
    <div class="foot">CONFIDENTIAL · FraudGuard fraud case documentation. For internal and regulatory use only.</div>
  </body></html>`;
}

function launch(html) {
  const w = window.open('', '_blank', 'width=840,height=1000');
  if (!w) { alert('Please allow pop-ups to generate the report.'); return; }
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 400);
}

export function printTransactionReport(tx) {
  const color = LEVEL_COLOR[tx.riskLevel] || '#5a6b82';
  const row = (l, v) => `<tr><td class="l">${esc(l)}</td><td>${esc(v)}</td></tr>`;
  const indicators = (tx.fraudIndicators || [])
    .filter(i => i !== 'No active fraud signals')
    .map(i => `<span class="pill">${esc(i)}</span>`).join('') || '<span class="pill">None</span>';
  const timeline = (tx.timeline || [])
    .map(e => `<li>${esc(e.event)} · <span>${esc(fmtDate(e.time))}</span></li>`).join('');

  const body = `
    <div class="section">
      <h2>Assessment</h2>
      <table>
        ${row('Transaction ID', tx.id)}
        <tr><td class="l">Risk Level</td><td><span class="badge" style="background:${color}">${esc((tx.riskLevel || '').toUpperCase())} · ${esc(tx.riskScore)}/100</span></td></tr>
        ${row('Status', (tx.status || '').toUpperCase())}
        ${row('Amount', fmtAmt(tx.amount, tx.currency))}
        ${row('Recommended action', tx.recommendedAction)}
      </table>
    </div>
    <div class="section"><h2>Fraud Indicators</h2>${indicators}</div>
    <div class="section"><h2>Risk Analysis</h2><div class="note">${esc(tx.aiExplanation)}</div></div>
    <div class="section">
      <h2>Customer</h2>
      <table>
        ${row('Name', tx.customerName)}
        ${row('Bank', tx.bank)}
        ${row('IBAN', tx.iban)}
        ${row('Country / City', `${tx.country || '-'} · ${tx.customerCity || '-'}`)}
      </table>
    </div>
    <div class="section">
      <h2>Transaction Detail</h2>
      <table>
        ${row('Merchant', tx.merchant)}
        ${row('Category', tx.category)}
        ${row('Device', tx.device)}
        ${row('IP Address', tx.ip)}
        ${row('Date & Time', fmtDate(tx.date))}
        ${row('Reviewed by', tx.reviewedBy || '-')}
      </table>
    </div>
    <div class="section"><h2>Timeline</h2><ul class="tl">${timeline}</ul></div>`;

  launch(shell(`Fraud Case Report · ${tx.id}`, `${tx.customerName} · ${tx.merchant}`, body));
}

export function printCustomerReport(customer, summary, txns) {
  const row = (l, v) => `<tr><td class="l">${esc(l)}</td><td>${esc(v)}</td></tr>`;
  const history = (txns || []).slice(0, 40).map(t => `
    <tr>
      <td>${esc(t.id)}</td>
      <td>${esc(t.merchant)}</td>
      <td>${esc(fmtAmt(t.amount, t.currency))}</td>
      <td style="color:${LEVEL_COLOR[t.riskLevel] || '#5a6b82'};font-weight:600">${esc((t.riskLevel || '').toUpperCase())}</td>
      <td>${esc((t.status || '').toUpperCase())}</td>
    </tr>`).join('');

  const body = `
    <div class="section">
      <h2>Profile</h2>
      <table>
        ${row('Customer ID', customer.id)}
        ${row('Bank', customer.bank)}
        ${row('IBAN', customer.iban)}
        ${row('Country / City', `${customer.country} · ${customer.city}`)}
        ${row('Email / Phone', `${customer.email} · ${customer.phone}`)}
      </table>
    </div>
    <div class="section">
      <h2>Risk Summary</h2>
      <table>
        ${row('Transactions', summary.count)}
        ${row('Flagged (high+critical)', summary.flagged)}
        ${row('Average / Peak risk', `${summary.avg} / ${summary.max}`)}
        ${row('Confirmed fraud (historical)', summary.confirmedFraud)}
        ${row('Open cases', summary.openCases)}
        ${row('Total value', fmtAmt(summary.totalValue, 'BHD'))}
      </table>
      ${summary.repeatOffender > 0 ? `<div class="note" style="margin-top:10px;border-color:#e5484d;background:#fde4e4;color:#b0242a"><strong>Repeat offender:</strong> ${esc(summary.confirmedFraud)} confirmed fraud · ${esc(summary.rejected)} rejected historically.</div>` : ''}
    </div>
    <div class="section">
      <h2>Transaction History</h2>
      <table>
        <tr><td class="l">ID</td><td class="l">Merchant</td><td class="l">Amount</td><td class="l">Risk</td><td class="l">Status</td></tr>
        ${history}
      </table>
    </div>`;

  launch(shell(`Customer Dossier · ${customer.name}`, `${customer.id} · ${customer.country}`, body));
}
