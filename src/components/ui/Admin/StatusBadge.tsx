import React from "react";

interface StatusBadgeProps {
  status: string;
  label?: string;
  colors?: Record<string, string>;
  defaultColor?: string;
}

const DEFAULT_SEMANTIC_MAP: Record<string, { dot: string; text: string; label?: string }> = {
  delivered: { dot: "bg-[#0D5C4B]", text: "text-[#0D5C4B]", label: "Livrée" },
  completed: { dot: "bg-[#0D5C4B]", text: "text-[#0D5C4B]", label: "Terminée" },
  approved: { dot: "bg-[#0D5C4B]", text: "text-[#0D5C4B]", label: "Approuvé" },
  active: { dot: "bg-[#0D5C4B]", text: "text-[#0D5C4B]", label: "Actif" },
  paid: { dot: "bg-[#0D5C4B]", text: "text-[#0D5C4B]", label: "Payée" },
  shipped: { dot: "bg-[#0F1B1D]", text: "text-[#0F1B1D]", label: "Expédiée" },
  processing: { dot: "bg-[#E59A42]", text: "text-[#9A5D12]", label: "En cours" },
  pending: { dot: "bg-[#E59A42]", text: "text-[#9A5D12]", label: "En attente" },
  disputed: { dot: "bg-[#C83E4D]", text: "text-[#C83E4D]", label: "Litige" },
  cancelled: { dot: "bg-[#C83E4D]", text: "text-[#C83E4D]", label: "Annulée" },
  rejected: { dot: "bg-[#C83E4D]", text: "text-[#C83E4D]", label: "Rejeté" },
  suspended: { dot: "bg-[#C83E4D]", text: "text-[#C83E4D]", label: "Suspendu" },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  colors = {},
  defaultColor,
}) => {
  const customClass = colors[status];
  if (customClass) {
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${customClass}`}
      >
        {label || status}
      </span>
    );
  }

  const normalized = status.toLowerCase();
  const semantic = DEFAULT_SEMANTIC_MAP[normalized];
  if (semantic) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${semantic.text}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${semantic.dot}`} aria-hidden="true" />
        <span>{label || semantic.label || status}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
        defaultColor ? `px-2 py-0.5 rounded-md border ${defaultColor}` : "text-[#2E4144]"
      }`}
    >
      {!defaultColor && <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-[#839497]" aria-hidden="true" />}
      <span>{label || status}</span>
    </span>
  );
};
