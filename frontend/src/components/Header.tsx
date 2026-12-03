import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";

interface HeaderProps {
  title: string;
  subtitle: string;
  action?: ReactNode;
  openMenu: () => void;
}

export function Header({ title, subtitle, action, openMenu }: HeaderProps) {
  return (
    <header className="page-header">
      <button className="mobile-menu" onClick={openMenu} aria-label="Buka menu navigasi">
        <Icon name="menu" />
      </button>
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action && <div className="header-action">{action}</div>}
    </header>
  );
}
