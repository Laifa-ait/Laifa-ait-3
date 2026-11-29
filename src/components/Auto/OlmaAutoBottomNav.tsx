import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, Gauge, PlusCircle, Wrench, User } from "lucide-react";

export const OlmaAutoBottomNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const items = [
    {
      label: "Explorer",
      path: "/auto",
      icon: Search,
      active:
        location.pathname === "/auto" ||
        location.pathname.startsWith("/auto/catalog") ||
        location.pathname.startsWith("/auto/vehicules"),
    },
    {
      label: "Argus",
      path: "/auto/estimation",
      icon: Gauge,
      active:
        location.pathname.startsWith("/auto/estimation") ||
        location.pathname.startsWith("/auto/argus"),
    },
    {
      label: "Vendre",
      path: "/auto/deposer",
      icon: PlusCircle,
      active: location.pathname.startsWith("/auto/deposer"),
      isPrimary: true,
    },
    {
      label: "Pièces",
      path: "/auto/pieces",
      icon: Wrench,
      active:
        location.pathname.startsWith("/auto/pieces") ||
        location.pathname.startsWith("/auto/parts"),
    },
    {
      label: "Garage",
      path: "/auto/dashboard",
      icon: User,
      active:
        location.pathname.startsWith("/auto/dashboard") ||
        location.pathname.startsWith("/auto/mon-garage"),
    },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-[#E2E5EB] pb-safe"
      aria-label="Navigation mobile Olma Auto"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          if (item.isPrimary) {
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className="flex flex-col items-center justify-center gap-0.5 bg-transparent border-none cursor-pointer"
              >
                <span className="w-10 h-10 -mt-3 rounded-xl bg-[#C81E2B] text-white flex items-center justify-center shadow-md shadow-[#C81E2B]/25">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-extrabold text-[#111317]">{item.label}</span>
              </button>
            );
          }

          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center justify-center gap-1 bg-transparent border-none cursor-pointer transition-colors ${
                item.active ? "text-[#C81E2B]" : "text-[#5B6270]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className={`text-[10px] ${item.active ? "font-extrabold" : "font-semibold"}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default OlmaAutoBottomNav;
