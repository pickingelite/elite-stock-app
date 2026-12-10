import { SiteContent } from '../types/site';
import { ResilientImage } from './ResilientImage';

interface PartnersSectionProps {
  partners: SiteContent['partners'];
}

export function PartnersSection({ partners }: PartnersSectionProps) {
  return (
    <section
      id="partners"
      className="py-16 sm:py-24 border-b border-neutral-200 dark:border-neutral-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12">
          <p className="text-xs sm:text-sm font-semibold text-[#C84600] dark:text-[#FE8F45] mb-3">
            {partners.kicker}
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance mb-4">
            {partners.title}
          </h2>
          <p className="text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {partners.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {partners.items.map((partner) => (
            <article
              key={partner.id}
              className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden flex flex-col"
            >
              <div
                className="h-44 sm:h-48 w-full flex items-center justify-center p-5 border-b border-neutral-200 dark:border-neutral-800"
                style={{ backgroundColor: partner.logoBg }}
              >
                <ResilientImage
                  src={partner.logo}
                  alt={partner.name}
                  className="max-h-full max-w-full w-auto h-auto object-contain"
                />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <h3 className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white">
                  {partner.name}
                </h3>

                <div className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  <span>{partner.sector}</span>
                  <span aria-hidden="true" className="mx-1.5">
                    ·
                  </span>
                  <span>{partner.scope}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
