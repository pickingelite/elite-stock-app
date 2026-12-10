import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SiteContent } from '../types/site';

interface FaqSectionProps {
  faq: SiteContent['faq'];
}

export function FaqSection({ faq }: FaqSectionProps) {
  const [openId, setOpenId] = useState<string>(faq.items[0]?.id ?? 'faq-1');

  return (
    <section
      id="faq"
      className="py-16 sm:py-24 border-b border-neutral-200 dark:border-neutral-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          <div className="lg:col-span-4">
            <p className="text-xs sm:text-sm font-semibold text-[#C84600] dark:text-[#FE8F45] mb-3">
              {faq.kicker}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance mb-4">
              {faq.title}
            </h2>
            <p className="text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {faq.subtitle}
            </p>
          </div>

          <div className="lg:col-span-8 bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl divide-y divide-neutral-200 dark:divide-neutral-800">
            {faq.items.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                    className="w-full px-6 py-5 flex items-center justify-between gap-4 text-start hover:bg-neutral-50 dark:hover:bg-neutral-900/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F75D08]"
                  >
                    <span className="text-base font-semibold text-neutral-950 dark:text-white">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-neutral-500 dark:text-neutral-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#C84600] dark:text-[#FE8F45]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-6 pt-1 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
