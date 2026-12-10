import { SiteContent } from '../types/site';

interface SectorsSectionProps {
  sectors: SiteContent['sectors'];
}

export function SectorsSection({ sectors }: SectorsSectionProps) {
  return (
    <section
      id="sectors"
      className="py-16 sm:py-24 border-b border-neutral-200 dark:border-neutral-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12">
          <p className="text-xs sm:text-sm font-semibold text-[#C84600] dark:text-[#FE8F45] mb-3">
            {sectors.kicker}
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance mb-4">
            {sectors.title}
          </h2>
          <p className="text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {sectors.subtitle}
          </p>
        </div>

        {/* Hairline Architectural Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] rounded-2xl overflow-hidden">
          {sectors.items.map((sector, idx) => (
            <div
              key={sector.code}
              className={`p-6 sm:p-8 flex flex-col justify-between gap-6 border-neutral-200 dark:border-neutral-800 ${
                idx < sectors.items.length - 1 ? 'border-b md:border-b' : ''
              } md:border-e md:[&:nth-child(2n)]:border-e-0 lg:[&:nth-child(2n)]:border-e lg:[&:nth-child(3n)]:border-e-0 lg:[&:nth-last-child(-n+3)]:border-b-0`}
            >
              <div>
                <div className="text-xs font-mono font-semibold text-[#C84600] dark:text-[#FE8F45] tabular-nums mb-3">
                  {sector.code}.
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-neutral-950 dark:text-white mb-2.5">
                  {sector.title}
                </h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {sector.description}
                </p>
              </div>

              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {sector.metric}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
