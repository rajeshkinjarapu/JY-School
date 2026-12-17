import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardList, LayoutGrid, Sliders } from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import { CustomizeDashboardModulesPage } from '../dashboard/CustomizeDashboardModulesPage';
import { CustomizeExamCardsPage } from '../exams/CustomizeExamCardsPage';

export type WebUiControlsTab = 'dashboard' | 'exam-cards';

interface WebUiControlsPageProps {
  initialTab?: WebUiControlsTab;
}

export const WebUiControlsPage: React.FC<WebUiControlsPageProps> = ({
  initialTab = 'dashboard',
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');

  const resolveInitial = (): WebUiControlsTab => {
    if (urlTab === 'exam-cards' || urlTab === 'dashboard') return urlTab;
    return initialTab;
  };

  const [activeTab, setActiveTab] = useState<WebUiControlsTab>(resolveInitial);

  useEffect(() => {
    if (urlTab === 'exam-cards' || urlTab === 'dashboard') {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  const switchTab = (tab: WebUiControlsTab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col bg-[#F4F7FC] text-slate-800 overflow-hidden">
      <PageHeader
        title="Dashboard Controls"
        icon={<Sliders className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-xl border border-white/20">
            <button
              type="button"
              onClick={() => switchTab('dashboard')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-white/90 hover:bg-white/15'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Main Dashboard Modules</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('exam-cards')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'exam-cards'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-white/90 hover:bg-white/15'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Examination Hub Cards</span>
            </button>
          </div>
        }
      />

      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {activeTab === 'dashboard' ? (
          <CustomizeDashboardModulesPage embedded />
        ) : (
          <CustomizeExamCardsPage embedded />
        )}
      </div>
    </div>
  );
};
