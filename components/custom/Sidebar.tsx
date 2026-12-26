"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { useGuardedRouter } from "@/src/navigation/NavigationGuard";
import {
  LayoutDashboard,
  FileText,
  Calendar,
  Users2,
  Sparkles,
  Settings,
  LayoutTemplate,
  LifeBuoy,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils"; // Utilitaire de fusion de classes standard Shadcn
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { SupportDialog } from "./SupportDialog";
import { useGuidedTour } from "./GuidedTour";

export const Sidebar = () => {
  const pathname = usePathname();
  const router = useGuardedRouter();
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const { start: startTour } = useGuidedTour();

  const entries = [
    {
      id: "home",
      name: "Accueil",
      path: "/fr/dashboard",
      icon: LayoutDashboard,
      tooltip: "Tableau de bord décisionnel",
    },
    {
      id: "contracts",
      name: "Contrats",
      path: "/fr/contracts",
      icon: FileText,
      tooltip: "Contrathèque",
    },
    {
      id: "templates",
      name: "Modèles",
      path: "/fr/templates", // ou /fr/models selon ton routage
      icon: LayoutTemplate,
      tooltip: "Bibliothèque de modèles de contrats",
    },
    // {
    //   id: "sign",
    //   name: "Signer",
    //   path: "/fr/signatures",
    //   icon: PenTool,
    //   tooltip: "2 signatures en attente",
    //   badge: 2,
    // },
    {
      id: "delay",
      name: "Échéances",
      path: "/fr/deadlines",
      icon: Calendar,
      tooltip: "Suivi des risques d'expirations",
    },
    {
      id: "contacts",
      name: "Parties",
      path: "/fr/stakeholders",
      icon: Users2,
      tooltip: "Annuaire des co-signataires et clients",
    },
    // {
    //   id: "copilot",
    //   name: "Copilot",
    //   path: "",
    //   icon: Sparkles,
    //   tooltip: "Assistant IA BYCONTRACT",
    //   isAi: true,
    // },
  ];

  return (
    <div className="fixed top-14 bottom-0 left-0 z-30 w-20 bg-[#0a0e1a] border-r border-ui-text hidden flex-col justify-between md:flex shadow-2xl">
      <div className="p-2 py-4 flex flex-col items-center space-y-5 w-full">
        <div className="text-center text-[9px] font-extrabold text-ui-textSubtle uppercase tracking-widest mb-1">
          Espaces
        </div>

        {entries.map((entry) => {
          const Icon = entry.icon;
          const isActive = pathname === entry.path;

          return (
            <div key={entry.id} className="relative group/tooltip w-full">
              <Tooltip>
                <TooltipTrigger
                  data-tour={`sidebar-${entry.id}`}
                  onClick={() => router.push(entry.path)}
                  className={cn(
                    "w-full flex flex-col items-center justify-center gap-1.5 p-3 h-auto rounded-xl transition-all duration-200 text-center cursor-pointer relative",
                    isActive
                      ? "bg-ui-brand text-white shadow-lg shadow-ui-brand/15 hover:bg-ui-brand"
                      : "bg-transparent text-ui-textSubtle/80 hover:text-white hover:bg-white/5",
                  )}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5",
                      isActive
                        ? "text-white"
                        : "text-ui-textSubtle/80 group-hover:text-ui-separator",
                    )}
                  />

                  <span className="text-[10px] font-medium tracking-wide leading-none">
                    {entry.name}
                  </span>

                  {/* {entry.badge && (
                    <span className="absolute top-1.5 right-1.5 bg-amber-500 text-[#0a0e1a] text-[8px] font-extrabold px-1 rounded border border-[#0a0e1a]">
                      {entry.badge}
                    </span>
                  )} */}
                </TooltipTrigger>

                <TooltipContent
                  side="right"
                  className={
                    "bg-ui-text text-white text-xs px-2.5 py-1.5 left-5"
                  }
                >
                  {entry.tooltip}
                </TooltipContent>

                {/* <div className="absolute left-24 top-1/2 -translate-y-1/2 bg-ui-text text-white text-xs px-2.5 py-1.5 rounded-lg opacity-0 pointer-events-none group-hover/tooltip:opacity-100 transition-opacity whitespace-nowrap shadow-xl z-50 border border-ui-text/90">
                
              </div> */}
              </Tooltip>
            </div>
          );
        })}
      </div>

      <div className="p-2 pb-4 w-full space-y-1">
        <Tooltip>
          <TooltipTrigger
            data-tour="sidebar-tour"
            onClick={startTour}
            className="w-full flex flex-col items-center justify-center gap-1.5 p-3 h-auto rounded-xl transition-all duration-200 text-center cursor-pointer bg-transparent text-ui-textSubtle/80 hover:text-white hover:bg-white/5"
          >
            <Compass className="w-5 h-5" />
            <span className="text-[10px] font-medium tracking-wide leading-none">
              Visite
            </span>
          </TooltipTrigger>
          <TooltipContent
            side="right"
            className="bg-ui-text text-white text-xs px-2.5 py-1.5 left-5"
          >
            Revoir la visite guidée
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            onClick={() => setIsSupportOpen(true)}
            className="w-full flex flex-col items-center justify-center gap-1.5 p-3 h-auto rounded-xl transition-all duration-200 text-center cursor-pointer bg-transparent text-ui-textSubtle/80 hover:text-white hover:bg-white/5"
          >
            <LifeBuoy className="w-5 h-5" />
            <span className="text-[10px] font-medium tracking-wide leading-none">
              Aide
            </span>
          </TooltipTrigger>
          <TooltipContent
            side="right"
            className="bg-ui-text text-white text-xs px-2.5 py-1.5 left-5"
          >
            Contacter le support
          </TooltipContent>
        </Tooltip>
      </div>

      <SupportDialog
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
      />

      {/* Bouton réglages en bas de page */}
      {/* <div className="p-2 border-t border-ui-text w-full">
        <div className="relative group/tooltip w-full">
          <Button
            onClick={() => router.push("/dashboard/settings")}
            className="w-full flex flex-col items-center justify-center gap-1 p-2.5 h-auto bg-transparent text-ui-textSubtle/80 hover:text-white hover:bg-white/5 rounded-xl transition-all"
          >
            <Settings className="w-5 h-5 text-ui-textSubtle/80" />
            <span className="text-[10px] font-medium tracking-wide">
              Réglages
            </span>
          </Button>
          <div className="absolute left-24 top-1/2 -translate-y-1/2 bg-ui-text text-white text-xs px-2.5 py-1.5 rounded-lg opacity-0 pointer-events-none group-hover/tooltip:opacity-100 transition-opacity whitespace-nowrap shadow-xl z-50 border border-ui-text/90">
            Configuration générale
          </div>
        </div>
      </div> */}
    </div>
  );
};
