import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import './AnchorPositioning.css';

export interface AnchorFeatureSupport {
  anchorName: boolean;
  positionArea: boolean;
  positionTryFallbacks: boolean;
  anchorFunction: boolean;
  anchoredContainerQuery: boolean;
  popoverApi: boolean;
}

/**
 * Checks native browser support for CSS Anchor Positioning sub-features.
 */
export function getAnchorFeatureSupport(): AnchorFeatureSupport {
  if (typeof window === 'undefined') {
    return {
      anchorName: false,
      positionArea: false,
      positionTryFallbacks: false,
      anchorFunction: false,
      anchoredContainerQuery: false,
      popoverApi: false,
    };
  }

  const supportsCss = (condition: string) =>
    Boolean(window.CSS?.supports?.(condition));

  return {
    anchorName: supportsCss('anchor-name: --a'),
    positionArea: supportsCss('position-area: block-end'),
    positionTryFallbacks: supportsCss('position-try-fallbacks: flip-block'),
    anchorFunction: supportsCss('top: anchor(bottom)'),
    anchoredContainerQuery: supportsCss('container-type: anchored'),
    popoverApi:
      typeof HTMLElement !== 'undefined' &&
      Object.hasOwn(HTMLElement.prototype, 'popover'),
  };
}

function toSafeCssIdent(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '');
}

export type AnchoredPanelPlacement =
  | 'block-end-end'
  | 'block-end-start'
  | 'block-start-end'
  | 'block-start-start';

export interface AnchoredPanelAction {
  id: string;
  label: string;
  shortcut?: string;
  tone?: 'default' | 'danger';
  onSelect: () => void;
}

export interface AnchoredPanelProps {
  /** Visible trigger button text. */
  triggerLabel: string;
  /** Optional caption shown at the top of the revealed panel. */
  panelTitle?: string;
  /** Preferred logical `position-area` quadrant before `position-try-fallbacks` flips. */
  placement?: AnchoredPanelPlacement;
  /** Action buttons rendered inside the revealed popover panel. */
  actions: AnchoredPanelAction[];
  /** Trigger button style class. */
  triggerClassName?: string;
}

/**
 * Viewport-aware popover button group tethered to its trigger button using an
 * implicit anchor (`popovertarget`), logical `position-area`, and
 * `position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline`.
 *
 * Intentionally models a button-revealing-a-button-group rather than an ARIA menu
 * (no `role="menu"`, `role="menuitem"`, or `aria-haspopup`).
 */
export function AnchoredPanel({
  triggerLabel,
  panelTitle,
  placement = 'block-end-end',
  actions,
  triggerClassName = 'btn btn--secondary',
}: AnchoredPanelProps) {
  const panelId = `anchored-panel-${toSafeCssIdent(useId())}`;
  const panelRef = useRef<HTMLDivElement | null>(null);

  const handleActionClick = (action: AnchoredPanelAction) => {
    action.onSelect();
    if (panelRef.current && typeof panelRef.current.hidePopover === 'function') {
      panelRef.current.hidePopover();
    }
  };

  return (
    <>
      <button
        type="button"
        className={triggerClassName}
        popoverTarget={panelId}
      >
        {triggerLabel}
      </button>

      <div
        ref={panelRef}
        id={panelId}
        className="anchored-panel"
        data-placement={placement}
        popover="auto"
      >
        {panelTitle ? (
          <div className="anchored-panel-header">{panelTitle}</div>
        ) : null}
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            className="anchored-panel-action"
            data-tone={action.tone ?? 'default'}
            onClick={() => handleActionClick(action)}
          >
            <span>{action.label}</span>
            {action.shortcut ? (
              <span className="anchored-panel-shortcut">{action.shortcut}</span>
            ) : null}
          </button>
        ))}
      </div>
    </>
  );
}

