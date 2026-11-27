import { Info } from "lucide-react";
import { confirmations } from "@/data/donateOptions";
import { FieldError } from "./FormControls";

export default function HandlingChecklist({ values, error, onToggle }) {
  return (
    <fieldset data-field="confirm" aria-describedby={error ? "field-confirm-error" : undefined}>
      <legend className="text-[0.95rem] font-semibold text-ink">
        Please confirm
        <span aria-hidden="true" className="text-forest">
          {" "}
          *
        </span>
      </legend>
      <ul className="mt-3 space-y-3">
        {confirmations.map(({ key, label }) => (
          <li key={key}>
            <label className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-forest/15 bg-white p-4 transition-colors hover:border-forest/40 has-[:checked]:border-forest/50 has-[:checked]:bg-forest/5">
              <input
                type="checkbox"
                checked={values[key]}
                onChange={(e) => onToggle(key, e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-forest"
              />
              <span className="leading-relaxed text-ink/85">{label}</span>
            </label>
          </li>
        ))}
      </ul>
      <FieldError id="field-confirm-error" error={error} />
      <p className="mt-4 flex gap-2.5 rounded-xl bg-sand p-4 text-sm leading-relaxed text-ink/75">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
        <span>
          This checklist is your own good-faith statement. It does not certify that the food is safe, and FoodLoop does
          not inspect or approve food. Follow your local food safety guidance when storing and handing over food.
        </span>
      </p>
    </fieldset>
  );
}
