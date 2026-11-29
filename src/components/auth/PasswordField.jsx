import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";
import { FieldShell, controlClass } from "@/components/donate/FormControls";

/** Password input with a show/hide toggle. Same look and error wiring as the other form fields. */
export default function PasswordField({ name, label, value, error, hint, onChange, onBlur, autoComplete, className }) {
  const [visible, setVisible] = useState(false);
  const id = `field-${name}`;
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <FieldShell name={name} label={label} required hint={hint} error={error} className={className}>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
          onBlur={() => onBlur(name)}
          autoComplete={autoComplete}
          required
          aria-invalid={error ? "true" : undefined}
          aria-describedby={described}
          className={cn(controlClass(error), "h-12 pr-12")}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-forest/70 hover:bg-forest/8 hover:text-forest"
        >
          {visible ? <EyeOff className="h-[1.1rem] w-[1.1rem]" aria-hidden="true" /> : <Eye className="h-[1.1rem] w-[1.1rem]" aria-hidden="true" />}
        </button>
      </div>
    </FieldShell>
  );
}
