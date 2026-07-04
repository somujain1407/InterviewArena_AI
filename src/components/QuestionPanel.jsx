import { useState, useEffect } from 'react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

const typeColors = {
  technical: { bg: 'rgba(59,130,246,0.15)', color: '#60a5fa' },
  behavioral: { bg: 'rgba(139,92,246,0.15)', color: '#a78bfa' },
  situational: { bg: 'rgba(245,158,11,0.15)', color: '#fbbf24' },
  hr: { bg: 'rgba(16,185,129,0.15)', color: '#34d399' },
};

const cardStyle = {
  maxWidth: '800px', margin: '0 auto',
  background: 'rgba(15,23,42,0.95)',
  border: '1px solid rgba(59,130,246,0.15)',
  borderRadius: '20px', padding: '40px',
  boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
};

const QuestionPanel = ({ questionData, currentQNum, totalQ, onNext, onSkip }) => {
  const [phase, setPhase] = useState('READY');
  const [timer, setTimer] = useState(3);
  const [interviewTimer, setInterviewTimer] = useState(120);
  const [isTypingMode, setIsTypingMode] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [evaluating, setEvaluating] = useState(false);
  const { transcript, isListening, startListening, stopListening, fillerCount, setTranscript } = useSpeechRecognition();

  useEffect(() => {
    setPhase('READY'); setTimer(3); setInterviewTimer(120);
    setEvaluation(null); setTranscript('');
  }, [questionData, currentQNum, setTranscript]);

  useEffect(() => {
    let interval = null;
    if (phase === 'READY' && timer > 0) interval = setInterval(() => setTimer(t => t - 1), 1000);
    else if (phase === 'READY' && timer === 0) { setPhase('RECORDING'); if (!isTypingMode) startListening(); }
    return () => clearInterval(interval);
  }, [phase, timer, isTypingMode, startListening]);

  useEffect(() => {
    let interval = null;
    if (phase === 'RECORDING' && interviewTimer > 0) interval = setInterval(() => setInterviewTimer(t => t - 1), 1000);
    else if (phase === 'RECORDING' && interviewTimer === 0) handleStopRecording();
    return () => clearInterval(interval);
  }, [phase, interviewTimer]);

  const handleStopRecording = () => { if (!isTypingMode) stopListening(); setPhase('REVIEWING'); };

  const getEvaluation = async () => {
    setEvaluating(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/interview/evaluate-answer`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: questionData.question, idealPoints: questionData.ideal_answer_points, userAnswer: transcript })
      });
      setEvaluation(await response.json());
    } catch (e) { console.error(e); } finally { setEvaluating(false); }
  };

  const handleNext = () => onNext({ question: questionData, userAnswer: transcript, evaluation, fillers: fillerCount.total });
  const badge = typeColors[questionData.type] || typeColors.technical;
  const mins = Math.floor(interviewTimer / 60);
  const secs = (interviewTimer % 60).toString().padStart(2, '0');

  return (
    <div style={cardStyle}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', paddingBottom: '20px', borderBottom: '1px solid rgba(71,85,105,0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ color: '#3B82F6', fontWeight: '700', fontSize: '15px' }}>Question {currentQNum} of {totalQ}</span>
          <span style={{ background: badge.bg, color: badge.color, padding: '3px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
            {questionData.type}
          </span>
          <span style={{ background: 'rgba(71,85,105,0.2)', color: '#94a3b8', padding: '3px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: '600' }}>
            {questionData.difficulty}
          </span>
        </div>
        {phase === 'RECORDING' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {fillerCount.total > 0 && (
              <span style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171', padding: '4px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: '600' }}>
                ⚠️ {fillerCount.total} filler{fillerCount.total > 1 ? 's' : ''}
              </span>
            )}
            <span style={{ fontFamily: 'monospace', fontSize: '22px', fontWeight: '700', color: interviewTimer < 30 ? '#ef4444' : '#fff' }}>
              {mins}:{secs}
            </span>
          </div>
        )}
      </div>

      {/* Question */}
      <h3 style={{ fontSize: '20px', fontWeight: '600', lineHeight: '1.6', color: '#f1f5f9', marginBottom: '32px' }}>
        {questionData.question}
      </h3>

      {/* Progress bar */}
      <div style={{ height: '3px', background: 'rgba(71,85,105,0.3)', borderRadius: '3px', marginBottom: '28px' }}>
        <div style={{ height: '100%', width: `${(currentQNum / totalQ) * 100}%`, background: 'linear-gradient(90deg,#3B82F6,#a78bfa)', borderRadius: '3px', transition: 'width 0.3s' }} />
      </div>

      {/* READY phase */}
      {phase === 'READY' && (
        <div style={{ textAlign: 'center', padding: '48px 0' }}>
          <div style={{ fontSize: '72px', fontWeight: '800', color: '#3B82F6', marginBottom: '12px', lineHeight: 1 }}>
            {timer}
          </div>
          <p style={{ color: '#64748b', fontSize: '15px' }}>Get ready to answer...</p>
          <p style={{ color: '#475569', fontSize: '13px', marginTop: '8px' }}>Recording starts automatically</p>
        </div>
      )}

      {/* RECORDING phase */}
      {phase === 'RECORDING' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {!isTypingMode && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#ef4444', fontSize: '13px', fontWeight: '600' }}>
                  <span style={{ width: '8px', height: '8px', background: '#ef4444', borderRadius: '50%', display: 'inline-block', animation: 'pulse 1.5s ease-in-out infinite' }}></span>
                  RECORDING
                </span>
              )}
            </div>
            <button onClick={() => { if (!isTypingMode) stopListening(); setIsTypingMode(!isTypingMode); }}
              style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline' }}>
              {isTypingMode ? '🎙️ Switch to Voice' : '⌨️ Type instead'}
            </button>
          </div>

          {isTypingMode ? (
            <textarea value={transcript} onChange={e => setTranscript(e.target.value)}
              placeholder="Type your answer here..."
              style={{ width: '100%', height: '180px', background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: '12px', padding: '16px', color: 'white', fontSize: '15px', lineHeight: '1.6', outline: 'none', fontFamily: 'Inter, sans-serif', resize: 'vertical' }}
            />
          ) : (
            <div style={{ minHeight: '180px', background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: '12px', padding: '16px', fontSize: '15px', lineHeight: '1.7', color: transcript ? '#f1f5f9' : '#475569' }}>
              {transcript || 'Listening to your answer... speak clearly.'}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
            <button onClick={onSkip} style={{ background: 'rgba(71,85,105,0.2)', border: '1px solid rgba(71,85,105,0.4)', color: '#94a3b8', padding: '10px 24px', borderRadius: '10px', cursor: 'pointer', fontSize: '14px', fontFamily: 'Inter, sans-serif' }}>
              Skip
            </button>
            <button onClick={handleStopRecording} style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)', color: 'white', border: 'none', padding: '12px 32px', borderRadius: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '15px', fontFamily: 'Inter, sans-serif', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: '10px', height: '10px', background: 'white', borderRadius: '50%', display: 'inline-block' }}></span>
              Finish Answer
            </button>
          </div>
        </div>
      )}

      {/* REVIEWING phase */}
      {phase === 'REVIEWING' && (
        <div>
          <div style={{ background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(71,85,105,0.3)', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Your Answer</p>
            <p style={{ color: '#cbd5e1', lineHeight: '1.7' }}>{transcript || '(No answer provided)'}</p>
          </div>

          {!evaluation && (
            <button onClick={getEvaluation} disabled={evaluating} style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)', color: '#60a5fa', padding: '12px 28px', borderRadius: '10px', cursor: 'pointer', fontWeight: '600', fontSize: '14px', fontFamily: 'Inter, sans-serif', marginBottom: '20px' }}>
              {evaluating ? '⏳ AI is evaluating...' : '🔍 See Feedback'}
            </button>
          )}

          {evaluation && (
            <div style={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '14px', padding: '24px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <span style={{ color: '#3B82F6', fontWeight: '700', fontSize: '16px' }}>AI Feedback</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '24px', fontWeight: '800', color: evaluation.score > 70 ? '#34d399' : evaluation.score > 40 ? '#fbbf24' : '#f87171' }}>{evaluation.score}/100</span>
                  <span style={{ background: evaluation.score > 70 ? 'rgba(16,185,129,0.15)' : evaluation.score > 40 ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)', color: evaluation.score > 70 ? '#34d399' : evaluation.score > 40 ? '#fbbf24' : '#f87171', padding: '4px 14px', borderRadius: '100px', fontSize: '13px', fontWeight: '700' }}>{evaluation.verdict}</span>
                </div>
              </div>
              <p style={{ color: '#94a3b8', lineHeight: '1.7', marginBottom: '16px' }}>{evaluation.feedback}</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <p style={{ color: '#34d399', fontSize: '12px', fontWeight: '700', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>✅ Covered</p>
                  {evaluation.covered_points.map((pt, i) => <p key={i} style={{ color: '#64748b', fontSize: '13px', lineHeight: '1.6' }}>• {pt}</p>)}
                </div>
                <div>
                  <p style={{ color: '#f87171', fontSize: '12px', fontWeight: '700', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>❌ Missed</p>
                  {evaluation.missed_points.map((pt, i) => <p key={i} style={{ color: '#64748b', fontSize: '13px', lineHeight: '1.6' }}>• {pt}</p>)}
                </div>
              </div>
              <div style={{ background: 'rgba(59,130,246,0.08)', borderLeft: '3px solid #3B82F6', padding: '12px 16px', borderRadius: '0 8px 8px 0' }}>
                <span style={{ color: '#60a5fa', fontSize: '13px' }}>💡 <strong>Tip:</strong> {evaluation.better_answer_hint}</span>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={handleNext} style={{ background: 'linear-gradient(135deg,#3B82F6,#1D4ED8)', color: 'white', border: 'none', padding: '14px 36px', borderRadius: '12px', cursor: 'pointer', fontWeight: '700', fontSize: '15px', fontFamily: 'Inter, sans-serif', boxShadow: '0 0 24px rgba(59,130,246,0.4)' }}>
              {currentQNum === totalQ ? '📊 View Report' : 'Next Question →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionPanel;
