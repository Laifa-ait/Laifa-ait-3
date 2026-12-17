import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { User, Phone, Mail, MapPin, Save, CheckCircle2, ShieldCheck, Bell } from 'lucide-react';
import { ALGERIA_WILAYAS } from '../../constants/wilayas';
import toast from 'react-hot-toast';

export const ProfileSettingsSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = (i18n.resolvedLanguage || i18n.language || '').startsWith('ar');
  const { currentUser, userProfile, updateUserProfile } = useAuth();
  const [displayName, setDisplayName] = useState<string>(
    (typeof userProfile?.displayName === 'string' && userProfile.displayName) || currentUser?.displayName || ''
  );
  const [phoneNumber, setPhoneNumber] = useState<string>(
    (typeof userProfile?.phoneNumber === 'string' && userProfile.phoneNumber) || ''
  );
  const [preferredWilaya, setPreferredWilaya] = useState<string>(
    (typeof userProfile?.wilaya === 'string' && userProfile.wilaya) || 'Alger'
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phoneNumber.trim();
    if (cleanPhone && !/^(0[567]\d{8}|\+213[567]\d{8}|0\d{8,9})$/.test(cleanPhone.replace(/\s+/g, ''))) {
      toast.error(
        isAr
          ? 'يرجى إدخال رقم هاتف جزائري صحيح (مثال: 0550 12 34 56)'
          : 'Veuillez saisir un numéro de téléphone algérien valide (ex: 0550 12 34 56)'
      );
      return;
    }

    setIsSaving(true);
    setIsSuccess(false);

    try {
      if (updateUserProfile) {
        await updateUserProfile({
          displayName: displayName.trim(),
          phoneNumber: cleanPhone,
          wilaya: preferredWilaya,
        });
      }
      setIsSuccess(true);
      toast.success(t('immo_settings_saved', 'Modifications enregistrées'));
      setTimeout(() => setIsSuccess(false), 3000);
    } catch {
      toast.error(
        isAr ? 'تعذر حفظ التعديلات' : 'Impossible de sauvegarder vos modifications'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="olma-soft-card rounded-[24px] p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between pb-4 border-b border-[#E3EAF5]">
        <div>
          <h2 className="text-lg font-extrabold text-[#0B1A33] tracking-tight">
            {t('immo_settings_title', 'Paramètres du compte')}
          </h2>
          <p className="text-xs text-[#52637A] mt-0.5">
            {t('immo_settings_subtitle', 'Gérez vos coordonnées et vos préférences immobilières')}
          </p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center border border-[#CFE0FB]">
          <ShieldCheck className="w-5 h-5" />
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Email read-only */}
          <div>
            <label htmlFor="immo-settings-email" className="text-xs font-bold text-[#33465E] mb-1.5 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-[#52637A]" />
              <span>{t('immo_settings_email', 'Adresse Email')}</span>
            </label>
            <input
              id="immo-settings-email"
              type="email"
              dir="ltr"
              value={currentUser?.email || ''}
              disabled
              className="w-full px-4 py-2.5 bg-[#F7F9FC] border border-[#E3EAF5] rounded-xl text-xs text-[#52637A] font-medium cursor-not-allowed text-start"
            />
          </div>

          {/* Full Name */}
          <div>
            <label htmlFor="immo-settings-name" className="text-xs font-bold text-[#33465E] mb-1.5 flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#1565F6]" />
              <span>{t('immo_settings_name', 'Nom et Prénom')}</span>
            </label>
            <input
              id="immo-settings-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={isAr ? 'مثال: كريم بن علي' : 'Ex: Karim Benali'}
              className="w-full px-4 py-2.5 bg-white border border-[#DDE6F4] rounded-xl text-xs text-[#0B1A33] font-medium focus:border-[#1565F6] focus:ring-2 focus:ring-[#1565F6]/20 focus:outline-none"
            />
          </div>

          {/* Phone */}
          <div>
            <label htmlFor="immo-settings-phone" className="text-xs font-bold text-[#33465E] mb-1.5 flex items-center gap-1.5">
              <Phone className="w-4 h-4 text-[#1565F6]" />
              <span>{t('immo_settings_phone', 'Numéro de Téléphone')}</span>
            </label>
            <input
              id="immo-settings-phone"
              type="tel"
              dir="ltr"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="0550 12 34 56"
              className="w-full px-4 py-2.5 bg-white border border-[#DDE6F4] rounded-xl text-xs text-[#0B1A33] font-medium focus:border-[#1565F6] focus:ring-2 focus:ring-[#1565F6]/20 focus:outline-none tabular-nums text-start"
            />
          </div>

          {/* Wilaya preference */}
          <div>
            <label htmlFor="immo-settings-wilaya" className="text-xs font-bold text-[#33465E] mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#1565F6]" />
              <span>{t('immo_settings_wilaya', 'Wilaya principale')}</span>
            </label>
            <select
              id="immo-settings-wilaya"
              value={preferredWilaya}
              onChange={(e) => setPreferredWilaya(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-[#DDE6F4] rounded-xl text-xs text-[#0B1A33] font-medium focus:border-[#1565F6] focus:ring-2 focus:ring-[#1565F6]/20 focus:outline-none"
            >
              {ALGERIA_WILAYAS.map((w) => (
                <option key={w.code} value={w.name}>
                  {isAr && w.name_ar
                    ? `${w.code} - ${w.name_ar}`
                    : `${w.code} - ${w.name}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Notifications toggle */}
        <div className="pt-3 border-t border-[#E3EAF5] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EDF2FA] text-[#1565F6] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#0B1A33]">
                {t('immo_settings_alerts_title', 'Alertes visites & messages')}
              </p>
              <p className="text-[11px] text-[#52637A]">
                {t('immo_settings_alerts_desc', "Recevoir une notification lors d'une réponse ou d'une demande de visite")}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={notificationsEnabled}
            aria-label={t('immo_settings_alerts_title', 'Alertes visites & messages')}
            onClick={() => setNotificationsEnabled(!notificationsEnabled)}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
              notificationsEnabled ? 'bg-[#1565F6]' : 'bg-[#C3D2E6]'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${
                notificationsEnabled ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Save button & success message */}
        <div className="pt-3 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isSaving}
            className="olma-soft-navy-cta inline-flex items-center gap-2 px-6 py-3 text-white rounded-full text-xs font-bold transition-transform active:scale-[0.97] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-[#93C5FD]" />
            <span>
              {isSaving
                ? t('immo_settings_saving', 'Enregistrement...')
                : t('immo_settings_save', 'Enregistrer les modifications')}
            </span>
          </button>

          {isSuccess && (
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F7A4D] bg-[#EAF8F1] px-3 py-2 rounded-full border border-emerald-200">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('immo_settings_saved', 'Modifications enregistrées')}</span>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};
