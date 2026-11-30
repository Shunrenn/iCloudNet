import React from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';

interface LayerChainProps {
  layers: string[];
}

export const LayerChain: React.FC<LayerChainProps> = ({ layers }) => {
  return (
    <div className="my-6 p-5 sm:p-7 rounded-3xl bg-midnight/80 border border-deepIndigo shadow-inner">
      <div className="text-xs font-bold uppercase tracking-wider text-cyberBlue mb-4">
        Encapsulated Protocol Layer Order
      </div>

      <div className="flex flex-col md:flex-row items-center justify-between gap-3 w-full">
        {layers.map((layer, idx) => {
          const isVxlan = layer.toLowerCase().includes('vxlan');
          const isUdp = layer.toLowerCase().includes('udp');
          const isOuter = layer.toLowerCase().includes('outer');
          const isInner = layer.toLowerCase().includes('inner');

          let badgeColor = 'bg-surfaceRaised border-deepIndigo text-slate-200';
          if (isVxlan) {
            badgeColor = 'bg-purple-500/25 border-purple-500 text-purple-200 shadow-glow';
          } else if (isUdp) {
            badgeColor = 'bg-cyberBlue/20 border-cyberBlue text-cyberBlue font-bold';
          } else if (isOuter) {
            badgeColor = 'bg-blue-600/25 border-blue-500 text-blue-200';
          } else if (isInner) {
            badgeColor = 'bg-emerald-500/25 border-emerald-500 text-emerald-200';
          }

          return (
            <React.Fragment key={idx}>
              <div
                className={`w-full md:w-auto flex-1 p-3.5 sm:p-4 rounded-2xl border text-center transition-all ${badgeColor}`}
              >
                <span className="text-xs font-mono uppercase tracking-wider block opacity-75 mb-1 font-semibold">
                  Layer {idx + 1}
                </span>
                <span className="text-xs sm:text-sm font-bold block whitespace-nowrap">
                  {layer}
                </span>
              </div>

              {idx < layers.length - 1 && (
                <div className="text-techGray shrink-0 flex items-center justify-center my-1 md:my-0">
                  <ChevronDown className="w-5 h-5 md:hidden text-cyberBlue" />
                  <ChevronRight className="w-5 h-5 hidden md:block text-cyberBlue" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
