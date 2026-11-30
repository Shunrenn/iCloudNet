import React from 'react';
import { Sidebar } from './Sidebar';
import { MobileTopBar, MobileBottomNav } from './MobileNav';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-network-mesh bg-midnight text-white flex flex-col font-sans selection:bg-cyberBlue selection:text-midnight">
      {/* Desktop Persistent Sidebar (>= 1024px, 16rem width) */}
      <Sidebar />

      {/* Mobile Top Bar (< 1024px) */}
      <MobileTopBar />

      {/* Main Content Area filling width without narrow cap */}
      <div className="lg:pl-[16rem] flex-1 flex flex-col min-w-0">
        <main className="flex-1 flex flex-col w-full max-w-[110rem] mx-auto p-[clamp(1rem,2.5vw,3.5rem)] pb-28 lg:pb-12">
          <div className="page-transition w-full">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (< 1024px) */}
      <MobileBottomNav />
    </div>
  );
};
