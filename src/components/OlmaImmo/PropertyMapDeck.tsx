import React, { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PublicPropertyDTO } from '../../types/realEstate';
import { ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface PropertyMapDeckProps {
  properties: PublicPropertyDTO[];
  selectedPropertyId?: string;
  onSelectProperty: (id: string) => void;
  show: boolean;
}

export const PropertyMapDeck: React.FC<PropertyMapDeckProps> = ({
  properties,
  selectedPropertyId,
  onSelectProperty,
  show,
}) => {
  const navigate = useNavigate();
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (selectedPropertyId && carouselRef.current) {
      const cardEl = carouselRef.current.querySelector(`[data-card-id="${selectedPropertyId}"]`);
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }, [selectedPropertyId]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 30 }}
          className="absolute bottom-4 left-2 right-2 sm:left-4 sm:right-4 z-30 pointer-events-none"
        >
          <div
            ref={carouselRef}
            className="flex items-center gap-3 overflow-x-auto pb-2 pt-1 px-2 scrollbar-none pointer-events-auto"
          >
            {properties.slice(0, 50).map((p, idx) => {
              const isSelected = selectedPropertyId === p.id;
              return (
                <div
                  key={p.id}
                  data-card-id={p.id}
                  onClick={() => onSelectProperty(p.id)}
                  className={`shrink-0 w-64 sm:w-72 bg-white/95 backdrop-blur-md rounded-[20px] p-2.5 border transition-[transform,box-shadow,border-color] duration-150 cursor-pointer shadow-[0_12px_28px_-8px_rgba(13,43,91,0.18)] hover:shadow-xl ${
                    isSelected
                      ? 'border-[#1565F6] ring-2 ring-[#1565F6] scale-[1.02]'
                      : 'border-white/90 hover:border-[#C3D2E6]'
                  }`}
                >
                  <div className="flex gap-2.5 items-center">
                    <img
                      src={p.images?.[0] || '/images/immo-property-placeholder.svg'}
                      alt={p.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (!img.dataset.fallbackApplied) {
                          img.dataset.fallbackApplied = '1';
                          img.src = '/images/immo-property-placeholder.svg';
                        }
                      }}
                      className="w-16 h-16 rounded-2xl object-cover object-center shrink-0 bg-[#E8EFF8]"
                    />
                    <div className="flex-1 min-w-0 pr-0.5">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#1565F6] bg-[#E7F0FD] px-2 py-0.5 rounded-full inline-block">
                          {p.wilaya || p.location?.wilaya || 'Alger'}
                        </span>
                        <span className="text-[10px] text-[#52637A] font-semibold tabular-nums">
                          {idx + 1}/{properties.length}
                        </span>
                      </div>
                      <h4 className="text-[12.5px] font-bold text-[#0B1A33] truncate">
                        {p.title}
                      </h4>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-[13px] font-extrabold text-[#1565F6] tabular-nums">
                          {p.price.toLocaleString('fr-FR')} DZD
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/immo/property/${p.id}`);
                          }}
                          className="p-1.5 rounded-full bg-[#0D2B5B] text-white hover:bg-[#081E42] transition-colors duration-150 cursor-pointer"
                          title="Voir le bien"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