export interface AnchoredTooltipProps {
  /** Trigger button text. */
  triggerLabel: string;
  /** Tooltip body text. */
  children: ReactNode;
  /** Trigger button style class. */
  triggerClassName?: string;
}

/**
 * Position-aware tooltip backed by Popover API + `position-area: block-start` +
 * `position-try-fallbacks: flip-block` + `container-type: anchored`.
 *
 * When the tooltip flips below its trigger near the top viewport edge,
 * `@container anchored(fallback: flip-block)` flips the decorative arrow automatically.
 */
export function AnchoredTooltip({
  triggerLabel,
  children,
  triggerClassName = 'btn btn--secondary',
}: AnchoredTooltipProps) {
  const tooltipId = `anchored-tooltip-${toSafeCssIdent(useId())}`;

  return (
    <>
      <button
        type="button"
        className={triggerClassName}
        aria-describedby={tooltipId}
        popoverTarget={tooltipId}
      >
        {triggerLabel}
      </button>

      <div
        id={tooltipId}
        role="tooltip"
        className="anchored-tooltip"
        popover="auto"
      >
        <div className="anchored-tooltip-card">
          <div className="anchored-tooltip-inner">
            {children}
            <span className="anchored-tooltip-state" />
          </div>
        </div>
      </div>
    </>
  );
}

export interface AnchoredTabItem {
  id: string;
  label: string;
  heading: string;
  description: string;
  code: string;
}

export interface AnchoredTabsProps {
  /** Accessible label for the tablist. */
  label: string;
  tabs: AnchoredTabItem[];
}

/**
 * Accessible tablist with a pure-CSS sliding active indicator powered by
 * `anchor-name`, `position-anchor`, and `anchor(self-start)` / `anchor(self-end)`
 * on a `::before` pseudo-element.
 */
export function AnchoredTabs({ label, tabs }: AnchoredTabsProps) {
  const instanceId = toSafeCssIdent(useId());
  const anchorIdent = `--active-tab-${instanceId}`;
  const [activeId, setActiveId] = useState(tabs[0]?.id ?? '');
  const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === activeId),
  );
  const activeTab = tabs[activeIndex] ?? tabs[0];

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = tabs[nextIndex];
      if (targetTab) {
        setActiveId(targetTab.id);
        tabButtonRefs.current[nextIndex]?.focus();
      }
    }
  };

  if (!activeTab) return null;

  return (
    <div>
      <div
        className="anchored-tabs-nav"
        style={{ '--active-tab-anchor': anchorIdent } as CSSProperties}
      >
        <ul className="anchored-tablist" role="tablist" aria-label={label}>
          {tabs.map((tab, index) => {
            const isSelected = tab.id === activeTab.id;
            const tabElementId = `${instanceId}-tab-${tab.id}`;
            const panelElementId = `${instanceId}-panel-${tab.id}`;

            return (
              <li
                key={tab.id}
                role="presentation"
                className="anchored-tab-item"
                data-active={isSelected ? 'true' : 'false'}
              >
                <button
                  ref={(node) => {
                    tabButtonRefs.current[index] = node;
                  }}
                  id={tabElementId}
                  type="button"
                  role="tab"
                  className="anchored-tab-button"
                  aria-selected={isSelected}
                  aria-controls={panelElementId}
                  tabIndex={isSelected ? undefined : -1}
                  onClick={() => setActiveId(tab.id)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                >
                  {tab.label}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div
        id={`${instanceId}-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`${instanceId}-tab-${activeTab.id}`}
        className="anchored-tabpanel"
      >
        <h3 className="anchored-tabpanel-title">{activeTab.heading}</h3>
        <p className="anchored-tabpanel-body">{activeTab.description}</p>
        <pre
          className="anchored-code-sample"
          role="region"
          aria-label={`${activeTab.label} CSS 코드 예시`}
          tabIndex={0}
        >
          <code>{activeTab.code}</code>
        </pre>
      </div>
    </div>
  );
}
