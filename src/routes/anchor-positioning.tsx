import { useEffect, useId, useState, type CSSProperties } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import {
  AnchoredPanel,
  AnchoredTabs,
  AnchoredTooltip,
  getAnchorFeatureSupport,
  type AnchorFeatureSupport,
  type AnchoredTabItem,
} from '../components/AnchorPositioning';

export const Route = createFileRoute('/anchor-positioning')({
  staticData: {
    title: 'CSS Anchor Positioning 실험실',
  },
  component: AnchorPositioningLabPage,
});

const GRID_AREAS = [
  { value: 'block-start inline-start', label: 'block-start\ninline-start' },
  { value: 'block-start center', label: 'block-start\ncenter' },
  { value: 'block-start inline-end', label: 'block-start\ninline-end' },
  { value: 'center inline-start', label: 'center\ninline-start' },
  { value: 'center center', label: 'center\ncenter' },
  { value: 'center inline-end', label: 'center\ninline-end' },
  { value: 'block-end inline-start', label: 'block-end\ninline-start' },
  { value: 'block-end center', label: 'block-end\ncenter' },
  { value: 'block-end inline-end', label: 'block-end\ninline-end' },
] as const;

const SPAN_PRESETS = [
  'block-end span-inline-end',
  'block-end span-inline-start',
  'block-start span-inline-end',
  'block-start span-inline-start',
] as const;

const ANCHOR_CONCEPT_TABS: AnchoredTabItem[] = [
  {
    id: 'position-area',
    label: 'position-area',
    heading: '3×3 논리 그리드 기반 배치',
    description:
      'top/left 좌표를 JS로 계산하는 대신 앵커 주변의 3×3 영역을 논리 키워드(block-start, span-inline-end 등)로 지정합니다. 물리·논리 키워드는 혼합하지 않습니다.',
    code: `.anchored-panel {
  inset: auto;
  position-area: block-end span-inline-end;
}`,
  },
  {
    id: 'position-try',
    label: 'position-try-fallbacks',
    heading: '뷰포트 경계 충돌 시 자동 반전',
    description:
      '패널이 뷰포트 하단이나 좌우 가장자리를 넘치면 브라우저가 선언된 순서대로 반대 축(flip-block, flip-inline)으로 자동 전환합니다.',
    code: `.anchored-panel {
  position-try-fallbacks:
    flip-block,
    flip-inline,
    flip-block flip-inline;
}`,
  },
  {
    id: 'anchored-query',
    label: '@container anchored()',
    heading: '반전 상태에 반응하는 툴팁 화살표',
    description:
      'container-type: anchored를 지정하면 폴백이 실제로 적용되었을 때 자식 요소와 ::before 화살표 방향을 순수 CSS로 자동 반전할 수 있습니다.',
    code: `.anchored-tooltip {
  position-area: block-start;
  position-try-fallbacks: flip-block;
  container-type: anchored;
}

@container anchored(fallback: flip-block) {
  .anchored-tooltip-card::before {
    content: "▲" / "";
    inset-block-start: -0.78em;
    inset-block-end: auto;
  }
}`,
  },
  {
    id: 'anchor-fn',
    label: 'anchor() 트랜지션',
    heading: 'anchor(self-start) / anchor(self-end) 슬라이딩 인디케이터',
    description:
      'position-area는 트랜지션할 수 없지만, 논리 inset과 anchor(self-start)/anchor(self-end)를 조합하면 활성 탭 밑줄이 폭 변화까지 자연스럽게 따라갑니다.',
    code: `.anchored-tablist::before {
  content: "";
  position: absolute;
  position-anchor: --active-tab;
  inset-block-start: calc(anchor(self-end) + 0.1lh);
  inset-inline-start: anchor(self-start);
  inset-inline-end: anchor(self-end);
  border-block-end: 0.2rem solid var(--accent);
}`,
  },
];

