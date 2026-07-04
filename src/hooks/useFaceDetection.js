import * as faceapi from 'face-api.js';
import { useEffect, useRef, useState } from 'react';

export const useFaceDetection = (videoRef, isActive) => {
  const [expressions, setExpressions] = useState(null);
  const [confidenceScore, setConfidenceScore] = useState(0);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    const loadModels = async () => {
      try {
        const MODEL_URL = '/models';
        await Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
        ]);
        setModelsLoaded(true);
      } catch (err) {
        console.error('Error loading face-api models', err);
      }
    };
    loadModels();
  }, []);

  useEffect(() => {
    if (!isActive || !videoRef.current || !modelsLoaded) return;

    const detect = async () => {
      try {
        if (videoRef.current.readyState === 4) { // HAVE_ENOUGH_DATA
          const detections = await faceapi
            .detectSingleFace(videoRef.current, new faceapi.SsdMobilenetv1Options())
            .withFaceLandmarks()
            .withFaceExpressions();

          if (detections) {
            const { expressions: exp } = detections;
            setExpressions(exp);

            // Confidence score formula:
            // happy + neutral = positive signals
            // fearful + sad + disgusted + angry = negative signals
            const positive = (exp.happy + exp.neutral) * 100;
            const negative = (exp.fearful + exp.sad + exp.disgusted + exp.angry) * 100;
            const score = Math.max(0, Math.min(100, Math.round(positive - negative * 0.5)));
            setConfidenceScore(score);
          }
        }
      } catch (err) {
        // Handle gracefully
      }
    };

    intervalRef.current = setInterval(detect, 500); // every 500ms
    return () => clearInterval(intervalRef.current);
  }, [isActive, videoRef, modelsLoaded]);

  return { expressions, confidenceScore, modelsLoaded };
};
