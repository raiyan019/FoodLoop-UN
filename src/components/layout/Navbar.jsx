import { useEffect, useState } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { navLinks } from "@/data/site";
import { cn } from "@/lib/cn";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import Logo from "@/components/ui/Logo";

const desktopLink =
  "rounded-sm text-[0.95rem] font-medium text-ink/70 transition-colors hover:text-forest " +
  "aria-[current=page]:text-forest aria-[current=page]:underline aria-[current=page]:decoration-citrus " +
  "aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-[10px]";

/** Hash links (/#impact) are plain Links: NavLink only matches pathnames and would mark Home and Impact both active. */
function NavItem({ link, className }) {
  if (link.to.includes("#")) {
    return (
      <Link to={link.to} className={className}>
        {link.label}
      </Link>
    );
  }
  return (
    <NavLink to={link.to} end={link.end} className={className}>
      {link.label}
    </NavLink>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname, hash } = useLocation();

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setOpen(false);
  }, [pathname, hash]);

  // Hairline border appears once the page scrolls.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Escape closes the menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 bg-ivory transition-[border-color] duration-200",
        "border-b",
        scrolled || open ? "border-forest/10" : "border-transparent",
      )}
    >
      <Container as="nav" aria-label="Main" className="flex h-[4.5rem] items-center justify-between gap-6">
        <Logo />

        {/* Desktop links */}
        <ul className="hidden items-center gap-8 lg:flex">
          {navLinks.map((link) => (
            <li key={link.label}>
              <NavItem link={link} className={desktopLink} />
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <Button to="/donate" variant="accent" className="hidden sm:inline-flex">
            Donate Surplus
          </Button>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-forest hover:bg-forest/8 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
          </button>
        </div>
      </Container>

      {/* Mobile / tablet menu */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="mobile-menu"
            key="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-forest/10 bg-ivory lg:hidden"
          >
            <Container className="pb-8 pt-4">
              <ul>
                {navLinks.map((link) => (
                  <li key={link.label} className="border-b border-forest/10 last:border-0">
                    <NavItem
                      link={link}
                      className="flex items-center justify-between py-4 font-display text-3xl text-forest aria-[current=page]:text-forest/60"
                    />
                  </li>
                ))}
              </ul>
              <Button to="/donate" variant="accent" size="lg" className="mt-6 w-full sm:hidden">
                Donate Surplus
              </Button>
            </Container>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
