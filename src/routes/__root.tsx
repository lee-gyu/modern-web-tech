import { useEffect } from 'react';
import {
  Link,
  Outlet,
  createRootRoute,
  useMatches,
} from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    title?: string;
  }
}

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  const matches = useMatches();
  const pageTitle = [...matches]
    .reverse()
    .find((match) => match.staticData.title)?.staticData.title;

  useEffect(() => {
    document.title = pageTitle
      ? `${pageTitle} | Modern Web Tech Lab`
      : 'Modern Web Tech Lab';
  }, [pageTitle]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        본문으로 바로가기
      </a>

      <header className="app-header">
        <div className="app-header__inner">
          <Link to="/" className="app-brand">
            <span className="app-brand__mark" aria-hidden="true">
              W
            </span>
            <span>Modern Web Tech Lab</span>
          </Link>

          <nav aria-label="주요 메뉴">
            <ul className="app-nav__list">
              <li>
                <Link
                  to="/"
                  className="app-nav__link"
                  activeOptions={{ exact: true }}
                  activeProps={{ 'aria-current': 'page' }}
                >
                  홈
                </Link>
              </li>
              <li>
                <Link
                  to="/dialog"
                  className="app-nav__link"
                  activeProps={{ 'aria-current': 'page' }}
                >
                  &lt;dialog&gt; 실험실
                </Link>
              </li>
              <li>
                <Link
                  to="/anchor-positioning"
                  className="app-nav__link"
                  activeProps={{ 'aria-current': 'page' }}
                >
                  Anchor Positioning
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <main id="main-content" className="app-main">
        <Outlet />
      </main>

      <footer className="app-footer">
        <div className="app-footer__inner">
          <span>Vite + React 19 + TanStack Router</span>
          <span>Modern Web Standards Playground</span>
        </div>
      </footer>

      {import.meta.env.DEV ? (
        <TanStackRouterDevtools position="bottom-right" />
      ) : null}
    </div>
  );
}
