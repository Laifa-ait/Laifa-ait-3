import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Briefcase, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanProfile, ArtisanTrade } from "../../types/artisan";
import { WilayaCommuneSelector } from "./WilayaCommuneSelector";
import { submitArtisanApplication } from "../../services/artisan.api";
import { useAuth } from "../../context/AuthContext";
import { buildArtisanAuthUrl } from "../../utils/authRedirect";
import { ARTISAN_UI } from "./design/artisanTheme";
import { localizeTradeName, localizeTradeSpecialty } from "../../utils/artisanI18n";

const DRAFT_STORAGE_KEY = "olmart_artisan_apply_draft";
const DZ_PHONE_REGEX = /^(0[567][0-9]{8}|\+213[567][0-9]{8}|0[234][0-9]{7})$/;
const INPUT_CLS =
  "w-full h-10 px-3.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]";

interface ApplyDraft {
  fullName: string; professionalName: string; phone: string; whatsapp: string;
  bio: string; tradeId: string; specialtiesList: string[]; yearsOfExp: number;
  wilaya: string; wilayaCode: string; commune: string;
}

interface ArtisanApplyFormProps {
  trades: ArtisanTrade[];
  initialTradeId?: string;
  returnPath?: string;
  onSuccess: (profile: ArtisanProfile) => void;
}

