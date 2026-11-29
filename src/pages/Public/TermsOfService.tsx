import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { apiGet } from "../../lib/api";

interface PublicSettingsPayload {
  termsOfService?: string;
  registrationRules?: string;
}

const DEFAULT_TERMS_MARKDOWN = `
## 1. Objet de la plateforme
**Olmart** est une plateforme algérienne d'intermédiation mettant en relation des acheteurs et des vendeurs, artisans, professionnels de l'automobile et bailleurs indépendants sur l'ensemble des **69 wilayas**.

## 2. Compte utilisateur & Sécurité
Chaque utilisateur s'engage à fournir des informations exactes lors de son inscription et à préserver la confidentialité de ses identifiants. Toute activité effectuée depuis un compte est réputée réalisée par son titulaire.

## 3. Commandes, Prix & Livraison
Les produits, prix en Dinars Algériens (DA), délais d'expédition et garanties sont définis et gérés directement par chaque boutique partenaire indépendante. L'acheteur vérifie le récapitulatif et les frais de livraison avant de confirmer sa commande.

## 4. Obligations des vendeurs & prestataires
Les boutiques et professionnels référencés garantissent la conformité légale, l'authenticité et la disponibilité réelle des biens ou services publiés sur Olmart. Tout contenu trompeur, contrefait ou illicite entraîne une suspension immédiate.

## 5. Assistance & Litiges
En cas de difficulté liée à une commande ou une prestation, le Centre d'Assistance Olmart accompagne les parties pour faciliter une résolution rapide et équitable.
`.trim();

function hasUnfilledPlaceholders(text: string): boolean {
  return /\[[^\]]{3,}\]/.test(text);
}

export const TermsOfService: React.FC = () => {
  const { t } = useTranslation();
  const [termsText, setTermsText] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    apiGet<PublicSettingsPayload>("/api/v1/public/settings")
      .then((data) => {
        if (cancelled) return;
        const candidate = data?.termsOfService || data?.registrationRules || "";
        if (candidate.trim().length > 40 && !hasUnfilledPlaceholders(candidate)) {
          setTermsText(candidate);
        } else {
          setTermsText(DEFAULT_TERMS_MARKDOWN);
        }
      })
      .catch(() => {
        if (!cancelled) setTermsText(DEFAULT_TERMS_MARKDOWN);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[50vh] bg-transparent">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E5E2DC] border-t-[#9F1239]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F4] pt-10 sm:pt-14 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-3xl p-6 sm:p-12 shadow-sm border border-[#E5E2DC]">
          <div className="flex items-center gap-4 mb-8 pb-6 border-b border-[#E5E2DC]">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] flex items-center justify-center text-[#9F1239] shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-sans font-extrabold text-[#141414] tracking-tight">
                {t("footer_terms", "Conditions d'utilisation")}
              </h1>
              <p className="text-sm font-medium text-[#57534E] mt-1">
                {t("terms_subtitle", "Règles générales d'utilisation de la plateforme Olmart.")}
              </p>
            </div>
          </div>

          <div className="prose prose-stone max-w-none prose-p:text-sm prose-p:leading-relaxed prose-p:text-[#57534E] prose-headings:font-sans prose-headings:font-bold prose-headings:text-[#141414]">
            <ReactMarkdown>{termsText}</ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );
};
