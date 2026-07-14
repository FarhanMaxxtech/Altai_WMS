import { useEffect, useState } from 'react';

const STATE_LABELS = {
  new: 'New',
  active: 'Active',
  in_storage: 'In storage',
  dispatched: 'Dispatched',
  partially_picked: 'Part. picked',
};

const stateChipStyle = {
  new:              { background: '#f3f4f6', color: '#374151', border: '0.5px solid #d1d5db' },
  active:           { background: '#eff6ff', color: '#1d4ed8', border: '0.5px solid #bfdbfe' },
  in_storage:       { background: '#f0fdf4', color: '#166534', border: '0.5px solid #bbf7d0' },
  dispatched:       { background: '#fffbeb', color: '#92400e', border: '0.5px solid #fcd34d' },
  partially_picked: { background: '#f5f3ff', color: '#5b21b6', border: '0.5px solid #ddd6fe' },
};

function StateChip({ state }) {
  const style = stateChipStyle[state] ?? stateChipStyle.new;
  const label = STATE_LABELS[state] ?? state.replace(/_/g, ' ');
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 5,
      padding: '3px 9px',
      borderRadius: 99,
      fontSize: 11,
      fontWeight: 500,
      fontFamily: "'IBM Plex Mono', monospace",
      letterSpacing: '0.04em',
      ...style,
    }}>
      <span style={{
        width: 5,
        height: 5,
        borderRadius: '50%',
        background: 'currentColor',
        opacity: 0.7,
        flexShrink: 0,
      }} />
      {label}
    </span>
  );
}

function MetricCard({ icon, value, label, color }) {
  return (
    <div style={{
      background: '#f9fafb',
      borderRadius: 8,
      padding: '1rem 1.25rem',
    }}>
      <div style={{ fontSize: 18, marginBottom: 10, color: '#9ca3af' }}>{icon}</div>
      <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1, marginBottom: 4, color }}>
        {value}
      </div>
      <div style={{ fontSize: 12, color: '#9ca3af', letterSpacing: '0.02em' }}>{label}</div>
    </div>
  );
}

function fmtDate(ts) {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default function Dashboard() {
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  const fetchItems = () =>
    fetch('http://localhost:3000/tracked-items')
      .then(r => r.json())
      .then(data => { setItems(data); setOffline(false); setLoading(false); })
      .catch(() => { setOffline(true); setLoading(false); });

  useEffect(() => { fetchItems(); }, []);
  useEffect(() => {
    const id = setInterval(fetchItems, 5000);
    return () => clearInterval(id);
  }, []);

  const inStorage   = items.filter(i => i.state === 'in_storage').length;
  const dispatched  = items.filter(i => i.state === 'dispatched').length;

  return (
    <div style={{ fontFamily: "'Syne', sans-serif", paddingBottom: '2rem' }}>

      {/* Google Fonts */}
      <link
        href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Syne:wght@400;500;700&display=swap"
        rel="stylesheet"
      />

      {/* Top Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        padding: '1.5rem 1.5rem 1.25rem',
        borderBottom: '0.5px solid #e5e7eb',
        marginBottom: '1.5rem',
      }}>
        <div>
          <div style={{
            fontSize: 11,
            fontFamily: "'IBM Plex Mono', monospace",
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: '#9ca3af',
            marginBottom: 4,
          }}>
            warehouse ops
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
            Maxxtech System
          </div>
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 12,
          fontFamily: "'IBM Plex Mono', monospace",
          color: '#9ca3af',
          padding: '6px 12px',
          border: '0.5px solid #e5e7eb',
          borderRadius: 99,
        }}>
          <span style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: offline ? '#ef4444' : '#22c55e',
            animation: 'pulse 2s infinite',
          }} />
          {offline ? 'offline' : 'live · 5s refresh'}
        </div>
      </div>

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, padding: '0 1.5rem', marginBottom: '1.5rem' }}>
        <MetricCard icon="⬛" value={loading ? '—' : items.length} label="Total pallets"  color="#3b82f6" />
        <MetricCard icon="🏭" value={loading ? '—' : inStorage}    label="In storage"    color="#22c55e" />
        <MetricCard icon="🚚" value={loading ? '—' : dispatched}   label="Dispatched"    color="#f59e0b" />
      </div>

      {/* Section Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 1.5rem', marginBottom: 10 }}>
        <span style={{
          fontSize: 11,
          fontFamily: "'IBM Plex Mono', monospace",
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: '#6b7280',
        }}>
          Tracked Pallets
        </span>
        <span style={{
          fontSize: 12,
          fontFamily: "'IBM Plex Mono', monospace",
          color: '#9ca3af',
          background: '#f3f4f6',
          padding: '2px 10px',
          borderRadius: 99,
          border: '0.5px solid #e5e7eb',
        }}>
          {loading ? 'loading' : `${items.length} pallets`}
        </span>
      </div>

      {/* Table */}
      <div style={{ padding: '0 1.5rem', overflowX: 'auto' }}>
        {offline ? (
          <p style={{ textAlign: 'center', padding: '2rem', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: '#9ca3af' }}>
            backend offline — start server at :3000
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, tableLayout: 'fixed' }}>
            <thead>
              <tr style={{ borderBottom: '0.5px solid #e5e7eb' }}>
                {['Business ID', 'PO Number', 'Product Code', 'Cartons', 'Status', 'Last Updated'].map(h => (
                  <th key={h} style={{
                    padding: '8px 10px',
                    fontWeight: 500,
                    fontSize: 11,
                    fontFamily: "'IBM Plex Mono', monospace",
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: '#9ca3af',
                    textAlign: h === 'Cartons' ? 'right' : 'left',
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && !loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: '#9ca3af' }}>
                    no pallets found
                  </td>
                </tr>
              ) : (
                items.map(item => (
                  <tr key={item.id} style={{ borderBottom: '0.5px solid #e5e7eb' }}>
                    <td style={monoTd}>{item.businessId ?? '—'}</td>
                    <td style={monoTd}>{item.attributes?.poNumber ?? '—'}</td>
                    <td style={monoTd}>{item.attributes?.productCode ?? '—'}</td>
                    <td style={{ ...monoTd, textAlign: 'right' }}>{item.attributes?.cartonCount ?? '—'}</td>
                    <td style={{ padding: '11px 10px', verticalAlign: 'middle' }}>
                      <StateChip state={item.state} />
                    </td>
                    <td style={{ ...monoTd, fontSize: 12 }}>{fmtDate(item.updatedAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.35; }
        }
      `}</style>
    </div>
  );
}

const monoTd = {
  padding: '11px 10px',
  fontFamily: "'IBM Plex Mono', monospace",
  fontSize: 12,
  color: '#6b7280',
  verticalAlign: 'middle',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
};