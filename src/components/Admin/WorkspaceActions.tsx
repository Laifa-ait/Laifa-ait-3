import React from "react";
import { DownloadCloud, Video, FileUp, Loader2, Store } from "lucide-react";
import { useWorkspaceActions } from "./hooks/useWorkspaceActions";
import { WorkspaceAlertModal } from "./Workspace/WorkspaceAlertModal";
import { WorkspaceModals } from "./Workspace/WorkspaceModals";

export const WorkspaceActions: React.FC = () => {
  const {
    t,
    loadingSheetAdmin,
    loadingSheetSeller,
    loadingDrive,
    loadingMeet,
    sellers,
    activeModal,
    setActiveModal,
    selectedSeller,
    setSelectedSeller,
    customSellerId,
    setCustomSellerId,
    meetEmail,
    setMeetEmail,
    meetSearchTerm,
    setMeetSearchTerm,
    selectedMeetEmails,
    statusAlert,
    setStatusAlert,
    executeExportAdmin,
    executeExportSeller,
    executeUploadDrive,
    executeScheduleMeet,
    handleToggleMeetEmail,
    filteredMeetSellers,
  } = useWorkspaceActions();

  const items = [
    {
      id: "sheets-global",
      icon: DownloadCloud,
      title: t("Bordereau de livraison global"),
      description: t("Exporte les commandes, wilayas et commissions en Google Sheets formaté."),
      cta: t("Générer Sheets"),
      loading: loadingSheetAdmin,
      primary: true,
      onClick: () => setActiveModal("confirm_admin"),
    },
    {
      id: "sheets-seller",
      icon: Store,
      title: t("Relevé de compte vendeur"),
      description: t("Décompte personnalisé des ventes et montants nets à reverser à un marchand."),
      cta: t("Relevé vendeur"),
      loading: loadingSheetSeller,
      primary: false,
      onClick: () => setActiveModal("select_seller"),
    },
    {
      id: "drive-backup",
      icon: FileUp,
      title: t("Sauvegarde catalogue Drive"),
      description: t("Archive les fiches vendeurs et le catalogue complet au format JSON dans Drive."),
      cta: t("Archiver Drive"),
      loading: loadingDrive,
      primary: false,
      onClick: executeUploadDrive,
    },
    {
      id: "meet-audit",
      icon: Video,
      title: t("Audit & Meet vendeur"),
      description: t("Planifie une session qualité et vérification KYC sur Google Calendar & Meet."),
      cta: t("Planifier Meet"),
      loading: loadingMeet,
      primary: false,
      onClick: () => setActiveModal("input_meet"),
    },
  ];

  return (
    <section className="bg-white rounded-xl border border-[#E3E9E5] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E3E9E5]">
        <div>
          <p className="text-xs font-semibold text-[#0D5C4B]">Google Workspace Cloud</p>
          <h3 className="text-base font-bold text-[#0F1B1D]">
            {t("Exportations comptables & audits externes")}
          </h3>
        </div>
        <p className="text-xs text-[#5F7073] max-w-md">
          {t("Connecteurs OAuth temps réel vers Sheets, Drive et Calendar/Meet.")}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="rounded-lg bg-[#F7F8F6] border border-[#E3E9E5] p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-white border border-[#E3E9E5] flex items-center justify-center text-[#0D5C4B]">
                  <Icon className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-semibold text-[#0F1B1D]">{item.title}</h4>
                <p className="text-xs text-[#5F7073] leading-relaxed">{item.description}</p>
              </div>
              <button
                type="button"
                onClick={item.onClick}
                disabled={item.loading}
                className={`w-full h-9 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${
                  item.primary
                    ? "bg-[#0D5C4B] hover:bg-[#084236] text-white border-none"
                    : "bg-white hover:bg-[#EFF3F1] text-[#0F1B1D] border border-[#D4DFD9]"
                }`}
              >
                {item.loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" />}
                <span>{item.cta}</span>
              </button>
            </div>
          );
        })}
      </div>

      {statusAlert && (
        <WorkspaceAlertModal alert={statusAlert} onClose={() => setStatusAlert(null)} />
      )}

      <WorkspaceModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        loadingSheetAdmin={loadingSheetAdmin}
        onConfirmAdminExport={executeExportAdmin}
        sellers={sellers}
        selectedSeller={selectedSeller}
        setSelectedSeller={setSelectedSeller}
        customSellerId={customSellerId}
        setCustomSellerId={setCustomSellerId}
        loadingSheetSeller={loadingSheetSeller}
        onConfirmSellerExport={executeExportSeller}
        meetEmail={meetEmail}
        setMeetEmail={setMeetEmail}
        meetSearchTerm={meetSearchTerm}
        setMeetSearchTerm={setMeetSearchTerm}
        selectedMeetEmails={selectedMeetEmails}
        onToggleMeetEmail={handleToggleMeetEmail}
        filteredMeetSellers={filteredMeetSellers}
        loadingMeet={loadingMeet}
        onConfirmMeetSchedule={executeScheduleMeet}
      />
    </section>
  );
};
