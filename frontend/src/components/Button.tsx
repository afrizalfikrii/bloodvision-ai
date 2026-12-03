import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/types/bloodvision";

interface ButtonProps {
  children: ReactNode;
  variant?: "primary" | "secondary" | "text";
  onClick?: () => void;
  icon?: IconName;
  type?: "button" | "submit";
  disabled?: boolean;
}

export function Button({
  children,
  variant = "primary",
  onClick,
  icon,
  type = "button",
  disabled = false,
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`button button-${variant}`}
      onClick={onClick}
      disabled={disabled}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
}
