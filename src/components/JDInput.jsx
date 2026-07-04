import { useState } from 'react';

const cardStyle = {
  background: 'rgba(15,23,42,0.95)',
  border: '1px solid rgba(59,130,246,0.15)',
  borderRadius: '16px',
  padding: '32px',
  boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
};

const inputStyle = {
  width: '100%', background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(71,85,105,0.5)',
  borderRadius: '10px', padding: '12px 16px', color: 'white', fontSize: '14px',
  outline: 'none', fontFamily: 'Inter, sans-serif', transition: 'all 0.2s',
};

const JDInput = ({ onStart }) => {
  const [jd, setJd] = useState('');
  const [role, setRole] = useState('');
  const [experience, setExperience] = useState('Fresher');
  const [count, setCount] = useState(7);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!jd || !role) return alert('Please provide Job Description and Role');
    setLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/interview/generate-questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jd, role, experience, count })
      });
      const data = await response.json();
      if (!response.ok) {
        alert(`Error: ${data.message || 'Failed to generate questions'}\n\nDetail: ${data.error || ''}`);
        return;
      }
      if (!Array.isArray(data) || data.length === 0) {
        alert('AI returned invalid questions. Please try again.');
        return;
      }
      onStart({ jd, role, experience, count, questions: data });
    } catch (error) {
      alert(`Network error: ${error.message}\n\nMake sure backend is running on port 5000.`);
    } finally {
      setLoading(false);
    }
  };

  const selectStyle = {
    ...inputStyle,
    appearance: 'none', cursor: 'pointer',
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='%2364748b' viewBox='0 0 16 16'%3E%3Cpath d='M7.247 11.14L2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z'/%3E%3C/svg%3E")`,
    backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center',
  };

  return (
    <div style={{
      maxWidth: '680px', margin: '0 auto', padding: '0 16px',
      background: 'radial-gradient(ellipse at center, rgba(59,130,246,0.05) 0%, transparent 70%)'
    }}>
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎯</div>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#fff', marginBottom: '10px' }}>Setup Your Interview</h1>
        <p style={{ color: '#64748b', fontSize: '15px' }}>Paste a Job Description and let AI craft the perfect interview for you</p>
      </div>

      <div style={cardStyle}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#94a3b8', marginBottom: '8px', letterSpacing: '0.3px' }}>
              📋 JOB DESCRIPTION
            </label>
            <textarea
              required value={jd} onChange={e => setJd(e.target.value)}
              placeholder="Paste the full job description here — the more detail, the better the questions..."
              style={{ ...inputStyle, height: '180px', resize: 'vertical', lineHeight: '1.6' }}
              onFocus={e => { e.target.style.borderColor = '#3B82F6'; e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = 'rgba(71,85,105,0.5)'; e.target.style.boxShadow = 'none'; }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#94a3b8', marginBottom: '8px' }}>🎯 TARGET ROLE</label>
              <input
                type="text" required value={role} onChange={e => setRole(e.target.value)}
                placeholder="e.g., SDE, Data Analyst" style={inputStyle}
                onFocus={e => { e.target.style.borderColor = '#3B82F6'; e.target.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.1)'; }}
                onBlur={e => { e.target.style.borderColor = 'rgba(71,85,105,0.5)'; e.target.style.boxShadow = 'none'; }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#94a3b8', marginBottom: '8px' }}>📈 EXPERIENCE LEVEL</label>
              <select value={experience} onChange={e => setExperience(e.target.value)} style={selectStyle}>
                <option>Fresher</option>
                <option>1-2 years</option>
                <option>3+ years</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: '600', color: '#94a3b8', marginBottom: '12px' }}>
              <span>❓ NUMBER OF QUESTIONS</span>
              <span style={{ color: '#3B82F6', fontSize: '18px', fontWeight: '800' }}>{count}</span>
            </label>
            <input
              type="range" min="5" max="15" value={count} onChange={e => setCount(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#3B82F6', cursor: 'pointer', height: '6px' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', fontSize: '11px', marginTop: '4px' }}>
              <span>5</span><span>15</span>
            </div>
          </div>

          <button type="submit" disabled={loading} style={{
            background: 'linear-gradient(135deg,#3B82F6,#1D4ED8)', color: 'white',
            border: 'none', padding: '16px', borderRadius: '12px', fontWeight: '700',
            fontSize: '16px', cursor: loading ? 'not-allowed' : 'pointer',
            boxShadow: '0 0 32px rgba(59,130,246,0.4)', opacity: loading ? 0.7 : 1,
            fontFamily: 'Inter, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px'
          }}>
            {loading ? (
              <><span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⏳</span> AI is generating questions...</>
            ) : (
              <><span>🚀</span> Start Interview</>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default JDInput;
