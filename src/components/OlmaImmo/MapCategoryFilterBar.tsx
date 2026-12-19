import React from 'react';
import { Home, Store, KeyRound, Tag, Layers } from 'lucide-react';

export type MapFilterCategory = 'all' | 'sale' | 'rent' | 'house' | 'commercial';

interface MapCategoryFilterBarProps {
  activeFilter: MapFilterCategory;
  onFilterChange: (filter: MapFilterCategory) => void;
}

export const MapCategoryFilterBar: React.FC<MapCategoryFilterBarProps> = ({
  activeFilter,
  onFilterChange,
}) => {
  const filterButtons: Array<{ id: MapFilterCategory; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'all', label: 'Tous', icon: Layers },
    { id: 'sale', label: 'Vente', icon: Tag },
    { id: 'rent', label: 'Location', icon: KeyRound },
    { id: 'house', label: 'Villas', icon: Home },
    { id: 'commercial', label: 'Locaux', icon: Store },
  ];

  return (
    <div
      className="absolute top-3 start-3 max-w-[calc(100%-120px)] sm:max-w-[calc(100%-160px)] z-30 flex items-center pointer-events-none"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="pointer-events-auto bg-white/95 backdrop-blur-md px-1.5 py-1.5 rounded-full border border-white/90 shadow-[0_8px_22px_-6px_rgba(13,43,91,0.16)] flex items-center gap-1 max-w-full overflow-x-auto scrollbar-none">
        {filterButtons.map((btn) => {
          const Icon = btn.icon;
          const isSelected = activeFilter === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onFilterChange(btn.id);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-[background-color,color,box-shadow] duration-150 flex items-center gap-1.5 shrink-0 cursor-pointer border ${
                isSelected
                  ? 'bg-[#0D2B5B] text-white border-[#0D2B5B] shadow-xs'
                  : 'bg-[#F4F8FE] hover:bg-[#E7F0FD] text-[#0B1A33] border-white'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-[#60A5FA]' : 'text-[#1565F6]'}`} />
              <span className="whitespace-nowrap">{btn.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
