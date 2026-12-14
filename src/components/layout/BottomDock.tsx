import { useRef, type KeyboardEvent } from 'react';
import { DOCK_ITEMS, getActiveNavTab, type AppView, type PrimaryTabId } from './navigation';

export interface BottomDockProps {
  activeView: AppView;
  onSelectTab: (tab: PrimaryTabId) => void;
}

export function BottomDock({ activeView, onSelectTab }: BottomDockProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeTab = getActiveNavTab(activeView);

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    let targetIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      targetIndex = (index + 1) % DOCK_ITEMS.length;
    } else if (event.key === 'ArrowLeft') {
      targetIndex = (index - 1 + DOCK_ITEMS.length) % DOCK_ITEMS.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = DOCK_ITEMS.length - 1;
    }

    if (targetIndex !== null) {
      event.preventDefault();
      buttonRefs.current[targetIndex]?.focus();
    }
  };

  return (
    <nav
      aria-label="Navigation principale"
      className={[
        'fixed inset-x-3 bottom-3 z-[var(--z-dock)] rounded-[var(--dock-container-radius)] bg-[var(--dock-bg)] shadow-soft',
        'px-2 py-1.5 pb-[max(6px,env(safe-area-inset-bottom,0px))]',
      ].join(' ')}
    >
      <ul className="grid grid-cols-4 items-stretch gap-1">
        {DOCK_ITEMS.map((item, index) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <li key={item.id} className="flex">
              <button
                ref={(el) => {
                  buttonRefs.current[index] = el;
                }}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                className={[
                  'flex min-h-[52px] w-full flex-col items-center justify-center gap-0.5 rounded-[var(--dock-item-radius)] px-1 py-1.5 text-center',
                  'transition-[background-color,box-shadow,color] duration-[var(--transition-duration)] ease-[var(--transition-easing)]',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                  isActive
                    ? 'bg-[var(--dock-active-bg)] font-semibold text-ink shadow-pill'
                    : 'font-normal text-ink-muted hover:bg-surface-200 hover:text-ink',
                ].join(' ')}
              >
                <Icon
                  size={20}
                  strokeWidth={isActive ? 2 : 1.75}
                  aria-hidden="true"
                  className={isActive ? 'text-ink' : 'text-current'}
                />
                <span className="max-w-full truncate text-[11px] leading-4">{item.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
