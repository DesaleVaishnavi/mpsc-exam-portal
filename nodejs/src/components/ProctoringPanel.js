import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Camera, Mic, Monitor, Eye, AlertTriangle, CheckCircle, Shield, ShieldAlert, Maximize, X, Users, UserX } from 'lucide-react';
import Webcam from 'react-webcam';
import * as tf from '@tensorflow/tfjs';
import * as blazeface from '@tensorflow-models/blazeface';

const ProctoringPanel = ({ onViolation, onExamTerminate }) => {
  // State management
  const [violations, setViolations] = useState([]);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [blurCount, setBlurCount] = useState(0);
  const [cameraStatus, setCameraStatus] = useState('checking'); // checking, active, error
  const [micStatus, setMicStatus] = useState('checking');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showFullScreenPrompt, setShowFullScreenPrompt] = useState(true);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [faceStatus, setFaceStatus] = useState('detecting'); // detecting, ok, no_face, multiple_faces

  const webcamRef = useRef(null);
  const modelRef = useRef(null);
  const detectionIntervalRef = useRef(null);
  const lastBlurTime = useRef(0);
  const violationRef = useRef([]);

  const [faceViolationCount, setFaceViolationCount] = useState(0); // New state for face violations
  const [audioWarningCount, setAudioWarningCount] = useState(0); // New Audio Warning State

  // Configuration
  const CONFIG = {
    maxTabSwitches: 3,
    maxBlurEvents: 5,
    maxFaceViolations: 3, // Max allowed face violations
    maxAudioWarnings: 3, // Max allowed audio warnings
    terminateThreshold: 3,
    detectionInterval: 500, // Check face every 500ms
    consecutiveFaceThreshold: 5, // Require 5 consecutive detections to trigger violation (approx 2.5s)
    audioThreshold: 0.15, // Volume threshold (Lowered to 0.15 to detect background voice better)
    audioCheckInterval: 1000 // Check audio every 1s
  };

  const audioContextRef = useRef(null);
  const audioAnalyserRef = useRef(null);
  const audioSourceRef = useRef(null);
  const audioIntervalRef = useRef(null);

  // Tracking consecutive face errors to prevent flickering alerts
  const faceErrorCountRef = useRef({
    noFace: 0,
    multipleFaces: 0
  });

  const isTerminatedRef = useRef(false); // Track if termination has already been triggered

  // Add violation helper
  const addViolation = useCallback((type, message, severity = 'warning') => {
    // Prevent duplicate messages in short time
    const lastViolation = violationRef.current[violationRef.current.length - 1];
    if (lastViolation && lastViolation.type === type && (Date.now() - lastViolation.id < 5000)) {
      return;
    }

    const violation = {
      id: Date.now(),
      type,
      message,
      severity,
      timestamp: new Date().toLocaleTimeString()
    };

    violationRef.current = [...violationRef.current, violation];
    setViolations([...violationRef.current]);

    // Wrap in setTimeout to avoid "Cannot update during render" React error
    setTimeout(() => {
      if (onViolation) {
        onViolation(violation);
      }
    }, 0);

    // Check for termination
    const criticalViolations = violationRef.current.filter(v => v.severity === 'critical').length;
    if (criticalViolations >= CONFIG.terminateThreshold) {
      if (onExamTerminate && !isTerminatedRef.current) {
        isTerminatedRef.current = true;
        onExamTerminate('Multiple critical violations detected. Exam has been terminated.');
      }
    }
  }, [onViolation, onExamTerminate, CONFIG.terminateThreshold]);

  // Handle Face Violations specifically
  const handleFaceViolation = useCallback((type, message) => {
    setFaceViolationCount(prev => {
      const newCount = prev + 1;

      // Use setTimeout to decouple state updates
      setTimeout(() => {
        addViolation(type, `${message} (${newCount}/${CONFIG.maxFaceViolations})`, 'critical');
      }, 0);

      // Check termination
      if (newCount >= CONFIG.maxFaceViolations) {
        if (onExamTerminate && !isTerminatedRef.current) {
          isTerminatedRef.current = true;
          onExamTerminate(`Exam terminated: ${message} limits exceeded.`);
        }
      }
      return newCount;
    });
  }, [addViolation, onExamTerminate, CONFIG.maxFaceViolations]);

  // Handle Audio Violations
  const handleAudioViolation = useCallback(() => {
    setAudioWarningCount(prev => {
      const newCount = prev + 1;

      setTimeout(() => {
        addViolation('audio_noise', `Unusual sound detected (${newCount}/${CONFIG.maxAudioWarnings})`, 'warning');
      }, 0);

      if (newCount >= CONFIG.maxAudioWarnings) {
        if (onExamTerminate && !isTerminatedRef.current) {
          isTerminatedRef.current = true;
          onExamTerminate('Exam terminated: High noise levels detected constantly.');
        }
      }
      return newCount;
    });
  }, [addViolation, onExamTerminate, CONFIG.maxAudioWarnings]);

  // Load Face Detection Model
  useEffect(() => {
    const loadModel = async () => {
      try {
        await tf.ready();
        const model = await blazeface.load();
        modelRef.current = model;
        setIsModelLoaded(true);
        console.log('Face detection model loaded');
      } catch (err) {
        console.error('Failed to load face detection model', err);
        addViolation('model_error', 'Face detection system failed to initialize', 'warning');
      }
    };
    loadModel();
  }, [addViolation]);

  // Face Detection Loop
  const detectFaces = useCallback(async () => {
    if (
      isModelLoaded &&
      modelRef.current &&
      webcamRef.current &&
      webcamRef.current.video &&
      webcamRef.current.video.readyState === 4
    ) {
      const video = webcamRef.current.video;
      try {
        const predictions = await modelRef.current.estimateFaces(video, false);
        const faceCount = predictions.length;

        if (faceCount === 0) {
          faceErrorCountRef.current.noFace++;
          faceErrorCountRef.current.multipleFaces = 0;

          if (faceErrorCountRef.current.noFace > CONFIG.consecutiveFaceThreshold) {
            setFaceStatus('no_face');
            // Trigger violation handler
            handleFaceViolation('no_face', 'No face detected');
            faceErrorCountRef.current.noFace = 0; // Reset to avoid instantly triggering again
          }
        } else if (faceCount > 1) {
          faceErrorCountRef.current.multipleFaces++;
          faceErrorCountRef.current.noFace = 0;

          if (faceErrorCountRef.current.multipleFaces > CONFIG.consecutiveFaceThreshold) {
            setFaceStatus('multiple_faces');
            // Trigger violation handler
            handleFaceViolation('multiple_faces', 'Multiple faces detected');
            faceErrorCountRef.current.multipleFaces = 0; // Reset
          }
        } else {
          // Exactly one face - Good
          faceErrorCountRef.current.noFace = 0;
          faceErrorCountRef.current.multipleFaces = 0;
          setFaceStatus('ok');
        }
      } catch (err) {
        console.error('Face detection error:', err);
      }
    }
  }, [isModelLoaded, handleFaceViolation, CONFIG.consecutiveFaceThreshold]);

  useEffect(() => {
    if (isModelLoaded) {
      detectionIntervalRef.current = setInterval(detectFaces, CONFIG.detectionInterval);
    }
    return () => {
      if (detectionIntervalRef.current) clearInterval(detectionIntervalRef.current);
    };
  }, [isModelLoaded, detectFaces, CONFIG.detectionInterval]);

  // Initialize camera and mic check + AUDIO ANALYSIS
  useEffect(() => {
    let isMounted = true; // Track mount state

    const initDevices = async () => {
      // Camera Init
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: 'user' },
          audio: false
        });
        if (isMounted) {
          setCameraStatus('active');
        }
        stream.getTracks().forEach(track => track.stop());
      } catch (err) {
        console.error('Camera error:', err);
        if (isMounted) {
          setCameraStatus('error');
          addViolation('camera_error', 'Camera access denied or unavailable', 'critical');
        }
      }

      // Mic & Audio Analysis Init
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (isMounted) {
          setMicStatus('active');
        }

        // Setup Audio Context for analysis
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const audioCtx = new AudioContext();
        const analyser = audioCtx.createAnalyser();
        const source = audioCtx.createMediaStreamSource(audioStream);

        source.connect(analyser);
        analyser.fftSize = 256;

        audioContextRef.current = audioCtx;
        audioAnalyserRef.current = analyser;
        audioSourceRef.current = source;

        // Start Audio Monitoring Loop
        audioIntervalRef.current = setInterval(() => {
          if (!audioAnalyserRef.current || audioContextRef.current?.state === 'closed') return;

          const dataArray = new Uint8Array(audioAnalyserRef.current.frequencyBinCount);
          audioAnalyserRef.current.getByteFrequencyData(dataArray);

          // Calculate average volume
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const average = sum / dataArray.length;
          const normalizedVolume = average / 255;

          // Check threshold
          if (normalizedVolume > CONFIG.audioThreshold) {
            handleAudioViolation();
          }
        }, CONFIG.audioCheckInterval);

      } catch (err) {
        console.error('Mic error:', err);
        if (isMounted) {
          setMicStatus('error');
          addViolation('mic_error', 'Microphone access denied', 'critical');
        }
      }
    };

    initDevices();

    return () => {
      isMounted = false; // Prevent state updates after unmount

      // Cleanup Audio
      if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);

      if (audioSourceRef.current) {
        try {
          audioSourceRef.current.disconnect();
        } catch (e) { console.warn(e); }
      }

      // Safe create closing
      const ctx = audioContextRef.current;
      if (ctx && ctx.state !== 'closed') {
        ctx.close().catch(err => console.error("Error closing AudioContext:", err));
      }
    };
  }, [addViolation, handleAudioViolation, CONFIG.audioThreshold, CONFIG.audioCheckInterval]);

  // Tab visibility change detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        const newCount = tabSwitchCount + 1;
        setTabSwitchCount(newCount);

        const severity = newCount >= CONFIG.maxTabSwitches ? 'critical' : 'warning';
        addViolation(
          'tab_switch',
          `Tab switch detected (${newCount}/${CONFIG.maxTabSwitches})`,
          severity
        );

        if (newCount >= CONFIG.maxTabSwitches) {
          if (onExamTerminate) {
            onExamTerminate('You have exceeded the maximum allowed tab switches.');
          }
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [tabSwitchCount, addViolation, onExamTerminate, CONFIG.maxTabSwitches]);

  // Window blur detection
  useEffect(() => {
    const handleBlur = () => {
      const now = Date.now();
      if (now - lastBlurTime.current > 1000) {
        lastBlurTime.current = now;
        setBlurCount(prev => prev + 1);
        addViolation('window_blur', 'Focus lost - Please stay on test window', 'low');
      }
    };

    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, [addViolation]);

  // Prevent copy/paste/shortcuts
  useEffect(() => {
    const preventAction = (e) => {
      e.preventDefault();
      addViolation('prohibited_action', 'Cut/Copy/Paste/Right-click is disabled', 'warning');
    };

    const preventKeys = (e) => {
      if (
        (e.ctrlKey && ['c', 'v', 'x', 'a', 'p', 's'].includes(e.key.toLowerCase())) ||
        e.key === 'F12' ||
        e.key === 'PrintScreen'
      ) {
        e.preventDefault();
        addViolation('keyboard_shortcut', `Blocked restricted key: ${e.key}`, 'warning');
      }
    };

    document.addEventListener('copy', preventAction);
    document.addEventListener('cut', preventAction);
    document.addEventListener('paste', preventAction);
    document.addEventListener('contextmenu', preventAction);
    document.addEventListener('keydown', preventKeys);

    return () => {
      document.removeEventListener('copy', preventAction);
      document.removeEventListener('cut', preventAction);
      document.removeEventListener('paste', preventAction);
      document.removeEventListener('contextmenu', preventAction);
      document.removeEventListener('keydown', preventKeys);
    };
  }, [addViolation]);

  // Full screen enforcement
  useEffect(() => {
    const handleFullScreenChange = () => {
      const isFS = !!document.fullscreenElement;
      setIsFullScreen(isFS);
      if (!isFS && !showFullScreenPrompt) {
        addViolation('fullscreen_exit', 'Exited full screen mode', 'warning');
        setShowFullScreenPrompt(true);
      }
    };

    document.addEventListener('fullscreenchange', handleFullScreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullScreenChange);
  }, [showFullScreenPrompt, addViolation]);

  const enterFullScreen = async () => {
    try {
      await document.documentElement.requestFullscreen();
      setShowFullScreenPrompt(false);
      setIsFullScreen(true);
    } catch (err) {
      console.error(err);
    }
  };

  const getTrustScore = () => {
    let score = 100;
    score -= tabSwitchCount * 20;
    score -= blurCount * 5;
    score -= violations.filter(v => v.severity === 'critical').length * 30;
    score -= violations.filter(v => v.severity === 'warning').length * 10;

    // Penalize face status
    if (faceStatus === 'no_face') score -= 10;
    if (faceStatus === 'multiple_faces') score -= 50;

    return Math.max(0, Math.min(100, score));
  };

  const trustScore = getTrustScore();

  return (
    <>
      {showFullScreenPrompt && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-8 max-w-md text-center">
            <Maximize className="h-12 w-12 text-blue-600 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Enable Full Screen</h2>
            <p className="text-gray-600 mb-6">Full screen mode is required for this secure exam.</p>
            <button
              onClick={enterFullScreen}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700"
            >
              Enter Full Screen
            </button>
          </div>
        </div>
      )}

      {/* Main Panel */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {/* Header */}
        <div className={`p-4 text-white flex justify-between items-center ${trustScore >= 80 ? 'bg-green-600' : trustScore >= 50 ? 'bg-yellow-600' : 'bg-red-600'
          }`}>
          <div className="flex items-center space-x-2">
            <Shield className="h-5 w-5" />
            <span className="font-semibold">Trust Score</span>
          </div>
          <span className="text-2xl font-bold">{trustScore}%</span>
        </div>

        <div className="p-4 space-y-4">
          {/* Camera Feed - Fixed "Photocopy" Size (240px width) */}
          <div className="relative mx-auto rounded-lg overflow-hidden bg-black shadow-inner" style={{ width: '240px', height: '180px' }}>
            {cameraStatus === 'active' ? (
              <Webcam
                ref={webcamRef}
                audio={false}
                mirrored={true}
                className="w-full h-full object-cover"
                videoConstraints={{ width: 240, height: 180 }}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-500">
                <Camera className="h-8 w-8 mb-2" />
                <span className="text-xs">Checking...</span>
              </div>
            )}

            {/* Face Status Overlay */}
            {faceStatus !== 'ok' && faceStatus !== 'detecting' && cameraStatus === 'active' && (
              <div className="absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center text-white p-2 text-center animate-pulse">
                {faceStatus === 'no_face' && (
                  <>
                    <UserX className="h-10 w-10 text-red-400 mb-2" />
                    <span className="font-bold text-red-200">NO FACE DETECTED</span>
                  </>
                )}
                {faceStatus === 'multiple_faces' && (
                  <>
                    <Users className="h-10 w-10 text-red-500 mb-2" />
                    <span className="font-bold text-red-300">MULTIPLE FACES DETECTED</span>
                  </>
                )}
              </div>
            )}

            {/* Loading Indicator */}
            {!isModelLoaded && cameraStatus === 'active' && (
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-60 text-white">
                <span className="text-xs">Loading AI Model...</span>
              </div>
            )}
          </div>

          {/* Status Grid */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className={`p-2 rounded flex items-center justify-between ${faceStatus === 'ok' ? 'bg-green-50 text-green-700' :
              faceStatus === 'detecting' ? 'bg-gray-100' : 'bg-red-50 text-red-700'
              }`}>
              <span>Face Check</span>
              {faceStatus === 'ok' ? <CheckCircle className="h-4 w-4" /> :
                faceStatus === 'detecting' ? <span className="animate-pulse">...</span> :
                  <AlertTriangle className="h-4 w-4" />}
            </div>

            <div className={`p-2 rounded flex items-center justify-between ${isFullScreen ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
              }`}>
              <span>Screen</span>
              {isFullScreen ? <CheckCircle className="h-4 w-4" /> : <X className="h-4 w-4" />}
            </div>
          </div>

          {/* Tab Switch Meter */}
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-500">Tab Switches</span>
              <span className={tabSwitchCount >= CONFIG.maxTabSwitches ? 'text-red-600 font-bold' : ''}>
                {tabSwitchCount}/{CONFIG.maxTabSwitches}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${tabSwitchCount >= CONFIG.maxTabSwitches - 1 ? 'bg-red-500' : 'bg-green-500'}`}
                style={{ width: `${Math.min((tabSwitchCount / CONFIG.maxTabSwitches) * 100, 100)}%` }}
              ></div>
            </div>
          </div>

          {/* Face Violation Meter */}
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-500">Face Violations</span>
              <span className={faceViolationCount >= CONFIG.maxFaceViolations ? 'text-red-600 font-bold' : ''}>
                {faceViolationCount}/{CONFIG.maxFaceViolations}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${faceViolationCount >= CONFIG.maxFaceViolations - 1 ? 'bg-red-500' : 'bg-green-500'}`}
                style={{ width: `${Math.min((faceViolationCount / CONFIG.maxFaceViolations) * 100, 100)}%` }}
              ></div>
            </div>
          </div>

          {/* Audio Warning Meter */}
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-500">Audio Warnings</span>
              <span className={audioWarningCount >= CONFIG.maxAudioWarnings ? 'text-red-600 font-bold' : ''}>
                {audioWarningCount}/{CONFIG.maxAudioWarnings}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${audioWarningCount >= CONFIG.maxAudioWarnings - 1 ? 'bg-red-500' : 'bg-green-500'}`}
                style={{ width: `${Math.min((audioWarningCount / CONFIG.maxAudioWarnings) * 100, 100)}%` }}
              ></div>
            </div>
          </div>

          {/* Guidelines */}
          <div className="bg-gray-50 p-3 rounded text-xs text-gray-600 space-y-1">
            <p className="font-semibold text-gray-700 border-b pb-1 mb-1">Strict Exam Rules:</p>
            <div className="flex items-center space-x-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500"></div><span>No multiple faces</span></div>
            <div className="flex items-center space-x-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500"></div><span>Face must be visible</span></div>
            <div className="flex items-center space-x-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500"></div><span>No loud noise (Max 3)</span></div>
            <div className="flex items-center space-x-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500"></div><span>No tab switching (Max 3)</span></div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProctoringPanel;