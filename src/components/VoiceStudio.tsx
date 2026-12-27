import { useEffect, useState } from "react";
import { ArrowLeftRight, Clock, Loader2, Mic, Plus, RotateCcw, Search, Trash2, Wand2 } from "lucide-react";
import {
  buildSculptedStylePrompt,
  DIALOGUE_TEMPLATES,
  DICTION_OPTIONS,
  EMOTION_OPTIONS,
  ENERGY_OPTIONS,
  estimateSpeechDurationSec,
  formatBytes,
  LANGUAGE_OPTIONS,
  PACE_OPTIONS,
  PITCH_OPTIONS,
  STUDIO_ASSETS,
  VOCAL_CUES,
  VOICE_CATEGORIES,
  VOICE_DURATION_OPTIONS,
  VOICE_PROFILES,
  type DialogueLine,
  type DialogueTemplate,
  type MediaCreation,
  type TtsMode,
  type VoiceCategory,
  type VoiceDurationOption,
  type VoiceId,
  type VoiceProfile,
  type VoiceSculptState,
} from "../types";
import { AudioWaveformPlayer } from "./AudioWaveformPlayer";

const CUSTOM_VOICES_KEY = "sada_ruya_custom_voices_v1";

interface VoiceStudioProps {
  onCreated: (item: MediaCreation) => void;
  recentAudios: MediaCreation[];
  onNotify: (message: string, tone?: "success" | "error") => void;
  remixSource?: MediaCreation | null;
  onClearRemix?: () => void;
}

const DEFAULT_PERSONA_ID = "shonen_ninja_hero";
const DEFAULT_SCULPT: VoiceSculptState = {
  emotion: "default",
  pace: "default",
  pitch: "default",
  energy: "default",
  diction: "default",
};

