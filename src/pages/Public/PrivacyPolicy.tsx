import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ShieldCheck } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { apiGet } from "../../lib/api";

export const PrivacyPolicy: React.FC = () => {
  const { t } = useTranslation();
  const [policyText, setPolicyText] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    apiGet<{ privacyPolicy?: string }>("/api/v1/public/settings")
      .then((data) => {
        if (cancelled) return;
        if (data?.privacyPolicy) {
          setPolicyText(data.privacyPolicy);
        } else {
          setPolicyText("La politique de confidentialité n'a pas encore été définie.");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPolicyText("La politique de confidentialité n'a pas encore été définie.");
        }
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
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-sans font-extrabold text-[#141414] tracking-tight">
                {t("Politique de Confidentialité")}
              </h1>
              <p className="text-sm font-medium text-[#57534E] mt-1">
                {t("Consultez les informations concernant vos données.")}
              </p>
            </div>
          </div>

          <div className="prose prose-stone max-w-none prose-p:text-sm prose-p:leading-relaxed prose-p:text-[#57534E] prose-headings:font-sans prose-headings:font-bold prose-headings:text-[#141414]">
            <ReactMarkdown>{policyText}</ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );
};
