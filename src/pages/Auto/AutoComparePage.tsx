import React from "react";
import { Link } from "react-router-dom";
import { Scale, X, ArrowLeft, Car, ShieldCheck } from "lucide-react";
import { useVehicleComparison } from "../../hooks/useVehicleComparison";
import {
  formatPriceMillions,
  formatPriceDZD,
  formatMileage,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  PAPER_STATUS_LABELS,
  BODY_CONDITION_LABELS,
} from "../../domains/auto/auto.utils";
import { OlmaAutoFooter } from "../../components/Auto/OlmaAutoFooter";

export const AutoComparePage: React.FC = () => {
  const { comparedVehicles, removeFromCompare, clearComparison } = useVehicleComparison();

  const lowestPrice =
    comparedVehicles.length > 1 ? Math.min(...comparedVehicles.map((v) => v.price)) : null;
  const lowestMileage =
    comparedVehicles.length > 1 ? Math.min(...comparedVehicles.map((v) => v.mileage)) : null;

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111317] flex flex-col">
      <section className="bg-[#111317] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#F87171]">
              <Scale className="w-4 h-4" />
              <span>Comparateur Technique</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Comparez jusqu&apos;à 3 véhicules côte à côte
            </h1>
          </div>

          {comparedVehicles.length > 0 && (
            <button
              type="button"
              onClick={clearComparison}
              className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer border border-white/15 self-start sm:self-auto"
            >
              Vider le comparateur
            </button>
          )}
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {comparedVehicles.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E5EB] py-16 px-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#F6F7F9] mx-auto flex items-center justify-center text-[#5B6270]">
              <Scale className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-black text-[#111317]">Aucun véhicule sélectionné</h2>
              <p className="text-sm text-[#5B6270] max-w-md mx-auto">
                Cliquez sur l&apos;icône balance sur n&apos;importe quelle annonce du showroom pour comparer les
                prix, kilométrages, papiers et états carrosserie.
              </p>
            </div>
            <Link
              to="/auto"
              className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-extrabold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Explorer le showroom</span>
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E2E5EB] overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E5EB]">
                  <th className="p-5 w-48 text-xs font-extrabold uppercase tracking-wider text-[#5B6270] align-bottom">
                    Critères
                  </th>
                  {comparedVehicles.map((v) => (
                    <th key={v.id} className="p-5 align-top border-l border-[#E2E5EB] min-w-[220px]">
                      <div className="relative space-y-3">
                        <button
                          type="button"
                          onClick={() => removeFromCompare(v.id)}
                          aria-label={`Retirer ${v.title}`}
                          className="absolute top-2 right-2 z-10 w-8 h-8 rounded-lg bg-[#111317]/80 hover:bg-[#C81E2B] text-white flex items-center justify-center transition-colors cursor-pointer border-none"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <Link to={`/auto/vehicules/${v.id}`} className="block aspect-16/10 rounded-xl overflow-hidden bg-[#111317]">
                          {v.primaryImageUrl ? (
                            <img src={v.primaryImageUrl} alt={v.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-neutral-500">
                              <Car className="w-8 h-8" />
                            </div>
                          )}
                        </Link>
                        <div>
                          <Link
                            to={`/auto/vehicules/${v.id}`}
                            className="text-sm font-black text-[#111317] hover:text-[#C81E2B] transition-colors line-clamp-2"
                          >
                            {v.title}
                          </Link>
                          <div className="text-xs font-semibold text-[#5B6270] mt-0.5">{v.wilayaName}</div>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E5EB] text-sm">
                <tr>
                  <td className="p-4 text-xs font-extrabold uppercase tracking-wider text-[#5B6270]">Prix</td>
                  {comparedVehicles.map((v) => {
                    const isBest = lowestPrice !== null && v.price === lowestPrice;
                    return (
                      <td key={v.id} className="p-4 border-l border-[#E2E5EB] tabular-nums">
                        <div className={`text-base font-black ${isBest ? "text-[#C81E2B]" : "text-[#111317]"}`}>
                          {formatPriceMillions(v.price)}
                        </div>
                        <div className="text-xs text-[#5B6270]">{formatPriceDZD(v.price)}</div>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-extrabold uppercase tracking-wider text-[#5B6270]">Année</td>
                  {comparedVehicles.map((v) => (
                    <td key={v.id} className="p-4 border-l border-[#E2E5EB] font-bold text-[#111317] tabular-nums">
                      {v.year}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-extrabold uppercase tracking-wider text-[#5B6270]">Kilométrage</td>
                  {comparedVehicles.map((v) => {
                    const isBest = lowestMileage !== null && v.mileage === lowestMileage;
                    return (
                      <td
                        key={v.id}
                        className={`p-4 border-l border-[#E2E5EB] font-bold tabular-nums ${
                          isBest ? "text-[#C81E2B]" : "text-[#111317]"
                        }`}
                      >
                        {formatMileage(v.mileage)}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-extrabold uppercase tracking-wider text-[#5B6270]">Énergie / Boîte</td>
                  {comparedVehicles.map((v) => (
                    <td key={v.id} className="p-4 border-l border-[#E2E5EB] font-semibold text-[#111317]">
                      {FUEL_LABELS[v.fuel]} · {TRANSMISSION_LABELS[v.transmission]}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-extrabold uppercase tracking-wider text-[#5B6270]">Papiers</td>
                  {comparedVehicles.map((v) => (
                    <td key={v.id} className="p-4 border-l border-[#E2E5EB] font-semibold text-[#111317]">
                      <span className="inline-flex items-center gap-1.5">
                        {v.paperStatus === "safia" && <ShieldCheck className="w-4 h-4 text-[#C81E2B]" />}
                        <span>{PAPER_STATUS_LABELS[v.paperStatus]?.label || v.paperStatus}</span>
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-extrabold uppercase tracking-wider text-[#5B6270]">Carrosserie</td>
                  {comparedVehicles.map((v) => (
                    <td key={v.id} className="p-4 border-l border-[#E2E5EB] font-semibold text-[#111317]">
                      {BODY_CONDITION_LABELS[v.bodyCondition]?.label || v.bodyCondition}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </main>

      <OlmaAutoFooter />
    </div>
  );
};

export default AutoComparePage;
