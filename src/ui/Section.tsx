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
    <section className="rounded-[20px] bg-card p-5">
      <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
        <PopIcon icon={icon} size={20} className="text-soft" /> {title}
      </h2>
      {children}
    </section>
  );
}
