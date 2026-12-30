import React from "react";
import { RotateCcw, Smartphone, Wand2 } from "lucide-react";
import type { HeroDeviceMeasureConfig } from "../../../../../../domains/seller/customPage.types";

interface HeroDeviceAdaptationBarProps {
  deviceTab: "desktop" | "tablet" | "mobile";
  pendingAdaptation: HeroDeviceMeasureConfig | null;
  hasCustomDeviceProfile: boolean;
  onRequestAdaptation: () => void;
  onConfirmAdaptation: () => void;
  onCancelAdaptation: () => void;
  onResetDeviceProfile?: () => void;
}

export const HeroDeviceAdaptationBar: React.FC<HeroDeviceAdaptationBarProps> = ({
  deviceTab,
  pendingAdaptation,
  hasCustomDeviceProfile,
  onRequestAdaptation,
  onConfirmAdaptation,
  onCancelAdaptation,
  onResetDeviceProfile,
}) => {
  if (deviceTab === "desktop") return null;
  const label = deviceTab === "mobile" ? "Mobile" : "Tablette";

  return (
    <div
      data-testid={`hero-device-adaptation-bar-${deviceTab}`}
      className="p-2.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[var(--studio-text)] flex items-center gap-1.5 min-w-0">
          <Smartphone className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0" />
          <span className="leading-tight">
            {hasCustomDeviceProfile ? `Profil ${label} personnalisé` : `Hérite de l'ordinateur`}
          </span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {hasCustomDeviceProfile && onResetDeviceProfile && (
            <button
              type="button"
              data-testid={`hero-reset-device-profile-${deviceTab}`}
              onClick={onResetDeviceProfile}
              className="min-h-[34px] sm:min-h-[26px] sm:h-6 px-2.5 sm:px-2 rounded border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface-hover)] text-[11px] sm:text-[10.5px] font-medium text-[var(--studio-text)] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>Réinitialiser</span>
            </button>
          )}
          <button
            type="button"
            data-testid={`hero-request-adaptation-${deviceTab}`}
            onClick={onRequestAdaptation}
            className="min-h-[34px] sm:min-h-[26px] sm:h-6 px-2.5 sm:px-2 rounded bg-[var(--studio-primary)] hover:opacity-90 text-[var(--studio-white)] text-[11px] sm:text-[10.5px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Wand2 className="w-3 h-3 shrink-0" />
            <span>Adapter</span>
          </button>
        </div>
      </div>

      {pendingAdaptation && (
        <div
          data-testid={`hero-adaptation-confirm-${deviceTab}`}
          className="pt-2 border-t border-[var(--studio-border)] flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-[10.5px]"
        >
          <span className="text-[var(--studio-muted)]">
            Appliquer l&apos;adaptation auto sur {label} ?
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid={`hero-cancel-adaptation-${deviceTab}`}
              onClick={onCancelAdaptation}
              className="min-h-[34px] sm:min-h-[26px] sm:h-6 px-2.5 sm:px-2 rounded border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] font-medium cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              data-testid={`hero-confirm-adaptation-${deviceTab}`}
              onClick={onConfirmAdaptation}
              className="min-h-[34px] sm:min-h-[26px] sm:h-6 px-2.5 sm:px-2 rounded bg-[var(--studio-primary)] text-[var(--studio-white)] font-semibold cursor-pointer"
            >
              Confirmer
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
