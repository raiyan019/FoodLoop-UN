import { motion, useReducedMotion } from "framer-motion";
import { Clock, MapPin } from "lucide-react";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import FoodImage from "@/components/ui/FoodImage";

const ease = [0.22, 1, 0.36, 1];

/**
 * Hero. One orchestrated load sequence (text rises, photo reveals, ticket lands)
 * and nothing else on the page moves on its own. Respects reduced motion.
 */
export default function Hero() {
  const reduce = useReducedMotion();
  const rise = (delay) => ({
    initial: reduce ? false : { opacity: 0, y: 28 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay, ease },
  });

  return (
    <section className="overflow-x-clip bg-ivory">
      <Container className="grid items-center gap-16 pb-20 pt-8 md:pb-28 md:pt-14 lg:grid-cols-12 lg:gap-12 lg:pt-16">
        <div className="lg:col-span-7">
          <motion.h1
            {...rise(0)}
            className="text-[clamp(3.4rem,9vw,6.25rem)] leading-[0.94] tracking-[-0.025em] text-forest"
          >
            Good food deserves another chance.
          </motion.h1>

          <motion.p {...rise(0.12)} className="mt-8 max-w-xl text-lg leading-relaxed text-ink/75 md:text-xl">
            FoodLoop connects restaurants, grocery stores, households and organisations with people who can
            redistribute surplus food, so what is still good gets eaten instead of thrown away.
          </motion.p>

          <motion.div {...rise(0.24)} className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Button to="/explore" size="lg">
              Find Food
            </Button>
            <Button to="/donate" variant="outline" size="lg">
              Donate Food
            </Button>
          </motion.div>
        </div>

        <figure className="relative lg:col-span-5">
          <motion.div
            initial={reduce ? false : { clipPath: "inset(0 0 100% 0 round 2rem)" }}
            animate={{ clipPath: "inset(0 0 0% 0 round 2rem)" }}
            transition={{ duration: 1.1, delay: 0.1, ease }}
            className="aspect-[4/5] overflow-hidden rounded-panel bg-sand"
          >
            <FoodImage
              priority
              src="https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1400&q=80"
              alt="Freshly baked loaves of bread on a wooden counter"
              className="h-full w-full"
            />
          </motion.div>

          {/* The memorable element: a live listing, as a donor's ticket */}
          <motion.figcaption
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7, ease }}
            className="absolute -bottom-8 left-4 w-[17.5rem] rounded-card bg-white p-5 shadow-ticket sm:-left-6 sm:w-72 lg:-left-10"
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-forest">
              <span className="h-2 w-2 rounded-full bg-fresh" aria-hidden="true" />
              Ready to collect
            </p>
            <p className="mt-3 font-display text-[1.7rem] leading-tight text-ink">Marlow &amp; Rye Bakery</p>
            <p className="mt-1 text-sm text-ink/65">32 items: sourdough, rolls and pastries</p>

            {/* Ticket tear line */}
            <div className="my-4 border-t border-dashed border-forest/25" aria-hidden="true" />

            <ul className="space-y-2 text-sm text-ink/80">
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-forest" aria-hidden="true" />
                Pick up by 6:30 pm today
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-forest" aria-hidden="true" />
                0.8 km away
              </li>
            </ul>
          </motion.figcaption>
        </figure>
      </Container>
    </section>
  );
}
