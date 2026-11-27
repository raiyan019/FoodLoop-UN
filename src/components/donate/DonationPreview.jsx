import { Clock, MapPin, Package, Thermometer, User, Wheat } from "lucide-react";
import { donateCategories, fallbackImageFor, storageOptions, units } from "@/data/donateOptions";
import { formatDeadline, formatQuantity } from "@/lib/donationUtils";
import { cn } from "@/lib/cn";
import Badge from "@/components/ui/Badge";
import FoodImage from "@/components/ui/FoodImage";

const Placeholder = ({ children }) => <span className="italic text-ink/60">{children}</span>;

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-2.5">
      <dt className="sr-only">{label}</dt>
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

/**
 * Live preview of the listing as it will look in Explore. Pure presentation: everything comes
 * from the form values, so it updates on every keystroke. Not an aria-live region on purpose
 * (it would announce every character); it is a labelled group instead.
 */
export default function DonationPreview({ values, image }) {
  const category = donateCategories.find((c) => c.id === values.category);
  const storage = storageOptions.find((s) => s.value === values.storage);
  const quantity = formatQuantity(values.quantity, values.unit, units);
  const deadline = formatDeadline(values.date, values.time);
  const title = values.title.trim();
  const usingSample = !image;

  return (
    <div role="group" aria-label="Live preview of your listing">
      <article className="overflow-hidden rounded-card border border-forest/10 bg-white shadow-lift">
        <div className="relative aspect-[16/10] bg-sand">
          <FoodImage
            key={image?.url ?? values.category}
            src={image?.url ?? fallbackImageFor(values.category)}
            alt={image ? `Photo of ${title || "your food"}` : "Sample photo of similar food"}
            className="h-full w-full"
          />
          <Badge tone="onImage" className="absolute left-4 top-4">
            {category ? category.label : "Category"}
          </Badge>
          <Badge tone="solid" className="absolute right-4 top-4">
            Preview
          </Badge>
          {usingSample && (
            <span className="absolute bottom-4 left-4 rounded-full bg-ink/75 px-3 py-1 text-xs font-semibold text-ivory">
              Sample photo until you add yours
            </span>
          )}
        </div>

        <div className="p-6">
          <h3 className={cn("text-[1.75rem] leading-[1.1]", title ? "text-forest" : "text-forest/55")}>
            {title || "Your food name"}
          </h3>
          <p className="mt-2 flex items-center gap-2 text-[0.95rem] text-ink/70">
            <User className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            <Placeholder>Donor name, from your account</Placeholder>
          </p>

          <p className="mt-4 line-clamp-4 leading-relaxed text-ink/80">
            {values.description.trim() || <Placeholder>Your description will appear here as you write it.</Placeholder>}
          </p>

          <dl className="mt-5 space-y-2.5 text-sm text-ink/80">
            <Row icon={Package} label="Quantity">
              {quantity || <Placeholder>Quantity</Placeholder>}
            </Row>
            <Row icon={MapPin} label="Location">
              {values.area.trim() || <Placeholder>Pickup area</Placeholder>}
            </Row>
            <Row icon={Clock} label="Pick up by">
              {deadline ? `Pick up by ${deadline}` : <Placeholder>Pickup deadline</Placeholder>}
            </Row>
            {storage && (
              <Row icon={Thermometer} label="Storage">
                {storage.label}
              </Row>
            )}
            {values.allergens.trim() && (
              <Row icon={Wheat} label="Allergens">
                {values.allergens.trim()}
              </Row>
            )}
          </dl>
        </div>
      </article>
      <p className="mt-4 text-sm leading-relaxed text-ink/65">
        Your street address won&apos;t appear on the public listing. Only the area is shown.
      </p>
    </div>
  );
}
