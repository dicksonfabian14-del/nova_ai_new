import { useState, useRef, type FormEvent } from 'react';
import {
  Volume2,
  Mic,
  Download,
  Upload,
  RefreshCw,
  AlertTriangle,
  Radio,
  Square,
} from 'lucide-react';
import { useNovaTheme } from '../../context/ThemeContext';
import type { ModelRegistryEntry, RoleModelPreferences } from '../../types/nova';
import { readFileAsAttachment } from '../../utils/fileReader';
import { WatermarkLayer } from '../WatermarkLayer';
import { ThemeMotif } from '../ThemeMotif';

interface VoiceStudioProps {
  models: ModelRegistryEntry[];
  initialPrompt?: string;
  preferences?: RoleModelPreferences;
}

const VOICES = [
  { id: 'Kore', desc: 'Crisp, balanced narrator' },
  { id: 'Puck', desc: 'Energetic, bright host' },
  { id: 'Charon', desc: 'Deep, authoritative anchor' },
  { id: 'Fenrir', desc: 'Warm, grounded storyteller' },
  { id: 'Zephyr', desc: 'Calm, articulate guide' },
];

export function VoiceStudio({ models, initialPrompt = '', preferences }: VoiceStudioProps) {
  const theme = useNovaTheme('aurora-pulse');
  const [tab, setTab] = useState<'assistant' | 'tts' | 'transcribe'>('assistant');
  const [text, setText] = useState(
    initialPrompt ||
      'Welcome to NOVA AI. Your morning intelligence brief is calibrated and ready for review.'
  );
  const [voiceName, setVoiceName] = useState('Kore');
  const [style, setStyle] = useState('Clear, warm, authoritative studio narrator');
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [audioFileName, setAudioFileName] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  // Voice Assistant Live Loop state
  const [recording, setRecording] = useState(false);
  const [assistantStage, setAssistantStage] = useState<
    'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking'
  >('idle');
  const [turns, setTurns] = useState<
    Array<{ id: string; userTranscript: string; reply: string; audioUrl?: string }>
  >([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const ttsModel =
    models.find((m) => m.id === 'gemini-3.8-flash-tts' && m.enabled) ??
    models.find((m) => m.id === 'gemini-3.8-flash-lite-tts');
  const transcribeModel = models.find((m) => m.id === 'gemini-3.5-transcribe');

  const stopAssistantAudio = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
    setAssistantStage('idle');
  };

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        resolve(res.split(',')[1] || '');
      };
      reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
      reader.readAsDataURL(blob);
    });

  const runVoiceAssistantTurn = async (audioBlob: Blob, mimeType: string) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);

    try {
      setAssistantStage('transcribing');
      const dataBase64 = await blobToBase64(audioBlob);
      const trRes = await fetch('/api/nova/voice/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          dataBase64,
          mimeType: mimeType || 'audio/webm',
          prompt: 'Transcribe the user voice message concisely and accurately.',
        }),
      });
      const trData = await trRes.json();
      if (!trRes.ok) throw new Error(trData?.error || 'Voice transcription failed.');
      const spokenText = String(trData.transcript || '').trim();
      if (!spokenText) throw new Error('No speech detected in microphone recording.');

      setAssistantStage('thinking');
      const aiRes = await fetch('/api/nova/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          toolId: 'writing',
          prompt: `Respond conversationally and concisely (2-4 clear sentences suitable for spoken playback) to this spoken user inquiry:\n"${spokenText}"`,
          options: { mode: 'Conversational Reply', format: 'Spoken Assistant' },
          preferences,
        }),
      });
      const aiData = await aiRes.json();
      if (!aiRes.ok) throw new Error(aiData?.error || 'Assistant reply failed.');
      const replyText = String(aiData.result?.text || '').trim();

      setAssistantStage('speaking');
      const ttsRes = await fetch('/api/nova/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ text: replyText.slice(0, 1200), voiceName, style }),
      });
      const ttsData = await ttsRes.json();
      if (!ttsRes.ok) throw new Error(ttsData?.error || 'Speech reply failed.');

      const turnId = `trn-${Date.now()}`;
      setTurns((prev) => [
        { id: turnId, userTranscript: spokenText, reply: replyText, audioUrl: ttsData.audioDataUrl },
        ...prev,
      ]);

      const audio = new Audio(ttsData.audioDataUrl);
      activeAudioRef.current = audio;
      audio.onended = () => {
        setAssistantStage('idle');
        activeAudioRef.current = null;
      };
      await audio.play().catch(() => {
        setAssistantStage('idle');
      });
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setError(err instanceof Error ? err.message : 'Voice Assistant turn failed.');
      }
      setAssistantStage('idle');
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    stopAssistantAudio();
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is unavailable in this browser environment. Use Audio Transcribe upload instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        void runVoiceAssistantTurn(blob, mime);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setAssistantStage('listening');
    } catch {
      setError('Microphone permission denied or no audio device detected. Grant mic access in browser settings or upload an audio clip.');
      setAssistantStage('idle');
    }
  };

  const handleSynthesize = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/nova/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceName, style }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Voice synthesis failed.');
      setAudioDataUrl(data.audioDataUrl);
      setLatencyMs(data.latencyMs ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate speech.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTranscribeFile = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setIsLoading(true);
    setError(null);
    setAudioFileName(file.name);
    try {
      const att = await readFileAsAttachment(file);
      const res = await fetch('/api/nova/voice/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataBase64: att.dataBase64,
          mimeType: att.mimeType || 'audio/mp3',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Audio transcription failed.');
      setTranscript(data.transcript);
      setLatencyMs(data.latencyMs ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to transcribe audio.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Aurora Borealis Pulse — Bioluminescent Arctic Acoustic Dark Theme */}
      <div
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 backdrop-blur-xl"
        style={{
          background: theme.surfaceBackground,
          border: `1px solid ${theme.cardBorder}`,
          boxShadow: theme.cardShadow,
        }}
      >
        <WatermarkLayer themeId={theme.id} />
        <ThemeMotif theme={theme} />

        <div
          className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b pb-5"
          style={{ borderColor: theme.cardBorder }}
        >
          <div>
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
              style={{ color: theme.accentHex }}
            >
              {theme.name}
            </p>
            <h1 className="font-display text-2xl font-bold" style={{ color: theme.primaryText }}>
              Voice Studio &amp; Assistant
            </h1>
            <p className="mt-1 text-sm" style={{ color: theme.secondaryText }}>
              Conversational voice loop, speech synthesis ({ttsModel?.displayName ?? 'Gemini 3.8 Flash Lite TTS'}), and transcription ({transcribeModel?.displayName ?? 'Gemini 3.5 Transcribe'}).
            </p>
          </div>

          <div
            className="flex flex-wrap rounded-xl border p-1"
            style={{ backgroundColor: theme.inputBg, borderColor: theme.cardBorder }}
          >
            <button
              type="button"
              onClick={() => setTab('assistant')}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: tab === 'assistant' ? theme.chipBg : 'transparent',
                color: tab === 'assistant' ? theme.primaryText : theme.secondaryText,
              }}
            >
              <Radio className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
              <span>Voice Assistant</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('tts')}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: tab === 'tts' ? theme.chipBg : 'transparent',
                color: tab === 'tts' ? theme.primaryText : theme.secondaryText,
              }}
            >
              <Volume2 className="h-3.5 w-3.5" style={{ color: theme.secondaryAccentHex }} aria-hidden="true" />
              <span>Speech Synthesis</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('transcribe')}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: tab === 'transcribe' ? theme.chipBg : 'transparent',
                color: tab === 'transcribe' ? theme.primaryText : theme.secondaryText,
              }}
            >
              <Mic className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
              <span>Audio Transcribe</span>
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-6">
          {tab === 'assistant' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div
                className="space-y-4 rounded-2xl border p-6 text-center backdrop-blur-md lg:col-span-5"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
              >
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.accentHex }}>
                  {assistantStage === 'idle'
                    ? 'Ready for Voice Turn'
                    : assistantStage === 'listening'
                      ? 'Listening via Microphone...'
                      : assistantStage === 'transcribing'
                        ? 'Transcribing Speech...'
                        : assistantStage === 'thinking'
                          ? 'Generating NOVA Reply...'
                          : 'Speaking WAV Reply...'}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={assistantStage !== 'idle' && assistantStage !== 'listening'}
                    onClick={() => void toggleRecording()}
                    className={`inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all disabled:opacity-55 ${
                      recording ? 'bg-rose-600 hover:bg-rose-700' : 'hover:brightness-110'
                    }`}
                    style={!recording ? { background: theme.ctaStyle } : undefined}
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    <span>{recording ? 'Stop & Send Turn' : 'Hold / Click to Speak'}</span>
                  </button>

                  {assistantStage !== 'idle' && (
                    <button
                      type="button"
                      onClick={stopAssistantAudio}
                      className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-500/40 bg-rose-950/70 px-4 py-3.5 text-xs font-semibold text-rose-200"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>Interrupt / Stop</span>
                    </button>
                  )}
                </div>

                <div className="pt-2 text-left">
                  <label
                    htmlFor="va-voice"
                    className="block text-xs font-semibold"
                    style={{ color: theme.secondaryText }}
                  >
                    Assistant Voice Persona
                  </label>
                  <select
                    id="va-voice"
                    value={voiceName}
                    onChange={(e) => setVoiceName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    {VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id} — {v.desc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                className="space-y-3 rounded-2xl border p-5 backdrop-blur-md lg:col-span-7"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
              >
                <h2 className="font-display text-sm font-bold" style={{ color: theme.primaryText }}>
                  Voice Conversation History ({turns.length})
                </h2>
                {turns.length === 0 ? (
                  <p className="py-10 text-center text-xs" style={{ color: theme.secondaryText }}>
                    Start a voice turn to transcribe your microphone input, generate a spoken response, and inspect audio playback here.
                  </p>
                ) : (
                  <div className="max-h-[380px] space-y-3 overflow-y-auto">
                    {turns.map((t) => (
                      <div
                        key={t.id}
                        className="space-y-2 rounded-xl border p-4 text-xs"
                        style={{ backgroundColor: theme.inputBg, borderColor: theme.chipBorder }}
                      >
                        <p className="font-semibold" style={{ color: theme.primaryText }}>
                          You: {t.userTranscript}
                        </p>
                        <p style={{ color: theme.secondaryText }}>NOVA: {t.reply}</p>
                        {t.audioUrl && <audio controls src={t.audioUrl} className="w-full pt-1" />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'tts' && (
            <form onSubmit={handleSynthesize} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div>
                  <span className="block text-xs font-semibold" style={{ color: theme.secondaryText }}>
                    Voice Persona
                  </span>
                  <div className="mt-2 grid grid-cols-1 gap-2">
                    {VOICES.map((v) => {
                      const active = voiceName === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setVoiceName(v.id)}
                          className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors"
                          style={{
                            backgroundColor: active ? theme.chipBg : theme.inputBg,
                            borderColor: active ? theme.accentHex : theme.cardBorder,
                            color: active ? theme.primaryText : theme.secondaryText,
                          }}
                        >
                          <span className="font-bold" style={{ color: theme.primaryText }}>
                            {v.id}
                          </span>
                          <span>{v.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="voice-style"
                    className="block text-xs font-semibold"
                    style={{ color: theme.secondaryText }}
                  >
                    Delivery Style
                  </label>
                  <input
                    id="voice-style"
                    type="text"
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-4 lg:col-span-7">
                <div>
                  <label
                    htmlFor="voice-script"
                    className="block text-xs font-semibold"
                    style={{ color: theme.secondaryText }}
                  >
                    Narration Script
                  </label>
                  <textarea
                    id="voice-script"
                    rows={6}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border p-4 text-sm leading-relaxed focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span
                    className="font-mono text-xs tabular-nums"
                    style={{ color: theme.secondaryText }}
                  >
                    {text.length} / 3000 chars {latencyMs ? `· ${latencyMs} ms` : ''}
                  </span>
                  <button
                    type="submit"
                    disabled={isLoading || !text.trim()}
                    className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-55"
                    style={{ background: theme.ctaStyle }}
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Generating WAV...</span>
                      </>
                    ) : (
                      <span>Synthesize Speech</span>
                    )}
                  </button>
                </div>

                {audioDataUrl && (
                  <div
                    className="rounded-2xl border p-5 backdrop-blur-md"
                    style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-semibold" style={{ color: theme.primaryText }}>
                        Synthesized Audio ({voiceName})
                      </p>
                      <a
                        href={audioDataUrl}
                        download={`nova-voice-${voiceName.toLowerCase()}.wav`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                        style={{ color: theme.accentHex }}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download WAV</span>
                      </a>
                    </div>
                    <audio controls src={audioDataUrl} className="mt-3 w-full" />
                  </div>
                )}
              </div>
            </form>
          )}

          {tab === 'transcribe' && (
            <div className="space-y-5">
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                onChange={(e) => void handleTranscribeFile(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                disabled={isLoading}
                className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center transition-colors hover:brightness-110"
                style={{
                  backgroundColor: theme.panelBg,
                  borderColor: theme.accentHex,
                }}
              >
                <Upload className="h-7 w-7" style={{ color: theme.accentHex }} aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold" style={{ color: theme.primaryText }}>
                  {isLoading
                    ? `Transcribing ${audioFileName}...`
                    : 'Upload an audio recording (.mp3, .wav, .webm, .m4a)'}
                </p>
                <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                  Routed to {transcribeModel?.displayName ?? 'Gemini 3.5 Transcribe'}
                </p>
              </button>

              {transcript && (
                <div
                  className="rounded-2xl border p-5 backdrop-blur-md"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                    Transcript · {audioFileName} {latencyMs ? `· ${latencyMs} ms` : ''}
                  </p>
                  <p
                    className="mt-2 whitespace-pre-wrap text-sm leading-relaxed"
                    style={{ color: theme.primaryText }}
                  >
                    {transcript}
                  </p>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/75 p-3.5 text-xs text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
