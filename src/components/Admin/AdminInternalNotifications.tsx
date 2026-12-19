import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Bell, ShieldAlert, FileText, UserCheck, AlertTriangle, CheckCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiGet, apiPut } from "../../lib/api";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { AppTimestamp, normalizeTimestamp } from "../../utils/date";
import { fetchWithClientCache, invalidateClientReadCache } from "../../utils/clientReadCache";
import { safeLogger } from "../../utils/logger";

interface InternalNotification {
  id: string;
  type: string;
  sellerId?: string;
  sellerName?: string;
  message: string;
  read: boolean;
  createdAt?: AppTimestamp;
}

const ADMIN_NOTIFS_CACHE_KEY = "admin:internal_notifications:v1";
const ADMIN_NOTIFS_TTL_MS = 3 * 60 * 1000;

export const AdminInternalNotifications: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<InternalNotification[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { userProfile } = useAuth();

  useEffect(() => {
    if (!userProfile || (userProfile.role !== "admin" && userProfile.role !== "superadmin")) {
      return;
    }

    let isCancelled = false;

    const fetchNotifs = async (forceRefresh = false) => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (forceRefresh) invalidateClientReadCache(ADMIN_NOTIFS_CACHE_KEY);
      try {
        const data = await fetchWithClientCache<{ notifications: InternalNotification[] }>(
          ADMIN_NOTIFS_CACHE_KEY,
          () => apiGet<{ notifications: InternalNotification[] }>("/api/v1/admin/notifications"),
          ADMIN_NOTIFS_TTL_MS
        );
        if (!isCancelled && data?.notifications) {
          setNotifications(data.notifications);
        }
      } catch (err) {
        safeLogger.error("AdminNotifs fetch Error:", { err: err });
      }
    };

    void fetchNotifs(false);
    const interval = setInterval(() => void fetchNotifs(true), 5 * 60 * 1000);

    return () => {
      isCancelled = true;
      clearInterval(interval);
    };
  }, [userProfile]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = React.useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const handleNotifClick = async (notif: InternalNotification) => {
    if (!notif.read) {
      await apiPut(`/api/v1/admin/notifications/${notif.id}/read`, {});
      setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)));
    }
    setIsOpen(false);
    if (notif.type === "DOCUMENT_SUBMISSION" || notif.sellerId) {
      navigate("/dashboard/admin/sellers");
    }
  };

  const clearAll = async () => {
    const unreadNotifs = notifications.filter((n) => !n.read);
    if (unreadNotifs.length > 0) {
      await apiPut("/api/v1/admin/notifications/read-all", {});
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "DOCUMENT_SUBMISSION":
        return <FileText className="w-4 h-4 text-[#0D5C4B]" />;
      case "NEW_SELLER_REGISTRATION":
        return <UserCheck className="w-4 h-4 text-[#0F1B1D]" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-[#E59A42]" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={t("Alertes internes administrateur")}
        className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border transition-colors relative cursor-pointer ${
          unreadCount > 0
            ? "bg-[#FDF0F2] border-[#C83E4D]/30 text-[#C83E4D] hover:bg-[#C83E4D]/15"
            : "bg-white border-[#E3E9E5] text-[#2E4144] hover:bg-[#F7F8F6] hover:border-[#C3D3CB]"
        }`}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -end-1.5 min-w-[18px] h-[18px] px-1 rounded-md bg-[#C83E4D] text-[10px] font-mono font-bold flex items-center justify-center text-white tabular-nums">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute end-0 mt-2 w-80 sm:w-96 bg-white border border-[#D4DFD9] rounded-xl shadow-xl z-[100] overflow-hidden flex flex-col"
          >
            <div className="px-4 py-3 border-b border-[#E3E9E5] bg-[#F7F8F6] flex items-center justify-between">
              <div>
                <h4 className="font-sans font-bold text-[#0F1B1D] text-sm">
                  {t("Alertes internes")}
                </h4>
                <p className="text-xs text-[#5F7073]">
                  {unreadCount > 0
                    ? `${unreadCount} ${t("non lue(s)")}`
                    : t("Toutes les alertes sont traitées")}
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void clearAll()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D5C4B] hover:text-[#084236] transition-colors bg-transparent border-none cursor-pointer whitespace-nowrap"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  {t("Tout lire")}
                </button>
              )}
            </div>

            <div className="max-h-[340px] overflow-y-auto divide-y divide-[#E3E9E5]">
              {notifications.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <ShieldAlert className="w-7 h-7 text-[#839497] mx-auto" />
                  <p className="text-xs font-medium text-[#5F7073]">
                    {t("Aucune tâche critique en attente")}
                  </p>
                </div>
              ) : (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleNotifClick(item)}
                    className={`w-full flex gap-3 p-3.5 text-start transition-colors border-none cursor-pointer ${
                      item.read
                        ? "bg-white hover:bg-[#F7F8F6] opacity-70"
                        : "bg-[#E9F4F1]/45 hover:bg-[#E9F4F1]/80"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#F7F8F6] border border-[#E3E9E5] flex items-center justify-center shrink-0">
                      {getIcon(item.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-2 mb-0.5">
                        <p className="text-xs font-semibold text-[#0F1B1D] leading-tight truncate">
                          {item.sellerName || t("Système Admin")}
                        </p>
                        <span className="text-[11px] font-mono text-[#5F7073] shrink-0 tabular-nums">
                          {item.createdAt
                            ? normalizeTimestamp(item.createdAt)
                                .toDate()
                                .toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                            : t("Récemment")}
                        </span>
                      </div>
                      <p className="text-xs text-[#2E4144] leading-relaxed line-clamp-2">
                        {item.message}
                      </p>
                    </div>
                    {!item.read && <span className="w-2 h-2 rounded-full bg-[#0D5C4B] mt-1.5 shrink-0" />}
                  </button>
                ))
              )}
            </div>

            <div className="p-3 border-t border-[#E3E9E5] bg-[#F7F8F6] text-center">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate("/dashboard/admin/sellers");
                }}
                className="text-xs font-semibold text-[#0D5C4B] hover:text-[#084236] transition-colors bg-transparent border-none cursor-pointer"
              >
                {t("Ouvrir la validation marchands →")}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
