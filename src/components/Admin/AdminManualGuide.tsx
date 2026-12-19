import React, { useState } from "react";
import { BookOpen, ChevronUp, ChevronDown, Download, AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import toast from "react-hot-toast";
import { getGuideSections } from "./adminManualData";
import { safeLogger } from "../../utils/logger";

const exportManualToPDF = async (t: TFunction) => {
  const element = document.getElementById("olmart-printable-manual");
  if (!element) {
    toast.error(t("Erreur : Le document de base est introuvable."));
    return;
  }

  const toastId = toast.loading(t("Génération du manuel PDF officiel..."));

  try {
    const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
      import("jspdf"),
      import("html2canvas"),
    ]);

    const originalStyle = element.getAttribute("style") || "";
    element.classList.remove("hidden");
    element.setAttribute(
      "style",
      "position: absolute; top: -10000px; left: -10000px; width: 800px; display: block; background: #ffffff; color: #000000;"
    );

    await new Promise((resolve) => setTimeout(resolve, 150));

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });

    element.classList.add("hidden");
    if (originalStyle) {
      element.setAttribute("style", originalStyle);
    } else {
      element.removeAttribute("style");
    }

    const imgData = canvas.toDataURL("image/jpeg", 0.95);
    const pdf = new jsPDF("p", "mm", "a4");
    const imgWidth = 210;
    const pageHeight = 295;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    let pageCount = 0;
    const MAX_PDF_PAGES = 30;
    while (heightLeft >= 0 && pageCount < MAX_PDF_PAGES) {
      pageCount++;
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save("Manuel_Gestion_OLMART.pdf");
    toast.success(t("Manuel exporté en PDF avec succès !"), { id: toastId });
  } catch (err) {
    safeLogger.error("Failed to generate PDF via html2canvas:", { err: err });
    toast.error(t("Échec du PDF. Lancement de l'impression classique..."), { id: toastId });
    window.print();
  }
};

export const AdminManualGuide: React.FC = () => {
  const { t } = useTranslation();
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const sections = getGuideSections(t);

  return (
    <section className="bg-white rounded-xl border border-[#E3E9E5] p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 bg-[#E9F4F1] text-[#0D5C4B] rounded-lg flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#0F1B1D]">
              {t("Manuel de gestion & procédures OLMART")}
            </h3>
            <p className="text-xs text-[#5F7073]">
              {t("Référentiel interne de modération, sécurité DevSecOps et pilotage marketplace.")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsGuideOpen(!isGuideOpen)}
            className="h-9 px-3.5 bg-[#F7F8F6] hover:bg-[#EFF3F1] text-[#0F1B1D] border border-[#D4DFD9] rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isGuideOpen ? (
              <>
                <span>{t("Masquer le manuel")}</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>{t("Consulter en ligne")}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => void exportManualToPDF(t)}
            className="h-9 px-3.5 bg-[#0D5C4B] hover:bg-[#084236] text-white rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer border-none whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t("Exporter PDF")}</span>
          </button>
        </div>
      </div>

      {isGuideOpen && (
        <div className="mt-5 border-t border-[#E3E9E5] pt-5 space-y-4">
          <div className="p-3.5 bg-[#FDF6EC] border border-[#E59A42]/40 rounded-lg flex gap-2.5 text-[#7A4A10] text-xs items-start">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#E59A42] mt-0.5" />
            <div>
              <p className="font-bold text-[#0F1B1D] mb-0.5">
                {t("Règle de sécurité interne (DevSecOps)")}
              </p>
              <p>
                {t(
                  "Ce manuel est confidentiel et réservé à l'équipe de modération agréée OLMART. Ne le diffusez pas hors des canaux sécurisés."
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sections.map((sec, idx) => (
              <div
                key={idx}
                className="bg-[#F7F8F6] border border-[#E3E9E5] p-4 rounded-lg"
              >
                <h4 className="text-xs font-bold text-[#0D5C4B] mb-2">{sec.title}</h4>
                <p className="text-[#2E4144] text-xs leading-relaxed whitespace-pre-line">
                  {sec.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Printable structure exclusively rendered for PDF export */}
      <div id="olmart-printable-manual" className="hidden">
        <div style={{ fontFamily: "system-ui, sans-serif", padding: "40px", color: "#0F1B1D", backgroundColor: "#ffffff" }}>
          <div style={{ borderBottom: "2px solid #0D5C4B", paddingBottom: "20px", marginBottom: "30px", textAlign: "center" }}>
            <h1 style={{ fontSize: "30px", fontWeight: "bold", margin: "0 0 8px 0", color: "#0F1B1D" }}>OLMART</h1>
            <p style={{ fontSize: "12px", color: "#0D5C4B", fontWeight: "bold", margin: 0, letterSpacing: "0.08em" }}>
              {t("MARKETPLACE MULTI-VENDEURS • 69 WILAYAS")}
            </p>
          </div>
          <div style={{ marginBottom: "30px" }}>
            <h2 style={{ fontSize: "20px", fontWeight: "bold", color: "#0F1B1D", marginBottom: "10px" }}>
              {t("MANUEL DE GESTION & GUIDE D'UTILISATION")}
            </h2>
            <p style={{ fontSize: "12px", color: "#5F7073", margin: "4px 0" }}>
              <strong>{t("Date de génération :")}</strong> {new Date().toLocaleDateString("fr-FR")}
            </p>
          </div>
          <div>
            {sections.map((sec, idx) => (
              <div key={idx} style={{ pageBreakInside: "avoid", marginBottom: "24px", borderTop: "1px solid #E3E9E5", paddingTop: "16px" }}>
                <h3 style={{ fontSize: "15px", fontWeight: "bold", color: "#0D5C4B", marginBottom: "8px" }}>
                  {sec.title}
                </h3>
                <p style={{ fontSize: "12px", color: "#2E4144", lineHeight: "1.6", whiteSpace: "pre-line" }}>
                  {sec.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
