import React from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';

interface LayerChainProps {
  layers: string[];
}

const LAYER_STYLES = [
  'bg-surfaceRaised border-deepIndigo text-slate-100',
  'bg-blue-600/20 border-blue-500/70 text-blue-100',
  'bg-cyberBlue/20 border-cyberBlue/80 text-sky-100',
  'bg-purple-500/20 border-purple-400/70 text-purple-100',
  'bg-emerald-500/20 border-emerald-400/70 text-emerald-100',
];

export const LayerChain: React.FC<LayerChainProps> = ({ layers }) => {
  return (
    <div className="my-6 p-5 sm:p-7 rounded-3xl bg-midnight/80 border border-deepIndigo shadow-inner">
      <div className="text-xs font-bold uppercase tracking-wider text-cyberBlue mb-4">
        Packet Layer Order
      </div>

      <div className="flex flex-col xl:flex-row items-stretch justify-between gap-2.5 w-full">
        {layers.map((layer, idx) => {
          const badgeColor = LAYER_STYLES[idx % LAYER_STYLES.length];

          return (
            <React.Fragment key={`${layer}-${idx}`}>
              <div
                className={`w-full xl:w-auto flex-1 min-w-0 p-3.5 sm:p-4 rounded-2xl border text-center flex flex-col justify-center transition-all ${badgeColor}`}
              >
                <span className="text-xs font-mono uppercase tracking-wider block opacity-75 mb-1 font-semibold">
                  Layer {idx + 1}
                </span>
                <span className="text-xs sm:text-sm font-bold block leading-snug break-words">
                  {layer}
                </span>
              </div>

              {idx < layers.length - 1 && (
                <div className="text-techGray shrink-0 flex items-center justify-center my-0.5 xl:my-0">
                  <ChevronDown className="w-5 h-5 xl:hidden text-cyberBlue" aria-hidden="true" />
                  <ChevronRight className="w-5 h-5 hidden xl:block text-cyberBlue" aria-hidden="true" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
