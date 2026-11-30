/**
 * Saathi Voice Engine
 * Uses Web Speech API for recognition and synthesis.
 * Generates tones with Web Audio API.
 * No external API keys required.
 */
const Voice = (() => {
  // ===== State =====
  let recognition = null;
  let synth = window.speechSynthesis;
  let audioCtx = null;
  let isCurrentlyListening = false;
  let isCurrentlySpeaking = false;
  let currentUtterance = null;
  let listenTimeout = null;
  let selectedVoice = null;
  let currentSpeechLang = 'hi-IN';

  // Language mapping for Web Speech API
  const langMap = {
    hi: 'hi-IN',
    en: 'en-IN',
    ta: 'ta-IN',
  };

  // ===== Initialize =====
  function init() {
    // Audio context for tones
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    // Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
    }

    // Pre-load voices
    if (synth) {
      synth.onvoiceschanged = () => {
        _selectVoice();
      };
      // Try immediate load
      _selectVoice();
    }
  }

  function _selectVoice() {
    const voices = synth.getVoices();
    if (!voices.length) return;

    // Prefer a female voice in the current language
    const langPrefix = currentSpeechLang.split('-')[0];
    const candidates = voices.filter(v => v.lang && v.lang.startsWith(langPrefix));

    // Try to find a female voice
    selectedVoice = candidates.find(v =>
      /female|woman|zira|samantha|google.*hindi|google.*tamil/i.test(v.name)
    ) || candidates[0] || voices.find(v => v.lang.startsWith('hi'))
      || voices.find(v => v.default) || voices[0];
  }

  // ===== Set Language =====
  function setLang(lang) {
    currentSpeechLang = langMap[lang] || 'hi-IN';
    _selectVoice();
  }

  // ===== Text-to-Speech =====
  function speak(text, onEnd) {
    if (!synth) {
      if (onEnd) onEnd();
      return;
    }

    // Cancel any ongoing speech
    synth.cancel();
    isCurrentlySpeaking = true;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = currentSpeechLang;
    utterance.rate = 0.95;
    utterance.pitch = 1.05;
    utterance.volume = 1.0;

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.onend = () => {
      isCurrentlySpeaking = false;
      currentUtterance = null;
      if (onEnd) onEnd();
    };

    utterance.onerror = (e) => {
      isCurrentlySpeaking = false;
      currentUtterance = null;
      console.warn('Speech synthesis error:', e);
      if (onEnd) onEnd();
    };

    currentUtterance = utterance;

    // Chrome bug workaround: synthesis stops after ~15s
    // Split long text
    synth.speak(utterance);

    // Chrome pause/resume workaround
    _chromeWorkaround();
  }

  function _chromeWorkaround() {
    // Chrome pauses synthesis after ~15s, resume periodically
    if (!synth.speaking) return;
    synth.pause();
    synth.resume();
    setTimeout(_chromeWorkaround, 10000);
  }

  function stopSpeaking() {
    if (synth) synth.cancel();
    isCurrentlySpeaking = false;
    currentUtterance = null;
  }

  // ===== Speech Recognition =====
  /**
   * Start listening for speech
   * @param {Function} onResult - callback(transcript, confidence)
   * @param {Function} onError - callback(errorType)
   * @param {number} timeout - ms to listen before timing out (default 8000)
   */
  function listen(onResult, onError, timeout = 8000) {
    if (!recognition) {
      if (onError) onError('not_supported');
      return;
    }

    // Stop any current recognition
    try { recognition.abort(); } catch(e) {}

    isCurrentlyListening = true;

    recognition.lang = currentSpeechLang;

    recognition.onresult = (event) => {
      clearTimeout(listenTimeout);
      isCurrentlyListening = false;
      const result = event.results[0][0];
      const transcript = result.transcript.trim().toLowerCase();
      const confidence = result.confidence;
      if (onResult) onResult(transcript, confidence);
    };

    recognition.onerror = (event) => {
      clearTimeout(listenTimeout);
      isCurrentlyListening = false;
      console.warn('Recognition error:', event.error);
      if (onError) onError(event.error);
    };

    recognition.onend = () => {
      clearTimeout(listenTimeout);
      if (isCurrentlyListening) {
        // Ended without result — timeout
        isCurrentlyListening = false;
        if (onError) onError('no_speech');
      }
    };

    playTone('listen');

    setTimeout(() => {
      try {
        recognition.start();
      } catch(e) {
        console.warn('Recognition start error:', e);
        if (onError) onError('start_failed');
        isCurrentlyListening = false;
        return;
      }

      // Set timeout
      listenTimeout = setTimeout(() => {
        try { recognition.stop(); } catch(e) {}
        isCurrentlyListening = false;
        if (onError) onError('timeout');
      }, timeout);
    }, 300); // small delay after tone
  }

  function stopListening() {
    clearTimeout(listenTimeout);
    try { recognition && recognition.abort(); } catch(e) {}
    isCurrentlyListening = false;
  }

  // ===== Tone Generation =====
  function playTone(type) {
    if (!audioCtx) return;

    // Resume audio context if suspended (browser autoplay policy)
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'listen') {
      // Rising tone: 400Hz → 600Hz in 0.2s
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.linearRampToValueAtTime(600, now + 0.2);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.25);
      osc.type = 'sine';
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'done') {
      // Falling tone: 600Hz → 400Hz in 0.2s
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.linearRampToValueAtTime(400, now + 0.2);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.25);
      osc.type = 'sine';
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'chime') {
      // Double chime for new request
      osc.frequency.setValueAtTime(523, now); // C5
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.15);

      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);
      osc2.frequency.setValueAtTime(659, now + 0.18); // E5
      gain2.gain.setValueAtTime(0, now);
      gain2.gain.setValueAtTime(0.15, now + 0.18);
      gain2.gain.linearRampToValueAtTime(0, now + 0.35);
      osc2.type = 'sine';
      osc2.start(now + 0.18);
      osc2.stop(now + 0.35);

      osc.type = 'sine';
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'alert') {
      // Warning tone for hazard
      osc.frequency.setValueAtTime(800, now);
      osc.type = 'triangle';
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.setValueAtTime(0.2, now + 0.1);
      gain.gain.setValueAtTime(0, now + 0.12);
      gain.gain.setValueAtTime(0.2, now + 0.2);
      gain.gain.setValueAtTime(0, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === 'cancel') {
      // Descending tone for cancellation
      osc.frequency.setValueAtTime(500, now);
      osc.frequency.linearRampToValueAtTime(300, now + 0.3);
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    }
  }

  // ===== Helpers =====
  function isSpeaking() { return isCurrentlySpeaking; }
  function isListening() { return isCurrentlyListening; }

  function isSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function isSynthSupported() {
    return !!window.speechSynthesis;
  }

  return {
    init,
    setLang,
    speak,
    stopSpeaking,
    listen,
    stopListening,
    playTone,
    isSpeaking,
    isListening,
    isSupported,
    isSynthSupported,
  };
})();

window.Voice = Voice;