function loadCustomVoices(): VoiceProfile[] {
  try {
    const raw = localStorage.getItem(CUSTOM_VOICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getProfileById(allProfiles: VoiceProfile[], id: string): VoiceProfile {
  return allProfiles.find((v) => v.id === id) ?? VOICE_PROFILES[0];
}

function makeInitialDialogue(allProfiles: VoiceProfile[]): DialogueLine[] {
  const tpl = DIALOGUE_TEMPLATES[0];
  const p1 = getProfileById(allProfiles, tpl.speakerOnePersonaId);
  const p2 = getProfileById(allProfiles, tpl.speakerTwoPersonaId);
  return tpl.lines.map((line, idx) => {
    const isOne = line.speaker === 1;
    const prof = isOne ? p1 : p2;
    return {
      id: `line-${idx + 1}`,
      speaker: isOne ? tpl.speakerOneName : tpl.speakerTwoName,
      voice: prof.baseVoice,
      personaId: prof.id,
      style: prof.stylePrompt ?? "Natural expressive tone",
      text: line.text,
    };
  });
}

export function VoiceStudio({
  onCreated,
  recentAudios,
  onNotify,
  remixSource,
  onClearRemix,
}: VoiceStudioProps) {
  const [customVoices, setCustomVoices] = useState<VoiceProfile[]>(() => loadCustomVoices());
  const allProfiles = [...customVoices, ...VOICE_PROFILES];

  const defaultPersona = getProfileById(allProfiles, DEFAULT_PERSONA_ID);

  const [mode, setMode] = useState<TtsMode>("expressive");
  const [title, setTitle] = useState("");
  const [text, setText] = useState(defaultPersona.sampleText);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>(defaultPersona.id);
  const [voiceCategory, setVoiceCategory] = useState<VoiceCategory>("girls");
  const [voiceSearch, setVoiceSearch] = useState("");
  const [language, setLanguage] = useState("auto");
  const [targetDuration, setTargetDuration] = useState<VoiceDurationOption>("auto");
  const [style, setStyle] = useState(defaultPersona.stylePrompt ?? "");
  const [sculpt, setSculpt] = useState<VoiceSculptState>(DEFAULT_SCULPT);
  const [showSculptor, setShowSculptor] = useState(true);
  const [showDesigner, setShowDesigner] = useState(false);
  const [designIdea, setDesignIdea] = useState("");
  const [isDesigning, setIsDesigning] = useState(false);

  const [lines, setLines] = useState<DialogueLine[]>(() => makeInitialDialogue(VOICE_PROFILES));
  const [speakerOneName, setSpeakerOneName] = useState(DIALOGUE_TEMPLATES[0].speakerOneName);
  const [speakerOnePersonaId, setSpeakerOnePersonaId] = useState(
    DIALOGUE_TEMPLATES[0].speakerOnePersonaId,
  );
  const [speakerTwoName, setSpeakerTwoName] = useState(DIALOGUE_TEMPLATES[0].speakerTwoName);
  const [speakerTwoPersonaId, setSpeakerTwoPersonaId] = useState(
    DIALOGUE_TEMPLATES[0].speakerTwoPersonaId,
  );
  const [dialogueIdea, setDialogueIdea] = useState("");

  const [isGenerating, setIsGenerating] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isDiacritizing, setIsDiacritizing] = useState(false);
  const [isFittingDuration, setIsFittingDuration] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentAudio, setCurrentAudio] = useState<MediaCreation | null>(recentAudios[0] ?? null);
  const [boothImgFailed, setBoothImgFailed] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_VOICES_KEY, JSON.stringify(customVoices.slice(0, 30)));
    } catch {
      // Ignore storage quota errors
    }
  }, [customVoices]);

  useEffect(() => {
    if (!remixSource || remixSource.kind !== "audio") return;
    setMode(remixSource.ttsMode === "dialogue" ? "expressive" : remixSource.ttsMode ?? "expressive");
    setTitle(remixSource.title);
    setText(remixSource.prompt);
    if (remixSource.style) {
      setStyle(remixSource.style);
    }
    if (remixSource.voiceLabel) {
      const matched = allProfiles.find((p) => p.nameAr === remixSource.voiceLabel);
      if (matched) {
        setSelectedPersonaId(matched.id);
        setVoiceCategory(matched.category);
      }
    }
    setCurrentAudio(remixSource);
    onClearRemix?.();
    onNotify("تم تحميل المقطع للتعديل وإعادة التوليد.", "success");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remixSource]);

  const selectedProfile = getProfileById(allProfiles, selectedPersonaId);

  const filteredVoices = allProfiles.filter((profile) => {
    if (voiceCategory !== "all" && profile.category !== voiceCategory) return false;
    if (!voiceSearch.trim()) return true;
    const q = voiceSearch.trim().toLowerCase();
    return (
      profile.nameAr.toLowerCase().includes(q) ||
      profile.toneAr.toLowerCase().includes(q) ||
      profile.bestForAr.toLowerCase().includes(q)
    );
  });

  const handleSelectPersona = (profile: VoiceProfile) => {
    setSelectedPersonaId(profile.id);
    setStyle(profile.stylePrompt ?? "");
  };

  const handleDeleteCustomVoice = (id: string) => {
    setCustomVoices((prev) => prev.filter((v) => v.id !== id));
    if (selectedPersonaId === id) {
      setSelectedPersonaId(DEFAULT_PERSONA_ID);
      setStyle(getProfileById(VOICE_PROFILES, DEFAULT_PERSONA_ID).stylePrompt ?? "");
    }
    onNotify("تم حذف الصوت المخصص.", "success");
  };

  const handleDesignCustomVoice = async () => {
    if (!designIdea.trim()) return;
    setIsDesigning(true);
    setError(null);
    try {
      const res = await fetch("/api/script/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "voice_design", idea: designIdea.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذر تصميم الصوت.");
      }
      const d = data.voiceDesign;
      const validBase: VoiceId =
        d?.baseVoice === "Kore" ||
        d?.baseVoice === "Puck" ||
        d?.baseVoice === "Charon" ||
        d?.baseVoice === "Fenrir" ||
        d?.baseVoice === "Zephyr"
          ? d.baseVoice
          : "Puck";

      const newProfile: VoiceProfile = {
        id: `custom_${Date.now()}`,
        baseVoice: validBase,
        nameAr: String(d?.nameAr || "صوت مخصص").slice(0, 32),
        toneAr: String(d?.toneAr || "طابع مصمم").slice(0, 32),
        bestForAr: designIdea.trim().slice(0, 60),
        category: "custom",
        stylePrompt: String(d?.stylePrompt || "").trim(),
        sampleText: String(d?.sampleText || "أهلاً بك! هذه تجربة لصوتي المخصص الجديد.").trim(),
        isCustom: true,
      };

      setCustomVoices((prev) => [newProfile, ...prev]);
      setVoiceCategory("custom");
      setSelectedPersonaId(newProfile.id);
      setStyle(newProfile.stylePrompt ?? "");
      setText(newProfile.sampleText);
      setTitle(newProfile.nameAr);
      setDesignIdea("");
      setShowDesigner(false);
      onNotify(`تم حفظ صوت «${newProfile.nameAr}» ضمن أصواتك.`, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذر تصميم الصوت.";
      setError(msg);
      onNotify(msg, "error");
    } finally {
      setIsDesigning(false);
    }
  };

  const handleUseSampleLine = () => {
    setText(selectedProfile.sampleText);
    setTitle(selectedProfile.nameAr);
  };

  const insertCueInText = (tag: string) => {
    setText((prev) => `${prev}${prev.endsWith(" ") || prev.length === 0 ? "" : " "}${tag} `);
  };

  const insertCueInLine = (lineId: string, tag: string) => {
    setLines((prev) =>
      prev.map((line) =>
        line.id === lineId
          ? {
              ...line,
              text: `${line.text}${line.text.endsWith(" ") || line.text.length === 0 ? "" : " "}${tag} `,
            }
          : line,
      ),
    );
  };

  const applyDialogueTemplate = (tpl: DialogueTemplate) => {
    const p1 = getProfileById(allProfiles, tpl.speakerOnePersonaId);
    const p2 = getProfileById(allProfiles, tpl.speakerTwoPersonaId);
    setSpeakerOneName(tpl.speakerOneName);
    setSpeakerOnePersonaId(p1.id);
    setSpeakerTwoName(tpl.speakerTwoName);
    setSpeakerTwoPersonaId(p2.id);
    setTitle(tpl.label);
    setLines(
      tpl.lines.map((line, idx) => {
        const isOne = line.speaker === 1;
        const prof = isOne ? p1 : p2;
        return {
          id: `line-${Date.now()}-${idx}`,
          speaker: isOne ? tpl.speakerOneName : tpl.speakerTwoName,
          voice: prof.baseVoice,
          personaId: prof.id,
          style: prof.stylePrompt ?? "Natural expressive tone",
          text: line.text,
        };
      }),
    );
    onNotify(`تم تحميل قالب «${tpl.label}».`, "success");
  };

  const handleSwapSpeakers = () => {
    const oldOneName = speakerOneName;
    const oldTwoName = speakerTwoName;
    setSpeakerOneName(oldTwoName);
    setSpeakerTwoName(oldOneName);
    setSpeakerOnePersonaId(speakerTwoPersonaId);
    setSpeakerTwoPersonaId(speakerOnePersonaId);
  };

  const addDialogueLine = (speakerSlot: 1 | 2) => {
    const isOne = speakerSlot === 1;
    const profile = getProfileById(allProfiles, isOne ? speakerOnePersonaId : speakerTwoPersonaId);
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        speaker: isOne ? speakerOneName || "المتحدث الأول" : speakerTwoName || "المتحدث الثاني",
        voice: profile.baseVoice,
        personaId: profile.id,
        style: profile.stylePrompt ?? "Natural expressive tone",
        text: "",
      },
    ]);
  };

  const removeDialogueLine = (id: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
  };

  const handleDiacritize = async () => {
    if (!text.trim()) return;
    setIsDiacritizing(true);
    setError(null);
    try {
      const res = await fetch("/api/script/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "diacritics", idea: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذر تشكيل النص.");
      }
      if (typeof data.text === "string" && data.text.trim()) {
        setText(data.text.trim());
        onNotify("تم ضبط تشكيل النص لنطق عربي أوضح.", "success");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذر تشكيل النص.";
      setError(msg);
      onNotify(msg, "error");
    } finally {
      setIsDiacritizing(false);
    }
  };

  const handleEnhanceNarration = async () => {
    if (!text.trim()) return;
    setIsEnhancing(true);
    setError(null);
    try {
      const res = await fetch("/api/script/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "narration_script",
          idea: `${text}\n(الشخصية الصوتية المختارة: ${selectedProfile.nameAr} — ${selectedProfile.toneAr})`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذر تحسين النص.");
      }
      if (typeof data.text === "string" && data.text.trim()) {
        setText(data.text.trim());
        onNotify("تمت صياغة النص بما يناسب طابع الشخصية.", "success");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذر تحسين النص.";
      setError(msg);
      onNotify(msg, "error");
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleFitDuration = async () => {
    if (!text.trim() || targetDuration === "auto") return;
    const option = VOICE_DURATION_OPTIONS.find((opt) => opt.id === targetDuration);
    if (!option || !option.seconds) return;
    setIsFittingDuration(true);
    setError(null);
    try {
      const res = await fetch("/api/script/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "fit_duration",
          idea: text,
          targetSeconds: option.seconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذر ضبط النص على المدة المطلوبة.");
      }
      if (typeof data.text === "string" && data.text.trim()) {
        setText(data.text.trim());
        onNotify(`تم ضبط طول النص ليقارب ${option.label}.`, "success");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذر ضبط النص.";
      setError(msg);
      onNotify(msg, "error");
    } finally {
      setIsFittingDuration(false);
    }
  };

  const handleGenerateDialogueScript = async () => {
    const p1 = getProfileById(allProfiles, speakerOnePersonaId);
    const p2 = getProfileById(allProfiles, speakerTwoPersonaId);
    const idea =
      dialogueIdea.trim() ||
      `حوار قصير وحماسي بين ${speakerOneName} (${p1.nameAr}) و${speakerTwoName} (${p2.nameAr})`;
    setIsEnhancing(true);
    setError(null);
    try {
      const res = await fetch("/api/script/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "dialogue_script", idea }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذر كتابة الحوار.");
      }
      if (Array.isArray(data.lines) && data.lines.length > 0) {
        const firstSpeaker = String(data.lines[0]?.speaker || speakerOneName).trim();
        const secondFound = data.lines.find(
          (l: { speaker?: string }) => String(l?.speaker || "").trim() !== firstSpeaker,
        );
        const secondSpeaker = String(secondFound?.speaker || speakerTwoName).trim();
        setSpeakerOneName(firstSpeaker);
        setSpeakerTwoName(secondSpeaker);
        setLines(
          data.lines.map((l: { speaker?: string; text?: string; style?: string }, idx: number) => {
            const spk = String(l.speaker || (idx % 2 === 0 ? firstSpeaker : secondSpeaker)).trim();
            const isFirst = spk === firstSpeaker;
            const profile = isFirst ? p1 : p2;
            return {
              id: `line-${Date.now()}-${idx}`,
              speaker: spk,
              voice: profile.baseVoice,
              personaId: profile.id,
              style: profile.stylePrompt || String(l.style || "Natural expressive tone"),
              text: String(l.text || "").trim(),
            };
          }),
        );
        onNotify("تم إعداد نص الحوار الثنائي بنجاح.", "success");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذر كتابة الحوار.";
      setError(msg);
      onNotify(msg, "error");
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleGenerateAudio = async () => {
    if (isGenerating || (mode !== "dialogue" && !text.trim())) return;
    setError(null);
    setIsGenerating(true);
    try {
      const p1 = getProfileById(allProfiles, speakerOnePersonaId);
      const p2 = getProfileById(allProfiles, speakerTwoPersonaId);

      const baseStyle =
        mode === "expressive"
          ? style.trim() || selectedProfile.stylePrompt || ""
          : selectedProfile.stylePrompt || "";
      const effectiveStyle =
        mode === "expressive" ? buildSculptedStylePrompt(baseStyle, sculpt) : baseStyle;

      const payload =
        mode === "dialogue"
          ? {
              mode: "dialogue",
              lines: lines.map((line) => {
                const isFirst = line.speaker === speakerOneName;
                const prof = isFirst ? p1 : p2;
                return {
                  speaker: line.speaker,
                  voice: prof.baseVoice,
                  style: buildSculptedStylePrompt(prof.stylePrompt || line.style, {
                    ...DEFAULT_SCULPT,
                    diction: sculpt.diction,
                  }),
                  text: line.text,
                };
              }),
            }
          : {
              mode,
              text: text.trim(),
              voice: selectedProfile.baseVoice,
              language,
              style: effectiveStyle,
              targetDuration,
              useVoiceDesign: Boolean(effectiveStyle),
            };

      const res = await fetch("/api/tts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذر توليد الصوت.");
      }

      const fallbackTitle =
        mode === "dialogue"
          ? `حوار: ${speakerOneName} و${speakerTwoName}`
          : `${selectedProfile.nameAr} — ${text.trim().slice(0, 28)}${text.trim().length > 28 ? "…" : ""}`;

      const creation: MediaCreation = {
        id: data.id,
        kind: "audio",
        title: title.trim() || fallbackTitle || "تسجيل صوتي جديد",
        prompt:
          mode === "dialogue"
            ? lines.map((l) => `${l.speaker}: ${l.text}`).join("\n")
            : text.trim(),
        filename: data.filename,
        url: data.url,
        mimeType: data.mimeType || "audio/wav",
        model: data.model,
        createdAt: new Date().toISOString(),
        byteLength: data.byteLength,
        voice: mode === "dialogue" ? p1.baseVoice : selectedProfile.baseVoice,
        voiceLabel: mode === "dialogue" ? `${p1.nameAr} · ${p2.nameAr}` : selectedProfile.nameAr,
        ttsMode: mode,
        durationSec: data.durationSec,
        style: mode !== "dialogue" ? baseStyle : undefined,
      };

      setCurrentAudio(creation);
      onCreated(creation);
      onNotify("تم توليد الملف الصوتي وحفظه في المكتبة.", "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "حدث خطأ أثناء توليد الصوت.";
      setError(msg);
      onNotify(msg, "error");
    } finally {
      setIsGenerating(false);
    }
  };

  const renderPersonaOptions = () => (
    <>
      {customVoices.length > 0 ? (
        <optgroup label="أصواتي المخصصة">
          {customVoices.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nameAr} — {p.toneAr}
            </option>
          ))}
        </optgroup>
      ) : null}
      <optgroup label="فتيات وإناث">
        {VOICE_PROFILES.filter((p) => p.category === "girls").map((p) => (
          <option key={p.id} value={p.id}>
            {p.nameAr} — {p.toneAr}
          </option>
        ))}
      </optgroup>
      <optgroup label="أنمي وشونين">
        {VOICE_PROFILES.filter((p) => p.category === "anime").map((p) => (
          <option key={p.id} value={p.id}>
            {p.nameAr} — {p.toneAr}
          </option>
        ))}
      </optgroup>
      <optgroup label="أبطال وملاحم">
        {VOICE_PROFILES.filter((p) => p.category === "heroes").map((p) => (
          <option key={p.id} value={p.id}>
            {p.nameAr} — {p.toneAr}
          </option>
        ))}
      </optgroup>
      <optgroup label="شخصيات أخرى">
        {VOICE_PROFILES.filter((p) => p.category === "characters").map((p) => (
          <option key={p.id} value={p.id}>
            {p.nameAr} — {p.toneAr}
          </option>
        ))}
      </optgroup>
      <optgroup label="أصوات طبيعية">
        {VOICE_PROFILES.filter((p) => p.category === "natural").map((p) => (
          <option key={p.id} value={p.id}>
            {p.nameAr} — {p.toneAr}
          </option>
        ))}
      </optgroup>
    </>
  );

  return (
    <section
      className="mx-auto max-w-[1360px] px-5 py-8 md:px-8 md:py-10"
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          void handleGenerateAudio();
        }
      }}
    >
      {/* Section Header */}
      <div className="mb-8 flex flex-col gap-5 border-b border-[#27272A] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] md:text-3xl">
            استوديو الصوت والشخصيات
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#A1A1AA] md:text-[15px]">
            {allProfiles.length} صوتاً وشخصية مع تحكم كامل في الانفعال والسرعة والطبقة واللهجة، أو صمّم صوتك الخاص في ثوانٍ.
          </p>
        </div>

        {/* Interactive Mode Segmented Control */}
        <div
          role="tablist"
          aria-label="نمط توليد الصوت"
          className="inline-flex items-center gap-1 self-start rounded-lg border border-[#27272A] bg-[#111114] p-1 md:self-auto"
        >
          {(
            [
              { id: "fast", label: "سرد سريع" },
              { id: "expressive", label: "أداء تعبيري" },
              { id: "dialogue", label: "حوار ثنائي" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={mode === item.id}
              onClick={() => {
                setMode(item.id);
                setError(null);
              }}
              className={`rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                mode === item.id
                  ? "bg-[#27272A] text-[#F4F4F5]"
                  : "text-[#A1A1AA] hover:text-[#F4F4F5]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-column Studio Split */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Composer Column */}
        <div className="space-y-6 rounded-xl border border-[#27272A] bg-[#111114] p-6 lg:col-span-7">
          <div className="space-y-2">
            <label htmlFor="audio-title" className="block text-xs font-medium text-[#A1A1AA]">
              عنوان المقطع (اختياري)
            </label>
            <input
              id="audio-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: مشهد مواجهة البطل والخصم"
              className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder-[#71717A] transition-colors focus:border-[#D99B26] focus:outline-none"
            />
          </div>

          {mode !== "dialogue" ? (
            <>
              {/* Character & Voice Library */}
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#A1A1AA]">
                    مكتبة الأصوات ({allProfiles.length})
                  </span>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowDesigner((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D99B26] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#EAB308]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{showDesigner ? "إخفاء المصمّم" : "صمّم صوتك"}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <label htmlFor="tts-language" className="text-xs text-[#71717A]">
                        اللغة:
                      </label>
                      <select
                        id="tts-language"
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1 text-xs text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                      >
                        {LANGUAGE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Custom Voice Designer Panel */}
                {showDesigner ? (
                  <div className="space-y-3 rounded-lg border border-[#D99B26]/30 bg-[#09090B] p-4">
                    <div className="space-y-1">
                      <h2 className="text-xs font-semibold text-[#F4F4F5]">
                        تصميم صوت جديد بالوصف
                      </h2>
                      <p className="text-[11px] text-[#A1A1AA]">
                        صِف الصوت الذي تتخيله بالعربية وسننشئ لك شخصية صوتية جاهزة للحفظ وإعادة الاستخدام.
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={designIdea}
                        onChange={(e) => setDesignIdea(e.target.value)}
                        placeholder="مثال: فتاة أنمي خجولة تتكلم برقة وسرعة خفيفة"
                        className="flex-1 rounded-lg border border-[#27272A] bg-[#111114] px-3 py-2 text-sm text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D99B26] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={isDesigning || !designIdea.trim()}
                        onClick={() => void handleDesignCustomVoice()}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#D99B26] px-4 text-xs font-semibold text-[#09090B] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:bg-[#EAB308] disabled:opacity-50"
                      >
                        {isDesigning ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="h-3.5 w-3.5" />
                        )}
                        <span>تصميم وحفظ</span>
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Category Filter Tabs + Search */}
                <div className="flex flex-col gap-3 border-b border-[#27272A] pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div
                    role="tablist"
                    aria-label="تصنيف الأصوات"
                    className="flex flex-wrap items-center gap-1"
                  >
                    {VOICE_CATEGORIES.map((cat) => {
                      const active = voiceCategory === cat.id;
                      const count =
                        cat.id === "all"
                          ? allProfiles.length
                          : allProfiles.filter((p) => p.category === cat.id).length;
                      if (cat.id === "custom" && count === 0 && !active) return null;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setVoiceCategory(cat.id)}
                          className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            active
                              ? "bg-[#27272A] text-[#F4F4F5]"
                              : "text-[#A1A1AA] hover:text-[#F4F4F5]"
                          }`}
                        >
                          {cat.label} ({count})
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
                    <input
                      type="search"
                      value={voiceSearch}
                      onChange={(e) => setVoiceSearch(e.target.value)}
                      placeholder="ابحث عن شخصية..."
                      className="h-8 w-full rounded-md border border-[#27272A] bg-[#09090B] pr-8 pl-2.5 text-xs text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D99B26] focus:outline-none sm:w-40"
                    />
                  </div>
                </div>

                {/* Voice Grid */}
                {filteredVoices.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#71717A]">
                    لا توجد أصوات مطابقة لبحثك.
                  </p>
                ) : (
                  <div className="grid max-h-[250px] grid-cols-2 gap-2.5 overflow-y-auto pl-1 sm:grid-cols-3">
                    {filteredVoices.map((profile) => {
                      const active = selectedPersonaId === profile.id;
                      return (
                        <div key={profile.id} className="group relative">
                          <button
                            type="button"
                            onClick={() => handleSelectPersona(profile)}
                            className={`w-full rounded-lg border px-3 py-2.5 text-right cursor-pointer transition-colors ${
                              active
                                ? "border-[#D99B26] bg-[#D99B26]/12 text-[#F4F4F5]"
                                : "border-[#27272A] bg-[#09090B] text-[#E4E4E7] hover:border-[#3F3F46]"
                            }`}
                          >
                            <div className="truncate pl-4 text-sm font-semibold">
                              {profile.nameAr}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-[#A1A1AA]">
                              {profile.toneAr}
                            </div>
                          </button>
                          {profile.isCustom ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomVoice(profile.id)}
                              aria-label={`حذف ${profile.nameAr}`}
                              className="absolute top-2 left-2 rounded p-1 text-[#71717A] opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Selected Voice Summary & Sample Line Action */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                  <p className="text-[#A1A1AA]">
                    <span className="font-semibold text-[#EAB308]">{selectedProfile.nameAr}</span>
                    <span className="mx-1.5 text-[#52525B]" aria-hidden="true">·</span>
                    <span>{selectedProfile.bestForAr}</span>
                  </p>
                  <button
                    type="button"
                    onClick={handleUseSampleLine}
                    className="font-medium text-[#D99B26] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#EAB308]"
                  >
                    تجربة جملة الشخصية
                  </button>
                </div>
              </div>

              {/* Expressive Voice Sculptor */}
              {mode === "expressive" ? (
                <div className="space-y-4 border-t border-[#27272A] pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setShowSculptor((prev) => !prev)}
                      className="text-xs font-semibold text-[#F4F4F5] cursor-pointer hover:text-[#EAB308]"
                    >
                      ضبط الأداء والنبرة {showSculptor ? "▾" : "◂"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSculpt(DEFAULT_SCULPT);
                        setStyle(selectedProfile.stylePrompt ?? "");
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA] cursor-pointer hover:text-[#F4F4F5]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>إعادة ضبط</span>
                    </button>
                  </div>

                  {showSculptor ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label htmlFor="sculpt-emotion" className="block text-[11px] text-[#A1A1AA]">
                          الانفعال والمشاعر
                        </label>
                        <select
                          id="sculpt-emotion"
                          value={sculpt.emotion}
                          onChange={(e) => setSculpt((s) => ({ ...s, emotion: e.target.value }))}
                          className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                        >
                          {EMOTION_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="sculpt-pace" className="block text-[11px] text-[#A1A1AA]">
                          سرعة الإلقاء
                        </label>
                        <select
                          id="sculpt-pace"
                          value={sculpt.pace}
                          onChange={(e) => setSculpt((s) => ({ ...s, pace: e.target.value }))}
                          className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                        >
                          {PACE_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="sculpt-pitch" className="block text-[11px] text-[#A1A1AA]">
                          طبقة الصوت
                        </label>
                        <select
                          id="sculpt-pitch"
                          value={sculpt.pitch}
                          onChange={(e) => setSculpt((s) => ({ ...s, pitch: e.target.value }))}
                          className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                        >
                          {PITCH_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="sculpt-energy" className="block text-[11px] text-[#A1A1AA]">
                          القرب والطاقة
                        </label>
                        <select
                          id="sculpt-energy"
                          value={sculpt.energy}
                          onChange={(e) => setSculpt((s) => ({ ...s, energy: e.target.value }))}
                          className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                        >
                          {ENERGY_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5 sm:col-span-2">
                        <label htmlFor="sculpt-diction" className="block text-[11px] text-[#A1A1AA]">
                          الأسلوب واللهجة العربية
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {DICTION_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setSculpt((s) => ({ ...s, diction: opt.id }))}
                              className={`rounded-md border px-2.5 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                                sculpt.diction === opt.id
                                  ? "border-[#D99B26] bg-[#D99B26]/12 text-[#F4F4F5]"
                                  : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:text-[#F4F4F5]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Voice Duration Selector */}
              <div className="space-y-3 border-t border-[#27272A] pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA]">
                    <Clock className="h-3.5 w-3.5 text-[#D99B26]" />
                    <span>مدة الصوت المطلوبة</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs tabular-nums text-[#71717A]">
                      المتوقع للنص: ~{estimateSpeechDurationSec(text)} ث
                    </span>
                    {targetDuration !== "auto" ? (
                      <button
                        type="button"
                        disabled={isFittingDuration || !text.trim()}
                        onClick={() => void handleFitDuration()}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#D99B26] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#EAB308] disabled:opacity-50"
                      >
                        {isFittingDuration ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : null}
                        <span>ضبط النص على المدة</span>
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {VOICE_DURATION_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTargetDuration(opt.id)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        targetDuration === opt.id
                          ? "border-[#D99B26] bg-[#D99B26]/12 text-[#F4F4F5]"
                          : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:text-[#F4F4F5]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Text Editor */}
              <div className="space-y-2.5 border-t border-[#27272A] pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="tts-text" className="text-xs font-medium text-[#A1A1AA]">
                    النص المراد نطقه
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-xs tabular-nums text-[#71717A]" dir="ltr">
                      {text.length} / 4000
                    </span>
                    <button
                      type="button"
                      disabled={isDiacritizing || !text.trim()}
                      onClick={() => void handleDiacritize()}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#E4E4E7] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#EAB308] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isDiacritizing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                      <span>تشكيل النص</span>
                    </button>
                    <button
                      type="button"
                      disabled={isEnhancing || !text.trim()}
                      onClick={() => void handleEnhanceNarration()}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D99B26] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#EAB308] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isEnhancing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Wand2 className="h-3.5 w-3.5" />
                      )}
                      <span>تحسين الصياغة</span>
                    </button>
                  </div>
                </div>

                <textarea
                  id="tts-text"
                  rows={5}
                  maxLength={4000}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="اكتب جملة الشخصية أو النص هنا..."
                  className="w-full resize-y rounded-lg border border-[#27272A] bg-[#09090B] p-4 text-[15px] leading-relaxed text-[#F4F4F5] placeholder-[#71717A] transition-colors focus:border-[#D99B26] focus:outline-none"
                />

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs text-[#71717A]">إشارات أداء:</span>
                  {VOCAL_CUES.slice(0, 4).map((cue) => (
                    <button
                      key={cue.tag}
                      type="button"
                      onClick={() => insertCueInText(cue.tag)}
                      className="rounded-md border border-[#27272A] bg-[#18181B] px-2.5 py-1 text-xs text-[#D4D4D8] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:border-[#3F3F46] hover:text-[#F4F4F5]"
                    >
                      {cue.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* Dual-Speaker Dialogue Mode */
            <div className="space-y-5">
              {/* Ready Dialogue Templates */}
              <div className="space-y-2 border-b border-[#27272A] pb-4">
                <span className="block text-xs text-[#A1A1AA]">قوالب حوار جاهزة:</span>
                <div className="flex flex-wrap gap-2">
                  {DIALOGUE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyDialogueTemplate(tpl)}
                      className="rounded-md border border-[#27272A] bg-[#09090B] px-3 py-1.5 text-xs text-[#E4E4E7] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:border-[#D99B26]/60 hover:text-[#EAB308]"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Auto-generate dialogue helper */}
              <div className="flex flex-col gap-2.5 border-b border-[#27272A] pb-5 sm:flex-row">
                <input
                  type="text"
                  value={dialogueIdea}
                  onChange={(e) => setDialogueIdea(e.target.value)}
                  placeholder="أو اكتب فكرة لإنشاء حوار جديد بين الشخصيتين..."
                  className="flex-1 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D99B26] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={isEnhancing}
                  onClick={() => void handleGenerateDialogueScript()}
                  className="inline-flex h-[42px] items-center justify-center gap-2 rounded-lg border border-[#27272A] bg-[#18181B] px-4 text-xs font-medium text-[#F4F4F5] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:bg-[#27272A] disabled:opacity-50"
                >
                  {isEnhancing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="h-3.5 w-3.5 text-[#D99B26]" />
                  )}
                  <span>توليد نص حواري</span>
                </button>
              </div>

              {/* Speakers setup with ALL profiles + Swap button */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#A1A1AA]">الشخصيتان المشاركتان</span>
                  <button
                    type="button"
                    onClick={handleSwapSpeakers}
                    className="inline-flex items-center gap-1.5 text-xs text-[#D99B26] cursor-pointer hover:text-[#EAB308]"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    <span>تبديل الأدوار</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={speakerOneName}
                      onChange={(e) => {
                        const oldName = speakerOneName;
                        const nextName = e.target.value;
                        setSpeakerOneName(nextName);
                        setLines((prev) =>
                          prev.map((l) => (l.speaker === oldName ? { ...l, speaker: nextName } : l)),
                        );
                      }}
                      aria-label="اسم الشخصية الأولى"
                      className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                    />
                    <select
                      aria-label="صوت الشخصية الأولى"
                      value={speakerOnePersonaId}
                      onChange={(e) => setSpeakerOnePersonaId(e.target.value)}
                      className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                    >
                      {renderPersonaOptions()}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <input
                      type="text"
                      value={speakerTwoName}
                      onChange={(e) => {
                        const oldName = speakerTwoName;
                        const nextName = e.target.value;
                        setSpeakerTwoName(nextName);
                        setLines((prev) =>
                          prev.map((l) => (l.speaker === oldName ? { ...l, speaker: nextName } : l)),
                        );
                      }}
                      aria-label="اسم الشخصية الثانية"
                      className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                    />
                    <select
                      aria-label="صوت الشخصية الثانية"
                      value={speakerTwoPersonaId}
                      onChange={(e) => setSpeakerTwoPersonaId(e.target.value)}
                      className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                    >
                      {renderPersonaOptions()}
                    </select>
                  </div>
                </div>
              </div>

              {/* Dialogue Lines */}
              <div className="divide-y divide-[#27272A] border-t border-[#27272A]">
                {lines.map((line, index) => (
                  <div key={line.id} className="space-y-2.5 py-4 first:pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono tabular-nums text-[#71717A]">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <select
                          aria-label={`متحدث السطر ${index + 1}`}
                          value={line.speaker}
                          onChange={(e) =>
                            setLines((prev) =>
                              prev.map((item) =>
                                item.id === line.id ? { ...item, speaker: e.target.value } : item,
                              ),
                            )
                          }
                          className="rounded-md border border-[#27272A] bg-[#09090B] px-2 py-1 text-xs font-medium text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                        >
                          <option value={speakerOneName}>{speakerOneName}</option>
                          <option value={speakerTwoName}>{speakerTwoName}</option>
                        </select>
                        <div className="hidden items-center gap-1 sm:flex">
                          {VOCAL_CUES.slice(0, 4).map((cue) => (
                            <button
                              key={cue.tag}
                              type="button"
                              onClick={() => insertCueInLine(line.id, cue.tag)}
                              className="px-1.5 py-0.5 text-[11px] text-[#71717A] cursor-pointer transition-colors hover:text-[#D99B26]"
                            >
                              + {cue.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDialogueLine(line.id)}
                        disabled={lines.length <= 1}
                        aria-label="حذف السطر"
                        className="text-[#71717A] cursor-pointer transition-colors hover:text-red-400 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <textarea
                      rows={2}
                      value={line.text}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((item) =>
                            item.id === line.id ? { ...item, text: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="اكتب جملة الشخصية..."
                      className="w-full resize-y rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm leading-relaxed text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D99B26] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => addDialogueLine(1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#E4E4E7] cursor-pointer transition-colors hover:border-[#3F3F46]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>سطر لـ {speakerOneName}</span>
                </button>
                <button
                  type="button"
                  onClick={() => addDialogueLine(2)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#E4E4E7] cursor-pointer transition-colors hover:border-[#3F3F46]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>سطر لـ {speakerTwoName}</span>
                </button>
              </div>
            </div>
          )}

          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#27272A] pt-5">
            <p className="text-xs text-[#71717A]">
              {mode === "dialogue"
                ? `${getProfileById(allProfiles, speakerOnePersonaId).nameAr} و${getProfileById(allProfiles, speakerTwoPersonaId).nameAr} · Ctrl+Enter للتوليد`
                : `${selectedProfile.nameAr} · WAV 24kHz · Ctrl+Enter للتوليد`}
            </p>
            <button
              type="button"
              disabled={isGenerating || (mode !== "dialogue" && !text.trim())}
              onClick={() => void handleGenerateAudio()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#D99B26] px-6 text-sm font-semibold text-[#09090B] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:bg-[#EAB308] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>جارٍ توليد الصوت…</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  <span>توليد الصوت</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Preview Stage Column */}
        <div className="space-y-6 lg:col-span-5">
          {currentAudio ? (
            <div className="space-y-5 rounded-xl border border-[#27272A] bg-[#111114] p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <h2 className="truncate font-display text-lg font-semibold text-[#F4F4F5]">
                    {currentAudio.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                    {currentAudio.voiceLabel ? (
                      <>
                        <span>{currentAudio.voiceLabel}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    ) : null}
                    <span>WAV 24kHz</span>
                    {currentAudio.durationSec ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{currentAudio.durationSec} ث</span>
                      </>
                    ) : null}
                    {currentAudio.byteLength ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums" dir="ltr">
                          {formatBytes(currentAudio.byteLength)}
                        </span>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>

              <AudioWaveformPlayer
                src={currentAudio.url}
                initialDuration={currentAudio.durationSec}
              />

              <div className="border-t border-[#27272A] pt-4">
                <p className="line-clamp-4 whitespace-pre-line text-xs leading-relaxed text-[#A1A1AA]">
                  {currentAudio.prompt}
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#111114]">
              <div className="relative aspect-16/10 w-full overflow-hidden bg-[#18181B]">
                {!boothImgFailed ? (
                  <img
                    src={STUDIO_ASSETS.vocalBooth}
                    alt="استوديو تسجيل صوتي مجهز بميكروفون احترافي وألواح خشبية عازلة للصوت"
                    referrerPolicy="no-referrer"
                    onError={() => setBoothImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#18181B] text-[#71717A]">
                    <Mic className="h-10 w-10" />
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/35 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <h2 className="font-display text-lg font-semibold text-[#F4F4F5]">
                    منصة الاستماع المباشر
                  </h2>
                  <p className="mt-1 text-sm text-[#D4D4D8]">
                    اختر شخصية، اضبط الانفعال والسرعة والطبقة، ثم اضغط «توليد الصوت» للاستماع الفوري.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Recent audio list */}
          {recentAudios.length > 0 ? (
            <div className="space-y-3 border-t border-[#27272A] pt-5">
              <h3 className="text-xs font-medium text-[#A1A1AA]">أحدث التسجيلات الصوتية</h3>
              <div className="divide-y divide-[#27272A]">
                {recentAudios.slice(0, 6).map((item) => {
                  const selected = currentAudio?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <button
                        type="button"
                        onClick={() => setCurrentAudio(item)}
                        className={`min-w-0 flex-1 text-right cursor-pointer transition-colors ${
                          selected ? "text-[#EAB308]" : "text-[#E4E4E7] hover:text-[#F4F4F5]"
                        }`}
                      >
                        <div className="truncate text-sm font-medium">{item.title}</div>
                        <div className="truncate text-[11px] text-[#71717A]">
                          {item.voiceLabel ?? "تسجيل"}
                          {item.durationSec ? ` · ${item.durationSec}s` : ""}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTitle(item.title);
                          setText(item.prompt);
                          if (item.style) setStyle(item.style);
                          if (item.ttsMode && item.ttsMode !== "dialogue") {
                            setMode(item.ttsMode);
                          }
                          setCurrentAudio(item);
                          onNotify("تم تحميل النص للتعديل وإعادة التوليد.", "success");
                        }}
                        className="text-[11px] font-medium text-[#A1A1AA] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#D99B26]"
                      >
                        تعديل
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
