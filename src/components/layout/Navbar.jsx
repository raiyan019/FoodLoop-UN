import { useEffect, useState } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { navLinks } from "@/data/site";
import { cn } from "@/lib/cn";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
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
      {link.badge > 0 && (
        <span className="ml-2 inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-citrus px-1.5 text-xs font-bold leading-5 text-ink">
          {link.badge > 9 ? "9+" : link.badge}
          <span className="sr-only"> unread notifications</span>
        </span>
      )}
    </NavLink>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const { status, signOut } = useAuth();
  const { unreadCount } = useNotifications();

  // The "Login" link becomes "Dashboard" (plus a Log out button) once someone is signed in.
  // While the saved session is still being checked it stays in place but invisible, so the bar doesn't flicker.
  const signedIn = status === "authenticated";
  const checking = status === "loading";
  const links = navLinks.map((link) =>
    link.label === "Login" && signedIn ? { label: "Dashboard", to: "/dashboard", badge: unreadCount } : link,
  );
  const hiddenWhileChecking = (link) => (link.label === "Login" && checking ? "invisible" : "");

  const handleSignOut = async () => {
    setOpen(false);
    await signOut();
    navigate("/", { replace: true });
  };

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
          {links.map((link) => (
            <li key={link.label}>
              <NavItem link={link} className={cn(desktopLink, hiddenWhileChecking(link))} />
            </li>
          ))}
          {signedIn && (
            <li>
              <button type="button" onClick={handleSignOut} className={desktopLink}>
                Log out
              </button>
            </li>
          )}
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
                {links.map((link) => (
                  <li key={link.label} className="border-b border-forest/10 last:border-0">
                    <NavItem
                      link={link}
                      className={cn(
                        "flex items-center justify-between py-4 font-display text-3xl text-forest aria-[current=page]:text-forest/60",
                        hiddenWhileChecking(link),
                      )}
                    />
                  </li>
                ))}
                {signedIn && (
                  <li className="border-b border-forest/10 last:border-0">
                    <button type="button" onClick={handleSignOut} className="flex w-full items-center py-4 font-display text-3xl text-forest">
                      Log out
                    </button>
                  </li>
                )}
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
