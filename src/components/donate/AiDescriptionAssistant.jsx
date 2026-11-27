import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Sparkles } from "lucide-react";
import { AI_MODE, MIN_NOTES_LENGTH, improveDescription } from "@/lib/aiDescription";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { FieldError, TextAreaField } from "./FormControls";

/**
 * Rough notes in, tidied description out, applied to the form only when the donor chooses.
 * All AI work goes through `improveDescription` in lib/aiDescription.js, so connecting a real
 * model later means changing that one function, not this component.
 *
 * `context` = { quantityText, storage, area } from the form, so suggestions can mention them.
 */
export default function AiDescriptionAssistant({ context, onApply }) {
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | done
  const [suggestion, setSuggestion] = useState(null);
  const [error, setError] = useState("");
  const [applied, setApplied] = useState(false);
  const controller = useRef(null);

  useEffect(() => () => controller.current?.abort(), []);

  const run = async () => {
    if (notes.trim().length < MIN_NOTES_LENGTH) {
      setError("Add a few rough notes first, such as what the food is and when it was made.");
      return;
    }
    setError("");
    setApplied(false);
    setStatus("loading");
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    try {
      const result = await improveDescription({ notes, ...context }, { signal: ctrl.signal });
      setSuggestion(result);
      setStatus("done");
    } catch (err) {
      if (err.name === "AbortError") return;
      setError("Something went wrong. Please try again.");
      setStatus("idle");
    }
  };

  const apply = () => {
    onApply(suggestion.text);
    setApplied(true);
  };

  const loading = status === "loading";

  return (
    <div>
      <p className="flex items-start gap-2.5 rounded-xl bg-white/70 p-4 text-sm leading-relaxed text-ink/80">
        <Badge tone="high" className="shrink-0">
          {AI_MODE === "demo" ? "Demo mode" : "AI"}
        </Badge>
        <span>
          AI isn&apos;t connected yet. For now, this tidies your own notes with a simple template and adds nothing you
          didn&apos;t write. Always read the result before using it.
        </span>
      </p>

      <div className="mt-5">
        <TextAreaField
          name="aiNotes"
          label="Rough notes"
          showOptional={false}
          hint="Write it however it comes to you. For example: bread left from today, about 30 loaves, baked this morning."
          value={notes}
          onChange={(_, v) => setNotes(v)}
          onBlur={() => {}}
          rows={3}
          maxLength={400}
          placeholder="What is it, when was it made, anything people should know?"
        />
        <FieldError id="ai-notes-error" error={error} />
      </div>

      <Button variant="primary" onClick={run} disabled={loading} aria-busy={loading} className="mt-4 disabled:opacity-70">
        <Sparkles className={loading ? "h-4 w-4 motion-safe:animate-pulse" : "h-4 w-4"} aria-hidden="true" />
        {loading ? "Improving…" : suggestion ? "Improve again" : "Improve with AI"}
      </Button>

      <div aria-live="polite">
        <AnimatePresence>
          {status === "done" && suggestion && (
            <motion.div
              key="suggestion"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-6 rounded-xl border border-forest/15 bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-sans text-base font-semibold text-ink">Suggested description</h3>
                <Badge>{suggestion.mode === "demo" ? "Demo suggestion" : "AI suggestion"}</Badge>
              </div>
              <p className="mt-3 leading-relaxed text-ink/85">{suggestion.text}</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button variant="accent" onClick={apply}>
                  Use this description
                </Button>
                {applied && (
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-forest">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Added to your description. You can still edit it.
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
