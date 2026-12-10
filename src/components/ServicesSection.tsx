import { Check } from 'lucide-react';
import { SiteContent } from '../types/site';
import { ResilientImage } from './ResilientImage';

interface ServicesSectionProps {
  services: SiteContent['services'];
}

export function ServicesSection({ services }: ServicesSectionProps) {
  const [first, second, third, fourth, fifth] = services.items;

  return (
    <section
      id="services"
      className="py-16 sm:py-24 border-b border-neutral-200 dark:border-neutral-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12">
          <p className="text-xs sm:text-sm font-semibold text-[#C84600] dark:text-[#FE8F45] mb-3">
            {services.kicker}
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance mb-4">
            {services.title}
          </h2>
          <p className="text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {services.subtitle}
          </p>
        </div>

        {/* Asymmetric 3-Column Bento Grid with Complete Row Coverage */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card 01: Featured 2-Col Split Card */}
          {first && (
            <article className="lg:col-span-2 bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div>
                  <div className="text-xs font-mono font-semibold text-[#C84600] dark:text-[#FE8F45] tabular-nums mb-2">
                    {first.index}.
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white mb-2">
                    {first.title}
                  </h3>
                  <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400 mb-4">
                    {first.subtitle}
                  </p>
                  <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {first.description}
                  </p>
                </div>

                <ul className="space-y-2.5 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  {first.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-neutral-700 dark:text-neutral-200"
                    >
                      <Check
                        className="w-4 h-4 mt-0.5 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {first.image && (
                <div className="md:col-span-5 min-h-[240px] bg-neutral-100 dark:bg-black">
                  <ResilientImage
                    src={first.image}
                    alt={first.imageAlt || first.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </article>
          )}

          {/* Card 02: 1-Col Standard Card */}
          {second && (
            <article className="lg:col-span-1 bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="text-xs font-mono font-semibold text-[#C84600] dark:text-[#FE8F45] tabular-nums mb-2">
                  {second.index}.
                </div>
                <h3 className="text-xl font-bold text-neutral-950 dark:text-white mb-2">
                  {second.title}
                </h3>
                <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400 mb-4">
                  {second.subtitle}
                </p>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {second.description}
                </p>
              </div>

              <ul className="space-y-2.5 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                {second.deliverables.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-neutral-700 dark:text-neutral-200"
                  >
                    <Check
                      className="w-4 h-4 mt-0.5 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          )}

          {/* Card 03: 1-Col Standard Card */}
          {third && (
            <article className="lg:col-span-1 bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="text-xs font-mono font-semibold text-[#C84600] dark:text-[#FE8F45] tabular-nums mb-2">
                  {third.index}.
                </div>
                <h3 className="text-xl font-bold text-neutral-950 dark:text-white mb-2">
                  {third.title}
                </h3>
                <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400 mb-4">
                  {third.subtitle}
                </p>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {third.description}
                </p>
              </div>

              <ul className="space-y-2.5 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                {third.deliverables.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-neutral-700 dark:text-neutral-200"
                  >
                    <Check
                      className="w-4 h-4 mt-0.5 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          )}

          {/* Card 04: Featured 2-Col Split Card */}
          {fourth && (
            <article className="lg:col-span-2 bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
              {fourth.image && (
                <div className="md:col-span-5 min-h-[240px] bg-neutral-100 dark:bg-black order-last md:order-first">
                  <ResilientImage
                    src={fourth.image}
                    alt={fourth.imageAlt || fourth.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div>
                  <div className="text-xs font-mono font-semibold text-[#C84600] dark:text-[#FE8F45] tabular-nums mb-2">
                    {fourth.index}.
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white mb-2">
                    {fourth.title}
                  </h3>
                  <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400 mb-4">
                    {fourth.subtitle}
                  </p>
                  <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {fourth.description}
                  </p>
                </div>

                <ul className="space-y-2.5 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  {fourth.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-neutral-700 dark:text-neutral-200"
                    >
                      <Check
                        className="w-4 h-4 mt-0.5 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          )}

          {/* Card 05: Full-Width Architectural Band */}
          {fifth && (
            <article className="lg:col-span-3 bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7">
                <div className="text-xs font-mono font-semibold text-[#C84600] dark:text-[#FE8F45] tabular-nums mb-2">
                  {fifth.index}.
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white mb-2">
                  {fifth.title}
                </h3>
                <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400 mb-3">
                  {fifth.subtitle}
                </p>
                <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {fifth.description}
                </p>
              </div>

              <ul className="lg:col-span-5 space-y-2.5 lg:border-s lg:border-neutral-200 dark:lg:border-neutral-800 lg:ps-8">
                {fifth.deliverables.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-neutral-700 dark:text-neutral-200"
                  >
                    <Check
                      className="w-4 h-4 mt-0.5 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
