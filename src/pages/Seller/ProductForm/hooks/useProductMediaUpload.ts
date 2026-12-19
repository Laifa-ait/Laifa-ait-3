import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AuthUser as User } from "../../../../domains/user/user.types";
import { uploadFileStrictWithProgress } from "../../../../services/storage.service";
import toast from "react-hot-toast";
import { ProductFormData } from "../../../../types/seller";
import { compressClientImage } from "../../../../utils/imageUtils";
import { generateClientUUID } from "../../../../utils/secureCrypto";
import { safeLogger } from "../../../../utils/logger";

const MAX_IMAGES = 8;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_FILE_SIZE = 15 * 1024 * 1024; // Permet jusqu'à 15MB grâce à la compression client
export const MAX_VIDEO_FILE_SIZE = 5 * 1024 * 1024; // 5 Mo maximum (norme média Olmart)

export function useProductMediaUpload(
  formData: ProductFormData,
  setFormData: React.Dispatch<React.SetStateAction<ProductFormData>>,
  currentUser: User | null
) {
  const { t } = useTranslation();
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [draggedImageIdx, setDraggedImageIdx] = useState<number | null>(null);
  const [dragOverImageIdx, setDragOverImageIdx] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedImageIdx(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (draggedImageIdx === null || draggedImageIdx === index) return;
    setDragOverImageIdx(index);
  };

  const handleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedImageIdx === null || draggedImageIdx === index) {
      setDragOverImageIdx(null);
      setDraggedImageIdx(null);
      return;
    }
    setFormData((prev) => {
      const newImages = [...prev.images];
      const draggedItem = newImages[draggedImageIdx];
      newImages.splice(draggedImageIdx, 1);
      newImages.splice(index, 0, draggedItem);
      return { ...prev, images: newImages };
    });
    setDragOverImageIdx(null);
    setDraggedImageIdx(null);
  };

  const handleDragEnd = () => {
    setDragOverImageIdx(null);
    setDraggedImageIdx(null);
  };

  const updateImage = (index: number, value: string) => {
    const newImages = [...formData.images];
    newImages[index] = value;
    setFormData((prev) => ({ ...prev, images: newImages }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "image" | "video", index?: number) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;

    if (type === "image") {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error("Format non supporté. Utilisez JPG, PNG, WebP ou GIF.");
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        toast.error("Image trop lourde. Maximum 5MB.");
        return;
      }
      if (index === undefined && formData.images && formData.images.length >= MAX_IMAGES) {
        toast.error(`Maximum ${MAX_IMAGES} images par produit`);
        return;
      }
    }
    if (type === "video") {
      if (!file.type.startsWith("video/")) {
        toast.error(t("Format non supporté. Veuillez uploader une vidéo valide."));
        return;
      }
      if (file.name.match(/\.(exe|js|php|html|sh|bat)$/i)) {
        toast.error(t("Fichier exécutable interdit."));
        return;
      }
      if (file.size > MAX_VIDEO_FILE_SIZE) {
        toast.error(t("Vidéo trop lourde (Max 5Mo)"));
        return;
      }
    }

    const uploadKey = index !== undefined ? `image-${index}` : type;
    setUploading((prev) => ({ ...prev, [uploadKey]: true }));

    try {
      let uploadFile: File | Blob = file;
      if (type === "image") {
        uploadFile = await compressClientImage(file);
      }
      const effectiveContentType =
        (uploadFile instanceof File ? uploadFile.type : file.type) ||
        (type === "image" ? "image/jpeg" : "video/mp4");
      const imageExtByMime: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif",
      };
      const rawExt = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "");
      const safeExt = type === "image" ? imageExtByMime[effectiveContentType] || "jpg" : rawExt || "mp4";
      const fileName = `${currentUser.uid}_${Date.now()}_${generateClientUUID().substring(0, 8)}.${safeExt}`;
      const storagePath = `products/${type}s/${fileName}`;

      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const downloadURL = await Promise.race<string>([
        uploadFileStrictWithProgress(storagePath, uploadFile as Blob, {
          contentType: effectiveContentType,
          onProgress: (progress) => {
            setUploadProgress((prev) => ({ ...prev, [uploadKey]: Math.round(progress) }));
          },
        }),
        new Promise<never>((_, reject) => {
          timeoutId = setTimeout(() => reject(new Error("TIMEOUT_STORAGE")), 60000);
        }),
      ]).finally(() => {
        if (timeoutId) clearTimeout(timeoutId);
      });

      if (type === "image" && index !== undefined) {
        const newImages = [...formData.images];
        newImages[index] = downloadURL;
        setFormData((prev) => ({ ...prev, images: newImages }));
        toast.success("Image importée ! 📸");
      } else if (type === "video") {
        setFormData((prev) => ({ ...prev, video: downloadURL }));
        toast.success("Vidéo importée ! 🎥");
      }
    } catch (err: unknown) {
      safeLogger.error("Upload error:", { err: err });
      const isTimeout = err instanceof Error && err.message === "TIMEOUT_STORAGE";
      if (isTimeout) {
        toast.error("Le délai d'envoi est dépassé. Veuillez activer 'Storage' dans votre console Firebase.", { duration: 5000 });
      } else {
        const msg = err instanceof Error ? err.message : "Permission refusée ou type invalide.";
        toast.error(`Erreur d'envoi: ${msg}`);
      }
    } finally {
      setUploading((prev) => ({ ...prev, [uploadKey]: false }));
    }
  };

  return {
    uploading,
    setUploading,
    uploadProgress,
    setUploadProgress,
    draggedImageIdx,
    setDraggedImageIdx,
    dragOverImageIdx,
    setDragOverImageIdx,
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    updateImage,
    handleFileUpload,
  };
}

