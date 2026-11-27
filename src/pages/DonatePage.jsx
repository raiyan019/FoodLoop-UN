import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CircleAlert, Eye, Pencil } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useImageUpload } from "@/hooks/useImageUpload";
import { areas } from "@/data/listings";
import { donateCategories, units } from "@/data/donateOptions";
import {
  FIELD_ORDER,
  LIMITS,
  emptyDonation,
  exampleDeadline,
  formatQuantity,
  toISODate,
  validateDonation,
} from "@/lib/donationUtils";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import AiDescriptionAssistant from "@/components/donate/AiDescriptionAssistant";
import DonationPreview from "@/components/donate/DonationPreview";
import { SelectInput, TextAreaField, TextField } from "@/components/donate/FormControls";
import FormSection from "@/components/donate/FormSection";
import HandlingChecklist from "@/components/donate/HandlingChecklist";
import ImageUpload from "@/components/donate/ImageUpload";
import StorageOptions from "@/components/donate/StorageOptions";
import SuccessModal from "@/components/donate/SuccessModal";

const ease = [0.22, 1, 0.36, 1];

export default function DonatePage() {
  usePageTitle("Donate Food");
  const reduce = useReducedMotion();
  const upload = useImageUpload();

  const [values, setValues] = useState(emptyDonation);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [formKey, setFormKey] = useState(0); // bumping this resets uncontrolled child state (AI notes)

  // Errors are derived from the values on every render, so they clear the moment a field is fixed.
  const errors = useMemo(() => validateDonation(values), [values]);
  const errorCount = Object.keys(errors).length;
  const shown = (name) => (submitted || touched[name] ? errors[name] : undefined);

  const setField = (name, value) => setValues((v) => ({ ...v, [name]: value }));
  const markTouched = (name) => setTouched((t) => ({ ...t, [name]: true }));
  const setConfirm = (key, checked) => {
    setValues((v) => ({ ...v, confirm: { ...v.confirm, [key]: checked } }));
    markTouched("confirm");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    const first = FIELD_ORDER.find((name) => errors[name]);
    if (first) {
      document
        .querySelector(`[data-field="${first}"]`)
        ?.querySelector("input, select, textarea")
        ?.focus();
      return;
    }
    setModalOpen(true);
  };

  const reset = () => {
    setValues(emptyDonation());
    setTouched({});
    setSubmitted(false);
    setModalOpen(false);
    upload.remove();
    setFormKey((k) => k + 1);
    window.scrollTo({ top: 0 });
  };

  const fillExample = () => {
    const { date, time } = exampleDeadline();
    setValues({
      title: "Sourdough loaves and pastries",
      category: "bakery",
      quantity: "24",
      unit: "pieces",
      description:
        "Loaves, rolls and pastries left from today's bake. Packed in paper bags and ready to collect from the side counter.",
      area: "Dhanmondi",
      address: "House 12, Road 5, Dhanmondi",
      date,
      time,
      storage: "room",
      instructions: "Ring the bell at the side door and ask for the FoodLoop bag.",
      allergens: "Contains gluten, milk and eggs.",
      confirm: { suitable: true, accurate: true, allergens: true },
    });
    setTouched({});
    setSubmitted(false);
  };

  const rise = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay, ease },
  });

  const fieldProps = (name) => ({
    name,
    value: values[name],
    error: shown(name),
    onChange: setField,
    onBlur: markTouched,
  });

  return (
    <>
      <section className="bg-ivory">
        <Container className="pb-10 pt-12 md:pb-14 md:pt-16">
          <motion.h1
            {...rise(0)}
            className="max-w-4xl text-[clamp(3rem,7.5vw,5.5rem)] leading-[0.96] tracking-[-0.02em] text-forest"
          >
            Share food. Make a difference.
          </motion.h1>
          <motion.p {...rise(0.1)} className="mt-6 max-w-xl text-lg leading-relaxed text-ink/75 md:text-xl">
            Your surplus food could become someone&apos;s next meal. Tell us what you have, and we&apos;ll help it find
            the right people.
          </motion.p>
          <motion.div {...rise(0.2)} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button
              type="button"
              onClick={fillExample}
              className="inline-flex items-center gap-2 rounded-sm text-sm font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4 hover:text-forest-deep"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Fill with example data
            </button>
            <a
              href="#live-preview"
              className="inline-flex items-center gap-2 rounded-sm text-sm font-semibold text-forest underline decoration-citrus decoration-2 underline-offset-4 hover:text-forest-deep lg:hidden"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              Jump to live preview
            </a>
          </motion.div>
        </Container>
      </section>

      <Container className="pb-24 md:pb-32">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <form key={formKey} noValidate onSubmit={handleSubmit} className="space-y-6 lg:col-span-7" aria-label="Donation form">
            <FormSection number={1} title="Food details" description="What are you sharing?">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  {...fieldProps("title")}
                  label="Food name"
                  required
                  maxLength={LIMITS.title}
                  placeholder="e.g. Sourdough loaves and pastries"
                  className="sm:col-span-2"
                />
                <SelectInput
                  {...fieldProps("category")}
                  label="Food category"
                  required
                  placeholder="Select a category"
                  options={donateCategories.map((c) => ({ value: c.id, label: c.label }))}
                  className="sm:col-span-2"
                />
                <TextField
                  {...fieldProps("quantity")}
                  label="Quantity"
                  required
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  placeholder="e.g. 24"
                />
                <SelectInput
                  {...fieldProps("unit")}
                  label="Unit"
                  required
                  placeholder="Select a unit"
                  options={units}
                />
                <TextAreaField
                  {...fieldProps("description")}
                  label="Description"
                  required
                  rows={4}
                  maxLength={LIMITS.description}
                  hint="What is it, when was it made, and anything people should know?"
                  placeholder="e.g. Loaves, rolls and pastries left from today's bake, packed in paper bags."
                  className="sm:col-span-2"
                />
              </div>
            </FormSection>

            <FormSection number={2} title="Food image" description="A clear photo helps people see what is on offer. This is optional.">
              <ImageUpload image={upload.image} error={upload.error} onSelect={upload.select} onRemove={upload.remove} />
            </FormSection>

            <FormSection
              number={3}
              tone="accent"
              title="AI description assistant"
              description="Not sure how to word it? Jot down rough notes and get a tidier description to use."
            >
              <AiDescriptionAssistant
                key={formKey}
                context={{
                  quantityText: formatQuantity(values.quantity, values.unit, units),
                  storage: values.storage,
                  area: values.area,
                }}
                onApply={(text) => {
                  setField("description", text.slice(0, LIMITS.description));
                  markTouched("description");
                }}
              />
            </FormSection>

            <FormSection number={4} title="Pickup details" description="Where and when can someone collect it?">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <TextField
                    {...fieldProps("area")}
                    label="Pickup location / area"
                    required
                    maxLength={LIMITS.area}
                    list="area-suggestions"
                    autoComplete="off"
                    placeholder="e.g. Dhanmondi"
                  />
                  <datalist id="area-suggestions">
                    {areas.map((a) => (
                      <option key={a} value={a} />
                    ))}
                  </datalist>
                </div>
                <TextField
                  {...fieldProps("address")}
                  label="Pickup address"
                  required
                  maxLength={LIMITS.address}
                  autoComplete="street-address"
                  hint="Only the area shows on the public listing."
                  placeholder="e.g. House 12, Road 5"
                  className="sm:col-span-2"
                />
                <TextField
                  {...fieldProps("date")}
                  label="Available pickup date"
                  required
                  type="date"
                  min={toISODate(new Date())}
                />
                <TextField {...fieldProps("time")} label="Pickup deadline time" required type="time" />
                <div className="sm:col-span-2">
                  <StorageOptions
                    value={values.storage}
                    error={shown("storage")}
                    onChange={setField}
                    onBlur={markTouched}
                  />
                </div>
                <TextAreaField
                  {...fieldProps("instructions")}
                  label="Additional pickup instructions"
                  rows={3}
                  maxLength={LIMITS.instructions}
                  placeholder="e.g. Ring the bell at the side door and ask for the FoodLoop bag."
                  className="sm:col-span-2"
                />
              </div>
            </FormSection>

            <FormSection
              number={5}
              title="Food handling information"
              description="Help collectors handle the food properly."
            >
              <div className="space-y-6">
                <TextField
                  {...fieldProps("allergens")}
                  label="Allergens"
                  maxLength={LIMITS.allergens}
                  hint="List any you know of, such as gluten, milk, eggs, nuts or soy. Write “None known” if you are not aware of any."
                  placeholder="e.g. Contains gluten, milk and eggs"
                />
                <HandlingChecklist values={values.confirm} error={shown("confirm")} onToggle={setConfirm} />
              </div>
            </FormSection>

            <div className="rounded-card border border-forest/10 bg-white p-6 sm:p-8">
              {submitted && errorCount > 0 && (
                <p role="alert" className="mb-5 flex items-start gap-2 text-sm font-semibold text-red-800">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  Please fix {errorCount} {errorCount === 1 ? "field" : "fields"} marked above, then publish again.
                </p>
              )}
              <Button type="submit" variant="accent" size="lg" className="w-full sm:w-auto">
                Publish Donation
              </Button>
              <p className="mt-4 text-sm leading-relaxed text-ink/65">
                Demo: nothing is saved or published yet. You will see a summary to review first.
              </p>
            </div>
          </form>

          <aside id="live-preview" className="scroll-mt-28 lg:sticky lg:top-28 lg:col-span-5">
            <h2 className="mb-5 flex items-center gap-2.5 font-sans text-lg font-semibold text-ink">
              <Eye className="h-5 w-5 text-forest" aria-hidden="true" />
              Live preview
            </h2>
            <DonationPreview values={values} image={upload.image} />
          </aside>
        </div>
      </Container>

      <SuccessModal open={modalOpen} values={values} onEdit={() => setModalOpen(false)} onReset={reset} />
    </>
  );
}
