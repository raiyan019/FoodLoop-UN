import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-colors duration-200 focus-visible:outline-offset-4";

const variants = {
  primary: "bg-forest text-ivory hover:bg-forest-deep",
  accent: "bg-citrus text-ink hover:brightness-95",
  outline: "border border-forest/35 text-forest hover:border-forest hover:bg-forest/5",
  light: "bg-ivory text-forest hover:bg-white",
  outlineLight: "border border-ivory/40 text-ivory hover:bg-ivory/10",
};

const sizes = {
  md: "h-11 px-5 text-[0.95rem]",
  lg: "h-14 px-8 text-base",
};

/**
 * One button for the whole app.
 * - `to`   renders a React Router <Link>
 * - `href` renders a plain <a> (external)
 * - neither renders a <button type="button">
 */
export default function Button({ to, href, variant = "primary", size = "md", className, children, ...props }) {
  const classes = cn(base, variants[variant], sizes[size], className);
  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  );
}
