import { Link, createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
  staticData: {
    title: '실험실 홈',
  },
  component: HomePage,
});

const UPCOMING_EXPERIMENTS = [
  {
    name: 'Popover API',
    summary:
      '비모달 메뉴·툴팁·토스트를 네이티브 popover 속성과 Top Layer로 구현합니다.',
    tags: ['popover="auto"', 'popover="hint"', ':popover-open'],
  },
  {
    name: 'View Transitions API',
    summary:
      '라우트 전환 및 DOM 상태 변화를 부드러운 네이티브 전환 효과로 연결합니다.',
    tags: ['startViewTransition', 'view-transition-name'],
  },
  {
    name: 'Scroll-Driven Animations',
    summary:
      'scroll() / view() 타임라인으로 스크롤 진행률과 등장 효과를 순수 CSS로 구현합니다.',
    tags: ['animation-timeline', 'scroll()', 'view()'],
  },
];

function HomePage() {
  return (
    <>
      <section className="page-hero">
        <span className="page-hero__eyebrow">Modern Web Standards</span>
        <h1 className="page-hero__title">최신 웹 기술 실험실</h1>
        <p className="page-hero__lead">
          브라우저 네이티브 HTML · CSS · Web API를 직접 구현하고 동작 방식과
          폴백 전략을 검증하기 위한 플레이그라운드입니다.{' '}
          <code>src/routes/</code>에 파일을 추가하면 TanStack Router가 자동으로
          타입 안전한 라우트를 생성합니다.
        </p>
      </section>

      <section>
        <h2 className="visually-hidden">실험 목록</h2>

        <div className="card-grid">
          <article className="card">
            <div className="card__header">
              <h3 className="card__title">
                <code>&lt;dialog&gt;</code> 네이티브 다이얼로그
              </h3>
              <span className="badge badge--supported">준비됨</span>
            </div>

            <p className="card__description">
              모달·비모달 다이얼로그, <code>closedby</code> 라이트 디스미스,
              Invoker Commands(<code>commandfor</code>),{' '}
              <code>@starting-style</code> Top Layer 애니메이션,{' '}
              <code>overscroll-behavior</code> 스크롤 차단과 접근성 패턴을
              테스트합니다.
            </p>

            <ul className="badge-list" aria-label="포함된 웹 표준 기능">
              <li className="badge">showModal()</li>
              <li className="badge">closedby</li>
              <li className="badge">commandfor</li>
              <li className="badge">@starting-style</li>
              <li className="badge">overscroll-behavior</li>
              <li className="badge">&lt;dialog popover&gt;</li>
            </ul>

            <div className="card__actions">
              <Link to="/dialog" className="btn btn--primary">
                &lt;dialog&gt; 실험실 열기
              </Link>
            </div>
          </article>

          <article className="card">
            <div className="card__header">
              <h3 className="card__title">CSS Anchor Positioning</h3>
              <span className="badge badge--supported">준비됨</span>
            </div>

            <p className="card__description">
              JS 좌표 계산 없이 <code>anchor-name</code>,{' '}
              <code>position-area</code>, <code>position-try-fallbacks</code>,{' '}
              <code>@container anchored()</code>로 뷰포트 자동 반전 패널·방향
              인식 툴팁·슬라이딩 탭 밑줄을 테스트합니다.
            </p>

            <ul className="badge-list" aria-label="포함된 웹 표준 기능">
              <li className="badge">anchor-name</li>
              <li className="badge">position-area</li>
              <li className="badge">position-try-fallbacks</li>
              <li className="badge">@container anchored()</li>
              <li className="badge">anchor()</li>
            </ul>

            <div className="card__actions">
              <Link to="/anchor-positioning" className="btn btn--primary">
                Anchor Positioning 실험실 열기
              </Link>
            </div>
          </article>

          {UPCOMING_EXPERIMENTS.map((item) => (
            <article key={item.name} className="card card--muted">
              <div className="card__header">
                <h3 className="card__title">{item.name}</h3>
                <span className="badge">확장 예정</span>
              </div>
              <p className="card__description">{item.summary}</p>
              <ul className="badge-list" aria-label="관련 기능">
                {item.tags.map((tag) => (
                  <li key={tag} className="badge">
                    {tag}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
