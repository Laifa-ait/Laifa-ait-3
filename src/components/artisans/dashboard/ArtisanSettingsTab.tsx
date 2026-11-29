import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Upload, RefreshCw, Save } from "lucide-react";
import { ArtisanProfile } from "../../../types/artisan";
import { updateArtisanMyProfile } from "../../../services/artisan.api";
import { uploadFile } from "../../../services/storage.service";
import { WilayaCommuneSelector } from "../WilayaCommuneSelector";
import { ARTISAN_UI } from "../design/artisanTheme";
import { invalidateArtisanSessionSummary } from "../../../hooks/useArtisanSessionSummary";
import { localizeArtisanError } from "../../../utils/artisanI18n";

interface ArtisanSettingsTabProps {
  profile: ArtisanProfile;
  onProfileUpdated: () => Promise<void>;
}

export const ArtisanSettingsTab: React.FC<ArtisanSettingsTabProps> = ({
  profile,
  onProfileUpdated,
}) => {
  const { t, i18n } = useTranslation();
  const [fullName, setFullName] = useState(profile.fullName);
  const [professionalName, setProfessionalName] = useState(profile.professionalName || "");
  const [phone, setPhone] = useState(profile.phone);
  const [whatsapp, setWhatsapp] = useState(profile.whatsapp || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || "");
  const [wilaya, setWilaya] = useState(profile.wilaya);
  const [wilayaCode, setWilayaCode] = useState(profile.wilayaCode);
  const [commune, setCommune] = useState(profile.commune);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const url = await uploadFile(
        `artisan_avatars/${profile.userId}/${Date.now()}_${safeName}`,
        file
      );
      setAvatarUrl(url);
      toast.success(t("oa.dash.set_toast_avatar"));
    } catch {
      toast.error(t("oa.dash.set_err_avatar"));
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    setErrorMsg(null);
    try {
      const res = await updateArtisanMyProfile({
        fullName,
        professionalName: professionalName || undefined,
        phone,
        whatsapp,
        bio,
        avatarUrl,
        wilaya,
        wilayaCode,
        commune,
      });
      if (!res.success) {
        setErrorMsg(localizeArtisanError(res.error, i18n.language) || t("oa.dash.set_err_save"));
        return;
      }
      setSavedSuccess(true);
      invalidateArtisanSessionSummary();
      toast.success(t("oa.dash.set_toast_saved"));
      await onProfileUpdated();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? localizeArtisanError(err.message, i18n.language)
          : t("oa.dash.set_err_save")
      );
    } finally {
      setSaving(false);
    }
  };

  const initial = (professionalName || fullName || "A").trim().charAt(0).toUpperCase();

  return (
    <form
      onSubmit={handleSave}
      className="bg-[var(--oa-surface)] p-6 rounded-xl border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] space-y-6"
    >
      <div className="border-b border-[var(--oa-border)] pb-3.5">
        <h2 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
          {t("oa.dash.set_heading")}
        </h2>
        <p className="text-xs text-[var(--oa-ink-muted)] mt-0.5">{t("oa.dash.set_sub")}</p>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {savedSuccess && (
        <div className="p-3.5 rounded-lg bg-[var(--oa-accent-tint)] border border-[var(--oa-accent)]/25 text-[var(--oa-accent)] text-xs font-semibold">
          {t("oa.dash.settings_saved")}
        </div>
      )}

      <div className="flex items-center gap-4">
        {avatarUrl ? (
          <img src={avatarUrl} alt={fullName} referrerPolicy="no-referrer" className="w-16 h-16 rounded-xl object-cover border border-[var(--oa-border)]" />
        ) : (
          <div className="w-16 h-16 rounded-xl bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] font-display font-semibold text-xl flex items-center justify-center border border-[var(--oa-accent)]/20">
            {initial}
          </div>
        )}
        <label className={`${ARTISAN_UI.secondaryBtn} h-9 px-4 text-xs`}>
          {uploadingAvatar ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          <span>{uploadingAvatar ? t("oa.inbox.loading") : t("oa.dash.set_change_avatar")}</span>
          <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" disabled={uploadingAvatar} />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.dash.set_fullname")}</label>
          <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.dash.set_proname")}</label>
          <input type="text" value={professionalName} onChange={(e) => setProfessionalName(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.dash.set_phone")}</label>
          <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] tabular-nums focus:outline-none focus:border-[var(--oa-accent)]" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.broadcasts.contact_whatsapp")}</label>
          <input type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] tabular-nums focus:outline-none focus:border-[var(--oa-accent)]" />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.dash.set_bio")}</label>
        <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full p-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]" />
      </div>

      <div className="space-y-2 pt-1">
        <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">{t("oa.dash.set_zone")}</label>
        <WilayaCommuneSelector
          selectedWilaya={wilaya}
          selectedCommune={commune}
          onWilayaChange={(newWilaya: string, code: string) => {
            setWilaya(newWilaya);
            setWilayaCode(code);
          }}
          onCommuneChange={(newCommune: string) => setCommune(newCommune)}
        />
      </div>

      <div className="pt-4 border-t border-[var(--oa-border)] flex justify-end">
        <button type="submit" disabled={saving || uploadingAvatar} className={`${ARTISAN_UI.primaryBtn} h-10 px-6 text-xs`}>
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? t("oa.dash.form_saving") : t("oa.dash.settings_save")}</span>
        </button>
      </div>
    </form>
  );
};
