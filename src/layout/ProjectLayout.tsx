import { Suspense, useState } from 'react';
import { Outlet, useParams } from 'react-router-dom';
import Sidebar from '../components/shared/Sidebar';
import MobileSidebar from '../components/shared/MobileSidebar';
import { GlobalHeader } from '../components/shared/GlobalHeader';
import { useProjectMenu } from '../hooks/useProjectMenu';
import { useAppLogout } from '../hooks/useAppLogout';

export const ProjectLayout = () => {
  const { projectId } = useParams() as { projectId: string };
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const menuItems = useProjectMenu(projectId);
  const handleLogout = useAppLogout();

  return (
    <div className="h-screen w-full flex bg-page overflow-hidden">
      <div className="hidden lg:flex shrink-0 h-full z-20">
        <Sidebar menuItems={menuItems} onLogout={handleLogout} />
      </div>

      <MobileSidebar
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        menuItems={menuItems}
        onLogout={handleLogout}
      />

      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden relative">
        <div className="shrink-0 z-10">
          <GlobalHeader onMenuClick={() => setIsMobileMenuOpen(true)} />
        </div>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar">
          <div className="mx-auto w-full h-full">
            <Suspense
              fallback={
                <div className="w-full h-full min-h-[240px] flex items-center justify-center">
                  <div className="w-7 h-7 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
};