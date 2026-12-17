import React from 'react';
import { Layers, Maximize2, Minimize2, Plus, Minus, LocateFixed } from 'lucide-react';

interface MapControlsOverlayProps {
  mapTypeId: 'roadmap' | 'satellite' | 'hybrid';
  onToggleMapType: () => void;
  isFullscreen: boolean;
  onToggleFullscreen?: () => void;
  allowFullscreenToggle?: boolean;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onRecenter?: () => void;
  recenterTitle?: string;
}

export const MapControlsOverlay: React.FC<MapControlsOverlayProps> = ({
  mapTypeId,
  onToggleMapType,
  isFullscreen,
  onToggleFullscreen,
  allowFullscreenToggle = true,
  onZoomIn,
  onZoomOut,
  onRecenter,
  recenterTitle = 'Recentrer sur le bien',
}) => {
  return (
    <div
      className="absolute top-3 right-3 z-30 flex flex-col items-end gap-2 pointer-events-none"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Top action row */}
      <div className="flex items-center gap-1.5 pointer-events-auto">
        {onRecenter && (
          <button
            type="button"
            onClick={onRecenter}
            className="p-2 rounded-full bg-white/95 backdrop-blur-md text-[#1565F6] shadow-[0_6px_16px_-4px_rgba(13,43,91,0.16)] border border-white hover:bg-[#0D2B5B] hover:text-white transition-colors duration-150 cursor-pointer group active:scale-95"
            title={recenterTitle}
          >
            <LocateFixed className="w-4 h-4 text-[#1565F6] group-hover:text-white" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMapType}
          className="px-3 py-2 rounded-full bg-white/95 backdrop-blur-md text-[#0B1A33] shadow-[0_6px_16px_-4px_rgba(13,43,91,0.16)] border border-white hover:bg-[#F4F8FE] text-xs font-semibold transition-colors duration-150 flex items-center gap-1.5 cursor-pointer active:scale-95"
          title="Basculer vue satellite / plan"
        >
          <Layers className="w-4 h-4 text-[#1565F6]" />
          <span className="text-[11px] hidden sm:inline">
            {mapTypeId === 'roadmap' ? 'Satellite' : 'Plan'}
          </span>
        </button>

        {allowFullscreenToggle && onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="p-2 rounded-full bg-[#0D2B5B] text-white shadow-[0_6px_16px_-4px_rgba(13,43,91,0.32)] hover:bg-[#081E42] transition-colors duration-150 cursor-pointer active:scale-95"
            title={isFullscreen ? 'Quitter le plein écran' : 'Agrandir la carte'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Vertical zoom buttons (if available) */}
      {(onZoomIn || onZoomOut) && (
        <div className="flex flex-col rounded-2xl overflow-hidden shadow-[0_6px_16px_-4px_rgba(13,43,91,0.16)] border border-white bg-white/95 backdrop-blur-md pointer-events-auto mt-1">
          {onZoomIn && (
            <button
              type="button"
              onClick={onZoomIn}
              className="p-2 text-[#0B1A33] hover:bg-[#EDF2FA] hover:text-[#1565F6] transition-colors border-b border-[#E8EFF8] flex items-center justify-center cursor-pointer active:scale-95"
              title="Zoomer (+)"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
          {onZoomOut && (
            <button
              type="button"
              onClick={onZoomOut}
              className="p-2 text-[#0B1A33] hover:bg-[#EDF2FA] hover:text-[#1565F6] transition-colors flex items-center justify-center cursor-pointer active:scale-95"
              title="Dézoomer (-)"
            >
              <Minus className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
