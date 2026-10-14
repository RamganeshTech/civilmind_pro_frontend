import { useState } from 'react';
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
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};