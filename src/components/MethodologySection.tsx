import { useState } from 'react';
import { Check } from 'lucide-react';
import { SiteContent } from '../types/site';
import { ResilientImage } from './ResilientImage';

interface MethodologySectionProps {
  methodology: SiteContent['methodology'];
}

export function MethodologySection({ methodology }: MethodologySectionProps) {
  const [activePhaseId, setActivePhaseId] = useState(methodology.phases[0]?.id ?? 'pre-count');

  const activePhase =
    methodology.phases.find((phase) => phase.id === activePhaseId) ?? methodology.phases[0];

  return (
    <section
      id="methodology"
      className="py-16 sm:py-24 border-b border-neutral-200 dark:border-neutral-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12">
          <p className="text-xs sm:text-sm font-semibold text-[#C84600] dark:text-[#FE8F45] mb-3">
            {methodology.kicker}
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance mb-4">
            {methodology.title}
          </h2>
          <p className="text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {methodology.subtitle}
          </p>
        </div>

        {/* Interactive Phase Switcher */}
        <div
          role="tablist"
          aria-label={methodology.title}
          className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8"
        >
          {methodology.phases.map((phase) => {
            const isSelected = phase.id === activePhase?.id;
            return (
              <button
                key={phase.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActivePhaseId(phase.id)}
                className={`text-start p-5 rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] ${
                  isSelected
                    ? 'bg-[#0A0A0A] dark:bg-[#F75D08] text-white dark:text-neutral-950 border-[#0A0A0A] dark:border-[#F75D08]'
                    : 'bg-white dark:bg-[#141414] text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-800 hover:border-[#F75D08] dark:hover:border-[#FE8F45]'
                }`}
              >
                <div
                  className={`text-xs font-mono font-semibold tabular-nums mb-1.5 ${
                    isSelected
                      ? 'text-[#FE8F45] dark:text-neutral-950'
                      : 'text-[#C84600] dark:text-[#FE8F45]'
                  }`}
                >
                  {phase.step}.
                </div>
                <div className="text-sm sm:text-base font-bold leading-snug">{phase.title}</div>
              </button>
            );
          })}
        </div>

        {/* Active Phase Detail + Balanced Image Column */}
        {activePhase && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden">
            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-8">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-neutral-500 dark:text-neutral-400 tabular-nums mb-3">
                  <span>{activePhase.step}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-sans font-semibold text-[#C84600] dark:text-[#FE8F45]">
                    {activePhase.outputMetric}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white mb-4">
                  {activePhase.title}
                </h3>

                <p className="text-base text-neutral-600 dark:text-neutral-300 leading-relaxed mb-8">
                  {activePhase.summary}
                </p>

                <div>
                  <h4 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-4">
                    {methodology.deliverablesHeading}
                  </h4>
                  <ul className="space-y-3">
                    {activePhase.checkpoints.map((checkpoint) => (
                      <li
                        key={checkpoint}
                        className="flex items-start gap-3 text-sm sm:text-base text-neutral-800 dark:text-neutral-200"
                      >
                        <Check
                          className="w-4 h-4 mt-1 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{checkpoint}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 min-h-[280px] bg-neutral-100 dark:bg-black">
              <ResilientImage
                src={methodology.image}
                alt={methodology.imageAlt}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
