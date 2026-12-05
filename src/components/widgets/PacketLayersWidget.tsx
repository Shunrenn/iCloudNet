import React, { useState, useEffect } from 'react';
import { Check, CheckCircle2, ChevronDown, Info, Layers } from 'lucide-react';
import { PacketLayersData } from '../../types';

export interface PacketLayersWidgetProps {
  data: PacketLayersData;
  onProgress?: (done: number, total: number) => void;
}

export const PacketLayersWidget: React.FC<PacketLayersWidgetProps> = ({ data, onProgress }) => {
  const layers = Array.isArray(data?.layers) ? data.layers : [];
  const totalLayers = layers.length;

  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [visitedIds, setVisitedIds] = useState<string[]>([]);

  const doneCount = visitedIds.length;
  const allOpened = totalLayers > 0 && doneCount >= totalLayers;

  useEffect(() => {
    onProgress?.(doneCount, totalLayers);
  }, [doneCount, totalLayers, onProgress]);

  if (!data || totalLayers === 0) {
    return null;
  }

  const protocolChips = (data.protocolChain || '')
    .split(':')
    .map((part) => part.trim())
    .filter(Boolean);

  const handleToggleLayer = (layerId: string) => {
    setOpenIds((prev) => {
      const nextOpen = !prev[layerId];
      return { ...prev, [layerId]: nextOpen };
    });

    setVisitedIds((prev) => (prev.includes(layerId) ? prev : [...prev, layerId]));
  };

  return (
    <div className="my-8 rounded-3xl bg-surface border border-deepIndigo overflow-hidden shadow-card">
      {/* Widget Header */}
      <div className="border-b border-deepIndigo/80 bg-surfaceRaised/50 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyberBlue animate-pulse shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider text-cyberBlue">
            Sample Packet Layer Inspector
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
            allOpened
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
              : 'bg-midnight/80 text-techGray border-deepIndigo'
          }`}
        >
          {allOpened ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Layers className="w-3.5 h-3.5 text-cyberBlue" />
          )}
          <span>
            {doneCount}/{totalLayers} layers opened
          </span>
        </span>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {/* Protocol Chain Chip Row */}
        {protocolChips.length > 0 && (
          <div className="p-4 rounded-2xl bg-midnight/80 border border-deepIndigo/80 space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-techGray block">
              Protocol Chain
            </span>
            <div className="flex flex-wrap items-center gap-1.5" role="list" aria-label="Protocol chain">
              {protocolChips.map((chip, idx) => (
                <React.Fragment key={`${chip}-${idx}`}>
                  <span
                    role="listitem"
                    className="px-2.5 py-1 rounded-lg bg-surfaceRaised border border-cyberBlue/30 text-cyberBlue font-mono text-xs sm:text-sm font-bold"
                  >
                    {chip}
                  </span>
                  {idx < protocolChips.length - 1 && (
                    <span className="text-techGray/70 font-mono text-xs font-bold select-none" aria-hidden="true">
                      :
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        {/* Stack of Layer Accordion Cards */}
        <div className="space-y-3">
          {layers.map((layer, idx) => {
            const isOpen = !!openIds[layer.id];
            const isVisited = visitedIds.includes(layer.id);
            const buttonId = `packet-layer-btn-${layer.id}`;
            const panelId = `packet-layer-panel-${layer.id}`;

            return (
              <div
                key={layer.id}
                className={`rounded-2xl border transition-colors overflow-hidden ${
                  isOpen
                    ? 'bg-midnight/90 border-cyberBlue/60 shadow-glow'
                    : isVisited
                    ? 'bg-midnight/70 border-emerald-500/40'
                    : 'bg-midnight/60 border-deepIndigo hover:border-cyberBlue/40'
                }`}
              >
                <button
                  type="button"
                  id={buttonId}
                  onClick={() => handleToggleLayer(layer.id)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-left transition-colors hover:bg-surfaceRaised/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyberBlue"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-black shrink-0 ${
                        isVisited
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                          : 'bg-surfaceRaised text-cyberBlue border-deepIndigo'
                      }`}
                    >
                      {isVisited ? <Check className="w-4 h-4" aria-hidden="true" /> : idx + 1}
                    </span>
                    <span className="text-sm sm:text-base font-bold text-white leading-snug break-words">
                      {layer.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {isVisited && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span className="sr-only">Opened</span>
                      </span>
                    )}
                    <ChevronDown
                      className={`w-4 h-4 text-techGray transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-cyberBlue' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="px-4 sm:px-5 pb-4 pt-3 border-t border-deepIndigo/60 bg-midnight/40"
                  >
                    <ul className="space-y-2">
                      {layer.details.map((detail, dIdx) => (
                        <li
                          key={dIdx}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-cyberBlue mt-2 shrink-0" />
                          <span className="min-w-0 break-words [overflow-wrap:anywhere]">{detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Overall Summary Callout once all layers have been opened */}
        {allOpened && data.overall && (
          <div
            role="status"
            aria-live="polite"
            className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 border-l-4 border-l-emerald-400 flex items-start gap-3.5 shadow-glow"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0 text-emerald-400 mt-0.5">
              <Info className="w-4 h-4" />
            </div>
            <div className="space-y-1 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
                Overall Packet Summary
              </span>
              <p className="text-sm sm:text-base text-slate-100 leading-relaxed font-medium">
                {data.overall}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
