import { useEffect } from "react";

/** Sets the document title for a page, e.g. "Explore Food | FoodLoop". */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | FoodLoop` : "FoodLoop | Good food deserves another chance";
  }, [title]);
}
