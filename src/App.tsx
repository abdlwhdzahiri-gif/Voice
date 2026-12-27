import { useEffect, useState } from "react";
import { TopBar } from "./components/TopBar";
import { VoiceStudio } from "./components/VoiceStudio";
import { VideoStudio } from "./components/VideoStudio";
import { LibraryView } from "./components/LibraryView";
import type { MediaCreation, StudioTab } from "./types";

const STORAGE_KEY = "sada_ruya_library_v1";

function loadLibrary(): MediaCreation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>("voice");
  const [library, setLibrary] = useState<MediaCreation[]>(() => loadLibrary());
  const [resetSignal, setResetSignal] = useState(0);
  const [remixSource, setRemixSource] = useState<MediaCreation | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(library.slice(0, 40)));
    } catch {
      // Ignore storage quota errors
    }
  }, [library]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleNotify = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
  };

  const handleCreated = (item: MediaCreation) => {
    setLibrary((prev) => [item, ...prev.filter((existing) => existing.id !== item.id)]);
  };

  const handleDelete = (id: string, filename: string) => {
    setLibrary((prev) => prev.filter((item) => item.id !== id));
    void fetch(`/api/media/${encodeURIComponent(filename)}`, { method: "DELETE" }).catch(() => {});
    handleNotify("تم حذف العنصر من المكتبة.", "success");
  };

  const handleRemix = (item: MediaCreation) => {
    setRemixSource(item);
    setActiveTab("voice");
  };

  const handleNewProject = () => {
    setRemixSource(null);
    setActiveTab("voice");
    setResetSignal((prev) => prev + 1);
  };

  const recentAudios = library.filter((i) => i.kind === "audio");
  const recentVideos = library.filter((i) => i.kind === "video");

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F4F5] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onNewProject={handleNewProject}
        libraryCount={library.length}
      />

      <main className="flex-1">
        {activeTab === "voice" ? (
          <VoiceStudio
            key={`voice-${resetSignal}`}
            onCreated={handleCreated}
            recentAudios={recentAudios}
            onNotify={handleNotify}
            remixSource={remixSource}
            onClearRemix={() => setRemixSource(null)}
          />
        ) : activeTab === "video" ? (
          <VideoStudio
            key={`video-${resetSignal}`}
            onCreated={handleCreated}
            recentVideos={recentVideos}
            onNotify={handleNotify}
          />
        ) : (
          <LibraryView
            items={library}
            onDelete={handleDelete}
            onNavigate={setActiveTab}
            onRemix={handleRemix}
          />
        )}
      </main>

      <footer className="border-t border-[#27272A] py-6">
        <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-2 px-5 text-xs text-[#71717A] sm:flex-row md:px-8">
          <span>صدى ورؤية · استوديو إنتاج الصوت والفيديو</span>
          <span>تُحفظ المشاريع محلياً في جلستك الحالية</span>
        </div>
      </footer>

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 left-6 z-50 max-w-sm rounded-lg border px-4 py-3 text-sm shadow-lg ${
            toast.tone === "error"
              ? "border-red-500/40 bg-[#18181B] text-red-200"
              : "border-[#D99B26]/40 bg-[#18181B] text-[#FEF3C7]"
          }`}
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
