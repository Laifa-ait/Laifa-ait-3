import React from 'react';
import { LucideIcon } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: LucideIcon | React.ReactNode;
  iconPosition?: 'left' | 'right';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  isLoading,
  className = '',
  disabled,
  ...props
}) => {
  const baseClasses = "inline-flex items-center justify-center font-sans font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E49] focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const sizeClasses = {
    sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
    md: "px-4 py-2.5 text-xs sm:text-sm rounded-xl gap-2",
    lg: "px-6 py-3 text-sm rounded-xl gap-2.5",
  };

  const variantClasses = {
    primary: "bg-[#D91E49] hover:bg-[#B8163B] active:bg-[#9B1232] text-white shadow-[0_1px_3px_rgba(31,41,55,0.05)] border border-[#D91E49]",
    secondary: "bg-[#FFF1F3] hover:bg-[#FFE4E8] text-[#D91E49] border border-[#FECDD3]",
    outline: "bg-white hover:bg-[#F0F2F6] text-[#1F2937] border border-[#D1D8E3]",
    danger: "bg-[#FFF1F3] hover:bg-[#FFE4E8] text-[#B8163B] border border-[#FECDD3]",
    ghost: "bg-transparent hover:bg-[#F0F2F6] text-[#4B5563] hover:text-[#1F2937] border border-transparent",
  };

  const finalClassName = `${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`;

  const renderIcon = () => {
    if (!icon) return null;
    if (React.isValidElement(icon)) {
      return icon;
    }
    const IconComponent = icon as React.ComponentType<{ className?: string }>;
    return (
      <IconComponent
        className={
          size === 'sm' ? "w-3 h-3 shrink-0" : size === 'lg' ? "w-5 h-5 shrink-0" : "w-4 h-4 shrink-0"
        }
      />
    );
  };

  return (
    <button className={finalClassName} disabled={disabled || isLoading} {...props}>
      {isLoading ? (
        <span className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full me-2" />
      ) : iconPosition === 'left' ? (
        renderIcon()
      ) : null}
      
      {children ? <span>{children}</span> : null}
      
      {!isLoading && iconPosition === 'right' && renderIcon()}
    </button>
  );
};
