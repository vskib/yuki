import { useState } from "react";
import { DarkIcon, LightIcon, PhoneIcon, ThemeIcon, type Icon } from "./icons";
import { PopIcon } from "./PopIcon";
import { Section } from "./Section";
import { chooseTheme, themeChoice, type ThemeChoice } from "./theme";

const CHOICES: { id: ThemeChoice; label: string; icon: Icon }[] = [
  { id: "light", label: "Light", icon: LightIcon },
  { id: "dark", label: "Dark", icon: DarkIcon },
  { id: "system", label: "System", icon: PhoneIcon },
];

export function ThemeSection() {
  const [choice, setChoice] = useState(themeChoice);
  return (
    <Section icon={ThemeIcon} title="Appearance">
      <div
        className="grid grid-cols-3 gap-2"
        role="group"
        aria-label="Appearance"
      >
        {CHOICES.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={choice === id}
            onClick={() => {
              chooseTheme(id);
              setChoice(id);
            }}
            className="flex h-16 flex-col items-center justify-center gap-1 rounded-2xl bg-well text-sm font-semibold aria-pressed:bg-collar aria-pressed:text-collar-ink"
          >
            <PopIcon icon={icon} size={20} pop={choice === id} /> {label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-soft">
        System matches your phone's own light or dark setting.
      </p>
    </Section>
  );
}
