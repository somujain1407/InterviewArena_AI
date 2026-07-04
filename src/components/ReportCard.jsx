import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { generatePDFReport } from '../utils/generateReport';

const ReportCard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { sessionData, answers } = location.state || {};

  const [tips, setTips] = useState([]);
  const [loadingTips, setLoadingTips] = useState(true);
  const [expandedQ, setExpandedQ] = useState(null);
  const [overallScore, setOverallScore] = useState(0);
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    if (!sessionData || !answers) { navigate('/'); return; }

    const avgAnswerScore = answers.reduce((s, a) => s + (a.evaluation?.score || 0), 0) / answers.length;
    const avgConfidence = answers.reduce((s, a) => s + (a.avgConfidence || 0), 0) / answers.length;
    const totalFillers = answers.reduce((s, a) => s + (a.fillers || 0), 0);
    const fillerPenalty = Math.max(0, 100 - Math.min(100, totalFillers * 3));
    const final = Math.round((avgAnswerScore * 0.5) + (avgConfidence * 0.3) + (fillerPenalty * 0.2));
    setOverallScore(final);
    setChartData([
      { name: 'Answer Quality', score: Math.round(avgAnswerScore) },
      { name: 'Confidence', score: Math.round(avgConfidence) },
      { name: 'Communication', score: Math.round(fillerPenalty) },
    ]);

    const run = async () => {
      try {
        const payload = {
          role: sessionData.role, jd_snippet: sessionData.jd?.substring(0, 200),
          overallScore: final, questionCount: sessionData.questions.length,
          totalFillerWords: totalFillers, avgConfidenceScore: Math.round(avgConfidence),
          questions: answers.map(a => ({
            question: a.question.question, type: a.question.type,
            userAnswer: a.userAnswer, score: a.evaluation?.score || 0,
            verdict: a.evaluation?.verdict || 'Skipped',
            feedback: a.evaluation?.feedback || ''
          }))
        };
        const tipsRes = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/interview/get-tips`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionSummary: payload })
        });
        setTips(await tipsRes.json());
        const token = localStorage.getItem('token');
        if (token) {
          await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/interview/save-session`, {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(payload)
          });
        }
      } catch (e) { console.error(e); } finally { setLoadingTips(false); }
    };
    run();
  }, [sessionData, answers, navigate]);

  if (!sessionData) return null;

  const scoreColor = overallScore >= 70 ? '#34d399' : overallScore >= 40 ? '#fbbf24' : '#f87171';

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 16px 80px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: '20px', padding: '32px', marginBottom: '24px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '6px' }}>Interview Report</h1>
          <p style={{ color: '#64748b', fontSize: '14px' }}>Role: <span style={{ color: '#94a3b8', fontWeight: '600' }}>{sessionData.role}</span> &nbsp;•&nbsp; {new Date().toLocaleDateString()}</p>
        </div>
        <button onClick={() => generatePDFReport(sessionData, answers, overallScore)} style={{ background: 'linear-gradient(135deg,#3B82F6,#1D4ED8)', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '12px', cursor: 'pointer', fontWeight: '700', fontSize: '14px', fontFamily: 'Inter, sans-serif', boxShadow: '0 0 24px rgba(59,130,246,0.35)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          ⬇️ Download PDF
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Score Circle */}
        <div style={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: '20px', padding: '32px', textAlign: 'center', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
          <p style={{ color: '#64748b', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Overall Score</p>
          <div style={{ width: '120px', height: '120px', borderRadius: '50%', border: `6px solid ${scoreColor}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', margin: '0 auto', boxShadow: `0 0 24px ${scoreColor}40` }}>
            <span style={{ fontSize: '36px', fontWeight: '800', color: scoreColor, lineHeight: 1 }}>{overallScore}</span>
            <span style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>/100</span>
          </div>
        </div>

        {/* Bar Chart */}
        <div style={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: '20px', padding: '32px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
          <p style={{ color: '#94a3b8', fontWeight: '700', marginBottom: '20px' }}>Score Breakdown</p>
          <div style={{ height: '140px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical">
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} width={120} />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff', fontSize: '13px' }} cursor={{ fill: 'rgba(59,130,246,0.05)' }} />
                <Bar dataKey="score" fill="#3B82F6" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AI Tips */}
      <div style={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(59,130,246,0.25)', borderRadius: '20px', padding: '32px', marginBottom: '24px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
        <h3 style={{ color: '#3B82F6', fontWeight: '700', fontSize: '18px', marginBottom: '20px' }}>🤖 AI Improvement Tips</h3>
        {loadingTips ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#64748b' }}>
            <span style={{ display: 'inline-block' }}>⏳</span>
            <span>Analyzing your session for personalized tips...</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {tips.map((tip, i) => (
              <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '14px', background: 'rgba(59,130,246,0.05)', borderRadius: '10px', border: '1px solid rgba(59,130,246,0.1)' }}>
                <span style={{ color: '#3B82F6', fontWeight: '800', fontSize: '16px', minWidth: '24px' }}>{i + 1}.</span>
                <span style={{ color: '#94a3b8', lineHeight: '1.6', fontSize: '14px' }}>{tip}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Q&A Accordion */}
      <div style={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(59,130,246,0.15)', borderRadius: '20px', padding: '32px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
        <h3 style={{ fontWeight: '700', fontSize: '18px', marginBottom: '20px' }}>📋 Question Summary</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {answers.map((ans, i) => {
            const sc = ans.evaluation?.score || 0;
            const sc_color = sc > 70 ? '#34d399' : sc > 40 ? '#fbbf24' : '#f87171';
            const sc_bg = sc > 70 ? 'rgba(16,185,129,0.12)' : sc > 40 ? 'rgba(245,158,11,0.12)' : 'rgba(239,68,68,0.12)';
            return (
              <div key={i} style={{ border: '1px solid rgba(71,85,105,0.3)', borderRadius: '12px', overflow: 'hidden' }}>
                <button onClick={() => setExpandedQ(expandedQ === i ? null : i)} style={{ width: '100%', background: expandedQ === i ? 'rgba(59,130,246,0.08)' : 'rgba(30,41,59,0.5)', border: 'none', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', textAlign: 'left', color: '#fff', fontFamily: 'Inter, sans-serif' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                    <span style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'rgba(59,130,246,0.15)', color: '#60a5fa', fontSize: '12px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</span>
                    <span style={{ fontSize: '14px', fontWeight: '500', color: '#cbd5e1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ans.question.question}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0, marginLeft: '12px' }}>
                    <span style={{ background: sc_bg, color: sc_color, padding: '3px 12px', borderRadius: '100px', fontSize: '12px', fontWeight: '700' }}>{sc}/100</span>
                    <span style={{ color: '#64748b' }}>{expandedQ === i ? '▲' : '▼'}</span>
                  </div>
                </button>
                {expandedQ === i && (
                  <div style={{ padding: '20px', background: 'rgba(15,23,42,0.8)', borderTop: '1px solid rgba(71,85,105,0.2)' }}>
                    <div style={{ marginBottom: '14px' }}>
                      <p style={{ fontSize: '11px', color: '#475569', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>Your Answer</p>
                      <p style={{ color: '#94a3b8', lineHeight: '1.6', fontSize: '14px' }}>{ans.userAnswer || '(Skipped)'}</p>
                    </div>
                    {ans.evaluation?.feedback && (
                      <div style={{ background: 'rgba(59,130,246,0.07)', borderLeft: '3px solid #3B82F6', padding: '12px 16px', borderRadius: '0 8px 8px 0' }}>
                        <p style={{ color: '#60a5fa', fontSize: '13px', lineHeight: '1.6' }}>{ans.evaluation.feedback}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ReportCard;
