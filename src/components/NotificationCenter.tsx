import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Bell, CheckCheck, Inbox } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { useNotificationSync } from "./NotificationCenter/useNotificationSync";
import { NotificationItemCard } from "./NotificationCenter/NotificationItemCard";
import { NotificationItem } from "./NotificationCenter/notification.types";

export const NotificationCenter: React.FC = () => {
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { notifications, unreadCount, markAllAsRead, markOneAsRead } = useNotificationSync();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNotificationClick = async (item: NotificationItem) => {
    setIsOpen(false);
    if (!item.read) {
      markOneAsRead(item.id, { stopPropagation: () => {} } as React.MouseEvent);
    }
    navigate(item.link);
  };

  const displayedNotifications =
    filter === "unread" ? notifications.filter((n) => !n.read) : notifications;

  return (
    <div className="relative shrink-0" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 rounded-full flex items-center justify-center bg-white hover:bg-[#F7F6F4] text-[#141414] hover:text-[#9F1239] border border-[#E5E2DC] hover:border-[#CFCAC0] transition-colors relative cursor-pointer shadow-2xs"
        title={t("Notifications")}
        aria-label="Centre de notifications"
      >
        <Bell className="w-5 h-5 stroke-[1.7]" />

        {unreadCount > 0 && (
          <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#9F1239] border border-white text-[10px] text-white font-bold flex items-center justify-center tabular-nums shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute end-0 mt-2 w-80 sm:w-96 bg-white border border-[#E5E2DC] rounded-2xl shadow-xl z-50 overflow-hidden flex flex-col"
          >
            <div className="px-4 py-3 border-b border-[#F1EFEA] flex items-center justify-between bg-[#F7F6F4]">
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-[#141414] text-xs uppercase tracking-wider">
                  {t("Notifications")}
                </h4>
                {unreadCount > 0 && (
                  <span className="text-[11px] font-bold text-[#9F1239] tabular-nums">
                    · {unreadCount}
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9F1239] hover:text-[#881337] transition-colors cursor-pointer bg-transparent border-none"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>{t("Tout marquer comme lu")}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 px-3 py-1.5 border-b border-[#F1EFEA] bg-white">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer border-none ${
                  filter === "all"
                    ? "bg-[#F7F6F4] text-[#141414]"
                    : "bg-transparent text-[#78716C] hover:text-[#141414]"
                }`}
              >
                {t("Toutes")} ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter("unread")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer border-none ${
                  filter === "unread"
                    ? "bg-[#F7F6F4] text-[#141414]"
                    : "bg-transparent text-[#78716C] hover:text-[#141414]"
                }`}
              >
                {t("Non lues")} ({unreadCount})
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto divide-y divide-[#F1EFEA]">
              {displayedNotifications.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-[#F7F6F4] text-[#A8A29E] flex items-center justify-center mx-auto">
                    <Inbox className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-semibold text-[#57534E]">
                    {filter === "unread"
                      ? t("Aucune notification non lue")
                      : t("Aucune notification pour le moment")}
                  </p>
                </div>
              ) : (
                displayedNotifications.map((item) => (
                  <NotificationItemCard
                    key={item.id}
                    item={item}
                    onClick={handleNotificationClick}
                    onMarkAsRead={markOneAsRead}
                  />
                ))
              )}
            </div>

            <div className="p-2.5 bg-[#F7F6F4] border-t border-[#F1EFEA] text-center">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate(
                    userProfile?.role === "seller"
                      ? "/seller/orders"
                      : currentUser
                      ? "/dashboard/buyer"
                      : "/auth"
                  );
                }}
                className="text-[11px] font-semibold text-[#141414] hover:text-[#9F1239] transition-colors w-full py-1 cursor-pointer bg-transparent border-none"
              >
                {userProfile?.role === "seller"
                  ? t("Gérer les commandes vendeurs →")
                  : t("Voir mon tableau de bord →")}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
