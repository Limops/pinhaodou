import { ReactNode } from 'react';

export type RailTab = 'tools' | 'params' | 'colors' | 'export';

const TABS: { key: RailTab; label: string }[] = [
  { key: 'tools', label: '工具' },
  { key: 'params', label: '参数' },
  { key: 'colors', label: '颜色' },
  { key: 'export', label: '导出' },
];

interface RailTabsProps {
  active: RailTab;
  onChange: (tab: RailTab) => void;
  children: ReactNode;
}

export default function RailTabs({ active, onChange, children }: RailTabsProps) {
  return (
    <aside className="pinhd-rail" aria-label="参数与导出">
      <div className="rail-tab-bar" role="tablist" aria-label="侧栏分类">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active === tab.key}
            className={`rail-tab${active === tab.key ? ' is-active' : ''}`}
            onClick={() => onChange(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="rail-tab-panel" role="tabpanel">
        {children}
      </div>
    </aside>
  );
}
