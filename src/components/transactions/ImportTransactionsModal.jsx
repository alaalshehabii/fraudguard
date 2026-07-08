/**
 * ImportTransactionsModal · paste or upload a CSV of transactions.
 * Rows flow through the same scoring pipeline, so each gets a risk score.
 */
import { useState } from 'react';
import { Upload, FileText, CheckCircle2, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import styles from './ImportTransactionsModal.module.css';

const HEADER_MAP = {
  customer: 'customerName', customername: 'customerName', name: 'customerName',
  amount: 'amount', value: 'amount',
  currency: 'currency', ccy: 'currency',
  country: 'country',
  merchant: 'merchant',
  category: 'category',
  device: 'device',
  ip: 'ip', ipaddress: 'ip', 'ip address': 'ip',
  date: 'date',
};

const SAMPLE = `customerName,amount,currency,country,merchant,category,device,ip,date
Ahmed Al-Khalifa,8500,BHD,Bahrain,Wise Transfer,Wire Transfer,Unknown Device,45.33.32.156,2024-07-01
Priya Sharma,15000,USD,India,Binance,Crypto Exchange,New Device,185.220.101.45,2024-07-02
Noor Abdulla,320,BHD,Bahrain,Talabat,Food & Dining,iPhone 14 Pro,192.168.1.100,2024-07-02
Ivan Petrov,42000,EUR,Russia,Western Union,Wire Transfer,Burner Phone,203.0.113.22,2024-07-03`;

// Minimal RFC-ish CSV parser (handles quoted fields and commas)
function parseCsv(text) {
  const rows = [];
  let field = '', row = [], inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false; }
      else field += c;
    } else if (c === '"') { inQuotes = true; }
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(x => x.trim() !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); if (row.some(x => x.trim() !== '')) rows.push(row); }
  return rows;
}

function toObjects(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) return { rows: [], error: 'Need a header row plus at least one data row.' };
  const headers = rows[0].map(h => HEADER_MAP[h.trim().toLowerCase()] || h.trim().toLowerCase());
  const objs = rows.slice(1).map(r => {
    const o = {};
    headers.forEach((h, i) => { o[h] = (r[i] ?? '').trim(); });
    return o;
  }).filter(o => o.amount);
  if (!objs.length) return { rows: [], error: 'No rows with an amount were found. Check your columns.' };
  return { rows: objs, error: '' };
}

export default function ImportTransactionsModal({ onClose }) {
  const { importTransactions } = useData();
  const { currentUser } = useAuth();
  const actor = currentUser?.name || 'Unknown';

  const [text, setText]   = useState('');
  const [parsed, setParsed] = useState(null);
  const [error, setError] = useState('');
  const [done, setDone]   = useState(0);

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setText(String(reader.result || '')); setParsed(null); setError(''); };
    reader.readAsText(file);
  }

  function handleParse() {
    const { rows, error } = toObjects(text);
    if (error) { setError(error); setParsed(null); return; }
    setError(''); setParsed(rows);
  }

  function handleImport() {
    const n = importTransactions(parsed, actor);
    setDone(n);
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <button className={styles.close} onClick={onClose} aria-label="Close"><X size={18} /></button>

        {done > 0 ? (
          <div className={styles.success}>
            <CheckCircle2 size={40} />
            <h3>Imported {done} transaction{done !== 1 ? 's' : ''}</h3>
            <p>They&apos;ve been scored by the engine and added to the queue.</p>
            <button className={styles.primaryBtn} onClick={onClose}>Done</button>
          </div>
        ) : (
          <>
            <h3 className={styles.title}>Import Transactions</h3>
            <p className={styles.sub}>
              Paste or upload a CSV. Columns: <code>customerName, amount, currency, country, merchant, category, device, ip, date</code>.
              Every row is scored by the detection rules on import.
            </p>

            <div className={styles.toolbar}>
              <label className={styles.fileBtn}>
                <Upload size={15} /> Upload CSV
                <input type="file" accept=".csv,text/csv" onChange={handleFile} hidden />
              </label>
              <button className={styles.linkBtn} onClick={() => { setText(SAMPLE); setParsed(null); setError(''); }}>
                <FileText size={15} /> Load sample
              </button>
            </div>

            <textarea
              className={styles.textarea}
              placeholder="Paste CSV here…"
              value={text}
              onChange={e => { setText(e.target.value); setParsed(null); }}
              rows={8}
            />

            {error && <p className={styles.error}>{error}</p>}

            {parsed && (
              <div className={styles.preview}>
                <p className={styles.previewLabel}>{parsed.length} transaction{parsed.length !== 1 ? 's' : ''} ready</p>
                <div className={styles.previewTable}>
                  {parsed.slice(0, 4).map((r, i) => (
                    <div key={i} className={styles.previewRow}>
                      <span>{r.customerName || '-'}</span>
                      <span>{r.amount} {r.currency || 'BHD'}</span>
                      <span>{r.country || '-'}</span>
                      <span>{r.merchant || '-'}</span>
                    </div>
                  ))}
                  {parsed.length > 4 && <p className={styles.more}>+ {parsed.length - 4} more…</p>}
                </div>
              </div>
            )}

            <div className={styles.btns}>
              <button className={styles.cancelBtn} onClick={onClose}>Cancel</button>
              {parsed
                ? <button className={styles.primaryBtn} onClick={handleImport}>Import {parsed.length}</button>
                : <button className={styles.primaryBtn} onClick={handleParse} disabled={!text.trim()}>Parse &amp; preview</button>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
