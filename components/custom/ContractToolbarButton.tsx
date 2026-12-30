import React, { ReactNode } from "react";
import { Button } from "../ui/button";

interface IContractToolbarButton {
  children: ReactNode;
  onClick: VoidFunction;
  isActive: boolean;
  disabled?: boolean;
}

export const ContractToolbarButton = ({
  children,
  isActive,
  onClick,
  disabled,
}: IContractToolbarButton) => {
  return (
    <Button
      onClick={onClick}
      disabled={disabled}
      aria-pressed={isActive}
      className={`contract-toolbar-button transition-colors ${isActive ? "bg-ui-brand/10 text-ui-brand ring-1 ring-ui-brand/25 hover:bg-ui-brand/15" : "bg-transparent hover:bg-ui-separator/60 text-ui-textSubtle/80 hover:text-ui-text/90"}`}
    >
      {children}
    </Button>
  );
};
