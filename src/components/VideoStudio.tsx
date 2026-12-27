import { useState } from "react";
import { Download, Film, Loader2, RectangleHorizontal, RectangleVertical, Wand2 } from "lucide-react";
import {
  formatBytes,
  VIDEO_INSPIRATIONS,
  type MediaCreation,
  type VideoAspectRatio,
  type VideoDuration,
  type VideoResolution,
} from "../types";

interface VideoStudioProps {
  onCreated: (item: MediaCreation) => void;
  recentVideos: MediaCreation[];
  onNotify: (message: string, tone?: "success" | "error") => void;
}

const DURATIONS: Array<{ id: VideoDuration; label: string }> = [
  { id: "5s", label: "5 ثوانٍ" },
  { id: "8s", label: "8 ثوانٍ" },
  { id: "10s", label: "10 ثوانٍ" },
  { id: "15s", label: "15 ثانية" },
];

const RESOLUTIONS: Array<{ id: VideoResolution; label: string }> = [
  { id: "360p", label: "360p" },
  { id: "720p", label: "720p" },
  { id: "1080p", label: "1080p" },
];

export function VideoStudio({ onCreated, recentVideos, onNotify }: VideoStudioProps) {
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState(VIDEO_INSPIRATIONS[0].prompt);
  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>("16:9");
  const [duration, setDuration] = useState<VideoDuration>("8s");
  const [resolution, setResolution] = useState<VideoResolution>("720p");

  const [isGenerating, setIsGenerating] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);
  const [currentVideo, setCurrentVideo] = useState<MediaCreation | null>(recentVideos[0] ?? null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeInspiration =
    VIDEO_INSPIRATIONS.find((item) => item.aspectRatio === aspectRatio) ?? VIDEO_INSPIRATIONS[0];

  const handleEnhancePrompt = async () => {
    if (!prompt.trim()) return;
    setIsEnhancing(true);
    setError(null);
    try {
      const res = await fetch("/api/script/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "video_prompt",
          idea: prompt,
          aspectRatio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذر تحسين وصف المشهد.");
      }
      if (typeof data.text === "string" && data.text.trim()) {
        setPrompt(data.text.trim());
        onNotify("تم تطوير وصف المشهد بإخراج سينمائي دقيق.", "success");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذر تحسين الوصف.";
      setError({ message: msg });
      onNotify(msg, "error");
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!prompt.trim()) return;
    setError(null);
    setIsGenerating(true);
    try {
      const res = await fetch("/api/video/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          aspectRatio,
          duration,
          resolution,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({
          code: data.code,
          message: data.error || "تعذر توليد الفيديو.",
        });
        onNotify(data.error || "تعذر توليد الفيديو.", "error");
        return;
      }

      const creation: MediaCreation = {
        id: data.id,
        kind: "video",
        title: title.trim() || prompt.trim().slice(0, 42) + (prompt.trim().length > 42 ? "…" : ""),
        prompt: prompt.trim(),
        filename: data.filename,
        url: data.url,
        mimeType: data.mimeType || "video/mp4",
        model: data.model,
        createdAt: new Date().toISOString(),
        byteLength: data.byteLength,
        aspectRatio: data.aspectRatio,
        duration: data.duration,
        resolution: data.resolution,
      };

      setCurrentVideo(creation);
      onCreated(creation);
      onNotify("تم توليد الفيديو بنجاح وحفظه في المكتبة.", "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "حدث خطأ أثناء الاتصال بالخادم.";
      setError({ message: msg });
      onNotify(msg, "error");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1360px] px-5 py-8 md:px-8 md:py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-5 border-b border-[#27272A] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] md:text-3xl">
            استوديو الفيديو السينمائي
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#A1A1AA] md:text-[15px]">
            صِف مشهدك لتوليد فيديو بصري متكامل بنسبة عرض عريضة 16:9 أو عمودية 9:16 بدقة عالية.
          </p>
        </div>

        <div className="text-xs text-[#A1A1AA]">
          16:9 عريض · 9:16 عمودي · MP4
        </div>
      </div>

      {/* Main 2-column Studio Split */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Composer */}
        <div className="space-y-6 rounded-xl border border-[#27272A] bg-[#111114] p-6 lg:col-span-6">
          <div className="space-y-2">
            <label htmlFor="video-title" className="block text-xs font-medium text-[#A1A1AA]">
              عنوان المشهد (اختياري)
            </label>
            <input
              id="video-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: مشهد افتتاحي للصحراء عند الغروب"
              className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D99B26] focus:outline-none"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="video-prompt" className="text-xs font-medium text-[#A1A1AA]">
                وصف المشهد وحركة الكاميرا
              </label>
              <button
                type="button"
                disabled={isEnhancing || !prompt.trim()}
                onClick={() => void handleEnhancePrompt()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D99B26] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#EAB308] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isEnhancing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="h-3.5 w-3.5" />
                )}
                <span>تحسين الوصف سينمائياً</span>
              </button>
            </div>

            <textarea
              id="video-prompt"
              rows={5}
              maxLength={2000}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="اكتب وصفاً بصرياً للمشهد بالعربية أو الإنجليزية..."
              className="w-full resize-y rounded-lg border border-[#27272A] bg-[#09090B] p-4 text-sm leading-relaxed text-[#F4F4F5] placeholder-[#71717A] focus:border-[#D99B26] focus:outline-none"
            />
          </div>

          {/* Aspect Ratio Picker (16:9 or 9:16) */}
          <div className="space-y-3 border-t border-[#27272A] pt-5">
            <span className="block text-xs font-medium text-[#A1A1AA]">نسبة العرض</span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAspectRatio("16:9")}
                className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-right cursor-pointer transition-colors ${
                  aspectRatio === "16:9"
                    ? "border-[#D99B26] bg-[#D99B26]/10 text-[#F4F4F5]"
                    : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#F4F4F5]"
                }`}
              >
                <RectangleHorizontal className="h-5 w-5 shrink-0" />
                <div>
                  <div className="font-mono text-sm font-medium" dir="ltr">
                    16:9
                  </div>
                  <div className="text-[11px] text-[#71717A]">عريض سينمائي</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAspectRatio("9:16")}
                className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-right cursor-pointer transition-colors ${
                  aspectRatio === "9:16"
                    ? "border-[#D99B26] bg-[#D99B26]/10 text-[#F4F4F5]"
                    : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#F4F4F5]"
                }`}
              >
                <RectangleVertical className="h-5 w-5 shrink-0" />
                <div>
                  <div className="font-mono text-sm font-medium" dir="ltr">
                    9:16
                  </div>
                  <div className="text-[11px] text-[#71717A]">عمودي للقصص والهاتف</div>
                </div>
              </button>
            </div>
          </div>

          {/* Duration & Resolution */}
          <div className="grid grid-cols-1 gap-5 border-t border-[#27272A] pt-5 sm:grid-cols-2">
            <div className="space-y-2.5">
              <span className="block text-xs font-medium text-[#A1A1AA]">مدة المقطع</span>
              <div className="flex flex-wrap gap-1.5">
                {DURATIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDuration(item.id)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      duration === item.id
                        ? "border-[#D99B26] bg-[#D99B26]/10 text-[#F4F4F5]"
                        : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:text-[#F4F4F5]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-xs font-medium text-[#A1A1AA]">الدقة</span>
              <div className="flex flex-wrap gap-1.5">
                {RESOLUTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setResolution(item.id)}
                    className={`rounded-md border px-3 py-1.5 font-mono text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      resolution === item.id
                        ? "border-[#D99B26] bg-[#D99B26]/10 text-[#F4F4F5]"
                        : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:text-[#F4F4F5]"
                    }`}
                    dir="ltr"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className={`rounded-lg border px-4 py-3 text-sm leading-relaxed ${
                error.code === "PAID_KEY_REQUIRED" || error.code === "QUOTA_EXCEEDED"
                  ? "border-[#D99B26]/40 bg-[#D99B26]/10 text-[#FEF3C7]"
                  : "border-red-500/30 bg-red-500/10 text-red-200"
              }`}
            >
              <p>{error.message}</p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#27272A] pt-5">
            <span className="text-xs text-[#71717A]" dir="ltr">
              {aspectRatio} · {duration} · {resolution}
            </span>
            <button
              type="button"
              disabled={isGenerating || !prompt.trim()}
              onClick={() => void handleGenerateVideo()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#D99B26] px-6 text-sm font-semibold text-[#09090B] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:bg-[#EAB308] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>جارٍ توليد الفيديو…</span>
                </>
              ) : (
                <>
                  <Film className="h-4 w-4" />
                  <span>توليد الفيديو</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Video Stage */}
        <div className="space-y-6 lg:col-span-6">
          <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#111114]">
            {currentVideo ? (
              <div className="space-y-4 p-5">
                <div
                  className={`mx-auto overflow-hidden rounded-lg bg-[#09090B] ${
                    currentVideo.aspectRatio === "9:16" ? "max-w-[300px] aspect-[9/16]" : "w-full aspect-video"
                  }`}
                >
                  <video
                    key={currentVideo.url}
                    src={currentVideo.url}
                    controls
                    playsInline
                    className="h-full w-full object-contain"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="space-y-1">
                    <h2 className="font-display text-base font-semibold text-[#F4F4F5]">
                      {currentVideo.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                      <span className="font-mono" dir="ltr">
                        {currentVideo.aspectRatio}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{currentVideo.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono" dir="ltr">
                        {currentVideo.resolution}
                      </span>
                      {currentVideo.byteLength ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums" dir="ltr">
                            {formatBytes(currentVideo.byteLength)}
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <a
                    href={`${currentVideo.url}?download=1`}
                    download
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#27272A] bg-[#18181B] px-4 text-xs font-medium text-[#F4F4F5] whitespace-nowrap shrink-0 transition-colors hover:bg-[#27272A]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>تنزيل MP4</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="p-5">
                <div
                  className={`relative mx-auto overflow-hidden rounded-lg bg-[#09090B] ${
                    aspectRatio === "9:16" ? "max-w-[290px] aspect-[9/16]" : "w-full aspect-video"
                  }`}
                >
                  {!failedImages[activeInspiration.id] ? (
                    <img
                      src={activeInspiration.image}
                      alt={activeInspiration.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [activeInspiration.id]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#18181B] text-[#71717A]">
                      <Film className="h-10 w-10" />
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-[#09090B]/25 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <p className="font-mono text-[11px] text-[#EAB308]" dir="ltr">
                      {aspectRatio} · {duration} · {resolution}
                    </p>
                    <h2 className="mt-1 font-display text-base font-semibold text-[#F4F4F5]">
                      {isGenerating ? "جارٍ إخراج وتوليد المشهد…" : "معاينة إطار الفيديو"}
                    </h2>
                    <p className="mt-1 text-xs text-[#D4D4D8]">
                      {isGenerating
                        ? "قد تستغرق عملية توليد الفيديو دقيقة إلى دقيقتين حسب المدة والدقة."
                        : "يتكيف الإطار تلقائياً بين العرض السينمائي 16:9 والتنسيق العمودي 9:16."}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Note about paid tier key cleanly without nagging */}
          <p className="text-xs leading-relaxed text-[#71717A]">
            ملاحظة: توليد الفيديو يتطلب مفتاح API مدفوع ومفعّل الفوترة في لوحة الإعدادات (Settings &gt; Secrets).
          </p>
        </div>
      </div>

      {/* Prompt Inspiration Gallery */}
      <div className="mt-12 space-y-5 border-t border-[#27272A] pt-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[#F4F4F5]">
            نماذج إلهام جاهزة للمشاهد
          </h2>
          <span className="text-xs text-[#71717A]">اختر أي مشهد لتعبئة الوصف ونسبة العرض تلقائياً</span>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {VIDEO_INSPIRATIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTitle(item.title);
                setPrompt(item.prompt);
                setAspectRatio(item.aspectRatio);
                setDuration(item.duration);
                setError(null);
              }}
              className="group overflow-hidden rounded-xl border border-[#27272A] bg-[#111114] text-right cursor-pointer transition-colors hover:border-[#D99B26]/60"
            >
              <div className="aspect-video w-full overflow-hidden bg-[#18181B]">
                {!failedImages[item.id] ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((prev) => ({ ...prev, [item.id]: true }))}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#71717A]">
                    <Film className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="space-y-1 p-4">
                <h3 className="font-display text-sm font-semibold text-[#F4F4F5] group-hover:text-[#EAB308]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#71717A]">{item.caption}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
