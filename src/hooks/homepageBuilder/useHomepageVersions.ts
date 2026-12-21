import { useState, useCallback } from "react";
import { adminHomepageApi, VersionSnapshot } from "../../services/api/adminHomepage.api";
import { HomepageSection } from "../../domains/home/homepage.types";
import toast from "react-hot-toast";
import { safeLogger } from "../../utils/logger";
import { useConfirm } from "../useConfirm";

export type VersionInfo = VersionSnapshot;

export function useHomepageVersions() {
  const { confirm, ConfirmationDialog } = useConfirm();
  const [versions, setVersions] = useState<VersionInfo[]>([]);
  const [backupName, setBackupName] = useState("");
  const [isLoadingVersions, setIsLoadingVersions] = useState(false);

  const fetchVersions = useCallback(async () => {
    setIsLoadingVersions(true);
    try {
      const list = await adminHomepageApi.getVersions();
      setVersions(list);
    } catch (err) {
      safeLogger.error("Error fetching versions:", { err: err });
    } finally {
      setIsLoadingVersions(false);
    }
  }, []);

  const handleCreateBackup = useCallback(async (
    _sections: HomepageSection[],
    _userEmail?: string
  ) => {
    const name = backupName.trim() || `Point de sauvegarde du ${new Date().toLocaleString("fr-FR")}`;
    try {
      toast.loading("Création du point de sauvegarde...", { id: "backup-hp" });
      await adminHomepageApi.createVersion(name);
      setBackupName("");
      toast.success("Point de sauvegarde créé avec succès !", { id: "backup-hp" });
      await fetchVersions();
    } catch (err) {
      safeLogger.error("Error creating backup:", { err: err });
      toast.error("Erreur lors de la sauvegarde", { id: "backup-hp" });
    }
  }, [backupName, fetchVersions]);

  const handleRestoreBackup = useCallback(async (
    version: VersionInfo,
    fetchData: () => void
  ) => {
    const ok = await confirm(
      `Êtes-vous sûr de vouloir restaurer la version "${version.name}" ? Les paramètres actuels des sections d'accueil seront remplacés.`,
      "Restaurer la version"
    );
    if (!ok) {
      return;
    }
    try {
      toast.loading("Restauration de la version...", { id: "restore-hp" });
      await adminHomepageApi.restoreVersion(version.id);
      toast.success("Restauration réussie avec succès !", { id: "restore-hp" });
      fetchData();
      await fetchVersions();
    } catch (err) {
      safeLogger.error("Error restoring version:", { err: err });
      toast.error("Erreur lors de la restauration", { id: "restore-hp" });
    }
  }, [confirm, fetchVersions]);

  const handleDeleteVersion = useCallback(async (id: string) => {
    const ok = await confirm("Supprimer cette sauvegarde définitivement ?", "Supprimer la sauvegarde");
    if (!ok) return;
    try {
      await adminHomepageApi.deleteVersion(id);
      toast.success("Point de sauvegarde supprimé !");
      await fetchVersions();
    } catch (err) {
      safeLogger.error("Error deleting version:", { err: err });
      toast.error("Erreur de suppression");
    }
  }, [confirm, fetchVersions]);

  return {
    versions,
    setVersions,
    backupName,
    setBackupName,
    isLoadingVersions,
    setIsLoadingVersions,
    fetchVersions,
    handleCreateBackup,
    handleRestoreBackup,
    handleDeleteVersion,
    ConfirmationDialog,
  };
}
