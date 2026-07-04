import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { setLoading(false); return; }
    setIsLoggedIn(true);
    fetch(`${import.meta.env.VITE_API_BASE_URL}/api/interview/sessions`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setSessions(data); })
      .catch(e => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const chartData = sessions.slice().reverse().map(s => ({
    date: new Date(s.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
    score: s.overallScore
  }));

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: '16px' }}>
      <div style={{ width: '40px', height: '40px', border: '3px solid rgba(59,130,246,0.2)', borderTop: '3px solid #3B82F6', borderRadius: '50%' }}></div>
      <p style={{ color: '#64748b' }}>Loading your dashboard...</p>
    </div>
  );

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 16px' }}>
      {/* Hero */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: '20px', padding: '32px', marginBottom: '24px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '6px' }}>Your Dashboard</h1>
          <p style={{ color: '#64748b', fontSize: '14px' }}>{sessions.length > 0 ? `${sessions.length} interview session${sessions.length > 1 ? 's' : ''} completed` : 'Start your first AI-powered interview!'}</p>
        </div>
        <Link to="/interview" style={{ background: 'linear-gradient(135deg,#3B82F6,#1D4ED8)', color: 'white', padding: '12px 28px', borderRadius: '12px', textDecoration: 'none', fontWeight: '700', fontSize: '14px', boxShadow: '0 0 24px rgba(59,130,246,0.35)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          🚀 New Interview
        </Link>
      </div>

      {!isLoggedIn ? (
        <div style={{ background: 'rgba(15,23,42,0.95)', border: '1px dashed rgba(71,85,105,0.5)', borderRadius: '20px', padding: '60px', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔒</div>
          <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '10px', color: '#94a3b8' }}>Login to save your progress</h3>
          <p style={{ color: '#475569', marginBottom: '24px' }}>Your interview will still work, but sessions won't be saved without an account.</p>
          <Link to="/login" style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)', color: '#60a5fa', padding: '10px 28px', borderRadius: '10px', textDecoration: 'none', fontWeight: '600', fontSize: '14px' }}>
            Login / Register
          </Link>
        </div>
      ) : sessions.length === 0 ? (
        <div style={{ background: 'rgba(15,23,42,0.95)', border: '1px dashed rgba(71,85,105,0.5)', borderRadius: '20px', padding: '80px', textAlign: 'center' }}>
          <div style={{ fontSize: '56px', marginBottom: '20px' }}>🎯</div>
          <h3 style={{ fontSize: '22px', fontWeight: '700', marginBottom: '10px', color: '#94a3b8' }}>No sessions yet</h3>
          <p style={{ color: '#475569', marginBottom: '28px', maxWidth: '400px', margin: '0 auto 28px', lineHeight: '1.6' }}>Complete your first AI interview to see your scores, trends and personalized tips here.</p>
          <Link to="/interview" style={{ background: 'linear-gradient(135deg,#3B82F6,#1D4ED8)', color: 'white', padding: '12px 32px', borderRadius: '12px', textDecoration: 'none', fontWeight: '700', boxShadow: '0 0 24px rgba(59,130,246,0.3)' }}>
            Start Now →
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '24px' }}>
          {/* Chart */}
          <div style={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: '20px', padding: '32px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
            <h3 style={{ fontWeight: '700', marginBottom: '24px', fontSize: '16px' }}>📈 Score History</h3>
            <div style={{ height: '220px' }}>
              <ResponsiveContainer>
                <LineChart data={chartData}>
                  <XAxis dataKey="date" stroke="#334155" tick={{ fill: '#64748b', fontSize: 12 }} />
                  <YAxis domain={[0, 100]} stroke="#334155" tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '10px', color: '#fff', fontSize: '13px' }} />
                  <Line type="monotone" dataKey="score" stroke="#3B82F6" strokeWidth={3} dot={{ r: 5, fill: '#3B82F6', strokeWidth: 0 }} activeDot={{ r: 7 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sessions List */}
          <div style={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: '20px', padding: '24px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)', display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontWeight: '700', marginBottom: '16px', fontSize: '16px' }}>🗂️ Past Sessions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto' }}>
              {sessions.map(s => {
                const sc = s.overallScore || 0;
                const c = sc >= 70 ? '#34d399' : sc >= 40 ? '#fbbf24' : '#f87171';
                return (
                  <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(30,41,59,0.6)', border: '1px solid rgba(71,85,105,0.3)', borderRadius: '12px', padding: '14px 16px' }}>
                    <div>
                      <p style={{ fontWeight: '600', color: '#e2e8f0', fontSize: '14px', marginBottom: '2px' }}>{s.role}</p>
                      <p style={{ color: '#475569', fontSize: '12px' }}>{new Date(s.date).toLocaleDateString()}</p>
                    </div>
                    <div style={{ width: '44px', height: '44px', borderRadius: '50%', border: `2px solid ${c}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', color: c, fontSize: '14px' }}>
                      {sc}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
