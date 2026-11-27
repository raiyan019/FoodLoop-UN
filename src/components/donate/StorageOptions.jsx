import { storageOptions } from "@/data/donateOptions";
import { FieldError } from "./FormControls";

/** Radio group styled as three selectable cards. Real radios, so arrow keys work natively. */
export default function StorageOptions({ value, error, onChange, onBlur }) {
  return (
    <fieldset data-field="storage" aria-describedby={error ? "field-storage-error" : undefined}>
      <legend className="text-[0.95rem] font-semibold text-ink">
        Storage conditions
        <span aria-hidden="true" className="text-forest">
          {" "}
          *
        </span>
      </legend>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        {storageOptions.map(({ value: v, label, icon: Icon }) => (
          <label
            key={v}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-forest/20 bg-white px-4 py-3.5 text-[0.95rem] font-medium text-ink transition-colors hover:border-forest/50 has-[:checked]:border-forest has-[:checked]:bg-forest/5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-forest"
          >
            <input
              type="radio"
              name="storage"
              value={v}
              checked={value === v}
              onChange={() => onChange("storage", v)}
              onBlur={() => onBlur("storage")}
              required
              className="peer sr-only"
            />
            <span
              className="h-5 w-5 shrink-0 rounded-full border-2 border-forest/40 peer-checked:border-forest peer-checked:bg-forest peer-checked:shadow-[inset_0_0_0_3px_var(--color-white)]"
              aria-hidden="true"
            />
            <Icon className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            {label}
          </label>
        ))}
      </div>
      <FieldError id="field-storage-error" error={error} />
    </fieldset>
  );
}
