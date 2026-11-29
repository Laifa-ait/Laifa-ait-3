import React from "react";

interface AdminPageHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
}

export const AdminPageHeader: React.FC<AdminPageHeaderProps> = ({
  title,
  subtitle,
  eyebrow,
  actions,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-6 border-b border-[#E3E9E5]">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-xs font-semibold text-[#0D5C4B] mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="text-xl sm:text-2xl font-sans font-bold tracking-tight text-[#0F1B1D] text-balance break-words">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-[#5F7073] font-medium mt-1 max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
};
