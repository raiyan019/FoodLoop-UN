import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, CircleAlert, LoaderCircle } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useFormState } from "@/hooks/useFormState";
import { invalidateListingsCache } from "@/hooks/useListings";
import { fetchDonationForEdit, updateDonation } from "@/services/donationService";
import { friendlyDonationError } from "@/lib/donationErrors";
import { isEditable, mapDonationRow, rowToFormValues } from "@/lib/donationMapper";
import { LIMITS, toISODate, validateDonation } from "@/lib/donationUtils";
import { donateCategories, receiverPreferences, units } from "@/data/donateOptions";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import FoodImage from "@/components/ui/FoodImage";
import FormAlert from "@/components/auth/FormAlert";
import { SelectInput, TextAreaField, TextField } from "@/components/donate/FormControls";
import FormSection from "@/components/donate/FormSection";
import StorageOptions from "@/components/donate/StorageOptions";

// Same rules as publishing. The checklist was confirmed when the donation was published.
const validateEdit = (values) => validateDonation(values);

function Message({ title, children, actions }) {
  return (
    <Container className="py-24 md:py-32">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest/8 text-forest">
        <CircleAlert className="h-5 w-5" aria-hidden="true" />
      </span>
      <h1 className="mt-5 max-w-2xl text-4xl leading-tight text-forest sm:text-5xl">{title}</h1>
      <p className="mt-4 max-w-lg leading-relaxed text-ink/75">{children}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">{actions}</div>
    </Container>
  );
}

