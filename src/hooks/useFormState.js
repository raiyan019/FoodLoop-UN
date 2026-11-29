import { useCallback, useMemo, useState } from "react";

/**
 * Small form helper shared by the auth pages.
 * `validate(values)` must be a stable (module-level) function returning { field: "message" }.
 * Errors show once a field has been left, or after the first submit attempt.
 */
export function useFormState(initialValues, validate) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const errors = useMemo(() => validate(values), [values, validate]);
  const setField = useCallback((name, value) => setValues((v) => ({ ...v, [name]: value })), []);
  const markTouched = useCallback((name) => setTouched((t) => ({ ...t, [name]: true })), []);

  const shown = (name) => (submitted || touched[name] ? errors[name] : undefined);
  const fieldProps = (name) => ({ name, value: values[name], error: shown(name), onChange: setField, onBlur: markTouched });

  /** Moves keyboard focus to the first invalid field so screen-reader and keyboard users land on it. */
  const focusFirstError = () => {
    const first = Object.keys(errors)[0];
    if (!first) return false;
    document.querySelector(`[data-field="${first}"]`)?.querySelector("input, select, textarea")?.focus();
    return true;
  };

  return { values, errors, setField, fieldProps, submitted, setSubmitted, focusFirstError };
}
