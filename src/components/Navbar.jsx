import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Navbar = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userName, setUserName] = useState('');
  const navigate = useNavigate();

  const checkAuth = () => {
    const token = localStorage.getItem('token');
    const name = localStorage.getItem('userName');
    if (token) { setIsAuthenticated(true); setUserName(name || 'User'); }
    else { setIsAuthenticated(false); setUserName(''); }
  };

  useEffect(() => {
    checkAuth();
    window.addEventListener('authChange', checkAuth);
    return () => window.removeEventListener('authChange', checkAuth);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userName');
    setIsAuthenticated(false);
    navigate('/');
  };

  return (
    <nav style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '16px 32px', borderBottom: '1px solid rgba(59,130,246,0.15)',
      background: 'rgba(15,23,42,0.95)', backdropFilter: 'blur(12px)',
      position: 'sticky', top: 0, zIndex: 100
    }}>
      <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{
          width: '32px', height: '32px', background: 'linear-gradient(135deg,#3B82F6,#1D4ED8)',
          borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '16px', boxShadow: '0 0 16px rgba(59,130,246,0.4)'
        }}>🎯</div>
        <span style={{ fontSize: '20px', fontWeight: '700', color: 'white' }}>
          Interview<span style={{ color: '#3B82F6' }}>Arena</span> <span style={{ color: '#64748b', fontSize: '14px' }}>AI</span>
        </span>
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        {isAuthenticated ? (
          <>
            <Link to="/dashboard" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '14px', fontWeight: '500' }}
              onMouseEnter={e => e.target.style.color = '#fff'}
              onMouseLeave={e => e.target.style.color = '#94a3b8'}>Dashboard</Link>
            <Link to="/interview" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '14px', fontWeight: '500' }}
              onMouseEnter={e => e.target.style.color = '#fff'}
              onMouseLeave={e => e.target.style.color = '#94a3b8'}>New Interview</Link>
            <span style={{ color: '#475569', fontSize: '13px' }}>Hi, {userName} 👋</span>
            <button onClick={handleLogout} style={{
              background: 'transparent', border: '1px solid rgba(71,85,105,0.6)',
              color: '#94a3b8', padding: '6px 16px', borderRadius: '8px',
              cursor: 'pointer', fontSize: '13px', transition: 'all 0.2s'
            }}>Logout</button>
          </>
        ) : (
          <Link to="/login" style={{
            background: 'linear-gradient(135deg,#3B82F6,#1D4ED8)', color: 'white',
            padding: '8px 24px', borderRadius: '10px', textDecoration: 'none',
            fontSize: '14px', fontWeight: '600', boxShadow: '0 0 16px rgba(59,130,246,0.35)',
            transition: 'all 0.2s'
          }}>Login / Register</Link>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
