import React, { useState, useMemo } from "react";
import { Gauge, ShieldCheck } from "lucide-react";
import { CAR_BRANDS, getModelsForBrand } from "../../domains/auto/auto.brands";
import { calculateArgusEstimate } from "../../domains/auto/auto.argus";
import {
  VehicleFuel,
  VehicleTransmission,
  VehiclePaperStatus,
  VehicleBodyCondition,
} from "../../domains/auto/auto.types";
import {
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  PAPER_STATUS_LABELS,
  BODY_CONDITION_LABELS,
} from "../../domains/auto/auto.utils";
import { OlmaAutoFooter } from "../../components/Auto/OlmaAutoFooter";
import { ArgusResultCard } from "../../components/Auto/ArgusResultCard";

export const AutoEstimationPage: React.FC = () => {
  const [brand, setBrand] = useState("Renault");
  const models = useMemo(() => getModelsForBrand(brand), [brand]);
  const [model, setModel] = useState("Clio 5");
  const [year, setYear] = useState(2023);
  const [mileage, setMileage] = useState(35000);
  const [fuel, setFuel] = useState<VehicleFuel>("essence");
  const [transmission, setTransmission] = useState<VehicleTransmission>("automatique");
  const [paperStatus, setPaperStatus] = useState<VehiclePaperStatus>("safia");
  const [bodyCondition, setBodyCondition] = useState<VehicleBodyCondition>("origine");

  const handleBrandChange = (nextBrand: string) => {
    setBrand(nextBrand);
    const nextModels = getModelsForBrand(nextBrand);
    setModel(nextModels[0] || "");
  };

  const result = useMemo(
    () =>
      calculateArgusEstimate({
        brand,
        model,
        year,
        mileage,
        fuel,
        transmission,
        paperStatus,
        bodyCondition,
      }),
    [brand, model, year, mileage, fuel, transmission, paperStatus, bodyCondition]
  );

  const years = Array.from({ length: 22 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111317] flex flex-col">
      {/* Editorial Dark Header */}
      <section className="bg-[#111317] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#F87171]">
            <Gauge className="w-4 h-4" />
            <span>Simulateur Cote Argus Algérie</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white max-w-3xl">
            Estimez la valeur réelle de votre voiture sur le marché algérien.
          </h1>
          <p className="text-sm text-neutral-300 max-w-2xl leading-relaxed">
            Calculez instantanément une fourchette de prix fiable tenant compte de l&apos;année, du
            kilométrage, des papiers (Safia, Moudjahid, Wekala) et de la tôlerie (Sbigha 00).
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Clean Parameter Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E5EB] p-6 sm:p-7 space-y-6">
            <h2 className="text-base font-black text-[#111317] tracking-tight">
              Caractéristiques du véhicule
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#5B6270] mb-1.5">
                  Marque
                </label>
                <select
                  value={brand}
                  onChange={(e) => handleBrandChange(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] text-sm font-bold text-[#111317] focus:outline-none focus:border-[#111317]"
                >
                  {CAR_BRANDS.map((b) => (
                    <option key={b.brandId} value={b.brandName}>
                      {b.brandName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#5B6270] mb-1.5">
                  Modèle
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] text-sm font-bold text-[#111317] focus:outline-none focus:border-[#111317]"
                >
                  {models.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#5B6270] mb-1.5">
                  Année de mise en circulation
                </label>
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] text-sm font-bold text-[#111317] tabular-nums focus:outline-none focus:border-[#111317]"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#5B6270] mb-1.5">
                  Kilométrage (km)
                </label>
                <input
                  type="number"
                  min={0}
                  max={600000}
                  step={5000}
                  value={mileage}
                  onChange={(e) => setMileage(Math.max(0, Number(e.target.value)))}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] text-sm font-bold text-[#111317] tabular-nums focus:outline-none focus:border-[#111317]"
                />
              </div>
            </div>

            {/* Énergie */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#5B6270] mb-2">
                Motorisation
              </label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(FUEL_LABELS) as VehicleFuel[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFuel(f)}
                    className={`h-10 px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      fuel === f
                        ? "bg-[#111317] text-white border-[#111317]"
                        : "bg-white text-[#5B6270] border-[#E2E5EB] hover:border-[#111317] hover:text-[#111317]"
                    }`}
                  >
                    {FUEL_LABELS[f]}
                  </button>
                ))}
              </div>
            </div>

            {/* Boîte */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#5B6270] mb-2">
                Boîte de vitesses
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(Object.keys(TRANSMISSION_LABELS) as VehicleTransmission[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTransmission(t)}
                    className={`h-11 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      transmission === t
                        ? "bg-[#111317] text-white border-[#111317]"
                        : "bg-white text-[#5B6270] border-[#E2E5EB] hover:border-[#111317] hover:text-[#111317]"
                    }`}
                  >
                    {TRANSMISSION_LABELS[t]}
                  </button>
                ))}
              </div>
            </div>

            {/* Papiers & Tôle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#5B6270] mb-1.5">
                  Statut des papiers
                </label>
                <select
                  value={paperStatus}
                  onChange={(e) => setPaperStatus(e.target.value as VehiclePaperStatus)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] text-sm font-bold text-[#111317] focus:outline-none focus:border-[#111317]"
                >
                  {(Object.keys(PAPER_STATUS_LABELS) as VehiclePaperStatus[]).map((p) => (
                    <option key={p} value={p}>
                      {PAPER_STATUS_LABELS[p].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#5B6270] mb-1.5">
                  État de la carrosserie (Sbigha)
                </label>
                <select
                  value={bodyCondition}
                  onChange={(e) => setBodyCondition(e.target.value as VehicleBodyCondition)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] text-sm font-bold text-[#111317] focus:outline-none focus:border-[#111317]"
                >
                  {(Object.keys(BODY_CONDITION_LABELS) as VehicleBodyCondition[]).map((b) => (
                    <option key={b} value={b}>
                      {BODY_CONDITION_LABELS[b].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2E5EB] flex items-center gap-2 text-xs text-[#5B6270]">
              <ShieldCheck className="w-4 h-4 text-[#C81E2B] shrink-0" />
              <span>Calcul instantané mis à jour automatiquement à chaque critère modifié.</span>
            </div>
          </div>

          {/* Right: Live Argus Valuation */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <ArgusResultCard brand={brand} model={model} year={year} result={result} />
          </div>
        </div>
      </main>

      <OlmaAutoFooter />
    </div>
  );
};

export default AutoEstimationPage;
