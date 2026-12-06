import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  ArrowLeft,
  ArrowUp,
  HeartHandshake,
  Mic,
  MicOff,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  deleteCompanionSession,
  fetchHealthStatus,
  sendCompanionChat,
  SushrutaApiError,
  synthesizeSpeech,
  transcribeAudio,
  type AudioTranscribeResponse,
  type CompanionChatResponse,
  type HealthStatus,
  type SafetyAssessment,
  type SupportResource,
} from '../services/sushrutaApi';
import {
  VoiceVisualizer,
  type AgentActivityState,
} from './VoiceVisualizer';
import { HealthcareDiscoveryPanel } from './HealthcareDiscoveryPanel';

interface AgentWorkspaceModalProps {
  onClose: () => void;
}

type WorkspaceTab = 'companion' | 'healthcare';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  detectedLanguage?: string;
  emotionalSignals?: string[];
  modelBackend?: string;
  safety?: SafetyAssessment;
  supportResources?: SupportResource[];
  transcriptionMeta?: AudioTranscribeResponse;
}

interface LanguageOption {
  id: string;
  backendCode: string;
  label: string;
}

const LANGUAGE_OPTIONS: LanguageOption[] = [
  { id: 'auto', backendCode: 'auto', label: 'Auto-detect (where supported)' },
  { id: 'en', backendCode: 'en', label: 'English' },
  { id: 'hi', backendCode: 'hi', label: 'Hindi · हिन्दी' },
  { id: 'bn', backendCode: 'bn', label: 'Bengali · বাংলা' },
  { id: 'hinglish', backendCode: 'hi', label: 'Hinglish · Code-mixed' },
  { id: 'ta', backendCode: 'ta', label: 'Tamil · தமிழ்' },
  { id: 'te', backendCode: 'te', label: 'Telugu · తెలుగు' },
  { id: 'mr', backendCode: 'mr', label: 'Marathi · मराठी' },
  { id: 'gu', backendCode: 'gu', label: 'Gujarati · ગુજરાતી' },
  { id: 'kn', backendCode: 'kn', label: 'Kannada · ಕನ್ನಡ' },
  { id: 'ml', backendCode: 'ml', label: 'Malayalam · മലയാളം' },
  { id: 'pa', backendCode: 'pa', label: 'Punjabi · ਪੰਜਾਬੀ' },
  { id: 'ur', backendCode: 'ur', label: 'Urdu · اردو' },
  { id: 'or', backendCode: 'or', label: 'Odia · ଓଡ଼ିଆ' },
  { id: 'as', backendCode: 'as', label: 'Assamese · অসমীয়া' },
];

const STARTER_PROMPTS = [
  'I have a lot on my mind right now and it feels tangled.',
  'I walked away from a conversation feeling unsettled.',
  'I want to think through a decision calmly before reacting.',
];

function createClientSessionId(): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `sushruta-${randomPart}`;
}

function pickSupportedRecorderMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

function extensionFromMime(mimeType: string): string {
  const base = mimeType.split(';', 1)[0].trim().toLowerCase();
  if (base.includes('webm')) return '.webm';
  if (base.includes('ogg')) return '.ogg';
  if (base.includes('mp4')) return '.mp4';
  if (base.includes('mpeg') || base.includes('mp3')) return '.mp3';
  return '.wav';
}

