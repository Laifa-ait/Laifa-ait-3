import React from "react";

export interface CurvedNavItem<T = string> {
  id: T;
  label?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string | boolean;
  ariaLabel?: string;
  onClick?: () => void;
}

export interface CurvedBottomNavProps<T = string> {
  items: CurvedNavItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  className?: string;
  barColor?: string;
  accentColor?: string;
}

export function CurvedBottomNav<T = string>({
  items,
  activeId,
  onChange,
  className = "",
}: CurvedBottomNavProps<T>): React.JSX.Element {
  return (
    <nav
      aria-label="Navigation mobile"
      className={`w-full bg-white/95 backdrop-blur-md border-t border-[#E5E9F0] shadow-[0_-4px_16px_rgba(31,41,55,0.05)] select-none ${className}`}
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="flex items-center justify-around h-14 w-full max-w-lg mx-auto px-1">
        {items.map((item) => {
          const isActive = item.id === activeId;
          const Icon = item.icon;

          return (
            <button
              key={String(item.id)}
              type="button"
              onClick={() => {
                onChange(item.id);
                item.onClick?.();
              }}
              aria-current={isActive ? "page" : undefined}
              aria-label={item.ariaLabel || item.label || String(item.id)}
              className="relative flex-1 h-full flex flex-col items-center justify-center gap-0.5 bg-transparent border-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E49] focus-visible:ring-inset rounded-lg transition-colors active:scale-95"
            >
              <span
                className={`relative flex items-center justify-center w-9 h-6 rounded-lg transition-colors duration-200 ${
                  isActive
                    ? "bg-[#FFF1F3] text-[#D91E49]"
                    : "text-[#64748B] hover:text-[#1F2937]"
                }`}
              >
                <Icon className="w-5 h-5 stroke-[1.9]" />
                {item.badge !== undefined && item.badge !== false && (
                  <span className="absolute -top-1 -end-1.5 min-w-[16px] h-[16px] bg-[#D91E49] text-white rounded-full text-[9px] font-bold flex items-center justify-center px-1 border border-white tabular-nums">
                    {item.badge}
                  </span>
                )}
              </span>
              {item.label && (
                <span
                  className={`text-[10px] leading-none font-medium truncate max-w-[64px] transition-colors duration-200 ${
                    isActive ? "text-[#D91E49] font-semibold" : "text-[#64748B]"
                  }`}
                >
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
