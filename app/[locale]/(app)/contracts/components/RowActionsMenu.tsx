"use client";

import { FC } from "react";
import { EllipsisVertical, LucideIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface IRowMenuItem {
  key: string;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  isDanger?: boolean;
}

interface IRowActionsMenu {
  items: IRowMenuItem[];
  // Libellé accessible du bouton (nom du document)
  documentName: string;
}

// Menu « trois points » d'une ligne: les actions secondaires; la suppression,
// dangereuse, est isolée en bas.
export const RowActionsMenu: FC<IRowActionsMenu> = ({
  items,
  documentName,
}) => {
  const regular = items.filter((item) => !item.isDanger);
  const danger = items.filter((item) => item.isDanger);

  if (items.length === 0) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Autres actions pour ${documentName}`}
        className="p-1.5 rounded-md text-ui-textSubtle hover:bg-ui-separator/60 data-popup-open:bg-ui-separator/60 transition-colors cursor-pointer"
      >
        <EllipsisVertical className="w-4 h-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56 rounded-xl shadow-xl border border-ui-separator/60 p-1.5 z-50"
      >
        {regular.map((item) => (
          <DropdownMenuItem
            key={item.key}
            onClick={item.onClick}
            className="text-xs font-semibold text-ui-text/80 flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer"
          >
            <item.icon className="w-4 h-4 text-ui-textSubtle" />
            {item.label}
          </DropdownMenuItem>
        ))}
        {danger.length > 0 && regular.length > 0 && (
          <DropdownMenuSeparator className="my-1.5 mx-2" />
        )}
        {danger.map((item) => (
          <DropdownMenuItem
            key={item.key}
            variant="destructive"
            onClick={item.onClick}
            className="text-xs font-semibold flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer"
          >
            <item.icon className="w-4 h-4" />
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
