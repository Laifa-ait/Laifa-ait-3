import React, { useRef, useState, useEffect, useMemo, useCallback, useId } from "react";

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

const SPRING_CSS_TIMING = "transform 340ms cubic-bezier(0.34, 1.56, 0.64, 1)";

export function CurvedBottomNav<T = string>({
  items,
  activeId,
  onChange,
  className = "",
  barColor = "#ffffff",
  accentColor = "#9F1239",
}: CurvedBottomNavProps<T>): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(375);
  const maskId = useId().replace(/:/g, "_") + "_mask";
  const filterId = useId().replace(/:/g, "_") + "_filter";

  const activeIndex = useMemo(() => {
    const idx = items.findIndex((it) => it.id === activeId);
    return idx >= 0 ? idx : 0;
  }, [items, activeId]);

  const activeItem = items[activeIndex];
  const ActiveIcon = activeItem?.icon;

  const updateWidth = useCallback(() => {
    if (containerRef.current) {
      setContainerWidth(containerRef.current.offsetWidth);
    }
  }, []);

  useEffect(() => {
    updateWidth();
    if (!containerRef.current) return;
    const observer = new ResizeObserver(() => updateWidth());
    observer.observe(containerRef.current);
    window.addEventListener("resize", updateWidth);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateWidth);
    };
  }, [updateWidth]);

  const count = items.length || 1;
  const paddingX = 8;
  const availableWidth = Math.max(0, containerWidth - paddingX * 2);
  const itemWidth = availableWidth / count;
  const activeCenterX = paddingX + (activeIndex + 0.5) * itemWidth;

  const barHeight = 64;

  return (
    <div
      dir="ltr"
      ref={containerRef}
      className={`relative w-full max-w-md mx-auto select-none ${className}`}
      style={{ paddingBottom: "env(safe-area-inset-bottom, 12px)" }}
    >
      <div className="absolute inset-x-0 bottom-0 top-[60px] bg-white pointer-events-none" />

      <svg
        width={containerWidth}
        height={barHeight + 10}
        className="absolute top-0 left-0 w-full h-[74px] pointer-events-none"
        style={{ overflow: "visible" }}
      >
        <defs>
          <filter id={filterId} x="-10%" y="-40%" width="120%" height="180%">
            <feDropShadow dx="0" dy="-3" stdDeviation="6" floodColor="rgba(20, 20, 20, 0.08)" />
            <feDropShadow dx="0" dy="-1" stdDeviation="2" floodColor="rgba(20, 20, 20, 0.04)" />
          </filter>

          <mask id={maskId}>
            <rect x="-100" y="0" width="3000" height="200" fill="white" />
            <g
              style={{
                transform: `translateX(${activeCenterX}px)`,
                transition: SPRING_CSS_TIMING,
              }}
            >
              <path
                d="M -46 -4 L -46 0 C -32 0, -22 32, 0 32 C 22 32, 32 0, 46 0 L 46 -4 Z"
                fill="black"
              />
            </g>
          </mask>
        </defs>

        <rect
          x="0"
          y="0"
          width="100%"
          height={barHeight}
          fill={barColor}
          mask={`url(#${maskId})`}
          filter={`url(#${filterId})`}
        />

        <line
          x1="0"
          y1="0"
          x2="100%"
          y2="0"
          stroke="#E5E2DC"
          strokeWidth="1.2"
          strokeOpacity="0.9"
          mask={`url(#${maskId})`}
        />

        <g
          style={{
            transform: `translateX(${activeCenterX}px)`,
            transition: SPRING_CSS_TIMING,
          }}
        >
          <path
            d="M -46 0 C -32 0, -22 32, 0 32 C 22 32, 32 0, 46 0"
            fill="none"
            stroke="#E5E2DC"
            strokeWidth="1.2"
            strokeOpacity="0.9"
          />
        </g>
      </svg>

      {/* Active Floating Bubble (Ruby Crimson) */}
      <div
        className="absolute -top-5 w-[54px] h-[54px] rounded-full flex items-center justify-center border-[3.5px] border-white pointer-events-none z-20 shadow-[0_8px_20px_rgba(159,18,57,0.34)] will-change-transform"
        style={{
          background: `linear-gradient(135deg, #BE123C 0%, ${accentColor} 58%, #881337 100%)`,
          transform: `translate3d(${activeCenterX - 27}px, 0, 0)`,
          transition: SPRING_CSS_TIMING,
        }}
      >
        {ActiveIcon && (
          <div
            key={String(activeId)}
            className="text-white flex items-center justify-center drop-shadow-xs animate-[fade-in_0.2s_ease-out_forwards]"
          >
            <ActiveIcon className="w-5 h-5 stroke-[2.4]" />
          </div>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-around h-[64px] w-full px-2">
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
              aria-label={item.ariaLabel || item.label || String(item.id)}
              className="relative flex-1 h-full flex flex-col items-center justify-center bg-transparent border-none cursor-pointer focus:outline-none select-none transition-transform active:scale-90"
            >
              <div
                className={`relative flex items-center justify-center text-[#57534E] hover:text-[#9F1239] transition-all duration-300 ${
                  isActive ? "opacity-0 scale-50 -translate-y-2" : "opacity-90 scale-100 translate-y-0"
                }`}
              >
                <Icon className="w-5 h-5 stroke-[2]" />

                {item.badge !== undefined && item.badge !== false && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] bg-[#9F1239] text-white rounded-full text-[9px] font-bold flex items-center justify-center px-1 border-2 border-white shadow-xs tabular-nums">
                    {item.badge}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
