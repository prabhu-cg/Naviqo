import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { Features } from './pages/Features';
import { Home } from './pages/Home';
import { HowItWorks } from './pages/HowItWorks';
import { Cookies, Privacy, Terms } from './pages/legal';
import { About, ArticlePage, Contact, NotFound, Pricing, Resources } from './pages/other';
import { Patterns } from './pages/Patterns';

export function SiteRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/features" element={<Features />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/patterns" element={<Patterns />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/resources" element={<Resources />} />
        <Route path="/resources/:slug" element={<ArticlePage />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/cookies" element={<Cookies />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
