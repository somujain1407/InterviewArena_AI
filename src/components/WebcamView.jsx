import { useRef, useEffect, useState } from 'react';
import { useFaceDetection } from '../hooks/useFaceDetection';

const WebcamView = ({ onConfidenceUpdate, isActive }) => {
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [camError, setCamError] = useState(false);
  const { confidenceScore, modelsLoaded } = useFaceDetection(videoRef, isActive && !camError);

  useEffect(() => {
    if (isActive && !stream) {
      navigator.mediaDevices.getUserMedia({ video: true })
        .then(s => {
          setStream(s);
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch(() => setCamError(true));
    }
    return () => {
      if (!isActive && stream) {
        stream.getTracks().forEach(t => t.stop());
        setStream(null);
      }
    };
  }, [isActive, stream]);

  useEffect(() => {
    if (isActive) onConfidenceUpdate(confidenceScore);
  }, [confidenceScore, isActive, onConfidenceUpdate]);

  const getEmoji = () => {
    if (confidenceScore >= 70) return { emoji: '😊', label: 'Confident', color: '#34d399', bar: '#10b981' };
    if (confidenceScore >= 40) return { emoji: '😐', label: 'Neutral', color: '#fbbf24', bar: '#f59e0b' };
    return { emoji: '😰', label: 'Nervous', color: '#f87171', bar: '#ef4444' };
  };

  if (!isActive) return null;

  const mood = getEmoji();

  return (
    <div style={{
      position: 'fixed', bottom: '24px', left: '24px',
      width: '220px', background: 'rgba(10,15,30,0.95)',
      border: '1px solid rgba(59,130,246,0.25)', borderRadius: '16px',
      overflow: 'hidden', zIndex: 1000,
      boxShadow: '0 16px 48px rgba(0,0,0,0.6)',
    }}>
      <div style={{ position: 'relative' }}>
        {camError ? (
          <div style={{ height: '140px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#475569', fontSize: '13px' }}>
            <span style={{ fontSize: '28px', marginBottom: '8px' }}>📷</span>
            Camera unavailable
          </div>
        ) : (
          <video ref={videoRef} autoPlay muted style={{ width: '100%', height: '140px', objectFit: 'cover', display: 'block' }} />
        )}
        {!modelsLoaded && !camError && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(10,15,30,0.7)' }}>
            <span style={{ fontSize: '11px', color: '#3B82F6' }}>Loading AI model...</span>
          </div>
        )}
      </div>

      <div style={{ padding: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ color: mood.color, fontWeight: '700', fontSize: '13px' }}>{mood.emoji} {mood.label}</span>
          <span style={{ color: '#64748b', fontSize: '12px', fontWeight: '600' }}>{confidenceScore}%</span>
        </div>
        <div style={{ height: '4px', background: 'rgba(71,85,105,0.3)', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${confidenceScore}%`, background: mood.bar, borderRadius: '4px', transition: 'width 0.5s ease, background 0.5s ease' }} />
        </div>
        <p style={{ color: '#334155', fontSize: '10px', marginTop: '6px', textAlign: 'center' }}>Face Confidence Score</p>
      </div>
    </div>
  );
};

export default WebcamView;
