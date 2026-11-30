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
      className={`contract-toolbar-button transition-colors ${isActive ? "bg-ui-separator text-ui-text hover:bg-ui-separator" : "hover:bg-ui-separator/60 text-ui-textSubtle/80 hover:text-ui-text/90"}`}
    >
      {children}
    </Button>
  );
};