export const ArtisanApplyForm: React.FC<ArtisanApplyFormProps> = ({
  trades, initialTradeId, returnPath = "/artisans/devenir-artisan", onSuccess,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, userProfile } = useAuth();

  const [fullName, setFullName] = useState("");
  const [professionalName, setProfessionalName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [bio, setBio] = useState("");
  const [tradeId, setTradeId] = useState(initialTradeId || "");
  const [specialtiesList, setSpecialtiesList] = useState<string[]>([]);
  const [yearsOfExp, setYearsOfExp] = useState(3);
  const [wilaya, setWilaya] = useState("Alger");
  const [wilayaCode, setWilayaCode] = useState<string>("16");
  const [commune, setCommune] = useState("Alger Centre");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as Partial<ApplyDraft>;
      if (d.fullName) setFullName(d.fullName);
      if (d.professionalName) setProfessionalName(d.professionalName);
      if (d.phone) setPhone(d.phone);
      if (d.whatsapp) setWhatsapp(d.whatsapp);
      if (d.bio) setBio(d.bio);
      if (d.tradeId) setTradeId(d.tradeId);
      if (Array.isArray(d.specialtiesList)) setSpecialtiesList(d.specialtiesList);
      if (d.yearsOfExp) setYearsOfExp(d.yearsOfExp);
      if (d.wilaya) setWilaya(d.wilaya);
      if (d.wilayaCode) setWilayaCode(d.wilayaCode);
      if (d.commune) setCommune(d.commune);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!fullName && (userProfile?.displayName || currentUser?.displayName)) {
      setFullName(userProfile?.displayName || currentUser?.displayName || "");
    }
    if (!phone && userProfile?.phone) setPhone(userProfile.phone);
  }, [currentUser, userProfile, fullName, phone]);

  const selectedTrade = trades.find((tr) => tr.id === tradeId);

  const handleToggleSpecialty = (spec: string) =>
    setSpecialtiesList((prev) => (prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec]));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!fullName.trim() || !phone.trim() || !tradeId || !wilaya || !commune) {
      setErrorMsg(t("oa.apply.err_required", "Veuillez remplir tous les champs obligatoires (*)."));
      return;
    }

    const cleanPhone = phone.replace(/[\s.-]+/g, "").trim();
    if (!DZ_PHONE_REGEX.test(cleanPhone)) {
      setErrorMsg(t("oa.apply.err_phone", "Format téléphone algérien requis (ex: 0550 00 00 00 ou +213550000000)."));
      return;
    }

    if (!currentUser) {
      try {
        const draft: ApplyDraft = {
          fullName, professionalName, phone, whatsapp, bio, tradeId,
          specialtiesList, yearsOfExp, wilaya, wilayaCode, commune,
        };
        window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      } catch { /* ignore */ }
      navigate(buildArtisanAuthUrl(returnPath, "signup"));
      return;
    }

    setLoading(true);
    try {
      const res = await submitArtisanApplication({
        fullName: fullName.trim(),
        professionalName: professionalName.trim() || undefined,
        phone: cleanPhone,
        whatsapp: whatsapp.replace(/[\s.-]+/g, "").trim() || cleanPhone,
        bio: bio.trim(),
        tradeId,
        tradeName: selectedTrade?.name || "Artisan",
        specialties: specialtiesList,
        yearsOfExperience: Number(yearsOfExp),
        wilaya,
        wilayaCode,
        commune,
        serviceArea: [commune],
        documents: [],
      });

      if (res.success && res.data) {
        try { window.sessionStorage.removeItem(DRAFT_STORAGE_KEY); } catch { /* ignore */ }
        window.dispatchEvent(new Event("artisan:sessionChanged"));
        onSuccess(res.data);
      } else {
        setErrorMsg(res.error || t("oa.offer.err_send_failed", "Une erreur est survenue lors de la soumission."));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t("oa.offer.err_network", "Erreur réseau ou serveur. Veuillez réessayer."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-6">
      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      <div className="space-y-3.5">
        <div className="flex items-center gap-2 border-b border-[var(--oa-border)] pb-2">
          <User className="w-4 h-4 text-[var(--oa-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--oa-ink)]">
            {t("oa.apply.sec1_identity", "1. Identité")}
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.apply.full_name", "Nom complet *")}</label>
            <input type="text" required placeholder="Karim Hadj" value={fullName} onChange={(e) => setFullName(e.target.value)} className={INPUT_CLS} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.apply.display_name", "Nom affiché")}</label>
            <input type="text" placeholder={t("oa.apply.display_name_ph", "Optionnel (ex: Karim Plombier)")} value={professionalName} onChange={(e) => setProfessionalName(e.target.value)} className={INPUT_CLS} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.apply.phone", "Téléphone *")}</label>
            <input type="tel" required placeholder="0550 00 00 00" value={phone} onChange={(e) => setPhone(e.target.value)} className={`${INPUT_CLS} tabular-nums`} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.apply.whatsapp", "WhatsApp")}</label>
            <input type="tel" placeholder="0550 00 00 00" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={`${INPUT_CLS} tabular-nums`} />
          </div>
        </div>
      </div>

      <div className="space-y-3.5">
        <div className="flex items-center gap-2 border-b border-[var(--oa-border)] pb-2">
          <Briefcase className="w-4 h-4 text-[var(--oa-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--oa-ink)]">{t("oa.apply.sec2_trade", "2. Métier & Savoir-faire")}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.apply.trade_label", "Métier *")}</label>
            <select required value={tradeId} onChange={(e) => setTradeId(e.target.value)} className={`${INPUT_CLS} font-semibold`}>
              <option value="">{t("oa.apply.choose_trade", "Choisir un métier")}</option>
              {trades.map((tr) => <option key={tr.id} value={tr.id}>{localizeTradeName(tr.id, tr.name, i18n.language)}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.apply.exp_years", "Années d'expérience")}</label>
            <input type="number" min="1" max="50" required value={yearsOfExp} onChange={(e) => setYearsOfExp(parseInt(e.target.value, 10) || 1)} className={`${INPUT_CLS} tabular-nums`} />
          </div>
        </div>

        {selectedTrade?.specialties && (
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.apply.specialties_label", "Spécialités")}</label>
            <div className="flex flex-wrap gap-2">
              {selectedTrade.specialties.map((spec) => (
                <button
                  type="button"
                  key={spec}
                  onClick={() => handleToggleSpecialty(spec)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    specialtiesList.includes(spec)
                      ? "bg-[var(--oa-ink)] text-white border-[var(--oa-ink)]"
                      : "bg-[var(--oa-canvas)] text-[var(--oa-ink-secondary)] border-[var(--oa-border-strong)] hover:border-[var(--oa-ink)]/40"
                  }`}
                >
                  {localizeTradeSpecialty(spec, i18n.language)}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.detail.about", "Présentation")}</label>
          <textarea rows={2} placeholder={t("oa.apply.bio_placeholder", "Votre expérience, équipements et garanties...")} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full p-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]" />
        </div>
      </div>

      <div className="space-y-3.5">
        <div className="flex items-center gap-2 border-b border-[var(--oa-border)] pb-2">
          <MapPin className="w-4 h-4 text-[var(--oa-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--oa-ink)]">{t("oa.apply.sec3_zone", "3. Zone d'intervention")}</h2>
        </div>
        <WilayaCommuneSelector
          selectedWilaya={wilaya}
          selectedCommune={commune}
          onWilayaChange={(w: string, c: string) => { setWilaya(w); setWilayaCode(c); }}
          onCommuneChange={setCommune}
        />
      </div>

      <div className="pt-3 border-t border-[var(--oa-border)] flex justify-end">
        <button type="submit" disabled={loading} className={`${ARTISAN_UI.primaryBtn} w-full sm:w-auto px-7 h-11 text-xs sm:text-sm`}>
          {loading
            ? t("oa.apply.submitting", "Enregistrement...")
            : currentUser
            ? t("oa.apply.submit", "Créer mon profil artisan")
            : t("oa.apply.continue_signup", "Continuer vers l'inscription")}
        </button>
      </div>
    </form>
  );
};