/** Edit one of the signed-in donor's own donations. Rendered inside <ProtectedRoute allowedRoles={["donor"]}>. */
export default function EditDonationPage() {
  usePageTitle("Edit donation");
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, error: null, data: null });

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, error: null, data: null });
    fetchDonationForEdit(id)
      .then((data) => !cancelled && setState({ loading: false, error: null, data }))
      .catch((error) => {
        if (cancelled) return;
        if (import.meta.env.DEV) console.error("[edit]", error);
        setState({ loading: false, error: friendlyDonationError(error), data: null });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const back = (
    <Button to="/dashboard" variant="outline">
      Back to dashboard
    </Button>
  );

  if (state.loading) {
    return (
      <Container className="flex min-h-[50vh] items-center justify-center py-24">
        <p role="status" className="flex items-center gap-3 text-ink/70">
          <LoaderCircle className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
          Loading your donation&hellip;
        </p>
      </Container>
    );
  }
  if (state.error) return <Message title="We couldn't load this donation" actions={back}>{state.error}</Message>;
  // RLS only returns the caller's own donations, so someone else's id looks exactly like a missing one.
  if (!state.data) return <Message title="Donation not found" actions={back}>We couldn&apos;t find that donation in your account.</Message>;

  const { row, privateRow } = state.data;
  if (!isEditable(mapDonationRow(row))) {
    return (
      <Message title="This donation can't be edited" actions={back}>
        Only donations that are still available can be changed. This one has been cancelled, has expired, or is already reserved or completed.
      </Message>
    );
  }

  return (
    <EditForm key={id} id={id} imageUrl={row.image_url} initial={rowToFormValues(row, privateRow)} quantityLocked={Number(row.quantity_reserved ?? 0) > 0} />
  );
}

function EditForm({ id, imageUrl, initial, quantityLocked }) {
  const navigate = useNavigate();
  const form = useFormState(initial, validateEdit);
  const { values, fieldProps } = form;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    form.setSubmitted(true);
    if (form.focusFirstError()) return;

    busy.current = true;
    setSaving(true);
    setError("");
    const result = await updateDonation(id, values);
    if (result.ok) {
      invalidateListingsCache();
      navigate("/dashboard", { replace: true, state: { notice: "Your donation was updated." } });
      return;
    }
    setError(result.message);
    busy.current = false;
    setSaving(false);
  };

  return (
    <Container className="pb-24 pt-8 md:pb-32 md:pt-10">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-forest hover:text-forest-deep">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Back to dashboard
      </Link>
      <h1 className="mt-6 text-[clamp(2.5rem,6vw,4rem)] leading-[1] tracking-[-0.02em] text-forest">Edit your donation</h1>
      <p className="mt-4 max-w-xl leading-relaxed text-ink/75">Changes are saved to your live listing straight away.</p>

      <form noValidate onSubmit={handleSubmit} aria-label="Edit donation" className="mt-10 max-w-3xl space-y-6">
        <FormSection number={1} title="Food details">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField {...fieldProps("title")} label="Food name" required maxLength={LIMITS.title} className="sm:col-span-2" />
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
              disabled={quantityLocked}
              hint={quantityLocked ? "Locked because a request has been approved." : undefined}
            />
            <SelectInput {...fieldProps("unit")} label="Unit" required placeholder="Select a unit" options={units} disabled={quantityLocked} />
            <TextAreaField
              {...fieldProps("description")}
              label="Description"
              required
              rows={4}
              maxLength={LIMITS.description}
              className="sm:col-span-2"
            />
            {imageUrl && (
              <div className="sm:col-span-2">
                <p className="text-[0.95rem] font-semibold text-ink">Photo</p>
                <div className="mt-2 flex items-center gap-4">
                  <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-sand">
                    <FoodImage src={imageUrl} alt="Current photo of this donation" className="h-full w-full" />
                  </div>
                  <p className="text-sm leading-relaxed text-ink/65">The photo can&apos;t be changed here. To use a different photo, cancel this donation and share it again.</p>
                </div>
              </div>
            )}
          </div>
        </FormSection>

        <FormSection number={2} title="Pickup details">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField {...fieldProps("area")} label="Pickup location / area" required maxLength={LIMITS.area} className="sm:col-span-2" />
            <TextField
              {...fieldProps("address")}
              label="Pickup address"
              required
              maxLength={LIMITS.address}
              hint="Only the area shows on the public listing."
              className="sm:col-span-2"
            />
            <TextField {...fieldProps("date")} label="Available pickup date" required type="date" min={toISODate(new Date())} />
            <TextField {...fieldProps("time")} label="Pickup deadline time" required type="time" />
            <div className="sm:col-span-2">
              <StorageOptions
                value={values.storage}
                error={fieldProps("storage").error}
                onChange={form.setField}
                onBlur={fieldProps("storage").onBlur}
              />
            </div>
            <TextAreaField
              {...fieldProps("instructions")}
              label="Additional pickup instructions"
              rows={3}
              maxLength={LIMITS.instructions}
              hint="Shown on the public listing, so please don't include your exact address."
              className="sm:col-span-2"
            />
            <TextAreaField
              {...fieldProps("privateInstructions")}
              label="Private pickup notes"
              rows={2}
              maxLength={LIMITS.privateInstructions}
              hint="Only shown to someone whose request you approve."
              className="sm:col-span-2"
            />
            <SelectInput
              {...fieldProps("receiverPreference")}
              label="Who can request this?"
              required
              options={receiverPreferences}
              className="sm:col-span-2"
            />
          </div>
        </FormSection>

        <FormSection number={3} title="Food handling information">
          <TextField
            {...fieldProps("allergens")}
            label="Allergens"
            maxLength={LIMITS.allergens}
            hint="List any you know of. Write “None known” if you are not aware of any."
          />
        </FormSection>

        <div className="rounded-card border border-forest/10 bg-white p-6 sm:p-8">
          {error && <FormAlert className="mb-5">{error}</FormAlert>}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="submit" variant="accent" size="lg" disabled={saving} aria-busy={saving} className="disabled:cursor-not-allowed disabled:opacity-70">
              {saving && <LoaderCircle className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />}
              {saving ? "Saving…" : "Save changes"}
            </Button>
            <Button to="/dashboard" variant="outline" size="lg">
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </Container>
  );
}