export function AgentWorkspaceModal({ onClose }: AgentWorkspaceModalProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('companion');
  const [sessionId, setSessionId] = useState<string>(() => createClientSessionId());
  const [allowPersistentMemory, setAllowPersistentMemory] = useState(false);
  const [hasServerMemory, setHasServerMemory] = useState(false);

  const [selectedLangId, setSelectedLangId] = useState<string>('auto');
  const [regionCode, setRegionCode] = useState<string>('IN');

  // Health & Provider Readiness
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);

  // Conversation State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Voice Recording & Transcription State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] =
    useState<AudioTranscribeResponse | null>(null);

  // TTS Playback State
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const [isSynthesizingId, setIsSynthesizingId] = useState<string | null>(null);

  // Session deletion state
  const [isResetting, setIsResetting] = useState(false);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const levelRafRef = useRef<number>(0);
  const recordingTimerRef = useRef<number>(0);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const selectedLanguage =
    LANGUAGE_OPTIONS.find((opt) => opt.id === selectedLangId) ??
    LANGUAGE_OPTIONS[0];

  const loadBackendHealth = useCallback(async (signal?: AbortSignal) => {
    setIsCheckingHealth(true);
    setHealthError(null);
    try {
      const status = await fetchHealthStatus(signal);
      setHealth(status);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setHealth(null);
      setHealthError(
        err instanceof SushrutaApiError
          ? err.message
          : 'Unable to reach the Sushruta backend health endpoint.'
      );
    } finally {
      setIsCheckingHealth(false);
    }
  }, []);

  const cleanupMicrophone = useCallback(() => {
    if (levelRafRef.current) {
      window.cancelAnimationFrame(levelRafRef.current);
      levelRafRef.current = 0;
    }
    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = 0;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const stopAudioPlayback = useCallback(() => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.src = '';
      activeAudioRef.current = null;
    }
    setSpeakingMessageId(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadBackendHealth(controller.signal);
    inputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      controller.abort();
      window.removeEventListener('keydown', handleKeyDown);
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop();
      }
      cleanupMicrophone();
      stopAudioPlayback();
    };
  }, [cleanupMicrophone, loadBackendHealth, onClose, stopAudioPlayback]);

  useEffect(() => {
    if (activeTab === 'companion') {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isChatLoading, isTranscribing, activeTab]);

  const sendMessage = async (
    textToSend: string,
    transcriptionMeta?: AudioTranscribeResponse
  ) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isChatLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      transcriptionMeta,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setChatError(null);
    setIsChatLoading(true);

    try {
      const data: CompanionChatResponse = await sendCompanionChat({
        session_id: sessionId,
        message: trimmed,
        preferred_language: selectedLanguage.backendCode,
        region_code: regionCode,
        allow_persistent_memory: allowPersistentMemory,
      });

      setSessionId(data.session_id);
      if (data.memory_persisted) {
        setHasServerMemory(true);
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        detectedLanguage: data.detected_language,
        emotionalSignals: data.emotional_signals,
        modelBackend: data.model_backend,
        safety: data.safety,
        supportResources: data.support_resources,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setChatError(
        err instanceof SushrutaApiError
          ? err.message
          : 'Unable to reach Sushruta right now. Please try again.'
      );
    } finally {
      setIsChatLoading(false);
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const processAudioForTranscription = async (
    blob: Blob,
    filename: string
  ) => {
    setIsTranscribing(true);
    setMicNotice(null);
    setChatError(null);

    try {
      const result = await transcribeAudio(
        blob,
        filename,
        selectedLanguage.backendCode
      );
      setLastTranscript(result);
      setInputValue((prev) =>
        prev.trim() ? `${prev.trim()} ${result.transcript}` : result.transcript
      );
      inputRef.current?.focus();
    } catch (err) {
      if (err instanceof SushrutaApiError) {
        if (err.code === 'MODULE_NOT_CONFIGURED') {
          setMicNotice(
            'Speech recognition is not yet active on the backend because local ASR model weights are not configured. You can continue using text conversation below.'
          );
        } else if (err.code === 'UNSUPPORTED_LANGUAGE') {
          const supported = Array.isArray(err.details.supported_languages)
            ? err.details.supported_languages.join(', ')
            : '';
          setMicNotice(
            supported
              ? `${err.message} Supported codes for this provider: ${supported}.`
              : err.message
          );
        } else {
          setMicNotice(err.message);
        }
      } else {
        setMicNotice(
          'Unable to upload audio to the speech recognition endpoint.'
        );
      }
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleStartRecording = async () => {
    setMicNotice(null);
    setLastTranscript(null);

    if (!window.isSecureContext) {
      setMicNotice(
        'Microphone access requires HTTPS (or localhost). Open Sushruta over HTTPS to use voice recording.'
      );
      return;
    }

    if (
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicNotice(
        'Voice recording is not supported by this browser. You can upload an audio file or type below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = pickSupportedRecorderMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      // Live audio level meter (no audio retained)
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const ctx = new AudioCtx();
        audioContextRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const sampleLevel = () => {
          analyser.getByteTimeDomainData(dataArray);
          let peak = 0;
          for (let i = 0; i < dataArray.length; i += 1) {
            const v = Math.abs((dataArray[i] - 128) / 128);
            if (v > peak) peak = v;
          }
          setAudioLevel(Math.min(1, peak * 2.4));
          levelRafRef.current = window.requestAnimationFrame(sampleLevel);
        };
        levelRafRef.current = window.requestAnimationFrame(sampleLevel);
      } catch {
        // Visualizer degrades cleanly if Web Audio is unavailable
      }

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const actualMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: actualMime });
        audioChunksRef.current = [];
        cleanupMicrophone();
        setIsRecording(false);
        setRecordingSeconds(0);

        if (blob.size > 0) {
          const ext = extensionFromMime(actualMime);
          void processAudioForTranscription(blob, `voice-reflection${ext}`);
        }
      };

      recorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      cleanupMicrophone();
      setIsRecording(false);
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError' || err.name === 'SecurityError') {
          setMicNotice(
            'Microphone permission was denied. Enable microphone access in your browser settings or type below.'
          );
        } else if (err.name === 'NotFoundError') {
          setMicNotice(
            'No microphone was detected on this device. You can upload an audio file or type below.'
          );
        } else {
          setMicNotice(`Microphone unavailable: ${err.message}`);
        }
      } else {
        setMicNotice('Unable to start microphone recording.');
      }
    }
  };

  const handleStopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
    } else {
      cleanupMicrophone();
      setIsRecording(false);
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void processAudioForTranscription(file, file.name);
  };

  const handleSpeakMessage = async (msg: ChatMessage) => {
    if (speakingMessageId === msg.id) {
      stopAudioPlayback();
      return;
    }

    stopAudioPlayback();
    setTtsNotice(null);
    setIsSynthesizingId(msg.id);

    try {
      const res = await synthesizeSpeech({
        text: msg.text,
        language: msg.detectedLanguage || selectedLanguage.backendCode || 'en',
      });

      if (!res.audio_base64 || res.status === 'stub') {
        setTtsNotice(
          'Voice playback is not yet active because no local TTS voice engine has returned audio.'
        );
        return;
      }

      const audio = new Audio(
        `data:${res.mime_type};base64,${res.audio_base64}`
      );
      activeAudioRef.current = audio;
      setSpeakingMessageId(msg.id);

      audio.onended = () => {
        activeAudioRef.current = null;
        setSpeakingMessageId(null);
      };
      audio.onerror = () => {
        activeAudioRef.current = null;
        setSpeakingMessageId(null);
        setTtsNotice('Unable to decode synthesized voice audio.');
      };

      await audio.play();
    } catch (err) {
      if (err instanceof SushrutaApiError && err.code === 'MODULE_NOT_CONFIGURED') {
        setTtsNotice(
          'Voice playback is currently unavailable because the backend TTS provider is not configured yet.'
        );
      } else {
        setTtsNotice(
          err instanceof SushrutaApiError
            ? err.message
            : 'Unable to synthesize speech right now.'
        );
      }
    } finally {
      setIsSynthesizingId(null);
    }
  };

  const handleResetAndDeleteSession = async () => {
    setIsResetting(true);
    stopAudioPlayback();
    if (isRecording) {
      handleStopRecording();
    }

    if (hasServerMemory) {
      try {
        await deleteCompanionSession(sessionId);
      } catch (err) {
        // Ignore 404 if session already expired or was never persisted
        if (!(err instanceof SushrutaApiError && err.status === 404)) {
          setChatError(
            err instanceof SushrutaApiError
              ? err.message
              : 'Could not confirm remote session deletion.'
          );
        }
      }
    }

    setMessages([]);
    setInputValue('');
    setLastTranscript(null);
    setMicNotice(null);
    setTtsNotice(null);
    setHasServerMemory(false);
    setSessionId(createClientSessionId());
    setIsResetting(false);
    inputRef.current?.focus();
  };

  const activityState: AgentActivityState = isRecording
    ? 'listening'
    : isChatLoading || isTranscribing || isSynthesizingId !== null
      ? 'processing'
      : speakingMessageId !== null
        ? 'speaking'
        : 'idle';

  const asrMod = health?.modules?.speech_recognition;
  const llmMod = health?.modules?.llm_inference;
  const ttsMod = health?.modules?.text_to_speech;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sushruta AI Companion Workspace"
      className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-y-auto"
    >
      {/* Top Workspace Header */}
      <header className="bg-zinc-950 sticky top-0 z-20 border-b border-white/10">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6 md:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={onClose}
              className="font-mono-label text-[10.5px] sm:text-[11px] font-semibold text-zinc-400 hover:text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Product</span>
            </button>

            <span className="font-mono-label text-[10.5px] sm:text-[11px] font-semibold text-white whitespace-nowrap">
              SUSHRUTA / AGENT
            </span>
          </div>

          {/* Primary Mode Switch: Companion vs Healthcare Discovery */}
          <div
            className="flex items-center gap-1.5"
            role="tablist"
            aria-label="Agent workspace views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'companion'}
              onClick={() => setActiveTab('companion')}
              className={`h-9 px-3.5 text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'companion'
                  ? 'bg-[#1450D8] text-white'
                  : 'bg-white/[0.05] text-zinc-400 hover:text-white'
              }`}
            >
              Companion
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'healthcare'}
              onClick={() => setActiveTab('healthcare')}
              className={`h-9 px-3.5 text-[12.5px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'healthcare'
                  ? 'bg-[#1450D8] text-white'
                  : 'bg-white/[0.05] text-zinc-400 hover:text-white'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>Healthcare Discovery</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void loadBackendHealth()}
              disabled={isCheckingHealth}
              aria-label="Refresh backend connection status"
              className="h-9 px-3 bg-white/[0.04] hover:bg-white/[0.08] font-mono-label text-[10px] font-semibold text-zinc-400 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3 h-3 ${isCheckingHealth ? 'animate-spin' : ''}`}
              />
              <span>Status</span>
            </button>

            <button
              type="button"
              onClick={() => void handleResetAndDeleteSession()}
              disabled={isResetting}
              className="h-9 px-3 bg-white/[0.04] hover:bg-white/[0.1] font-mono-label text-[10px] font-semibold text-zinc-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3 h-3" />
              <span>Delete session</span>
            </button>
          </div>
        </div>

        {/* Honest Backend Readiness Bar (No fabricated active claims) */}
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6 md:px-10 py-2 bg-black/70 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-[11.5px] text-zinc-400">
          {healthError ? (
            <span className="text-amber-300 flex items-center gap-2">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>{healthError}</span>
            </span>
          ) : health ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                Backend: <strong className="text-white font-medium">{health.status}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                LLM:{' '}
                <strong className="text-zinc-200 font-medium">
                  {llmMod?.provider ?? 'unknown'} ({llmMod?.status ?? 'unknown'})
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                ASR:{' '}
                <strong className="text-zinc-200 font-medium">
                  {asrMod?.provider ?? 'unconfigured'} ({asrMod?.status ?? 'unconfigured'})
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                TTS:{' '}
                <strong className="text-zinc-200 font-medium">
                  {ttsMod?.provider ?? 'unconfigured'} ({ttsMod?.status ?? 'unconfigured'})
                </strong>
              </span>
            </div>
          ) : (
            <span>Checking backend module readiness...</span>
          )}

          <VoiceVisualizer state={activityState} audioLevel={audioLevel} />
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 mx-auto w-full max-w-[1160px] px-4 sm:px-6 md:px-10 py-6 sm:py-10 flex flex-col justify-between gap-6">
        {activeTab === 'healthcare' ? (
          <HealthcareDiscoveryPanel
            regionCode={regionCode}
            onRegionCodeChange={setRegionCode}
            language={selectedLanguage.backendCode}
          />
        ) : (
          <>
            {/* Session Controls Bar: Language + Consent */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-white/[0.03] p-4 sm:p-5 items-center">
              <div className="md:col-span-5 flex flex-col gap-1.5">
                <label
                  htmlFor="sushruta-language-select"
                  className="font-mono-label text-[10px] font-semibold text-zinc-400"
                >
                  Conversation Language
                </label>
                <select
                  id="sushruta-language-select"
                  value={selectedLangId}
                  onChange={(e) => setSelectedLangId(e.target.value)}
                  className="h-10 bg-black border border-white/15 px-3 text-[13.5px] text-white focus:outline-none focus:border-[#1450D8]"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {selectedLangId === 'hinglish' && (
                  <p className="text-[11.5px] text-zinc-400">
                    Code-mixed Hindi/English support depends on the connected
                    local model.
                  </p>
                )}
              </div>

              <div className="md:col-span-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 md:pt-4">
                <label className="inline-flex items-start gap-2.5 cursor-pointer text-[13px] text-zinc-300">
                  <input
                    type="checkbox"
                    checked={allowPersistentMemory}
                    onChange={(e) => setAllowPersistentMemory(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#1450D8] cursor-pointer"
                  />
                  <span>
                    Allow active session memory (explicit opt-in; off by default)
                  </span>
                </label>

                <span className="font-mono-label text-[10px] text-zinc-500 whitespace-nowrap tabular-nums">
                  {hasServerMemory
                    ? 'SESSION STORED IN MEMORY'
                    : 'EPHEMERAL TURN ONLY'}
                </span>
              </div>
            </div>

            {/* Conversation Thread or Empty Intro */}
            {messages.length === 0 ? (
              <div className="my-auto py-4 max-w-[700px]">
                <p className="font-mono-label text-[11px] font-semibold text-[#1450D8] mb-4">
                  A MOMENT FOR YOU
                </p>
                <h2 className="font-display font-bold text-[30px] sm:text-[40px] leading-[1.08] tracking-[-0.03em] text-white mb-4 text-balance">
                  Start where you are.
                </h2>
                <p className="text-[15.5px] leading-[1.65] text-zinc-400 mb-8 max-w-[560px]">
                  Speak or write in your own words. Sushruta listens before
                  advising, checks safety boundaries independently, and connects
                  you to verified human care whenever appropriate.
                </p>

                {llmMod?.status === 'stub' && (
                  <p className="mb-7 text-[13px] text-zinc-400 bg-white/[0.03] px-4 py-3">
                    Note: The backend response engine is currently running in{' '}
                    <span className="text-white font-medium">local_stub</span>{' '}
                    mode until a self-hosted Ollama model is connected.
                  </p>
                )}

                <div className="flex flex-col gap-2.5">
                  <p className="font-mono-label text-[10px] font-semibold text-zinc-500 mb-1">
                    OPTIONAL STARTING POINTS
                  </p>
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="text-left bg-white/[0.03] hover:bg-white/[0.07] px-5 py-3.5 text-[14.5px] text-zinc-300 hover:text-white transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-5 pb-2">
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const isSpeaking = speakingMessageId === msg.id;
                  const isSynthLoading = isSynthesizingId === msg.id;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isUser ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[760px] w-full sm:w-auto p-5 sm:p-6 ${
                          isUser
                            ? 'bg-[#1450D8] text-white'
                            : 'bg-white/[0.04] text-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-4 mb-2.5">
                          <span className="font-mono-label text-[10px] font-semibold opacity-80">
                            {isUser ? 'YOU' : 'SUSHRUTA'}
                            {!isUser && msg.modelBackend
                              ? ` · ${msg.modelBackend}`
                              : ''}
                          </span>

                          {!isUser && (
                            <button
                              type="button"
                              onClick={() => void handleSpeakMessage(msg)}
                              disabled={isSynthLoading}
                              className="font-mono-label text-[10px] font-semibold text-zinc-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              {isSpeaking ? (
                                <>
                                  <VolumeX className="w-3.5 h-3.5 text-[#60A5FA]" />
                                  <span>Stop voice</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5" />
                                  <span>
                                    {isSynthLoading ? 'Loading...' : 'Listen'}
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        <div className="text-[15px] sm:text-[15.5px] leading-[1.65] whitespace-pre-wrap">
                          {msg.text}
                        </div>

                        {/* Metadata row (unboxed, typographic separators) */}
                        {(msg.detectedLanguage ||
                          (msg.emotionalSignals &&
                            msg.emotionalSignals.length > 0)) && (
                          <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center gap-2 text-[12px] text-zinc-400">
                            {msg.detectedLanguage && (
                              <span>
                                Detected language: {msg.detectedLanguage}
                              </span>
                            )}
                            {msg.detectedLanguage &&
                              msg.emotionalSignals &&
                              msg.emotionalSignals.length > 0 && (
                                <span aria-hidden="true">·</span>
                              )}
                            {msg.emotionalSignals &&
                              msg.emotionalSignals.length > 0 && (
                                <span>
                                  Signals: {msg.emotionalSignals.join(', ')}
                                </span>
                              )}
                          </div>
                        )}

                        {/* Safety Disclaimer / Escalation Resources */}
                        {msg.safety?.disclaimer && (
                          <p className="mt-3 text-[12.5px] text-zinc-300 bg-black/40 p-3">
                            {msg.safety.disclaimer}
                          </p>
                        )}

                        {msg.supportResources &&
                          msg.supportResources.length > 0 && (
                            <div className="mt-4 bg-black/60 p-4 flex flex-col gap-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-mono-label text-[10px] font-semibold text-[#60A5FA]">
                                  {msg.safety?.requires_escalation
                                    ? 'IMMEDIATE HUMAN SUPPORT PATHWAYS'
                                    : 'VERIFIED CARE PATHWAYS'}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('healthcare')}
                                  className="text-[12px] text-white underline underline-offset-4 cursor-pointer"
                                >
                                  Open Healthcare Discovery
                                </button>
                              </div>
                              {msg.supportResources.map((res) => (
                                <div
                                  key={res.id}
                                  className="text-[13px] flex flex-col gap-0.5"
                                >
                                  <span className="font-medium text-white">
                                    {res.title}
                                  </span>
                                  <span className="text-zinc-300 inline-flex items-center gap-1.5">
                                    <PhoneCall className="w-3 h-3 text-[#1450D8]" />
                                    {res.contact} ({res.availability})
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                      </div>
                    </div>
                  );
                })}

                {(isChatLoading || isTranscribing) && (
                  <div className="flex flex-col items-start">
                    <div className="max-w-[760px] p-5 sm:p-6 bg-white/[0.04]">
                      <p className="font-mono-label text-[10px] font-semibold text-zinc-500 mb-2">
                        SUSHRUTA
                      </p>
                      <p className="text-[14.5px] text-zinc-300">
                        {isTranscribing
                          ? 'Transcribing audio locally...'
                          : 'Listening and organising thoughts...'}
                      </p>
                    </div>
                  </div>
                )}

                <div ref={threadEndRef} />
              </div>
            )}

            {/* Voice + Text Composer Footer */}
            <div className="flex flex-col gap-3 pt-2">
              {lastTranscript && (
                <div className="bg-white/[0.04] px-4 py-3 text-[12.5px] text-zinc-300 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Transcribed ({lastTranscript.status}) · Language:{' '}
                    <strong className="text-white">
                      {lastTranscript.detected_language}
                    </strong>
                    {lastTranscript.language_probability != null
                      ? ` (${Math.round(lastTranscript.language_probability * 100)}%)`
                      : ''}{' '}
                    · Provider: {lastTranscript.provider} ·{' '}
                    {lastTranscript.processing_duration_ms} ms
                  </span>
                  <button
                    type="button"
                    onClick={() => setLastTranscript(null)}
                    className="text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {(chatError || micNotice || ttsNotice) && (
                <div
                  role="alert"
                  className="bg-white/[0.05] border border-white/15 px-4 py-3 text-[13.5px] text-white flex items-start gap-2.5"
                >
                  <ShieldAlert className="w-4 h-4 text-[#1450D8] shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-1">
                    {chatError && <p>{chatError}</p>}
                    {micNotice && <p>{micNotice}</p>}
                    {ttsNotice && <p>{ttsNotice}</p>}
                  </div>
                </div>
              )}

              {/* Audio Input Bar (Record + Upload) */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white/[0.03] px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  {isRecording ? (
                    <button
                      type="button"
                      onClick={handleStopRecording}
                      className="h-10 px-4 bg-[#1450D8] text-white text-[13px] font-medium inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span className="tabular-nums">
                        Stop recording ({recordingSeconds}s)
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleStartRecording()}
                      disabled={isTranscribing || isChatLoading}
                      className="h-10 px-4 bg-white/[0.06] hover:bg-white/[0.12] text-white text-[13px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {asrMod?.status === 'unconfigured' ? (
                        <MicOff className="w-4 h-4 text-zinc-400" />
                      ) : (
                        <Mic className="w-4 h-4 text-[#1450D8]" />
                      )}
                      <span>Speak with microphone</span>
                    </button>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*,.wav,.mp3,.webm,.ogg,.m4a,.flac"
                    onChange={handleFileUpload}
                    className="hidden"
                    aria-label="Upload audio recording for transcription"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isRecording || isTranscribing}
                    className="h-10 px-3.5 bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 hover:text-white text-[13px] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload audio</span>
                  </button>
                </div>

                <span className="text-[11.5px] text-zinc-500">
                  {asrMod?.status === 'unconfigured'
                    ? 'Local ASR weights pending · audio not stored'
                    : 'Audio processed ephemerally · never stored'}
                </span>
              </div>

              {/* Text Input Form */}
              <form
                onSubmit={handleSubmit}
                className="flex items-stretch bg-white/[0.04] focus-within:bg-white/[0.07] transition-colors"
              >
                <label htmlFor="sushruta-agent-input" className="sr-only">
                  Write what is on your mind
                </label>
                <textarea
                  ref={inputRef}
                  id="sushruta-agent-input"
                  rows={2}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage(inputValue);
                    }
                  }}
                  placeholder="Write or speak what is on your mind..."
                  disabled={isChatLoading}
                  className="w-full resize-none bg-transparent px-4 sm:px-5 py-3.5 text-[15px] text-white placeholder:text-zinc-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isChatLoading}
                  aria-label="Send message to Sushruta"
                  className="px-5 sm:px-6 bg-[#1450D8] hover:bg-[#1142B5] disabled:bg-white/[0.04] disabled:text-zinc-600 text-white transition-colors cursor-pointer disabled:cursor-default flex items-center justify-center shrink-0"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </form>

              <p className="font-mono-label text-[10px] text-zinc-500 leading-[1.5]">
                SUSHRUTA IS AN AI COMPANION, NOT A DOCTOR, PSYCHOLOGIST, OR
                EMERGENCY SERVICE. IT NEVER DIAGNOSES OR PRESCRIBES MEDICATION.
                IN AN EMERGENCY, CONTACT A TRUSTED PERSON OR LOCAL EMERGENCY
                SERVICES.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
