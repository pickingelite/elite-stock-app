import { Check, Minus } from 'lucide-react';
import { SiteContent } from '../types/site';

interface WhyIndependentSectionProps {
  section: SiteContent['whyIndependent'];
}

export function WhyIndependentSection({ section }: WhyIndependentSectionProps) {
  return (
    <section
      id="comparison"
      className="py-16 sm:py-24 border-b border-neutral-200 dark:border-neutral-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12">
          <p className="text-xs sm:text-sm font-semibold text-[#C84600] dark:text-[#FE8F45] mb-3">
            {section.kicker}
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance mb-4">
            {section.title}
          </h2>
          <p className="text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {section.subtitle}
          </p>
        </div>

        {/* Architectural Comparison Matrix */}
        <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden">
          <div className="hidden md:grid md:grid-cols-12 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-100/80 dark:bg-black/40 text-xs font-semibold text-neutral-600 dark:text-neutral-300">
            <div className="md:col-span-3 px-6 py-4">{section.columnHeaders.dimension}</div>
            <div className="md:col-span-4 px-6 py-4">{section.columnHeaders.internal}</div>
            <div className="md:col-span-5 px-6 py-4 text-[#C84600] dark:text-[#FE8F45]">
              {section.columnHeaders.independent}
            </div>
          </div>

          <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {section.rows.map((row) => (
              <div
                key={row.dimension}
                className="grid grid-cols-1 md:grid-cols-12 items-start"
              >
                <div className="md:col-span-3 px-6 pt-5 md:py-6 font-semibold text-neutral-950 dark:text-white text-sm sm:text-base">
                  {row.dimension}
                </div>

                <div className="md:col-span-4 px-6 py-3 md:py-6 flex items-start gap-3 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  <Minus
                    className="w-4 h-4 mt-1 text-neutral-400 dark:text-neutral-500 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="md:hidden block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1">
                      {section.columnHeaders.internal}
                    </span>
                    <span>{row.internal}</span>
                  </div>
                </div>

                <div className="md:col-span-5 px-6 pb-5 pt-2 md:py-6 flex items-start gap-3 text-sm font-medium text-neutral-950 dark:text-neutral-100 leading-relaxed bg-[#F75D08]/[0.06] dark:bg-[#F75D08]/[0.10] md:h-full">
                  <Check
                    className="w-4 h-4 mt-1 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="md:hidden block text-xs font-semibold text-[#C84600] dark:text-[#FE8F45] mb-1">
                      {section.columnHeaders.independent}
                    </span>
                    <span>{row.eliteStandard}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
