import { useEffect, useState } from 'react';

const ZONES = [
  { value: 'WRAPPING_STATION', label: 'Wrapping Station' },
  { value: 'INBOUND_DOOR',     label: 'Inbound Door' },
  { value: 'RACKING_AREA',     label: 'Racking Area' },
  { value: 'OUTBOUND_DOOR',    label: 'Outbound Door' },
];

function DevicesPage() {

  const [devices, setDevices]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [message, setMessage]   = useState(null);

  // Add form state
  const [name, setName]         = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [location, setLocation] = useState('');
  const [zone, setZone]         = useState('');

  // Edit modal state
  const [editDevice, setEditDevice]   = useState(null);  // device being edited
  const [editName, setEditName]       = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editZone, setEditZone]       = useState('');

  // ── FETCH ──────────────────────────────────────────────
  const fetchDevices = () => {
    fetch('http://localhost:3000/devices')
      .then(res => res.json())
      .then(data => { setDevices(data); setLoading(false); })
      .catch(() => { setError('Failed to load devices.'); setLoading(false); });
  };

  useEffect(() => { fetchDevices(); }, []);

  // ── ADD DEVICE ─────────────────────────────────────────
  const handleAdd = async () => {
    if (!name || !ipAddress) {
      setMessage({ type: 'error', text: 'Name and IP are required' });
      return;
    }
    const res = await fetch('http://localhost:3000/devices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, ipAddress, location, zone }),
    });
    const data = await res.json();
    if (res.ok) {
      setMessage({ type: 'success', text: `✅ Device "${name}" registered!` });
      setName(''); setIpAddress(''); setLocation(''); setZone('');
      fetchDevices();
    } else {
      setMessage({ type: 'error', text: `❌ ${data.message}` });
    }
  };

  // ── OPEN EDIT MODAL ────────────────────────────────────
  const openEdit = (device) => {
    setEditDevice(device);
    setEditName(device.name);
    setEditLocation(device.location ?? '');
    setEditZone(device.zone ?? '');
  };

  // ── SAVE EDIT ──────────────────────────────────────────
  const handleSaveEdit = async () => {
    const res = await fetch(`http://localhost:3000/devices/${editDevice.ipAddress}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: editName,
        location: editLocation,
        zone: editZone,
      }),
    });

    if (res.ok) {
      setMessage({ type: 'success', text: `✅ Device updated!` });
      setEditDevice(null);
      fetchDevices();
    } else {
      setMessage({ type: 'error', text: '❌ Update failed' });
    }
  };

  // ── DELETE ─────────────────────────────────────────────
  const handleDelete = async (ip) => {
    if (!window.confirm(`Remove device ${ip}?`)) return;
    await fetch(`http://localhost:3000/devices/${ip}`, { method: 'DELETE' });
    fetchDevices();
  };

  if (loading) return <p style={{ padding: 20 }}>Loading...</p>;
  if (error)   return <p style={{ padding: 20, color: 'red' }}>{error}</p>;

  return (
    <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
      <h1>RFID Devices</h1>

      {/* ── ADD FORM ── */}
      <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: 20, marginBottom: 32, maxWidth: 500 }}>
        <h2 style={{ marginTop: 0 }}>Register New Device</h2>

        <div style={{ marginBottom: 12 }}>
          <label style={labelStyle}>Device Name *</label>
          <input style={inputStyle} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Inbound Door Reader" />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={labelStyle}>IP Address *</label>
          <input style={inputStyle} value={ipAddress} onChange={e => setIpAddress(e.target.value)} placeholder="e.g. 192.168.100.187" />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={labelStyle}>Location</label>
          <input style={inputStyle} value={location} onChange={e => setLocation(e.target.value)} placeholder="e.g. Inbound Door" />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Zone</label>
          <select style={inputStyle} value={zone} onChange={e => setZone(e.target.value)}>
            <option value="">Select zone...</option>
            {ZONES.map(z => <option key={z.value} value={z.value}>{z.label}</option>)}
          </select>
        </div>

        <button onClick={handleAdd} style={btnStyle}>Register Device</button>

        {message && (
          <div style={{ marginTop: 12, padding: '8px 12px', borderRadius: 6, background: message.type === 'success' ? '#dcfce7' : '#fee2e2', color: message.type === 'success' ? '#166534' : '#991b1b', fontSize: 13 }}>
            {message.text}
          </div>
        )}
      </div>

      {/* ── DEVICES TABLE ── */}
      <h2>Registered Devices ({devices.length})</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#f3f4f6', textAlign: 'left' }}>
            <th style={thStyle}>Name</th>
            <th style={thStyle}>IP Address</th>
            <th style={thStyle}>Location</th>
            <th style={thStyle}>Zone</th>
            <th style={thStyle}>Status</th>
            <th style={thStyle}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {devices.map(device => (
            <tr key={device.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
              <td style={tdStyle}>{device.name}</td>
              <td style={tdStyle}><code>{device.ipAddress}</code></td>
              <td style={tdStyle}>{device.location ?? '-'}</td>
              <td style={tdStyle}>
                {device.zone
                  ? <span style={{ background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: 10, fontSize: 12 }}>{device.zone}</span>
                  : '-'}
              </td>
              <td style={tdStyle}>
                <span style={{ background: device.enabled ? '#22c55e' : '#ef4444', color: 'white', padding: '2px 10px', borderRadius: 12, fontSize: 12, fontWeight: 'bold' }}>
                  {device.enabled ? 'ACTIVE' : 'DISABLED'}
                </span>
              </td>
              <td style={tdStyle}>
                <button onClick={() => openEdit(device)} style={{ ...btnStyle, background: '#f59e0b', padding: '4px 10px', fontSize: 12, marginRight: 6 }}>
                  Edit
                </button>
                <button onClick={() => handleDelete(device.ipAddress)} style={{ ...btnStyle, background: '#ef4444', padding: '4px 10px', fontSize: 12 }}>
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* ── EDIT MODAL ── */}
      {editDevice && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999 }}>
          <div style={{ background: 'white', borderRadius: 12, padding: 28, width: 420 }}>
            <h2 style={{ marginTop: 0 }}>Edit Device</h2>
            <p style={{ color: '#6b7280', fontSize: 13 }}>IP: <code>{editDevice.ipAddress}</code></p>

            <div style={{ marginBottom: 12 }}>
              <label style={labelStyle}>Device Name</label>
              <input style={inputStyle} value={editName} onChange={e => setEditName(e.target.value)} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={labelStyle}>Location</label>
              <input style={inputStyle} value={editLocation} onChange={e => setEditLocation(e.target.value)} />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>Zone</label>
              <select style={inputStyle} value={editZone} onChange={e => setEditZone(e.target.value)}>
                <option value="">Select zone...</option>
                {ZONES.map(z => <option key={z.value} value={z.value}>{z.label}</option>)}
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={handleSaveEdit} style={{ ...btnStyle, flex: 1 }}>Save Changes</button>
              <button onClick={() => setEditDevice(null)} style={{ ...btnStyle, background: '#6b7280', flex: 1 }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

const labelStyle = { display: 'block', marginBottom: 4, fontWeight: 'bold', fontSize: 13 };
const inputStyle = { width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 13, boxSizing: 'border-box' };
const btnStyle = { background: '#2563eb', color: 'white', border: 'none', padding: '10px 20px', borderRadius: 6, cursor: 'pointer', fontSize: 14 };
const thStyle = { padding: '10px 16px', fontWeight: 'bold', fontSize: 13 };
const tdStyle = { padding: '10px 16px', fontSize: 13 };

export default DevicesPage;