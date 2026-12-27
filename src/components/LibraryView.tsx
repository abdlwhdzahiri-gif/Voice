import { useRef, useState } from "react";
import { Download, Film, Mic, Play, Search, Trash2, Pause } from "lucide-react";
import { formatBytes, type MediaCreation, type StudioTab } from "../types";
import { AudioWaveformPlayer } from "./AudioWaveformPlayer";

interface LibraryViewProps {
  items: MediaCreation[];
  onDelete: (id: string, filename: string) => void;
  onNavigate: (tab: StudioTab) => void;
  onRemix?: (item: MediaCreation) => void;
}

type FilterKind = "all" | "audio" | "video";

export function LibraryView({ items, onDelete, onNavigate, onRemix }: LibraryViewProps) {
  const [filter, setFilter] = useState<FilterKind>("all");
  const [search, setSearch] = useState("");
  const [selectedVideoId, setSelectedVideoId] = useState<string>("");
  const [selectedAudioId, setSelectedAudioId] = useState<string>("");
  const [syncPlaying, setSyncPlaying] = useState(false);

  const syncVideoRef = useRef<HTMLVideoElement | null>(null);
  const syncAudioRef = useRef<HTMLAudioElement | null>(null);

  const videos = items.filter((i) => i.kind === "video");
  const audios = items.filter((i) => i.kind === "audio");

  const activeVideo = videos.find((v) => v.id === selectedVideoId) ?? videos[0] ?? null;
  const activeAudio = audios.find((a) => a.id === selectedAudioId) ?? audios[0] ?? null;

  const filteredItems = items.filter((item) => {
    if (filter !== "all" && item.kind !== filter) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return item.title.toLowerCase().includes(q) || item.prompt.toLowerCase().includes(q);
  });

  const handleSyncToggle = async () => {
    const v = syncVideoRef.current;
    const a = syncAudioRef.current;
    if (!v || !a) return;

    if (syncPlaying) {
      v.pause();
      a.pause();
      setSyncPlaying(false);
      return;
    }

    try {
      v.currentTime = 0;
      a.currentTime = 0;
      v.muted = true;
      await Promise.all([v.play(), a.play()]);
      setSyncPlaying(true);
    } catch {
      setSyncPlaying(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1360px] px-5 py-8 md:px-8 md:py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-5 border-b border-[#27272A] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] md:text-3xl">
            المكتبة وغرفة المعاينة
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#A1A1AA] md:text-[15px]">
            استعرض تسجيلاتك الصوتية ومقاطع الفيديو المحفوظة، أو ادمج تعليقاً صوتياً فوق أي مشهد لمعاينتهما معاً.
          </p>
        </div>

        {/* Filter & Search */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في المكتبة..."
              className="h-10 w-52 rounded-lg border border-[#27272A] bg-[#111114] pr-9 pl-3 text-sm text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D99B26] focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="تصفية المكتبة"
            className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#111114] p-1"
          >
            {(
              [
                { id: "all", label: "الكل" },
                { id: "audio", label: "الصوت" },
                { id: "video", label: "الفيديو" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  filter === tab.id
                    ? "bg-[#27272A] text-[#F4F4F5]"
                    : "text-[#A1A1AA] hover:text-[#F4F4F5]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Synchronized Video + Voiceover Preview Deck (appears when both exist) */}
      {activeVideo && activeAudio ? (
        <div className="mb-10 rounded-xl border border-[#27272A] bg-[#111114] p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#27272A] pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F4F4F5]">
                معاينة متزامنة: مشهد مع تعليق صوتي
              </h2>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                شغّل الفيديو مع المسار الصوتي المختار في نفس اللحظة لضبط الإيقاع قبل التنزيل.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleSyncToggle()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D99B26] px-5 text-sm font-semibold text-[#09090B] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:bg-[#EAB308]"
            >
              {syncPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
              <span>{syncPlaying ? "إيقاف المعاينة" : "تشغيل معاً"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div
                className={`mx-auto overflow-hidden rounded-lg bg-[#09090B] ${
                  activeVideo.aspectRatio === "9:16" ? "max-w-[260px] aspect-[9/16]" : "w-full aspect-video"
                }`}
              >
                <video
                  ref={syncVideoRef}
                  src={activeVideo.url}
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-contain"
                />
              </div>
              <audio
                ref={syncAudioRef}
                src={activeAudio.url}
                onEnded={() => {
                  syncVideoRef.current?.pause();
                  setSyncPlaying(false);
                }}
              />
            </div>

            <div className="space-y-4 lg:col-span-6">
              <div className="space-y-2">
                <label htmlFor="sync-video-select" className="block text-xs font-medium text-[#A1A1AA]">
                  اختر الفيديو
                </label>
                <select
                  id="sync-video-select"
                  value={activeVideo.id}
                  onChange={(e) => {
                    setSyncPlaying(false);
                    setSelectedVideoId(e.target.value);
                  }}
                  className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                >
                  {videos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title} ({v.aspectRatio})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="sync-audio-select" className="block text-xs font-medium text-[#A1A1AA]">
                  اختر التعليق الصوتي
                </label>
                <select
                  id="sync-audio-select"
                  value={activeAudio.id}
                  onChange={(e) => {
                    setSyncPlaying(false);
                    setSelectedAudioId(e.target.value);
                  }}
                  className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F4F4F5] focus:border-[#D99B26] focus:outline-none"
                >
                  {audios.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Library Grid or Empty State */}
      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#27272A] bg-[#111114] px-6 py-20 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#18181B] text-[#D99B26]">
            {filter === "video" ? <Film className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
          </div>
          <h2 className="font-display text-lg font-semibold text-[#F4F4F5]">
            {items.length === 0 ? "المكتبة فارغة حالياً" : "لا توجد نتائج مطابقة للبحث"}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-[#A1A1AA]">
            {items.length === 0
              ? "ابدأ بتوليد أول تسجيل صوتي أو مشهد فيديو ليظهر هنا جاهزاً للتشغيل والتنزيل والدمج."
              : "جرّب تغيير كلمة البحث أو عرض جميع الوسائط."}
          </p>
          {items.length === 0 ? (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate("voice")}
                className="rounded-lg bg-[#D99B26] px-5 py-2.5 text-sm font-semibold text-[#09090B] cursor-pointer transition-colors hover:bg-[#EAB308]"
              >
                ابدأ بتوليد الصوت
              </button>
              <button
                type="button"
                onClick={() => onNavigate("video")}
                className="rounded-lg border border-[#27272A] bg-[#18181B] px-5 py-2.5 text-sm font-medium text-[#F4F4F5] cursor-pointer transition-colors hover:bg-[#27272A]"
              >
                الانتقال لاستوديو الفيديو
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredItems.map((item) => {
            const dateLabel = new Date(item.createdAt).toLocaleDateString("ar-EG", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#27272A] bg-[#111114] p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <h3 className="truncate font-display text-base font-semibold text-[#F4F4F5]">
                        {item.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#71717A]">
                        <span>{item.kind === "audio" ? "صوت WAV" : "فيديو MP4"}</span>
                        {item.kind === "audio" && item.voiceLabel ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.voiceLabel}</span>
                          </>
                        ) : null}
                        <span aria-hidden="true">·</span>
                        <span>{dateLabel}</span>
                        {item.kind === "video" && item.aspectRatio ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono" dir="ltr">
                              {item.aspectRatio}
                            </span>
                          </>
                        ) : null}
                        {item.byteLength ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums" dir="ltr">
                              {formatBytes(item.byteLength)}
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDelete(item.id, item.filename)}
                      aria-label={`حذف ${item.title}`}
                      className="rounded-md p-2 text-[#71717A] cursor-pointer transition-colors hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {item.kind === "audio" ? (
                    <AudioWaveformPlayer
                      src={item.url}
                      initialDuration={item.durationSec}
                      compact
                    />
                  ) : (
                    <div className="space-y-3">
                      <div
                        className={`mx-auto overflow-hidden rounded-lg bg-[#09090B] ${
                          item.aspectRatio === "9:16" ? "max-w-[210px] aspect-[9/16]" : "w-full aspect-video"
                        }`}
                      >
                        <video
                          src={item.url}
                          controls
                          playsInline
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="flex justify-end">
                        <a
                          href={`${item.url}?download=1`}
                          download
                          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#27272A] bg-[#18181B] px-3.5 text-xs font-medium text-[#F4F4F5] transition-colors hover:bg-[#27272A]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>تنزيل MP4</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
