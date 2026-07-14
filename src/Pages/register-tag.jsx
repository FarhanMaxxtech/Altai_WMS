import { useEffect, useState, useRef } from 'react';
import * as XLSX from 'xlsx';

function RegisterTagPage() {

  // ── STATE ──────────────────────────────────────────────
  const [latestEpc, setLatestEpc] = useState('');
  const [epc, setEpc] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [productCode, setProductCode] = useState('');
  const [cartonCount, setCartonCount] = useState('');
  const [message, setMessage] = useState(null);
  const [scanning, setScanning] = useState(true);

  // Bulk upload state
  const [bulkData, setBulkData] = useState([]);       // parsed rows from Excel
  const [bulkMessage, setBulkMessage] = useState(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const fileInputRef = useRef(null);

  // ── AUTO DETECT EPC FROM SCANNER ──────────────────────
  useEffect(() => {
    if (!scanning) return;
    const interval = setInterval(() => {
      fetch('http://localhost:3000/rfid-events/latest')
        .then(res => res.json())
        .then(data => {
          if (data?.epc && data.epc !== latestEpc) {
            setLatestEpc(data.epc);
            // Auto remove semicolon when EPC comes from scanner
            setEpc(data.epc.replace(/;/g, ''));
          }
        })
        .catch(() => {});
    }, 2000);
    return () => clearInterval(interval);
  }, [scanning, latestEpc]);

  // ── AUTO REMOVE SEMICOLON ON MANUAL TYPE ──────────────
  // Fires every time the EPC input changes
  const handleEpcChange = (e) => {
    // Remove semicolons automatically as user types or pastes
    const cleaned = e.target.value.replace(/;/g, '');
    setEpc(cleaned);
  };

  // ── SINGLE TAG SUBMIT ─────────────────────────────────
  const handleSubmit = async () => {
    if (!epc || !poNumber || !productCode || !cartonCount) {
      setMessage({ type: 'error', text: 'Please fill in all fields' });
      return;
    }

    try {
      const res = await fetch('http://localhost:3000/rfid-tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          epc,
          poNumber,
          productCode,
          cartonCount: parseInt(cartonCount),
        }),
      });

      const data = await res.json();

      if (data.success) {
        setMessage({ type: 'success', text: `✅ ${data.message}` });
        setEpc(''); setPoNumber(''); setProductCode('');
        setCartonCount(''); setLatestEpc('');
      } else {
        setMessage({ type: 'error', text: `❌ ${data.message}` });
      }
    } catch {
      setMessage({ type: 'error', text: '❌ Failed to connect to backend' });
    }
  };

  // ── PARSE EXCEL FILE ───────────────────────────────────
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const workbook = XLSX.read(event.target.result, { type: 'binary' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet);

      // Map Excel columns to our format + clean semicolons from EPC
      const parsed = rows.map((row, i) => ({
        epc: String(row['EPC'] ?? row['epc'] ?? '').replace(/;/g, '').trim(),
        poNumber: String(row['PO Number'] ?? row['poNumber'] ?? '').trim(),
        productCode: String(row['Product Code'] ?? row['productCode'] ?? '').trim(),
        cartonCount: parseInt(row['Carton Count'] ?? row['cartonCount'] ?? 0),
        _row: i + 2,  // for error reporting (row 1 = header)
      })).filter(r => r.epc);  // skip empty rows

      setBulkData(parsed);
      setBulkMessage({ type: 'info', text: `📋 ${parsed.length} tags loaded from Excel. Review and click Upload All.` });
    };
    reader.readAsBinaryString(file);
  };

  // ── BULK UPLOAD ────────────────────────────────────────
  const handleBulkUpload = async () => {
    if (bulkData.length === 0) return;

    setBulkLoading(true);
    let success = 0;
    let failed = 0;
    const errors = [];

    // Send each row one by one to the backend
    for (const row of bulkData) {
      try {
        const res = await fetch('http://localhost:3000/rfid-tags', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(row),
        });
        const data = await res.json();
        if (data.success) {
          success++;
        } else {
          failed++;
          errors.push(`Row ${row._row}: ${data.message}`);
        }
      } catch {
        failed++;
        errors.push(`Row ${row._row}: Network error`);
      }
    }

    setBulkLoading(false);
    setBulkData([]);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (failed === 0) {
      setBulkMessage({ type: 'success', text: `✅ All ${success} tags registered successfully!` });
    } else {
      setBulkMessage({
        type: 'error',
        text: `⚠️ ${success} succeeded, ${failed} failed. ${errors.slice(0, 3).join(' | ')}`,
      });
    }
  };

  // ── DOWNLOAD TEMPLATE ─────────────────────────────────
  const downloadTemplate = () => {
    const template = [
      { 'EPC': 'E2801191A503006CA0F4CB53', 'PO Number': 'PO-001', 'Product Code': 'SOY-001', 'Carton Count': 50 },
      { 'EPC': 'E2801191A503006CA0F4CB54', 'PO Number': 'PO-002', 'Product Code': 'SOY-002', 'Carton Count': 30 },
    ];
    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Tags');
    XLSX.writeFile(wb, 'epc_upload_template.xlsx');
  };

  // ── RENDER ─────────────────────────────────────────────
  return (
    <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
      <h1>Register RFID Tags</h1>

      <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>

        {/* ── LEFT: SINGLE TAG FORM ── */}
        <div style={{ flex: 1, minWidth: 320, maxWidth: 480 }}>
          <h2 style={{ borderBottom: '2px solid #e5e7eb', paddingBottom: 8 }}>
            Single Tag Registration
          </h2>

          {/* Scanner status */}
          <div style={{
            padding: '10px 16px', borderRadius: 8, marginBottom: 20,
            background: scanning ? '#dcfce7' : '#f3f4f6',
            color: scanning ? '#166534' : '#6b7280', fontSize: 14,
          }}>
            {scanning ? '🟢 Scanner active — waiting for tag...' : '⏸ Scanner paused'}
            <button onClick={() => setScanning(!scanning)}
              style={{ marginLeft: 12, fontSize: 12, cursor: 'pointer' }}>
              {scanning ? 'Pause' : 'Resume'}
            </button>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>EPC (auto-detected)</label>
            <input style={inputStyle} value={epc}
              onChange={handleEpcChange}  // ← auto removes semicolons
              placeholder="Place tag on scanner or type manually..." />
            {epc && <small style={{ color: '#6b7280' }}>Length: {epc.length} chars</small>}
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>PO Number</label>
            <input style={inputStyle} value={poNumber}
              onChange={e => setPoNumber(e.target.value)} placeholder="e.g. PO-001" />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>Product Code</label>
            <input style={inputStyle} value={productCode}
              onChange={e => setProductCode(e.target.value)} placeholder="e.g. SOY-001" />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={labelStyle}>Carton Count</label>
            <input style={inputStyle} type="number" value={cartonCount}
              onChange={e => setCartonCount(e.target.value)} placeholder="e.g. 50" />
          </div>

          <button onClick={handleSubmit} style={{ ...btnStyle, width: '100%' }}>
            Register Tag
          </button>

          {message && (
            <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 8,
              background: message.type === 'success' ? '#dcfce7' : '#fee2e2',
              color: message.type === 'success' ? '#166534' : '#991b1b', fontSize: 13 }}>
              {message.text}
            </div>
          )}
        </div>

        {/* ── RIGHT: BULK EXCEL UPLOAD ── */}
        <div style={{ flex: 1, minWidth: 320, maxWidth: 480 }}>
          <h2 style={{ borderBottom: '2px solid #e5e7eb', paddingBottom: 8 }}>
            Bulk Upload via Excel
          </h2>

          {/* Download template button */}
          <button onClick={downloadTemplate}
            style={{ ...btnStyle, background: '#16a34a', marginBottom: 16 }}>
            📥 Download Excel Template
          </button>

          <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 12 }}>
            Fill in the template with your EPCs then upload below.
            Semicolons in EPC codes are removed automatically.
          </p>

          {/* File upload */}
          <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Select Excel File (.xlsx)</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              style={{ width: '100%', padding: '8px 0', fontSize: 13 }}
            />
          </div>

          {/* Preview table */}
          {bulkData.length > 0 && (
            <div style={{ marginBottom: 16, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: '#f3f4f6' }}>
                    <th style={thStyle}>EPC</th>
                    <th style={thStyle}>PO Number</th>
                    <th style={thStyle}>Product Code</th>
                    <th style={thStyle}>Cartons</th>
                  </tr>
                </thead>
                <tbody>
                  {bulkData.map((row, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={tdStyle}><code>{row.epc}</code></td>
                      <td style={tdStyle}>{row.poNumber}</td>
                      <td style={tdStyle}>{row.productCode}</td>
                      <td style={tdStyle}>{row.cartonCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Upload all button */}
          {bulkData.length > 0 && (
            <button
              onClick={handleBulkUpload}
              disabled={bulkLoading}
              style={{ ...btnStyle, width: '100%', background: bulkLoading ? '#9ca3af' : '#2563eb' }}>
              {bulkLoading ? 'Uploading...' : `⬆️ Upload All ${bulkData.length} Tags`}
            </button>
          )}

          {bulkMessage && (
            <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 8,
              background: bulkMessage.type === 'success' ? '#dcfce7' : bulkMessage.type === 'error' ? '#fee2e2' : '#dbeafe',
              color: bulkMessage.type === 'success' ? '#166534' : bulkMessage.type === 'error' ? '#991b1b' : '#1d4ed8',
              fontSize: 13 }}>
              {bulkMessage.text}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

const labelStyle = { display: 'block', marginBottom: 4, fontWeight: 'bold', fontSize: 13 };
const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #d1d5db', fontSize: 14, boxSizing: 'border-box' };
const btnStyle = { background: '#2563eb', color: 'white', border: 'none', padding: '10px 20px', borderRadius: 8, cursor: 'pointer', fontSize: 14 };
const thStyle = { padding: '8px 10px', fontWeight: 'bold', fontSize: 12, textAlign: 'left' };
const tdStyle = { padding: '6px 10px', fontSize: 12 };

export default RegisterTagPage;