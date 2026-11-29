/** Icon + label + value row used in the info card. Place inside a <dl>. */
export default function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3.5 py-3.5 first:pt-0 last:pb-0">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-sm text-ink/65">{label}</dt>
        <dd className="mt-0.5 font-semibold text-ink">{children}</dd>
      </div>
    </div>
  );
}
