import { HandHeart, Store } from "lucide-react";
import { FieldError } from "@/components/donate/FormControls";

const roles = [
  { value: "donor", label: "Donor", hint: "I have surplus food to share", icon: Store },
  { value: "receiver", label: "Receiver", hint: "I want to find and collect food", icon: HandHeart },
];

/** Two selectable cards (real radio inputs, so arrow keys work). */
export default function RoleSelector({ value, error, onChange, onBlur }) {
  return (
    <fieldset data-field="role" aria-describedby={error ? "field-role-error" : undefined}>
      <legend className="text-[0.95rem] font-semibold text-ink">
        I&apos;m joining as
        <span aria-hidden="true" className="text-forest">
          {" "}
          *
        </span>
      </legend>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        {roles.map(({ value: v, label, hint, icon: Icon }) => (
          <label
            key={v}
            className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-forest/20 bg-white p-4 transition-colors hover:border-forest/50 has-[:checked]:border-forest has-[:checked]:bg-forest/5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest"
          >
            <input
              type="radio"
              name="role"
              value={v}
              checked={value === v}
              onChange={() => onChange("role", v)}
              onBlur={() => onBlur("role")}
              required
              className="peer sr-only"
            />
            <span
              className="mt-1 h-5 w-5 shrink-0 rounded-full border-2 border-forest/40 peer-checked:border-forest peer-checked:bg-forest peer-checked:shadow-[inset_0_0_0_3px_var(--color-white)]"
              aria-hidden="true"
            />
            <span>
              <span className="flex items-center gap-2 font-semibold text-ink">
                <Icon className="h-4 w-4 text-forest" aria-hidden="true" />
                {label}
              </span>
              <span className="mt-0.5 block text-sm leading-snug text-ink/70">{hint}</span>
            </span>
          </label>
        ))}
      </div>
      <FieldError id="field-role-error" error={error} />
    </fieldset>
  );
}
