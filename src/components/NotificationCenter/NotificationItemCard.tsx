import React from "react";
import {
  Package,
  MessageSquare,
  Truck,
  ShieldCheck,
  Ticket,
  AlertCircle,
  Bell,
  Check,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { NotificationItem } from "./notification.types";

interface NotificationItemCardProps {
  item: NotificationItem;
  onClick: (item: NotificationItem) => void;
  onMarkAsRead: (id: string, e: React.MouseEvent) => void;
}

export const NotificationItemCard: React.FC<NotificationItemCardProps> = ({
  item,
  onClick,
  onMarkAsRead,
}) => {
  const { t } = useTranslation();

  const getBadgeStyle = (type: NotificationItem["type"]) => {
    switch (type) {
      case "new_order":
        return {
          icon: Package,
          iconColor: "text-[#141414]",
          bg: "bg-[#F7F6F4] border-[#E5E2DC]",
        };
      case "new_message":
      case "message":
        return {
          icon: MessageSquare,
          iconColor: "text-[#9F1239]",
          bg: "bg-[#FFF1F2] border-[#FECDD3]",
        };
      case "status_shipped":
      case "order_status":
        return {
          icon: Truck,
          iconColor: "text-[#141414]",
          bg: "bg-[#F7F6F4] border-[#E5E2DC]",
        };
      case "status_delivered":
        return {
          icon: ShieldCheck,
          iconColor: "text-[#141414]",
          bg: "bg-[#F7F6F4] border-[#E5E2DC]",
        };
      case "coupon":
        return {
          icon: Ticket,
          iconColor: "text-[#9F1239]",
          bg: "bg-[#FFF1F2] border-[#FECDD3]",
        };
      case "dispute":
      case "alert":
        return {
          icon: AlertCircle,
          iconColor: "text-[#9F1239]",
          bg: "bg-[#FFF1F2] border-[#FECDD3]",
        };
      default:
        return {
          icon: Bell,
          iconColor: "text-[#57534E]",
          bg: "bg-[#F7F6F4] border-[#E5E2DC]",
        };
    }
  };

  const style = getBadgeStyle(item.type);
  const Icon = style.icon;

  return (
    <div
      onClick={() => onClick(item)}
      className={`flex items-start gap-3 p-3.5 transition-colors cursor-pointer select-none text-start border-b border-[#F1EFEA] last:border-b-0 ${
        item.read
          ? "bg-white hover:bg-[#FAF9F7] text-[#57534E]"
          : "bg-[#FFF1F2]/40 hover:bg-[#FFF1F2]/70 text-[#141414]"
      }`}
    >
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${style.bg} ${style.iconColor}`}
      >
        <Icon className="w-4 h-4" />
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <p
            className={`text-xs leading-snug line-clamp-1 ${
              item.read ? "font-semibold text-[#57534E]" : "font-bold text-[#141414]"
            }`}
          >
            {item.title}
          </p>
          <span className="text-[10px] text-[#78716C] font-medium shrink-0">
            {item.time}
          </span>
        </div>

        <p className="text-[11px] text-[#78716C] line-clamp-2 leading-relaxed font-normal">
          {item.description}
        </p>
      </div>

      <div className="flex items-center shrink-0 self-center ps-1">
        {!item.read ? (
          <button
            type="button"
            onClick={(e) => onMarkAsRead(item.id, e)}
            className="p-1 rounded-full text-[#9F1239] hover:bg-[#FFE4E6] transition-colors cursor-pointer bg-transparent border-none"
            title={t("Marquer comme lu") || "Marquer comme lu"}
          >
            <Check className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-[#E5E2DC]" />
        )}
      </div>
    </div>
  );
};
