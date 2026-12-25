import React from "react";
import { FOCAL_POSITION_OPTIONS, type FocalPositionKey } from "../../../utils/imageRatioCheck";

interface FocalPointControlProps {
  label?: string;
  value?: string;
  onChange: (nextPosition: FocalPositionKey) => void;
  testIdPrefix?: string;
}

export const FocalPointControl: React.FC<FocalPointControlProps> = ({
  label = "Point focal de l'image",
  value = "center",
  onChange,
  testIdPrefix = "focal-point",
}) => {
  const normalized = (value || "center").trim().toLowerCase();
  const activeOption =
    FOCAL_POSITION_OPTIONS.find((opt) => opt.id === normalized) || FOCAL_POSITION_OPTIONS[4];

  return (
    <div className="space-y-1.5" data-testid={`${testIdPrefix}-control`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-semibold text-slate-700">{label}</span>
        <span className="text-[10.5px] font-medium text-slate-500">{activeOption.label}</span>
      </div>
      <div
        role="group"
        aria-label={label}
        className="inline-grid grid-cols-3 gap-1 p-1 rounded-lg border border-slate-200 bg-slate-50"
      >
        {FOCAL_POSITION_OPTIONS.map((opt) => {
          const isActive = opt.id === activeOption.id;
          return (
            <button
              key={opt.id}
              type="button"
              data-testid={`${testIdPrefix}-${opt.id}`}
              aria-label={opt.label}
              aria-pressed={isActive}
              title={opt.label}
              onClick={() => onChange(opt.id)}
              className={`w-7 h-7 rounded-md flex items-center justify-center transition-[background-color,border-color,transform] cursor-pointer ${
                isActive
                  ? "bg-slate-900 text-white border border-slate-900 shadow-2xs"
                  : "bg-white text-slate-400 border border-slate-200 hover:border-slate-400 hover:text-slate-700"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-white scale-110" : "bg-current"}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
};
