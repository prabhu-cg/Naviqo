import { useEffect, useRef, useState } from 'react';
import { runChecks } from '../checks/accessibility';
import { useStore } from '../state/store';
import { ChecksPanel } from './ChecksPanel';
import { DesignPanel } from './DesignPanel';
import { HealthPanel } from './HealthPanel';
import { ItemPanel } from './ItemPanel';
import { MegaPanel } from './MegaPanel';
import { ProjectPanel } from './ProjectPanel';
import { VariationsPanel } from './VariationsPanel';

const TABS = ['Item', 'Design', 'Mega', 'Ideas', 'Checks', 'Health', 'Project'] as const;
type Tab = (typeof TABS)[number];

export function Inspector() {
  const [tab, setTab] = useState<Tab>('Item');
  const project = useStore((s) => s.project)!;
  const strip = useRef<HTMLDivElement>(null);
  // Keep the chosen tab in view when the strip has scrolled sideways.
  useEffect(() => { strip.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }, [tab]);
  const problems = runChecks(project).filter((i) => i.severity !== 'info').length;

  return (
    <div className="inspector">
      <div ref={strip} className="tabs" role="tablist" aria-label="Properties">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls="tabpanel"
            tabIndex={tab === t ? 0 : -1} onClick={() => setTab(t)}
            onKeyDown={(e) => {
              const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
              if (!step) return;
              const next = TABS[(TABS.indexOf(t) + step + TABS.length) % TABS.length];
              setTab(next);
              const node = document.getElementById(`tab-${next}`);
              node?.focus();
              node?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
            }}>
            {t}
            {t === 'Checks' && problems > 0 && <span className="count">{problems}</span>}
          </button>
        ))}
      </div>
      <div id="tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="tabpanel">
        {tab === 'Item' && <ItemPanel />}
        {tab === 'Design' && <DesignPanel />}
        {tab === 'Mega' && <MegaPanel />}
        {tab === 'Ideas' && <VariationsPanel />}
        {tab === 'Checks' && <ChecksPanel onOpenItem={() => setTab('Item')} />}
        {tab === 'Health' && <HealthPanel />}
        {tab === 'Project' && <ProjectPanel />}
      </div>
    </div>
  );
}
