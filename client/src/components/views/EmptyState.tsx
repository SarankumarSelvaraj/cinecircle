/*************************************************
 * CineCircle
 * EmptyState.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

import { ReactNode } from "react";

type EmptyStateProps = {
  icon: ReactNode;
  title: string;
  text: string;
  action?: ReactNode;
};

export function EmptyState({ icon, title, text, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span className="empty-icon">{icon}</span>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  );
}
