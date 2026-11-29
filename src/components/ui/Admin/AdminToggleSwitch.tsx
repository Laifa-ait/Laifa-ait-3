import React from "react";

interface AdminToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
  danger?: boolean;
}

export const AdminToggleSwitch: React.FC<AdminToggleSwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
  danger = false,
}) => {
  const activeBg = danger ? "bg-[#C83E4D]" : "bg-[#0D5C4B]";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer border-none ${
        checked ? activeBg : "bg-[#D4DFD9]"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
};
