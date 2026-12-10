import { useEffect, useState } from 'react';
import { AlertTriangle, Check, GitMerge, MapPin, Plus, User, X } from 'lucide-react';
import { StocktakingStrings } from '../data/stocktakingStrings';
import { DuplicatePromptState } from '../types/stocktaking';

interface DuplicateAlertModalProps {
  prompt: DuplicatePromptState | null;
  strings: StocktakingStrings['duplicate'];
  canEditManualTotal: boolean;
  onIncrementBarcode: () => void;
  onSaveManualQty: (nextTotalQty: number) => void;
  onMergeByName: () => void;
  onSaveSeparate: () => void;
  onCancel: () => void;
}

export function DuplicateAlertModal({
  prompt,
  strings,
  canEditManualTotal,
  onIncrementBarcode,
  onSaveManualQty,
  onMergeByName,
  onSaveSeparate,
  onCancel,
}: DuplicateAlertModalProps) {
  const [editingManual, setEditingManual] = useState(false);
  const [manualQty, setManualQty] = useState('1');

  useEffect(() => {
    if (prompt && prompt.type === 'barcode') {
      setEditingManual(false);
      setManualQty(String(prompt.existingItem.quantity + prompt.pendingQty));
    }
  }, [prompt]);

  if (!prompt) return null;

  const displayShelf =
    prompt.type === 'barcode'
      ? prompt.existingItem.shelf || prompt.pendingShelf || ''
      : prompt.shelf || prompt.existingItem.shelf || '';

  return (
    <div className="fixed top-16 sm:top-20 inset-x-3 z-50 pointer-events-none flex justify-center">
      <section
        role="alert"
        aria-live="assertive"
        aria-label={prompt.type === 'barcode' ? strings.barcodeTitle : strings.nameTitle}
        className="pointer-events-auto w-full max-w-lg bg-amber-50 dark:bg-[#1C1406] border-2 border-amber-500 dark:border-amber-400 rounded-2xl overflow-hidden shadow-2xl"
      >
        {/* High-visibility duplicate alert signal bar */}
        <div className="bg-amber-500 dark:bg-amber-400 text-neutral-950 px-3.5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h3 className="text-sm sm:text-base font-extrabold truncate">
              {prompt.type === 'barcode' ? strings.barcodeTitle : strings.nameTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={strings.continueScanningBtn}
            className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg text-neutral-950 hover:bg-black/10 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3.5 sm:p-4 space-y-3">
          {prompt.type === 'barcode' ? (
            <>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-bold text-amber-950 dark:text-amber-100">
                  {prompt.existingItem.name && (
                    <span>{prompt.existingItem.name}</span>
                  )}
                  <span
                    dir="ltr"
                    className="font-mono tabular-nums text-amber-900 dark:text-amber-200"
                  >
                    {prompt.barcode}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-amber-900 dark:text-amber-200/90">
                  <span>
                    {strings.barcodeMessage(
                      prompt.existingItem.quantity,
                      prompt.existingItem.countedByName
                    )}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{prompt.existingItem.countedByName}</span>
                  </span>
                  {displayShelf && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-bold">
                        <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {strings.shelfLabel}: {displayShelf}
                        </span>
                      </span>
                    </>
                  )}
                  {prompt.existingItem.expiryDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr" className="font-mono tabular-nums">
                        {prompt.existingItem.expiryDate}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {editingManual && canEditManualTotal ? (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <label
                    htmlFor="dup-manual-qty"
                    className="text-xs font-bold text-amber-950 dark:text-amber-100"
                  >
                    {strings.manualQtyPromptLabel}
                  </label>
                  <input
                    id="dup-manual-qty"
                    type="number"
                    min={1}
                    inputMode="numeric"
                    dir="ltr"
                    autoFocus
                    value={manualQty}
                    onChange={(e) => setManualQty(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const parsed = Math.max(1, Number.parseInt(manualQty, 10) || 1);
                        onSaveManualQty(parsed);
                      }
                    }}
                    className="w-24 h-11 px-3 text-center text-base font-bold font-mono tabular-nums rounded-xl border border-amber-400 dark:border-amber-700 bg-white dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const parsed = Math.max(1, Number.parseInt(manualQty, 10) || 1);
                      onSaveManualQty(parsed);
                    }}
                    className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold rounded-xl bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950 hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] cursor-pointer"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>{strings.saveManualQtyBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onCancel}
                    className="min-h-[44px] px-3.5 text-xs sm:text-sm font-semibold rounded-xl border border-amber-300 dark:border-amber-800 bg-white/80 dark:bg-[#141414] text-amber-950 dark:text-amber-100 cursor-pointer"
                  >
                    {strings.continueScanningBtn}
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={onIncrementBarcode}
                    className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold rounded-xl bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] text-white dark:text-neutral-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {prompt.pendingQty === 1
                        ? strings.incrementPlusOne
                        : strings.incrementPlusQty(prompt.pendingQty)}
                    </span>
                  </button>

                  {canEditManualTotal && (
                    <button
                      type="button"
                      onClick={() => setEditingManual(true)}
                      className="min-h-[44px] px-3.5 inline-flex items-center justify-center text-xs sm:text-sm font-semibold rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-[#141414] text-neutral-900 dark:text-neutral-100 hover:border-[#F75D08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {strings.editManualBtn}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onCancel}
                    className="min-h-[44px] px-3.5 inline-flex items-center justify-center text-xs sm:text-sm font-semibold rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-100/70 dark:bg-amber-900/35 text-amber-950 dark:text-amber-100 hover:bg-amber-200/70 dark:hover:bg-amber-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {strings.continueScanningBtn}
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100 leading-relaxed">
                  {strings.nameMessage(
                    prompt.existingItem.barcode,
                    prompt.existingItem.quantity,
                    prompt.existingItem.countedByName
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-amber-900 dark:text-amber-200">
                  <span>
                    {strings.itemLabel}: <span className="font-semibold">{prompt.name}</span>
                  </span>
                  {displayShelf && (
                    <span className="inline-flex items-center gap-1 font-bold">
                      <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {strings.shelfLabel}: {displayShelf}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onMergeByName}
                  className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold rounded-xl bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] text-white dark:text-neutral-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <GitMerge className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{strings.mergeWithExistingBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={onSaveSeparate}
                  className="min-h-[44px] px-3.5 inline-flex items-center justify-center text-xs sm:text-sm font-semibold rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-[#141414] text-neutral-900 dark:text-neutral-100 hover:border-[#F75D08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {strings.saveSeparateBtn}
                </button>

                <button
                  type="button"
                  onClick={onCancel}
                  className="min-h-[44px] px-3.5 inline-flex items-center justify-center text-xs sm:text-sm font-semibold rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-100/70 dark:bg-amber-900/35 text-amber-950 dark:text-amber-100 hover:bg-amber-200/70 dark:hover:bg-amber-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {strings.continueScanningBtn}
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
