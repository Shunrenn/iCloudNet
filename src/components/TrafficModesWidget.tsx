import React, { useState } from 'react';
import { TrafficModeData } from '../types';
import { CheckCircle2, AlertTriangle, Target, ShieldAlert, Globe } from 'lucide-react';

interface TrafficModesWidgetProps {
  modes: TrafficModeData[];
}

export const TrafficModesWidget: React.FC<TrafficModesWidgetProps> = ({ modes }) => {
  const [activeTab, setActiveTab] = useState<string>(modes[0]?.id || 'bridged');

  const currentMode = modes.find(m => m.id === activeTab) || modes[0];
  if (!currentMode) return null;

  const { topology, advantages, limitations, bestFor, summary } = currentMode;
  const isBlocked = !topology.internetReachable;

  return (
    <div className="my-8 rounded-3xl bg-surface border border-deepIndigo overflow-hidden shadow-card">
      {/* Widget Header with Tabs */}
      <div className="border-b border-deepIndigo/80 bg-surfaceRaised/50 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyberBlue animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-cyberBlue">
            Interactive Topology Simulation
          </span>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex items-center bg-midnight/90 p-1 rounded-xl border border-deepIndigo">
          {modes.map(mode => {
            const isActive = mode.id === currentMode.id;
            return (
              <button
                key={mode.id}
                onClick={() => setActiveTab(mode.id)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
                  isActive
                    ? 'bg-royalBlue text-white shadow-glow border border-cyberBlue/40'
                    : 'text-techGray hover:text-white hover:bg-surfaceRaised/50'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Layout on Desktop */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-0 divide-y xl:divide-y-0 xl:divide-x divide-deepIndigo">
        {/* Left Column: Large Topology Diagram (>= 720px on desktop) */}
        <div className="xl:col-span-7 p-4 sm:p-6 bg-midnight/40 flex flex-col justify-between">
          <div className="w-full relative overflow-hidden rounded-2xl border border-deepIndigo bg-[#08071e] p-2 sm:p-4 shadow-inner min-w-0">
            <svg
              viewBox="0 0 780 420"
              className="w-full h-auto select-none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="internetGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1EA7F0" />
                  <stop offset="100%" stopColor="#2B5FD0" />
                </linearGradient>
                <linearGradient id="hostGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1B1845" />
                  <stop offset="100%" stopColor="#100d2b" />
                </linearGradient>
                <filter id="packetGlow" x="-60%" y="-60%" width="220%" height="220%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Internet Cloud Node */}
              <g transform="translate(630, 50)">
                <rect x="0" y="0" width="135" height="75" rx="16" fill="url(#internetGrad)" opacity="0.9" stroke="#1EA7F0" strokeWidth="1.5" />
                <text x="67" y="34" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">Internet / WAN</text>
                <text x="67" y="54" textAnchor="middle" fill="#E0F2FE" fontSize="12" fontWeight="500">Public Network</text>
              </g>

              {/* Physical Router / Gateway */}
              <g transform="translate(425, 50)">
                <rect x="0" y="0" width="150" height="75" rx="14" fill="#14122F" stroke="#3b82f6" strokeWidth="1.5" />
                <text x="75" y="30" textAnchor="middle" fill="#93c5fd" fontSize="13" fontWeight="700">Physical Router</text>
                <text x="75" y="48" textAnchor="middle" fill="#cbd5e1" fontSize="12">Gateway DHCP</text>
                <text x="75" y="64" textAnchor="middle" fill="#60a5fa" fontSize="12" fontFamily="monospace">192.168.254.1</text>
              </g>

              {/* Physical PC on LAN */}
              <g transform="translate(425, 175)">
                <rect x="0" y="0" width="150" height="70" rx="12" fill="#14122F" stroke="#64748b" strokeWidth="1.4" />
                <text x="75" y="28" textAnchor="middle" fill="#cbd5e1" fontSize="13" fontWeight="600">Physical LAN PC</text>
                <text x="75" y="50" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="monospace">
                  {topology.physicalPC}
                </text>
              </g>

              {/* Connection: Router <-> Internet */}
              <line
                x1="575"
                y1="87"
                x2="630"
                y2="87"
                stroke={isBlocked ? '#334155' : '#1EA7F0'}
                strokeWidth="3"
                strokeDasharray={isBlocked ? '6 6' : 'none'}
              />

              {/* Connection: Router <-> Physical PC */}
              <line
                x1="500"
                y1="125"
                x2="500"
                y2="175"
                stroke="#475569"
                strokeWidth="2.5"
              />

              {/* Physical Host Boundary Box */}
              <g transform="translate(20, 25)">
                <rect
                  x="0"
                  y="0"
                  width="375"
                  height="365"
                  rx="20"
                  fill="url(#hostGrad)"
                  stroke={isBlocked ? '#e11d48' : '#2D2A6E'}
                  strokeWidth="2"
                  strokeDasharray={isBlocked ? '8 4' : 'none'}
                />

                {/* Host Title */}
                <text x="18" y="26" fill="#93c5fd" fontSize="12" fontWeight="700" letterSpacing="0.5">
                  PHYSICAL HYPERVISOR HOST
                </text>
                <text x="357" y="26" textAnchor="end" fill="#38bdf8" fontSize="12" fontFamily="monospace">
                  IP: {topology.host}
                </text>

                {/* Physical NIC */}
                <rect x="255" y="50" width="105" height="48" rx="10" fill="#0b0a1d" stroke="#38bdf8" strokeWidth="1.4" />
                <text x="307" y="70" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="600">Physical NIC</text>
                <text x="307" y="87" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="monospace">eth0 Uplink</text>

                {/* Virtual Switch (vSwitch) */}
                <rect x="30" y="120" width="315" height="56" rx="12" fill="#14122F" stroke="#1EA7F0" strokeWidth="1.5" />
                <text x="187" y="143" textAnchor="middle" fill="#38bdf8" fontSize="13" fontWeight="700">
                  Virtual Switch (vSwitch)
                </text>
                <text x="187" y="162" textAnchor="middle" fill="#94a3b8" fontSize="12">
                  Layer 2 Software Forwarding ({currentMode.label})
                </text>

                {/* If NAT mode: Show Hypervisor NAT Service Box */}
                {topology.viaNat && (
                  <g transform="translate(130, 50)">
                    <rect x="0" y="0" width="110" height="48" rx="10" fill="#1B1845" stroke="#818cf8" strokeWidth="1.4" />
                    <text x="55" y="23" textAnchor="middle" fill="#c7d2fe" fontSize="12" fontWeight="700">NAT Service</text>
                    <text x="55" y="39" textAnchor="middle" fill="#a5b4fc" fontSize="12">Translation</text>
                  </g>
                )}

                {/* VM 1 */}
                <g transform="translate(25, 215)">
                  <rect x="0" y="0" width="150" height="110" rx="14" fill="#0b0a1d" stroke="#38bdf8" strokeWidth="1.4" />
                  <text x="75" y="25" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">
                    {topology.vms[0]?.name || 'VM1'}
                  </text>
                  {/* vNIC inside VM1 */}
                  <rect x="15" y="36" width="120" height="32" rx="8" fill="#14122F" stroke="#0284c7" strokeWidth="1.2" />
                  <text x="75" y="52" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="600">vNIC Adapter</text>
                  <text x="75" y="64" textAnchor="middle" fill="#94a3b8" fontSize="12">virtio driver</text>
                  {/* VM1 IP Badge */}
                  <rect x="10" y="76" width="130" height="24" rx="6" fill="#0369a1" />
                  <text x="75" y="92" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace">
                    {topology.vms[0]?.ip}
                  </text>
                </g>

                {/* VM 2 */}
                <g transform="translate(200, 215)">
                  <rect x="0" y="0" width="150" height="110" rx="14" fill="#0b0a1d" stroke="#38bdf8" strokeWidth="1.4" />
                  <text x="75" y="25" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">
                    {topology.vms[1]?.name || 'VM2'}
                  </text>
                  {/* vNIC inside VM2 */}
                  <rect x="15" y="36" width="120" height="32" rx="8" fill="#14122F" stroke="#0284c7" strokeWidth="1.2" />
                  <text x="75" y="52" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="600">vNIC Adapter</text>
                  <text x="75" y="64" textAnchor="middle" fill="#94a3b8" fontSize="12">virtio driver</text>
                  {/* VM2 IP Badge */}
                  <rect x="10" y="76" width="130" height="24" rx="6" fill="#0369a1" />
                  <text x="75" y="92" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace">
                    {topology.vms[1]?.ip}
                  </text>
                </g>

                {/* Lines inside Host */}
                <line x1="100" y1="215" x2="100" y2="176" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="4 4" />
                <line x1="275" y1="215" x2="275" y2="176" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="4 4" />

                {topology.viaNat ? (
                  <>
                    <line x1="185" y1="120" x2="185" y2="98" stroke="#818cf8" strokeWidth="2.5" />
                    <line x1="240" y1="74" x2="255" y2="74" stroke="#818cf8" strokeWidth="2.5" />
                  </>
                ) : (
                  <line x1="307" y1="120" x2="307" y2="98" stroke="#38bdf8" strokeWidth="2.5" />
                )}
              </g>

              {/* Host Uplink to Router */}
              <line
                x1="395"
                y1="100"
                x2="425"
                y2="87"
                stroke={isBlocked ? '#e11d48' : '#1EA7F0'}
                strokeWidth={isBlocked ? 2.5 : 3}
                strokeDasharray={isBlocked ? '5 5' : 'none'}
              />

              {/* Prominent Blocked Barrier Overlay (for Host-Only mode) */}
              {isBlocked && (
                <g transform="translate(375, 45)">
                  <rect x="0" y="0" width="55" height="70" rx="10" fill="#4c0519" stroke="#f43f5e" strokeWidth="2" filter="url(#packetGlow)" />
                  <circle cx="27" cy="26" r="14" fill="#f43f5e" />
                  <line x1="18" y1="17" x2="36" y2="35" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
                  <text x="27" y="55" textAnchor="middle" fill="#ffe4e6" fontSize="12" fontWeight="800">BLOCKED</text>
                </g>
              )}

              {/* Packet Animations */}
              <style>{`
                @keyframes travelBridged {
                  0% { cx: 120px; cy: 250px; opacity: 0; }
                  10% { cx: 120px; cy: 250px; opacity: 1; }
                  30% { cx: 120px; cy: 170px; opacity: 1; }
                  45% { cx: 327px; cy: 170px; opacity: 1; }
                  60% { cx: 327px; cy: 100px; opacity: 1; }
                  75% { cx: 500px; cy: 87px; opacity: 1; }
                  90% { cx: 640px; cy: 87px; opacity: 1; }
                  100% { cx: 700px; cy: 87px; opacity: 0; }
                }
                @keyframes travelNat {
                  0% { cx: 120px; cy: 250px; opacity: 0; }
                  10% { cx: 120px; cy: 250px; opacity: 1; }
                  30% { cx: 120px; cy: 170px; opacity: 1; }
                  45% { cx: 205px; cy: 170px; opacity: 1; }
                  55% { cx: 205px; cy: 100px; opacity: 1; }
                  70% { cx: 327px; cy: 100px; opacity: 1; }
                  80% { cx: 500px; cy: 87px; opacity: 1; }
                  90% { cx: 640px; cy: 87px; opacity: 1; }
                  100% { cx: 700px; cy: 87px; opacity: 0; }
                }
                @keyframes travelHostOnly {
                  0% { cx: 120px; cy: 250px; opacity: 0; }
                  15% { cx: 120px; cy: 250px; opacity: 1; }
                  45% { cx: 120px; cy: 170px; opacity: 1; }
                  70% { cx: 295px; cy: 170px; opacity: 1; }
                  85% { cx: 295px; cy: 250px; opacity: 1; }
                  100% { cx: 295px; cy: 250px; opacity: 0; }
                }
                .packet-anim-dot {
                  filter: drop-shadow(0 0 8px #38bdf8);
                }
                .anim-bridged {
                  animation: travelBridged 3.5s infinite cubic-bezier(0.4, 0, 0.2, 1);
                }
                .anim-nat {
                  animation: travelNat 4s infinite cubic-bezier(0.4, 0, 0.2, 1);
                }
                .anim-hostonly {
                  animation: travelHostOnly 3.2s infinite ease-in-out;
                }
                @media (prefers-reduced-motion: reduce) {
                  .packet-anim-dot {
                    display: none;
                  }
                }
              `}</style>

              {/* Animated Packet Dot with glowing halo */}
              <circle
                r="8"
                fill="#38bdf8"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                filter="url(#packetGlow)"
                className={`packet-anim-dot ${
                  activeTab === 'bridged'
                    ? 'anim-bridged'
                    : activeTab === 'nat'
                    ? 'anim-nat'
                    : 'anim-hostonly'
                }`}
              />
            </svg>
          </div>

          {/* Subnet & Reachability Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-midnight/90 border border-deepIndigo text-xs">
            <div className="flex items-center gap-2">
              <span className="text-techGray font-medium">Reachability:</span>
              {topology.internetReachable ? (
                <span className="inline-flex items-center gap-1 font-bold text-emerald-400 bg-emerald-500/15 px-2.5 py-1 rounded-lg border border-emerald-500/30">
                  <Globe className="w-4 h-4" />
                  {topology.viaNat ? 'Outbound via NAT' : 'Direct LAN Subnet'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-bold text-rose-400 bg-rose-500/15 px-2.5 py-1 rounded-lg border border-rose-500/30">
                  <ShieldAlert className="w-4 h-4" />
                  Isolated (Subnet Only)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-techGray font-medium">VM IP:</span>
              <span className="font-mono font-bold text-cyberBlue bg-cyberBlue/10 px-2.5 py-1 rounded-lg border border-cyberBlue/20">
                {topology.vms[0]?.ip}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Summary, Advantages, Limitations, Best For */}
        <div className="xl:col-span-5 p-6 sm:p-7 flex flex-col justify-between space-y-6 bg-surface">
          {/* Summary */}
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-techGray">
              Mode Overview
            </span>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed font-normal">
              {summary}
            </p>
          </div>

          {/* Advantages */}
          <div className="space-y-3 pt-4 border-t border-deepIndigo/80">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" />
              <span>Advantages</span>
            </div>
            <ul className="space-y-2">
              {advantages.map((adv, i) => (
                <li key={i} className="text-xs sm:text-sm text-slate-300 flex items-start gap-2.5 leading-snug">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span>{adv}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Limitations */}
          <div className="space-y-3 pt-4 border-t border-deepIndigo/80">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4" />
              <span>Limitations</span>
            </div>
            <ul className="space-y-2">
              {limitations.map((lim, i) => (
                <li key={i} className="text-xs sm:text-sm text-slate-300 flex items-start gap-2.5 leading-snug">
                  <span className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                  <span>{lim}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Best For */}
          <div className="space-y-2 pt-4 border-t border-deepIndigo/80">
            <div className="flex items-center gap-2 text-cyberBlue font-bold text-xs uppercase tracking-wider">
              <Target className="w-4 h-4" />
              <span>Best For</span>
            </div>
            <div className="p-4 rounded-2xl bg-cyberBlue/10 border border-cyberBlue/30 text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
              {bestFor}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
