import { useState, useRef } from 'react';
import JDInput from '../components/JDInput';
import QuestionPanel from '../components/QuestionPanel';
import WebcamView from '../components/WebcamView';
import { useNavigate } from 'react-router-dom';

const Interview = () => {
  const [sessionData, setSessionData] = useState(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [confidenceScores, setConfidenceScores] = useState([]);
  const navigate = useNavigate();

  const handleStart = (data) => {
    setSessionData(data);
    setCurrentQIndex(0);
    setAnswers([]);
    setConfidenceScores([]);
  };

  const handleConfidenceUpdate = (score) => {
    setConfidenceScores(prev => [...prev, score]);
  };

  const handleNextQuestion = (answerData) => {
    const avgConf = confidenceScores.length ? Math.round(confidenceScores.reduce((a, b) => a + b, 0) / confidenceScores.length) : 0;
    
    const newAnswers = [...answers, { ...answerData, avgConfidence: avgConf }];
    setAnswers(newAnswers);
    setConfidenceScores([]); // Reset for next question

    if (currentQIndex + 1 < sessionData.questions.length) {
      setCurrentQIndex(currentQIndex + 1);
    } else {
      // Interview complete, navigate to report
      navigate('/report', { state: { sessionData, answers: newAnswers } });
    }
  };

  const handleSkip = () => {
    handleNextQuestion({
      question: sessionData.questions[currentQIndex],
      userAnswer: '',
      evaluation: { score: 0, verdict: 'Skipped', feedback: 'Question skipped', covered_points: [], missed_points: [], better_answer_hint: '' },
      fillers: 0
    });
  };

  return (
    <div style={{ padding: '32px 16px', minHeight: '80vh' }}>
      {!sessionData ? (
        <JDInput onStart={handleStart} />
      ) : (
        <>
          <QuestionPanel 
            questionData={sessionData.questions[currentQIndex]}
            currentQNum={currentQIndex + 1}
            totalQ={sessionData.questions.length}
            onNext={handleNextQuestion}
            onSkip={handleSkip}
          />
          <WebcamView 
            isActive={true} 
            onConfidenceUpdate={handleConfidenceUpdate} 
          />
        </>
      )}
    </div>
  );
};

export default Interview;
