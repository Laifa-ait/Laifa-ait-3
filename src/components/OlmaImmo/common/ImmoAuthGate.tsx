import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OlmaImmoShell } from '../OlmaImmoShell';

interface ImmoAuthGateProps {
  title?: string;
  description: string;
  showBackToExplore?: boolean;
}

export const ImmoAuthGate: React.FC<ImmoAuthGateProps> = ({
  title,
  description,
  showBackToExplore = false,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const resolvedTitle = title || t('immo_auth_title', 'Connexion requise');

  return (
    <OlmaImmoShell>
      <div className="max-w-lg mx-auto py-16 text-center">
        <div className="olma-soft-card rounded-[24px] p-8 space-y-5">
          <div className="w-16 h-16 rounded-[20px] bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center mx-auto border border-white">
            <UserX className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-[#0B1A33] tracking-tight">{resolvedTitle}</h1>
            <p className="text-xs sm:text-sm text-[#52637A]">{description}</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('auth:openModal', { detail: { mode: 'login' } }))}
              className="olma-soft-navy-cta w-full sm:w-auto inline-flex items-center justify-center gap-2 py-3 px-6 text-white rounded-full text-xs font-semibold transition-[transform,box-shadow] active:scale-[0.97] cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{t('immo_auth_cta', "Se connecter / S'inscrire")}</span>
            </button>
            {showBackToExplore && (
              <button
                type="button"
                onClick={() => navigate('/immo')}
                className="olma-soft-raised w-full sm:w-auto py-3 px-6 text-[#0B1A33] hover:text-[#1565F6] rounded-full text-xs font-semibold transition-colors cursor-pointer"
              >
                {t('immo_auth_back', 'Retour aux annonces')}
              </button>
            )}
          </div>
        </div>
      </div>
    </OlmaImmoShell>
  );
};
