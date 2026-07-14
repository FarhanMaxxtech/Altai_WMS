import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard from './Pages/dashboard';
import DevicesPage from './Pages/DevicesPage';
import RegisterTagPage from './Pages/register-tag';

function App() {
  return (
    <BrowserRouter>
      <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'sans-serif' }}>

        {/* ── SIDEBAR ── */}
        <aside style={{
          width: 220,
          background: '#1e293b',
          color: 'white',
          padding: '24px 0',
          flexShrink: 0,
        }}>
          {/* Brand */}
          <div style={{ padding: '0 20px 24px', borderBottom: '1px solid #334155' }}>
            <h2 style={{ margin: 0, fontSize: 18, color: 'white' }}>ALTAI WMS</h2>
            <small style={{ color: '#94a3b8' }}>Sri Ternak Sdn Bhd</small>
          </div>

          {/* Nav Links */}
          <nav style={{ padding: '16px 0' }}>
            {[
              { to: '/',         label: '📊 Dashboard' },
              { to: '/devices',  label: '📡 Devices' },
              { to: '/register', label: '🏷️ Register Tag' },
            ].map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                style={({ isActive }) => ({
                  display: 'block',
                  padding: '10px 20px',
                  color: isActive ? 'white' : '#94a3b8',
                  background: isActive ? '#3b82f6' : 'transparent',
                  textDecoration: 'none',
                  fontSize: 14,
                  borderRadius: '0 8px 8px 0',
                  marginRight: 12,
                })}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main style={{ flex: 1, overflowY: 'auto' }}>
          <Routes>
            <Route path="/"         element={<Dashboard />} />
            <Route path="/devices"  element={<DevicesPage />} />
            <Route path="/register" element={<RegisterTagPage />} />
          </Routes>
        </main>

      </div>
    </BrowserRouter>
  );
}

export default App;