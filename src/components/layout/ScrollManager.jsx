import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * React Router doesn't manage scroll on its own.
 * - Route with a #hash -> scroll that element into view (e.g. /#impact)
 * - Otherwise          -> jump to the top of the new page
 */
export default function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      // Wait a frame so a freshly navigated page has rendered its sections.
      const frame = requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView();
      });
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}
