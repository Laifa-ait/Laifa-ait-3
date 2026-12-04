import React from "react";
import { useLocation } from "react-router-dom";

export const PageWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const isDashboard = location.pathname.startsWith("/dashboard");

  if (isDashboard) return <>{children}</>;

  return (
    <div className="animate-[fade-in_0.25s_cubic-bezier(0.16,1,0.3,1)_forwards]">
      {children}
    </div>
  );
};
