import React from 'react';
import { ShieldCheck, Award, Building2, Clock, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ProApplicationData } from '../../../types/realEstate';

interface OwnerProBadgeProps {
  proApplication?: ProApplicationData | null;
  agencyName?: string;
  professionalLicenseNumber?: string;
}

export const OwnerProBadge: React.FC<OwnerProBadgeProps> = ({
  proApplication,
  agencyName,
  professionalLicenseNumber,
}) => {
  const { t } = useTranslation();
  const status = proApplication?.status;
  const resolvedAgency = agencyName || proApplication?.companyName;
  const resolvedLicense = professionalLicenseNumber || proApplication?.agencyLicenseNumber;

  if (status === 'verified') {
    return (
      <div className="bg-gradient-to-br from-[#0D2B5B] to-[#081A3A] rounded-[22px] p-4 sm:p-5 text-white border border-[#1E3F7A] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                {resolvedAgency
                  ? `${t('immo_pro_verified_title', 'Annonceur Professionnel Certifié')} · ${resolvedAgency}`
                  : t('immo_pro_verified_title', 'Annonceur Professionnel Certifié')}
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-[10px] font-bold">
                {t('immo_pro_verified_badge', 'Validé')}
              </span>
            </div>
            <div className="flex items-center gap-3 flex-wrap text-[11px] text-blue-100/90">
              <span>{t('immo_pro_active_badge', 'Badge officiel actif sur vos annonces')}</span>
              {resolvedLicense && (
                <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                  <Award className="w-3.5 h-3.5 text-[#93C5FD]" />
                  {resolvedLicense}
                </span>
              )}
            </div>
          </div>
        </div>

        <Link
          to="/immo/profile?tab=pro"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white hover:bg-[#EDF2FA] text-[#0B1A33] font-bold text-xs rounded-full transition-colors shrink-0"
        >
          <span>{t('immo_pro_file_btn', 'Mon dossier Pro')}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#1565F6] rtl:rotate-180" />
        </Link>
      </div>
    );
  }

  if (status === 'pending') {
    return (
      <div className="olma-soft-card rounded-[22px] p-4 sm:p-5 border border-amber-200 bg-amber-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#0B1A33]">
              {t('immo_pro_pending_title', 'Dossier Pro en cours de vérification')}
            </h3>
            <p className="text-xs text-[#52637A]">
              {resolvedAgency ? `${resolvedAgency} · ` : ''}24–48h
            </p>
          </div>
        </div>
        <Link
          to="/immo/profile?tab=pro"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-white hover:bg-[#EDF2FA] border border-[#DDE6F4] text-[#0B1A33] font-bold text-xs rounded-full transition-colors shrink-0"
        >
          <span>{t('immo_pro_follow_btn', 'Suivre le dossier')}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#1565F6] rtl:rotate-180" />
        </Link>
      </div>
    );
  }

  return (
    <div className="olma-soft-card rounded-[22px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-2xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center shrink-0">
          <Building2 className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-extrabold text-[#0B1A33]">
            {t('immo_pro_cta_title', 'Agence immobilière ou promoteur ?')}
          </h3>
          <p className="text-xs text-[#52637A]">
            {t('immo_pro_cta_desc', 'Obtenez le badge officiel vérifié sur vos annonces pour renforcer la confiance des acheteurs.')}
          </p>
        </div>
      </div>

      <Link
        to="/immo/profile?tab=pro"
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#EDF2FA] hover:bg-[#DDE6F4] text-[#0D2B5B] font-bold text-xs rounded-full transition-colors shrink-0"
      >
        <span>{t('immo_pro_request_btn', 'Demander le statut Pro')}</span>
        <ArrowRight className="w-3.5 h-3.5 text-[#1565F6] rtl:rotate-180" />
      </Link>
    </div>
  );
};
