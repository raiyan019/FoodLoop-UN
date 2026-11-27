import { Link } from "react-router-dom";
import Container from "@/components/ui/Container";
import Logo from "@/components/ui/Logo";

const columns = [
  {
    heading: "Platform",
    links: [
      { label: "Explore Food", to: "/explore" },
      { label: "Donate Food", to: "/donate" },
      { label: "Dashboard", to: "/dashboard" },
      { label: "Log in or register", to: "/login" },
    ],
  },
  {
    heading: "About FoodLoop",
    links: [
      { label: "How it works", to: "/#how-it-works" },
      { label: "AI-powered rescue", to: "/#ai-rescue" },
      { label: "Our impact", to: "/#impact" },
      { label: "Global goals", to: "/#sdg" },
    ],
  },
];

const linkClass = "rounded-sm text-ivory/70 transition-colors hover:text-ivory";

export default function Footer() {
  return (
    <footer data-surface="dark" className="bg-ink text-ivory">
      <Container className="py-16 md:py-20">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-6">
            <Logo tone="light" />
            <p className="mt-6 font-display text-3xl leading-tight text-ivory">Good food deserves another chance.</p>
            <p className="mt-4 max-w-md leading-relaxed text-ivory/65">
              A platform that connects surplus food with the people who can share it, so less is wasted and more is eaten.
            </p>
          </div>

          {columns.map((col) => (
            <nav key={col.heading} aria-label={col.heading} className="md:col-span-3">
              <h2 className="font-sans text-sm font-semibold text-ivory">{col.heading}</h2>
              <ul className="mt-5 space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-16 flex flex-col gap-2 border-t border-ivory/15 pt-6 text-sm text-ivory/55 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} FoodLoop. All rights reserved.</p>
          <p>Supporting UN Sustainable Development Goals 2 and 12.</p>
        </div>
      </Container>
    </footer>
  );
}
