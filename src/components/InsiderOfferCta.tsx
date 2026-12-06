import { FC } from 'react';
import { ArrowRight, Crown } from 'lucide-react';
import { CHECKOUT_URL } from '@/lib/links';

/** "Insider offer" banner linking to checkout; sits directly above the platform comparison. */
export const InsiderOfferCta: FC = () => (
  <section className="px-4 pt-12 sm:px-6 lg:px-8">
    <div className="container mx-auto max-w-6xl">
      <a
        href={CHECKOUT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex flex-col items-center gap-4 rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/15 via-primary/5 to-transparent p-6 text-center transition-shadow hover:shadow-lg sm:p-8 lg:flex-row lg:justify-between lg:text-left"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Insider offer</p>
          <p className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">
            Save up to <span className="gradient-text">100%</span> of your initial cloud hosting costs
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-md transition-transform group-hover:scale-105">
          <Crown className="h-4 w-4" aria-hidden />
          Join the Exclusive Insider's Club
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </span>
      </a>
    </div>
  </section>
);
