import React, { useState, useEffect } from 'react';
import { Mic, MicOff } from 'lucide-react';

export default function VoiceButton({ onTranscript }) {
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState(null);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    // Check SpeechRecognition compatibility
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }

    const recObj = new SpeechRecognition();
    recObj.continuous = false;
    recObj.interimResults = false;
    recObj.lang = 'en-US';

    recObj.onstart = () => {
      setIsListening(true);
    };

    recObj.onend = () => {
      setIsListening(false);
    };

    recObj.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      if (onTranscript && transcript) {
        onTranscript(transcript);
      }
    };

    recObj.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
    };

    setRecognition(recObj);
  }, []);

  const toggleListening = () => {
    if (!supported || !recognition) {
      alert("Web Speech API is not supported in this browser. Please use Google Chrome or Microsoft Edge.");
      return;
    }

    if (isListening) {
      recognition.stop();
    } else {
      recognition.start();
    }
  };

  return (
    <button
      onClick={toggleListening}
      className="secondary-btn"
      style={{
        width: '40px',
        height: '40px',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 0,
        flexShrink: 0,
        borderColor: isListening ? 'var(--sentiment-negative)' : 'var(--panel-border)',
        background: isListening ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255, 255, 255, 0.05)',
        color: isListening ? 'var(--sentiment-negative)' : 'var(--text-secondary)'
      }}
      title={supported ? (isListening ? 'Stop Listening' : 'Dictate visit notes') : 'Voice dictation not supported'}
      type="button"
    >
      {isListening ? <MicOff size={16} /> : <Mic size={16} />}
    </button>
  );
}
