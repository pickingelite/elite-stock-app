import { ArrowLeft, ArrowRight, Smartphone } from 'lucide-react';
import { Locale, SiteContent } from '../types/site';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  hero: SiteContent['hero'];
  locale: Locale;
  onOpenEliteApp: () => void;
}

export function HeroSection({ hero, locale, onOpenEliteApp }: HeroSectionProps) {
  const ArrowIcon = locale === 'ar' ? ArrowLeft : ArrowRight;
  const eliteAppButtonLabel =
    locale === 'ar'
      ? 'برنامج إيليت للصيدليات والسوبر ماركت'
      : 'Elite App for Pharmacies & Supermarkets';

  return (
    <section
      id="top"
      className="pt-10 pb-16 sm:pt-14 sm:pb-20 border-b border-neutral-200 dark:border-neutral-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Asymmetric Split Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-2">
            {/* Unboxed Metadata Kicker */}
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-[#C84600] dark:text-[#FE8F45] mb-5">
              {hero.kickerParts.map((part, idx) => (
                <span key={part} className="inline-flex items-center gap-2">
                  <span>{part}</span>
                  {idx < hero.kickerParts.length - 1 && (
                    <span aria-hidden="true" className="text-neutral-400 dark:text-neutral-600">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </div>

            <h1
              className="font-bold tracking-tight text-neutral-950 dark:text-white leading-[1.15] text-balance mb-6"
              style={{ fontSize: 'clamp(2.15rem, 3.8vw, 3.5rem)' }}
            >
              {hero.headline}
            </h1>

            <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-xl mb-8">
              {hero.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <a
                href="#request-audit"
                className="h-12 px-6 inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold text-white dark:text-neutral-950 bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
              >
                <span>{hero.primaryCta}</span>
                <ArrowIcon className="w-4 h-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={onOpenEliteApp}
                className="h-12 px-5 inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold text-neutral-900 dark:text-neutral-100 bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 hover:border-[#F75D08] dark:hover:border-[#FE8F45] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
              >
                <Smartphone
                  className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                  aria-hidden="true"
                />
                <span>{eliteAppButtonLabel}</span>
              </button>
            </div>
          </div>

          {/* Full-height Balanced Photography Column */}
          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-200 dark:bg-[#141414]">
              <ResilientImage
                src={hero.image}
                alt={hero.imageAlt}
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none"
              />
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Quantitative Proof Strip */}
        <div className="mt-10 lg:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] rounded-2xl divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-neutral-200 dark:divide-neutral-800">
          {hero.metrics.map((metric) => (
            <div key={metric.label} className="p-6 flex flex-col justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[#C84600] dark:text-[#FE8F45] font-mono tabular-nums">
                {metric.value}
              </div>
              <div>
                <div className="text-sm font-semibold text-neutral-950 dark:text-neutral-100">
                  {metric.label}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  {metric.context}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
