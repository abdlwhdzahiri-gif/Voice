import type { StudioTab } from "../types";

interface TopBarProps {
  activeTab: StudioTab;
  onTabChange: (tab: StudioTab) => void;
  onNewProject: () => void;
  libraryCount: number;
}

export function TopBar({ activeTab, onTabChange, onNewProject, libraryCount }: TopBarProps) {
  const navItems: Array<{ id: StudioTab; label: string }> = [
    { id: "voice", label: "الصوت" },
    { id: "video", label: "الفيديو" },
    { id: "library", label: libraryCount > 0 ? `المكتبة (${libraryCount})` : "المكتبة" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#27272A] bg-[#09090B]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-8 px-5 md:px-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onTabChange("voice")}
          className="font-display text-xl font-semibold tracking-tight text-[#F4F4F5] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#EAB308]"
        >
          صدى ورؤية
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="التنقل الرئيسي" className="flex items-center gap-6 md:gap-8">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive ? "text-[#F4F4F5]" : "text-[#A1A1AA] hover:text-[#F4F4F5]"
                }`}
              >
                {item.label}
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#D99B26]"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onNewProject}
          className="rounded-lg bg-[#D99B26] px-4 py-2 text-sm font-semibold text-[#09090B] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:bg-[#EAB308] active:scale-[0.98]"
        >
          مشروع جديد
        </button>
      </div>
    </header>
  );
}
