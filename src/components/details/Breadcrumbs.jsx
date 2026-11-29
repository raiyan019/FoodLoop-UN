import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

/** items: [{ label, to? }]. The last item (no `to`) is the current page. */
export default function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink/70">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-4 w-4 text-ink/40" aria-hidden="true" />}
            {item.to ? (
              <Link to={item.to} className="rounded-sm font-medium hover:text-forest hover:underline hover:underline-offset-4">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold text-forest">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
