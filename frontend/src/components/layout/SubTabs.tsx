import { clsx } from 'clsx';

type TabType = 'home' | 'audiobook' | 'novel';

interface SubTabsProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const SubTabs = ({ activeTab, onTabChange }: SubTabsProps) => {
  const tabs: { id: TabType; label: string }[] = [
    { id: 'home', label: '홈' },
    { id: 'audiobook', label: '오디오북' },
    { id: 'novel', label: '웹소설' },
  ];

  return (
    <div className="bg-white border-b border-black sticky top-[104px] z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex gap-1 overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={clsx(
                'px-6 py-3 text-sm font-medium whitespace-nowrap transition-colors relative',
                activeTab === tab.id
                  ? 'text-primary'
                  : 'text-gray-600 hover:text-gray-900'
              )}
            >
              {tab.label}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SubTabs;
