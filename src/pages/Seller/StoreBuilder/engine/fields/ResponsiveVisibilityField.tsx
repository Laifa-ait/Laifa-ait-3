import React from "react";
import { AlignCenter, AlignLeft, AlignRight, Monitor, Smartphone, Tablet } from "lucide-react";
import type { ResponsiveVisibilityValue } from "../puck.types";

export interface ResponsiveVisibilityFieldProps {
  value?: ResponsiveVisibilityValue;
  onChange: (next: ResponsiveVisibilityValue) => void;
  showAlignment?: boolean;
}

export const ResponsiveVisibilityField: React.FC<ResponsiveVisibilityFieldProps> = ({
  value = {},
  onChange,
  showAlignment = true,
}) => {
  const toggleFlag = (key: "hideOnDesktop" | "hideOnTablet" | "hideOnMobile") => {
    onChange({
      ...value,
      [key]: !value[key],
    });
  };

  const setAlign = (textAlign: "left" | "center" | "right") => {
    onChange({
      ...value,
      textAlign,
    });
  };

  return (
    <div className="space-y-3 text-start">
      <div className="space-y-1.5">
        <span className="block text-[11.5px] font-semibold text-slate-700">
          Visibilité par appareil
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { key: "hideOnDesktop" as const, label: "Desktop", Icon: Monitor },
            { key: "hideOnTablet" as const, label: "Tablette", Icon: Tablet },
            { key: "hideOnMobile" as const, label: "Mobile", Icon: Smartphone },
          ].map(({ key, label, Icon }) => {
            const isHidden = Boolean(value[key]);
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleFlag(key)}
                className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                  isHidden
                    ? "bg-slate-100 border-slate-300 text-slate-400 line-through"
                    : "bg-white border-slate-900 text-slate-900"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {showAlignment && (
        <div className="space-y-1.5">
          <span className="block text-[11.5px] font-semibold text-slate-700">
            Alignement du contenu
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: "left" as const, label: "Gauche", Icon: AlignLeft },
              { id: "center" as const, label: "Centré", Icon: AlignCenter },
              { id: "right" as const, label: "Droite", Icon: AlignRight },
            ].map(({ id, label, Icon }) => {
              const active = (value.textAlign || "left") === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAlign(id)}
                  className={`flex items-center justify-center gap-1.5 h-8 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-slate-900 border-slate-900 text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
