import React from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { AutoPartDto } from "../../../domains/auto/autoParts.types";
import { formatPriceDZD, getWilayaNameById } from "../../../domains/auto/auto.utils";
import { resolveAutoPartPhoto } from "../../../domains/auto/autoAssets";

const CATEGORY_LABELS: Record<string, string> = {
  moteur: "Moteur & Boîte",
  carrosserie: "Carrosserie",
  optique: "Optiques & Phares",
  freinage: "Freinage",
  suspension: "Suspension",
  habitacle: "Habitacle",
  casse_depecage: "Casse Auto / Dépeçage",
  autre: "Accessoires & Autre",
};

const CONDITION_LABELS: Record<string, string> = {
  neuf: "Neuf OEM",
  tres_bon_etat: "Très bon état",
  bon_etat: "Bon état",
  pour_pieces: "Casse / Dépeçage",
};

interface AutoPartCardProps {
  part: AutoPartDto;
}

export const AutoPartCard: React.FC<AutoPartCardProps> = ({ part }) => {
  const wilayaName = getWilayaNameById(part.wilayaId);
  const conditionLabel = CONDITION_LABELS[part.condition] || part.condition;
  const fallbackPhoto = resolveAutoPartPhoto(part.category);
  const primaryImage = part.images[0] || fallbackPhoto;

  return (
    <Link
      to={`/auto/pieces/${part.id}`}
      className="group bg-white border border-[#E2E5EB] hover:border-[#111317]/40 rounded-2xl overflow-hidden transition-all duration-200 flex flex-col h-full hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/5"
    >
      {/* Photo Frame */}
      <div className="relative aspect-16/10 bg-[#111317] overflow-hidden">
        <img
          src={primaryImage}
          alt={part.title}
          onError={(e) => {
            const target = e.currentTarget;
            if (target.src !== fallbackPhoto) target.src = fallbackPhoto;
          }}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#111317]/75 to-transparent pointer-events-none" />

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#111317]/85 backdrop-blur-xs text-white">
            {conditionLabel}
          </span>
          {part.isJunkYard && (
            <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-[#C81E2B] text-white">
              Casse Pro
            </span>
          )}
        </div>

        <div className="absolute bottom-3 left-3 text-[11px] font-bold text-neutral-200">
          {CATEGORY_LABELS[part.category] || part.category}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
        <div className="space-y-2">
          <h3 className="text-sm font-black text-[#111317] group-hover:text-[#C81E2B] transition-colors line-clamp-2 leading-snug">
            {part.title}
          </h3>

          {part.compatibilities.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5B6270] font-semibold">
              {part.compatibilities.slice(0, 2).map((c, idx) => (
                <span key={idx} className="inline-flex items-center gap-1">
                  {c.isCertified ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-[#C81E2B] shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5B6270] shrink-0" />
                  )}
                  <span>
                    {c.brand} {c.model} ({c.yearStart}–{c.yearEnd})
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[#E2E5EB] flex items-end justify-between gap-2">
          <div className="flex items-center gap-1 text-[#5B6270] text-xs font-semibold min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#111317] shrink-0" />
            <span className="truncate">
              {part.commune}, {wilayaName}
            </span>
          </div>

          <div className="text-right shrink-0 tabular-nums">
            <p className="text-base font-black text-[#111317] tracking-tight">
              {formatPriceDZD(part.priceDZD)}
            </p>
            {part.isPriceNegotiable && (
              <span className="text-[11px] text-[#5B6270] font-semibold">Négociable</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};
