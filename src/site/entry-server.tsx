import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { SiteRoutes } from './App';
import { META } from './meta';

export const routes = META;

export function render(path: string, base: string) {
  const basename = base.replace(/\/$/, '') || '/';
  return renderToString(
    <StrictMode>
      <StaticRouter basename={basename} location={`${basename === '/' ? '' : basename}${path}`}>
        <SiteRoutes />
      </StaticRouter>
    </StrictMode>,
  );
}
