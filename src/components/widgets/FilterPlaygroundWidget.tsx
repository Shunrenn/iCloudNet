import React, { useState, useEffect, useMemo } from 'react';
import {
  Bookmark,
  X,
  ArrowRight,
  Check,
  CheckCircle2,
  Filter,
  Info,
  AlertCircle,
} from 'lucide-react';
import { FilterPlaygroundData, FilterPlaygroundPreset } from '../../types';

const REQUIRED_DISTINCT_FILTERS = 3;

export interface FilterPlaygroundWidgetProps {
  data: FilterPlaygroundData;
  onProgress?: (done: number, total: number) => void;
}

export function normalizeFilterText(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function findMatchingFilter(
  input: string,
  filters: FilterPlaygroundPreset[]
): FilterPlaygroundPreset | null {
  const normalized = normalizeFilterText(input);
  if (!normalized) return null;
  return filters.find((preset) => preset.filter === normalized) ?? null;
}

function getProtocolBadgeClass(protocol: string): string {
  switch (protocol.toUpperCase()) {
    case 'DNS':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/40';
    case 'TCP':
      return 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40';
    case 'HTTP':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
    case 'ICMP':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
    default:
      return 'bg-surfaceRaised text-slate-200 border-deepIndigo';
  }
}

export const FilterPlaygroundWidget: React.FC<FilterPlaygroundWidgetProps> = ({
  data,
  onProgress,
}) => {
  const packets = useMemo(
    () => (Array.isArray(data?.packets) ? data.packets : []),
    [data]
  );
  const filters = useMemo(
    () => (Array.isArray(data?.filters) ? data.filters : []),
    [data]
  );

  const [inputValue, setInputValue] = useState<string>('');
  const [appliedFilter, setAppliedFilter] = useState<FilterPlaygroundPreset | null>(null);
  const [triedFilters, setTriedFilters] = useState<string[]>([]);

  const triedCount = Math.min(triedFilters.length, REQUIRED_DISTINCT_FILTERS);
  const isComplete = triedCount >= REQUIRED_DISTINCT_FILTERS;

  useEffect(() => {
    onProgress?.(triedCount, REQUIRED_DISTINCT_FILTERS);
  }, [triedCount, onProgress]);

  const normalizedInput = normalizeFilterText(inputValue);
  const isEmpty = normalizedInput.length === 0;
  const matchedPreset = useMemo(
    () => findMatchingFilter(inputValue, filters),
    [inputValue, filters]
  );
  const isValid = !isEmpty && matchedPreset !== null;
  const isInvalid = !isEmpty && matchedPreset === null;

  const displayedPackets = useMemo(() => {
    if (!appliedFilter) return packets;
    const expectedSet = new Set(appliedFilter.expectedIds);
    return packets.filter((pkt) => expectedSet.has(pkt.id));
  }, [packets, appliedFilter]);

  if (!data || packets.length === 0 || filters.length === 0) {
    return null;
  }

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedPreset) return;

    setAppliedFilter(matchedPreset);
    setTriedFilters((prev) =>
      prev.includes(matchedPreset.filter) ? prev : [...prev, matchedPreset.filter]
    );
  };

  const handleClear = () => {
    setInputValue('');
    setAppliedFilter(null);
  };

  const handlePickChip = (preset: FilterPlaygroundPreset) => {
    setInputValue(preset.filter);
  };

  const filterBarContainerClass = isValid
    ? 'bg-emerald-950/60 border-emerald-500/80 ring-1 ring-emerald-500/30'
    : isInvalid
    ? 'bg-rose-950/60 border-rose-500/80 ring-1 ring-rose-500/30'
    : 'bg-midnight/90 border-deepIndigo';

  return (
    <div className="my-8 rounded-3xl bg-surface border border-deepIndigo overflow-hidden shadow-card w-full min-w-0">
      {/* Widget Header */}
      <div className="border-b border-deepIndigo/80 bg-surfaceRaised/50 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyberBlue animate-pulse shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider text-cyberBlue">
            Display Filter Playground
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
            isComplete
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
              : 'bg-midnight/80 text-techGray border-deepIndigo'
          }`}
        >
          {isComplete ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
          ) : (
            <Filter className="w-3.5 h-3.5 text-cyberBlue" aria-hidden="true" />
          )}
          <span>
            Filters tried: {triedCount}/{REQUIRED_DISTINCT_FILTERS}
          </span>
        </span>
      </div>

      <div className="p-5 sm:p-6 space-y-5 min-w-0">
        {/* Simulated Practice Capture Notice */}
        {data.note && (
          <div className="p-3.5 sm:p-4 rounded-2xl bg-midnight/70 border border-deepIndigo/80 flex items-start gap-3 text-xs sm:text-sm text-techGray leading-relaxed">
            <Info className="w-4 h-4 text-cyberBlue shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <span className="font-bold text-slate-200 mr-1.5">
                Simulated practice capture:
              </span>
              <span>{data.note}</span>
            </div>
          </div>
        )}

        {/* Wireshark-Style Display Filter Bar */}
        <div className="space-y-2">
          <form
            onSubmit={handleApply}
            className={`flex items-center gap-2 px-3 py-2 rounded-2xl border transition-colors ${filterBarContainerClass}`}
            role="search"
            aria-label="Wireshark display filter bar"
          >
            {/* Bookmark Icon */}
            <span
              className="p-1.5 rounded-lg text-techGray shrink-0 flex items-center justify-center"
              title="Display filter bookmarks"
              aria-hidden="true"
            >
              <Bookmark className="w-4 h-4 text-cyberBlue" />
            </span>

            {/* Filter Input */}
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Apply a display filter... (e.g., dns, tcp.port == 80)"
              aria-label="Display filter"
              aria-invalid={isInvalid}
              aria-describedby={isInvalid ? 'filter-playground-hint' : undefined}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              className="flex-1 min-w-0 bg-transparent text-white placeholder:text-techGray/70 font-mono text-xs sm:text-sm py-1.5 px-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
            />

            {/* Clear (X) Button */}
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear filter"
              title="Clear filter and show all packets"
              className="p-2 rounded-xl text-techGray hover:text-white hover:bg-surfaceRaised/80 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Apply Arrow Button */}
            <button
              type="submit"
              disabled={!isValid}
              aria-label="Apply filter"
              title={isValid ? 'Apply display filter' : 'Enter a valid filter from this lesson to apply'}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
                isValid
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-midnight shadow-glow active:scale-95 cursor-pointer'
                  : 'bg-surfaceRaised/60 text-techGray/60 border border-deepIndigo/60 cursor-not-allowed'
              }`}
            >
              <span className="hidden sm:inline">Apply</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Invalid Filter Hint */}
          {isInvalid && (
            <p
              id="filter-playground-hint"
              role="status"
              aria-live="polite"
              className="flex items-center gap-1.5 text-xs text-rose-300 font-medium px-1"
            >
              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
              <span>Practice supports the filters listed in this lesson</span>
            </p>
          )}
        </div>

        {/* Quick-Pick Chips (click fills input without applying) */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-techGray block">
            Quick-pick filters (click to fill, then press Apply or Enter)
          </span>
          <div className="flex flex-wrap gap-2">
            {filters.map((preset) => {
              const isSelected = normalizedInput === preset.filter;
              const isApplied = appliedFilter?.filter === preset.filter;
              const isTried = triedFilters.includes(preset.filter);

              return (
                <button
                  key={preset.filter}
                  type="button"
                  onClick={() => handlePickChip(preset)}
                  title={preset.filter}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue active:scale-95 ${
                    isApplied
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/60 shadow-glow'
                      : isSelected
                      ? 'bg-cyberBlue/20 text-white border-cyberBlue/70'
                      : isTried
                      ? 'bg-midnight/80 text-emerald-300 border-emerald-500/35 hover:border-cyberBlue/60'
                      : 'bg-midnight/80 text-slate-200 border-deepIndigo hover:border-cyberBlue/60 hover:bg-surfaceRaised/60'
                  }`}
                >
                  {isTried && (
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  )}
                  <span>{preset.goal}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Packet Count Live Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="font-semibold text-slate-200"
          >
            Displaying {displayedPackets.length} of {packets.length} packets
          </div>

          {appliedFilter && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-xs max-w-full overflow-hidden">
              <span className="text-emerald-400/80 font-sans font-semibold shrink-0">Active:</span>
              <span className="truncate">{appliedFilter.filter}</span>
            </div>
          )}
        </div>

        {/* Wireshark-Style Packet List Table (scrolls inside its own container on mobile) */}
        <div
          className="w-full max-w-full overflow-x-auto rounded-2xl border border-deepIndigo bg-[#07061a] shadow-inner focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
          tabIndex={0}
          role="region"
          aria-label="Simulated packet capture list"
        >
          <table className="w-full text-left border-collapse text-xs sm:text-sm font-mono min-w-[38rem]">
            <thead>
              <tr className="bg-surfaceRaised border-b border-deepIndigo text-cyberBlue font-sans">
                <th scope="col" className="px-3.5 py-3 font-bold whitespace-nowrap w-14">
                  No.
                </th>
                <th scope="col" className="px-3.5 py-3 font-bold whitespace-nowrap">
                  Source
                </th>
                <th scope="col" className="px-3.5 py-3 font-bold whitespace-nowrap">
                  Destination
                </th>
                <th scope="col" className="px-3.5 py-3 font-bold whitespace-nowrap w-24">
                  Protocol
                </th>
                <th scope="col" className="px-3.5 py-3 font-bold">
                  Info
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-deepIndigo/50">
              {displayedPackets.map((pkt) => (
                <tr
                  key={pkt.id}
                  className={`transition-colors ${
                    appliedFilter
                      ? 'bg-emerald-500/[0.07] hover:bg-emerald-500/[0.14]'
                      : 'hover:bg-surfaceRaised/50'
                  }`}
                >
                  <td className="px-3.5 py-2.5 text-techGray font-semibold whitespace-nowrap align-top">
                    {pkt.id}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-200 whitespace-nowrap align-top">
                    {pkt.src}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-200 whitespace-nowrap align-top">
                    {pkt.dst}
                  </td>
                  <td className="px-3.5 py-2.5 whitespace-nowrap align-top">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-bold ${getProtocolBadgeClass(
                        pkt.protocol
                      )}`}
                    >
                      {pkt.protocol}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-100 align-top break-words">
                    {pkt.info}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
