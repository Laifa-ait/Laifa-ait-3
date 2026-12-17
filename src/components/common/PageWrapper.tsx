import React from "react";
import { useLocation } from "react-router-dom";

export const PageWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const isDashboard = location.pathname.startsWith("/dashboard");

  if (isDashboard) return <>{children}</>;

  return (
    <div className="animate-[page-fade-in_0.2s_ease-out]">
      {children}
    </div>
  );
};
