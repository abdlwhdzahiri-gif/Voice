import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { formatTimecode, type AudioFxPreset } from "../types";

interface AudioWaveformPlayerProps {
  src: string;
  downloadUrl?: string;
  title?: string;
  initialDuration?: number;
  compact?: boolean;
}

const SPEEDS = [0.75, 0.9, 1, 1.15, 1.3];

const FX_PRESETS: Array<{ id: AudioFxPreset; label: string }> = [
  { id: "clean", label: "نقي" },
  { id: "broadcast", label: "دفء إذاعي" },
  { id: "cinema", label: "عمق سينمائي" },
  { id: "radio", label: "راديو" },
];

function createImpulseResponse(ctx: AudioContext, duration = 1.6, decay = 2.6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const channelData = impulse.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

export function AudioWaveformPlayer({
  src,
  downloadUrl,
  title,
  initialDuration = 0,
  compact = false,
}: AudioWaveformPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const lowFilterRef = useRef<BiquadFilterNode | null>(null);
  const highFilterRef = useRef<BiquadFilterNode | null>(null);
  const midFilterRef = useRef<BiquadFilterNode | null>(null);
  const dryGainRef = useRef<GainNode | null>(null);
  const wetGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(initialDuration);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [fxPreset, setFxPreset] = useState<AudioFxPreset>("clean");
  const [liveLevels, setLiveLevels] = useState<number[] | null>(null);

  const barCount = compact ? 36 : 56;

  // Deterministic resting waveform bars keyed by audio URL
  const baseBars = useMemo(() => {
    let seed = 0;
    for (let i = 0; i < src.length; i += 1) {
      seed = (seed * 31 + src.charCodeAt(i)) % 100000;
    }
    return Array.from({ length: barCount }, (_, idx) => {
      const wave =
        Math.sin(idx * 0.42 + seed * 0.01) * 0.35 +
        Math.cos(idx * 0.87 + seed * 0.03) * 0.25 +
        0.5;
      return Math.round(Math.max(0.18, Math.min(1, wave)) * 100);
    });
  }, [src, barCount]);

  const applyFxSettings = (preset: AudioFxPreset) => {
    const low = lowFilterRef.current;
    const mid = midFilterRef.current;
    const high = highFilterRef.current;
    const dry = dryGainRef.current;
    const wet = wetGainRef.current;
    if (!low || !mid || !high || !dry || !wet) return;

    if (preset === "clean") {
      low.type = "lowshelf";
      low.frequency.value = 180;
      low.gain.value = 0;
      mid.type = "peaking";
      mid.frequency.value = 1600;
      mid.Q.value = 1;
      mid.gain.value = 0;
      high.type = "highshelf";
      high.frequency.value = 4200;
      high.gain.value = 0;
      dry.gain.value = 1;
      wet.gain.value = 0;
    } else if (preset === "broadcast") {
      low.type = "lowshelf";
      low.frequency.value = 190;
      low.gain.value = 4.5;
      mid.type = "peaking";
      mid.frequency.value = 2600;
      mid.Q.value = 1.2;
      mid.gain.value = 2.5;
      high.type = "highshelf";
      high.frequency.value = 5000;
      high.gain.value = 2;
      dry.gain.value = 1;
      wet.gain.value = 0.04;
    } else if (preset === "cinema") {
      low.type = "lowshelf";
      low.frequency.value = 140;
      low.gain.value = 3;
      mid.type = "peaking";
      mid.frequency.value = 1800;
      mid.Q.value = 1;
      mid.gain.value = 1.5;
      high.type = "highshelf";
      high.frequency.value = 6000;
      high.gain.value = 1.2;
      dry.gain.value = 0.88;
      wet.gain.value = 0.24;
    } else {
      low.type = "highpass";
      low.frequency.value = 480;
      low.gain.value = 0;
      mid.type = "peaking";
      mid.frequency.value = 1400;
      mid.Q.value = 1.8;
      mid.gain.value = 5;
      high.type = "lowpass";
      high.frequency.value = 3400;
      high.gain.value = 0;
      dry.gain.value = 1;
      wet.gain.value = 0.02;
    }
  };

  const ensureAudioGraph = () => {
    const el = audioRef.current;
    if (!el || sourceNodeRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(el);
      const low = ctx.createBiquadFilter();
      const mid = ctx.createBiquadFilter();
      const high = ctx.createBiquadFilter();
      const dry = ctx.createGain();
      const wet = ctx.createGain();
      const convolver = ctx.createConvolver();
      convolver.buffer = createImpulseResponse(ctx, 1.5, 2.5);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;

      source.connect(low);
      low.connect(mid);
      mid.connect(high);
      high.connect(dry);
      high.connect(convolver);
      convolver.connect(wet);
      dry.connect(analyser);
      wet.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      sourceNodeRef.current = source;
      lowFilterRef.current = low;
      midFilterRef.current = mid;
      highFilterRef.current = high;
      dryGainRef.current = dry;
      wetGainRef.current = wet;
      analyserRef.current = analyser;
      applyFxSettings(fxPreset);
    } catch {
      // Fallback to native HTML5 playback if Web Audio is unavailable
    }
  };

  useEffect(() => {
    applyFxSettings(fxPreset);
  }, [fxPreset]);

  useEffect(() => {
    if (!isPlaying || !analyserRef.current) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setLiveLevels(null);
      return;
    }

    const analyser = analyserRef.current;
    const data = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      analyser.getByteFrequencyData(data);
      const levels: number[] = [];
      for (let i = 0; i < barCount; i += 1) {
        const binIndex = Math.min(data.length - 1, Math.floor((i / barCount) * (data.length * 0.75)));
        const normalized = data[binIndex] / 255;
        levels.push(Math.round(Math.max(16, normalized * 100)));
      }
      setLiveLevels(levels);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, barCount]);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(initialDuration);
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
      el.load();
    }
  }, [src, initialDuration]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      ensureAudioGraph();
      if (audioCtxRef.current?.state === "suspended") {
        await audioCtxRef.current.resume().catch(() => {});
      }
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const toggleMute = () => {
    const el = audioRef.current;
    if (!el) return;
    el.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const cycleSpeed = () => {
    const el = audioRef.current;
    const currentIndex = SPEEDS.indexOf(playbackRate);
    const nextRate = SPEEDS[(currentIndex + 1) % SPEEDS.length];
    setPlaybackRate(nextRate);
    if (el) {
      el.playbackRate = nextRate;
    }
  };

  const handleSeek = (ratio: number) => {
    const el = audioRef.current;
    if (!el || !duration) return;
    const target = Math.max(0, Math.min(duration, ratio * duration));
    el.currentTime = target;
    setCurrentTime(target);
  };

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const displayedBars = liveLevels ?? baseBars;

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        crossOrigin="anonymous"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {title ? (
        <div className="flex items-center justify-between gap-4">
          <p className="truncate text-sm font-medium text-[#F4F4F5]">{title}</p>
          <span className="font-mono text-xs tabular-nums text-[#A1A1AA] shrink-0" dir="ltr">
            {formatTimecode(currentTime)} / {formatTimecode(duration)}
          </span>
        </div>
      ) : null}

      {/* Interactive waveform scrubber / live spectrum visualizer */}
      <div
        dir="ltr"
        role="slider"
        tabIndex={0}
        aria-label="شريط تقديم الصوت"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = (e.clientX - rect.left) / rect.width;
          handleSeek(ratio);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") handleSeek(progressRatio + 0.05);
          if (e.key === "ArrowLeft") handleSeek(progressRatio - 0.05);
          if (e.key === " ") {
            e.preventDefault();
            void togglePlay();
          }
        }}
        className={`flex w-full cursor-pointer items-center justify-between gap-[3px] rounded-lg bg-[#09090B] px-3 ${
          compact ? "h-12" : "h-20"
        }`}
      >
        {displayedBars.map((heightPct, idx) => {
          const barPos = idx / displayedBars.length;
          const isActive = barPos <= progressRatio;
          return (
            <span
              key={idx}
              style={{ height: `${heightPct}%` }}
              className={`flex-1 rounded-full transition-[height,background-color] duration-100 ${
                isActive || (isPlaying && heightPct > 35)
                  ? "bg-[#D99B26]"
                  : "bg-[#27272A] hover:bg-[#3F3F46]"
              }`}
            />
          );
        })}
      </div>

      {/* Studio FX Preset Bar (shown in full stage player) */}
      {!compact ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="ml-1 text-[11px] text-[#71717A]">طابع الاستماع:</span>
          {FX_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setFxPreset(preset.id)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                fxPreset === preset.id
                  ? "bg-[#27272A] text-[#EAB308]"
                  : "text-[#A1A1AA] hover:text-[#F4F4F5]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      ) : null}

      {/* Controls row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-label={isPlaying ? "إيقاف مؤقت" : "تشغيل الصوت"}
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D99B26] text-[#09090B] cursor-pointer transition-colors hover:bg-[#EAB308]"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? "إلغاء كتم الصوت" : "كتم الصوت"}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#27272A] bg-[#18181B] text-[#E4E4E7] cursor-pointer transition-colors hover:bg-[#27272A]"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={cycleSpeed}
            aria-label="تغيير سرعة التشغيل"
            className="h-10 rounded-lg border border-[#27272A] bg-[#18181B] px-3 font-mono text-xs font-medium tabular-nums text-[#E4E4E7] cursor-pointer transition-colors hover:bg-[#27272A]"
            dir="ltr"
          >
            {playbackRate}x
          </button>
        </div>

        <div className="flex items-center gap-3">
          {!title ? (
            <span className="font-mono text-xs tabular-nums text-[#A1A1AA]" dir="ltr">
              {formatTimecode(currentTime)} / {formatTimecode(duration)}
            </span>
          ) : null}

          <a
            href={downloadUrl || `${src}?download=1`}
            download
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#27272A] bg-[#18181B] px-4 text-xs font-medium text-[#F4F4F5] whitespace-nowrap shrink-0 transition-colors hover:bg-[#27272A]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>تنزيل WAV</span>
          </a>
        </div>
      </div>
    </div>
  );
}
