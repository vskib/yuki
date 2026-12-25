import type { ReactNode } from "react";
import type { Icon } from "./icons";
import { PopIcon } from "./PopIcon";

export function Section({
  icon,
  title,
  children,
}: {
  icon: Icon;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[26px] bg-card p-5 shadow-soft">
      <div className="mb-3 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-2xl bg-tint text-accent">
          <PopIcon icon={icon} size={20} />
        </span>
        <h2 className="text-lg font-bold">{title}</h2>
      </div>
      {children}
    </section>
  );
}
