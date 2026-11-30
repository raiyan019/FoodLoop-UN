import { CircleAlert, ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";

export const controlClass = (invalid) =>
  cn(
    "w-full scroll-mt-28 rounded-xl border bg-white px-4 text-base text-ink transition-colors placeholder:text-ink/55",
    invalid ? "border-red-700 bg-red-50/40" : "border-forest/20 hover:border-forest/40 focus-visible:border-forest",
  );

/**
 * Label, hint and inline error around one control. `data-field` lets the page move focus to the
 * first invalid field after a failed submit.
 */
export function FieldShell({ name, label, required, showOptional = true, hint, error, aside, children, className }) {
  const id = `field-${name}`;
  return (
    <div data-field={name} className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[0.95rem] font-semibold text-ink">
          {label}
          {required && (
            <span aria-hidden="true" className="text-forest">
              {" "}
              *
            </span>
          )}
          {!required && showOptional && <span className="font-normal text-ink/60"> (optional)</span>}
        </label>
        {aside}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm leading-relaxed text-ink/65">
          {hint}
        </p>
      )}
      <div className="mt-2">{children}</div>
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}

export function FieldError({ id, error }) {
  if (!error) return null;
  return (
    <motion.p
      id={id}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="mt-2 flex items-start gap-1.5 text-sm font-medium text-red-800"
    >
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {error}
    </motion.p>
  );
}

const describedBy = (name, hint, error) =>
  [hint && `field-${name}-hint`, error && `field-${name}-error`].filter(Boolean).join(" ") || undefined;

export function TextField({ name, label, required, hint, error, value, onChange, onBlur, className, ...input }) {
  return (
    <FieldShell name={name} label={label} required={required} hint={hint} error={error} className={className}>
      <input
        id={`field-${name}`}
        name={name}
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        onBlur={() => onBlur(name)}
        required={required}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy(name, hint, error)}
        className={cn(controlClass(error), "h-12")}
        {...input}
      />
    </FieldShell>
  );
}

export function TextAreaField({ name, label, required, showOptional, hint, error, value, onChange, onBlur, maxLength, rows = 4, className, ...input }) {
  return (
    <FieldShell
      name={name}
      label={label}
      required={required}
      showOptional={showOptional}
      hint={hint}
      error={error}
      className={className}
      aside={
        maxLength && (
          <span className="text-xs tabular-nums text-ink/60" aria-hidden="true">
            {value.length}/{maxLength}
          </span>
        )
      }
    >
      <textarea
        id={`field-${name}`}
        name={name}
        value={value}
        rows={rows}
        maxLength={maxLength}
        onChange={(e) => onChange(name, e.target.value)}
        onBlur={() => onBlur(name)}
        required={required}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy(name, hint, error)}
        className={cn(controlClass(error), "resize-y py-3 leading-relaxed")}
        {...input}
      />
    </FieldShell>
  );
}

export function SelectInput({ name, label, required, hint, error, value, onChange, onBlur, options, placeholder, disabled, className }) {
  return (
    <FieldShell name={name} label={label} required={required} hint={hint} error={error} className={className}>
      <div className="relative">
        <select
          id={`field-${name}`}
          name={name}
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
          onBlur={() => onBlur(name)}
          required={required}
          disabled={disabled}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy(name, hint, error)}
          className={cn(controlClass(error), "h-12 appearance-none pr-11", !value && "text-ink/55", disabled && "cursor-not-allowed bg-sand/60")}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value} className="text-ink">
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-forest/70"
          aria-hidden="true"
        />
      </div>
    </FieldShell>
  );
}