function AnchorPositioningLabPage() {
  const stageId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const stageAnchorIdent = `--stage-anchor-${stageId}`;

  const [support, setSupport] = useState<AnchorFeatureSupport | null>(null);
  const [selectedArea, setSelectedArea] = useState<string>(
    'block-end span-inline-end',
  );
  const [lastPanelAction, setLastPanelAction] = useState<string>(
    '아직 선택한 액션이 없습니다.',
  );

  useEffect(() => {
    setSupport(getAnchorFeatureSupport());
  }, []);

  const supportItems = support
    ? [
        { label: 'anchor-name', supported: support.anchorName },
        { label: 'position-area', supported: support.positionArea },
        {
          label: 'position-try-fallbacks',
          supported: support.positionTryFallbacks,
        },
        { label: 'anchor()', supported: support.anchorFunction },
        {
          label: 'container-type: anchored',
          supported: support.anchoredContainerQuery,
        },
        { label: 'popover', supported: support.popoverApi },
      ]
    : [];

  const createPanelActions = (cornerName: string) => [
    {
      id: 'duplicate',
      label: '실험 복제',
      shortcut: 'D',
      onSelect: () => setLastPanelAction(`${cornerName} → 실험 복제 실행`),
    },
    {
      id: 'copy-css',
      label: 'CSS 선언 복사',
      shortcut: 'C',
      onSelect: () => setLastPanelAction(`${cornerName} → CSS 선언 복사 실행`),
    },
    {
      id: 'pin',
      label: '상단 고정',
      shortcut: 'P',
      onSelect: () => setLastPanelAction(`${cornerName} → 상단 고정 실행`),
    },
    {
      id: 'reset',
      label: '상태 초기화',
      tone: 'danger' as const,
      onSelect: () => setLastPanelAction(`${cornerName} → 상태 초기화 실행`),
    },
  ];

  return (
    <>
      <section className="page-hero">
        <span className="page-hero__eyebrow">CSS Layout &amp; Top Layer</span>
        <h1 className="page-hero__title">CSS Anchor Positioning 실험실</h1>
        <p className="page-hero__lead">
          Floating UI나 JS <code>getBoundingClientRect()</code> 계산 없이{' '}
          <code>anchor-name</code>, <code>position-area</code>,{' '}
          <code>position-try-fallbacks</code>,{' '}
          <code>@container anchored()</code>만으로 플로팅 UI와 인디케이터를
          배치하는 4가지 패턴을 테스트합니다.
        </p>
      </section>

      <section className="support-panel">
        <h2 className="support-panel__title">
          현재 브라우저 CSS Anchor Positioning 지원 상태
        </h2>
        <ul className="badge-list">
          {supportItems.map((item) => (
            <li
              key={item.label}
              className={`badge ${item.supported ? 'badge--supported' : 'badge--fallback'}`}
            >
              <span>{item.label}</span>
              <span>{item.supported ? '네이티브' : '점진적 폴백'}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="anchor-section-stack">
        {/* Experiment 1: Interactive 3x3 position-area Explorer */}
        <article className="card">
          <div className="card__header">
            <h2 className="card__title">
              1. 인터랙티브 3×3 <code>position-area</code> 탐색기
            </h2>
            <span className="badge">명시적 anchor-name</span>
          </div>
          <p className="card__description">
            아래 논리 그리드 버튼이나 span 프리셋을 누르면 중앙 앵커 박스를
            기준으로 플로팅 배지의 <code>position-area</code> 값이 즉시
            변경됩니다.
          </p>

          <div className="anchor-stage-layout">
            <div
              className="anchor-stage"
              style={
                {
                  '--stage-anchor': stageAnchorIdent,
                  '--stage-area': selectedArea,
                } as CSSProperties
              }
            >
              <div className="anchor-stage-target">Anchor 요소</div>
              <div className="anchor-stage-floating" aria-live="polite">
                {selectedArea}
              </div>
            </div>

            <div>
              <div
                className="position-area-grid"
                role="group"
                aria-label="3x3 position-area 논리 그리드"
              >
                {GRID_AREAS.map((area) => (
                  <button
                    key={area.value}
                    type="button"
                    className="position-area-chip"
                    aria-pressed={selectedArea === area.value}
                    onClick={() => setSelectedArea(area.value)}
                  >
                    {area.value}
                  </button>
                ))}
              </div>

              <div
                className="position-area-presets"
                role="group"
                aria-label="span 프리셋"
              >
                {SPAN_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="position-area-chip"
                    aria-pressed={selectedArea === preset}
                    onClick={() => setSelectedArea(preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <pre
                className="anchored-code-sample"
                role="region"
                aria-label="현재 적용된 position-area CSS"
                tabIndex={0}
              >
                <code>{`.anchor {
  anchor-name: --target;
}
.floating {
  position-anchor: --target;
  inset: auto;
  position-area: ${selectedArea};
}`}</code>
              </pre>
            </div>
          </div>
        </article>

        {/* Experiment 2: Position-Aware Tooltip with @container anchored() */}
        <article className="card">
          <div className="card__header">
            <h2 className="card__title">
              2. 방향 인식 툴팁 (<code>@container anchored()</code>)
            </h2>
            <span className="badge">container-type: anchored</span>
          </div>
          <p className="card__description">
            기본값은 버튼 위쪽(<code>block-start</code>, 아래를 가리키는 ▼
            화살표)이지만, 이 카드를 화면 상단 근처까지 스크롤한 뒤 툴팁을 열면
            아래쪽으로 반전되면서 <code>@container anchored(fallback: flip-block)</code>이
            화살표를 ▲ 모양으로 자동 전환합니다.
          </p>

          <div className="tooltip-scroll-playground">
            <div className="tooltip-trigger-row">
              <span>
                툴팁을 연 상태로 페이지를 위아래로 스크롤하며 화살표 방향 변화를
                확인해보세요.
              </span>
              <AnchoredTooltip
                triggerLabel="방향 인식 툴팁 토글"
                triggerClassName="btn btn--primary"
              >
                <div>
                  상단 공간이 부족하면 <code>flip-block</code> 폴백이 활성화되어
                  툴팁이 아래로 내려가고 화살표 방향이 자동으로 바뀝니다.
                </div>
              </AnchoredTooltip>
            </div>
          </div>
        </article>

        {/* Experiment 3: Viewport-Aware Dropdown / Action Panel */}
        <article className="card">
          <div className="card__header">
            <h2 className="card__title">
              3. 뷰포트 자동 반전 액션 패널 (<code>position-try-fallbacks</code>)
            </h2>
            <span className="badge">암시적 popovertarget 앵커</span>
          </div>
          <p className="card__description">
            <code>popovertarget</code>으로 버튼과 <code>popover=&quot;auto&quot;</code>{' '}
            패널을 암시적으로 연결하고,{' '}
            <code>position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline</code>을
            적용했습니다. 화면 가장자리나 스크롤 위치에 따라 잘리지 않고 반대
            방향으로 자동 전환됩니다.
          </p>

          <div className="status-callout" aria-live="polite">
            최근 실행된 패널 액션: <strong>{lastPanelAction}</strong>
          </div>

          <div className="edge-flip-grid">
            <div className="edge-flip-cell">
              <AnchoredPanel
                triggerLabel="좌측 상단 액션 열기"
                panelTitle="기본: block-end span-inline-end"
                placement="block-end-end"
                actions={createPanelActions('좌측 상단')}
              />
            </div>
            <div className="edge-flip-cell" data-align="end">
              <AnchoredPanel
                triggerLabel="우측 상단 액션 열기"
                panelTitle="오른쪽 끝에서 자동 flip-inline"
                placement="block-end-end"
                actions={createPanelActions('우측 상단')}
              />
            </div>
            <div className="edge-flip-cell">
              <AnchoredPanel
                triggerLabel="좌측 하단 액션 열기"
                panelTitle="하단 여유 부족 시 flip-block"
                placement="block-end-end"
                actions={createPanelActions('좌측 하단')}
              />
            </div>
            <div className="edge-flip-cell" data-align="end">
              <AnchoredPanel
                triggerLabel="우측 하단 액션 열기"
                panelTitle="모서리에서 양축 flip-block flip-inline"
                placement="block-end-end"
                actions={createPanelActions('우측 하단')}
              />
            </div>
          </div>
        </article>

        {/* Experiment 4: Sliding Tab Underline with anchor() */}
        <article className="card">
          <div className="card__header">
            <h2 className="card__title">
              4. 앵커 슬라이딩 탭 밑줄 (<code>anchor(self-start)</code> /{' '}
              <code>anchor(self-end)</code>)
            </h2>
            <span className="badge">::before + transition: inset</span>
          </div>
          <p className="card__description">
            각 탭의 너비가 달라도 JS 계산 없이 <code>::before</code> 의사 요소의{' '}
            <code>inset</code>이 활성 탭 앵커로 부드럽게 이동합니다. 키보드
            좌/우 방향키와 <kbd>Home</kbd>/<kbd>End</kbd>도 지원하며, 고대비
            모드(Forced Colors)에서도 사라지지 않도록 <code>border-block-end</code>로
            그립니다.
          </p>

          <AnchoredTabs
            label="CSS Anchor Positioning 핵심 개념"
            tabs={ANCHOR_CONCEPT_TABS}
          />
        </article>
      </div>
    </>
  );
}
