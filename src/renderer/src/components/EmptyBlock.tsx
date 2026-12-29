import type { ReactNode } from "react";
import { PixIcon, type IconName } from "./PixIcon";

export function EmptyBlock({
  icon,
  title,
  text,
  action,
}: {
  icon: IconName;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-block">
      <PixIcon name={icon} size={56} />
      <strong className="empty-block__title">{title}</strong>
      {text && <p className="empty-block__text">{text}</p>}
      {action && <div className="empty-block__action">{action}</div>}
    </div>
  );
}
