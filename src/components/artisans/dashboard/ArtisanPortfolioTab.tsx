import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Plus, Trash2, Camera, Upload, RefreshCw } from "lucide-react";
import { ArtisanProfile } from "../../../types/artisan";
import { addArtisanPortfolioItem, deleteArtisanPortfolioItem } from "../../../services/artisan.api";
import { uploadFile } from "../../../services/storage.service";
import { ARTISAN_UI } from "../design/artisanTheme";
import { formatArtisanDate, localizeArtisanError } from "../../../utils/artisanI18n";

interface ArtisanPortfolioTabProps {
  profile: ArtisanProfile;
  onProfileUpdated: () => Promise<void>;
}

export const ArtisanPortfolioTab: React.FC<ArtisanPortfolioTabProps> = ({ profile, onProfileUpdated }) => {
  const { t, i18n } = useTranslation();
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const url = await uploadFile(
        `artisan_portfolio/${profile.userId}/${Date.now()}_${safeName}`,
        file
      );
      setImageUrl(url);
      toast.success(t("oa.dash.port_toast_uploaded"));
    } catch {
      toast.error(t("oa.dash.form_err_upload"));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) {
      toast.error(t("oa.dash.port_err_fields"));
      return;
    }

    setSaving(true);
    try {
      const res = await addArtisanPortfolioItem({
        title: title.trim(),
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        category: profile.tradeName,
        date: new Date().toISOString().split("T")[0],
      });
      if (!res.success) {
        toast.error(localizeArtisanError(res.error, i18n.language) || t("oa.dash.form_err_save"));
        return;
      }
      toast.success(t("oa.dash.port_toast_added"));
      setShowAddModal(false);
      setTitle("");
      setDescription("");
      setImageUrl("");
      await onProfileUpdated();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? localizeArtisanError(err.message, i18n.language)
          : t("oa.dash.form_err_save")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (itemId: string) => {
    setDeletingId(itemId);
    try {
      const res = await deleteArtisanPortfolioItem(itemId);
      if (!res.success) {
        toast.error(localizeArtisanError(res.error, i18n.language) || t("oa.dash.srv_err_delete"));
        return;
      }
      toast.success(t("oa.dash.port_toast_deleted"));
      await onProfileUpdated();
    } catch {
      toast.error(t("oa.dash.srv_err_delete"));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
            {t("oa.dash.tab_portfolio_long")}
          </h2>
          <p className="text-xs text-[var(--oa-ink-muted)] mt-0.5">{t("oa.dash.port_sub")}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs self-start sm:self-auto`}
        >
          <Plus className="w-4 h-4" />
          <span>{t("oa.dash.port_add")}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {(profile.portfolio || []).length > 0 ? (
          profile.portfolio.map((item) => (
            <div
              key={item.id}
              className="group rounded-xl bg-[var(--oa-surface)] border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] overflow-hidden flex flex-col"
            >
              <div className="relative h-44 bg-[var(--oa-surface-subtle)] overflow-hidden">
                <img
                  loading="lazy"
                  decoding="async"
                  src={item.imageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => handleDeleteProject(item.id)}
                  aria-label={t("oa.dash.offer_delete")}
                  className="absolute top-2.5 end-2.5 p-1.5 rounded-lg bg-black/65 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-1">
                <div>
                  <h3 className="font-semibold text-sm text-[var(--oa-ink)] line-clamp-1">{item.title}</h3>
                  {item.description && (
                    <p className="text-xs text-[var(--oa-ink-muted)] line-clamp-2 mt-1">
                      {item.description}
                    </p>
                  )}
                </div>
                {item.date && (
                  <p className="text-[11px] text-[var(--oa-ink-muted)] pt-2 border-t border-[var(--oa-border)] tabular-nums">
                    {t("oa.dash.port_done_on", {
                      date: formatArtisanDate(item.date, i18n.language) || item.date,
                    })}
                  </p>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full p-12 text-center bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] text-[var(--oa-ink-muted)] space-y-2">
            <Camera className="w-8 h-8 mx-auto text-[var(--oa-ink-muted)]/50" />
            <p className="font-display text-lg font-semibold text-[var(--oa-ink)]">
              {t("oa.dash.port_empty_title")}
            </p>
            <p className="text-xs">{t("oa.dash.portfolio_empty")}</p>
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
          <div className="bg-[var(--oa-surface)] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[var(--oa-border)] space-y-4">
            <h3 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
              {t("oa.dash.port_add")}
            </h3>
            <form onSubmit={handleAddProject} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
                  {t("oa.dash.port_project_title")}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t("oa.dash.port_project_ph")}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
                  {t("oa.dash.port_photo_label")}
                </label>
                <label className="flex items-center justify-center gap-2 h-10 px-3 rounded-lg border border-dashed border-[var(--oa-accent)]/50 bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] text-xs font-semibold cursor-pointer hover:bg-[var(--oa-accent)]/15 transition-colors">
                  {uploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span>
                    {uploading
                      ? t("oa.dash.media_uploading")
                      : imageUrl
                      ? t("oa.dash.port_change_photo")
                      : t("oa.dash.port_upload_device")}
                  </span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={uploading} />
                </label>
                {imageUrl && (
                  <img src={imageUrl} alt="" className="w-full h-32 object-cover rounded-lg border border-[var(--oa-border)]" />
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
                  {t("oa.dash.offer_desc")}
                </label>
                <textarea
                  rows={2}
                  placeholder={t("oa.dash.port_desc_ph")}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className={`${ARTISAN_UI.secondaryBtn} h-9 px-4 text-xs`}>
                  {t("oa.quotes.cancel_request")}
                </button>
                <button type="submit" disabled={saving || uploading || !imageUrl} className={`${ARTISAN_UI.primaryBtn} h-9 px-5 text-xs disabled:opacity-50`}>
                  {saving ? t("oa.dash.form_saving") : t("oa.dash.add_btn")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
