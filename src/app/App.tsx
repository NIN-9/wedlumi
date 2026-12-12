import { useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import i18n, { saveLanguage, type Language } from '../i18n';

function ArrowUpRight() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d="M5 19 19 5M8 5h11v11" /></svg>;
}

function LanguageSwitch() {
  const { t } = useTranslation();
  const [language, setLanguage] = useState<Language>(i18n.language.startsWith('en') ? 'en' : 'sv');

  async function changeLanguage(next: Language) {
    setLanguage(next);
    saveLanguage(next);
    await i18n.changeLanguage(next);
    document.documentElement.lang = next;
  }

  return (
    <div className="language-switch" aria-label={t('languageLabel')}>
      <button type="button" aria-pressed={language === 'sv'} onClick={() => void changeLanguage('sv')}>SV</button>
      <span aria-hidden="true">/</span>
      <button type="button" aria-pressed={language === 'en'} onClick={() => void changeLanguage('en')}>EN</button>
    </div>
  );
}

function Header() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const onHome = pathname === '/';

  return (
    <header className="site-header">
      <Link to="/" className="brand-link" aria-label="Wedlumi — startsida">
        <img src="/brand/wedlumi-wordmark.svg" alt="Wedlumi" />
      </Link>
      <nav className="main-nav" aria-label={t('brand')}>
        {onHome ? <a href="#story">{t('navStory')}</a> : <Link to="/">{t('portalBack')}</Link>}
        <Link className="nav-preview" to="/planera">{t('navPreview')}</Link>
      </nav>
      <LanguageSwitch />
    </header>
  );
}

function Footer() {
  const { t } = useTranslation();
  return <footer className="site-footer"><img src="/brand/wedlumi-monogram.svg" alt="" /><span>© Wedlumi</span><span>{t('footerLabel')}</span></footer>;
}

function HomePage() {
  const { t } = useTranslation();
  return (
    <>
      <Header />
      <main>
        <section className="hero" aria-labelledby="home-title">
          <div className="hero-copy">
            <p className="eyebrow">{t('homeEyebrow')}</p>
            <h1 id="home-title">{t('homeTitle')}</h1>
            <p className="hero-lead">{t('homeLead')}</p>
            <div className="hero-actions">
              <Link className="button button-dark" to="/planera">{t('homePrimary')} <ArrowUpRight /></Link>
              <a className="text-link" href="#story">{t('homeSecondary')}</a>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-paper"><img src="/brand/wedlumi-seal.svg" alt="" /><span>W</span><i>∞</i></div>
            <p>{t('promise')}</p>
          </div>
          <div className="hero-caption"><span>01</span><span>—</span><span>THE BEGINNING</span></div>
        </section>

        <section className="story-section" id="story" aria-labelledby="story-title">
          <div className="section-index">I <span>—</span> {t('promise')}</div>
          <div className="story-copy">
            <p className="eyebrow">{t('closing')}</p>
            <h2 id="story-title">{t('storyTitle')}</h2>
            <p>{t('storyBody')}</p>
          </div>
          <div className="story-note">
            <h3>{t('noteTitle')}</h3>
            <p>{t('noteBody')}</p>
          </div>
        </section>

        <section className="closing-section" aria-labelledby="closing-title">
          <div className="closing-mark"><img src="/brand/wedlumi-monogram.svg" alt="" /></div>
          <p className="eyebrow">{t('closing')}</p>
          <h2 id="closing-title">{t('promise')}</h2>
          <p>{t('closingBody')}</p>
          <Link className="text-link" to="/planera">{t('homePrimary')} <ArrowUpRight /></Link>
        </section>
      </main>
      <Footer />
    </>
  );
}

function PortalPreview() {
  const { t } = useTranslation();
  const sampleDays = [t('sampleDayOne'), t('sampleDayTwo'), t('sampleDayThree')];
  return (
    <>
      <Header />
      <main className="portal-page">
        <div className="portal-heading">
          <p className="eyebrow">{t('previewBadge')}</p>
          <h1>{t('portalTitle')}</h1>
          <p>{t('portalIntro')}</p>
        </div>
        <div className="preview-warning" role="note">
          <span className="preview-dot" aria-hidden="true" />
          <p>{t('previewNotice')}</p>
        </div>
        <div className="portal-frame">
          <aside className="portal-sidebar" aria-label={t('portalTitle')}>
            <img className="portal-monogram" src="/brand/wedlumi-monogram.svg" alt="" />
            <p className="sidebar-label">WEDLUMI</p>
            <nav aria-label={t('portalTitle')}>
              <span className="sidebar-item active" aria-current="page">{t('portalNavOverview')}</span>
              <span className="sidebar-item muted">{t('portalNavPlan')}</span>
              <span className="sidebar-item muted">{t('portalNavGuests')}</span>
              <span className="sidebar-item muted">{t('portalNavBudget')}</span>
            </nav>
            <span className="sidebar-preview">{t('sampleStatus')}</span>
          </aside>
          <section className="portal-content" aria-labelledby="sample-title">
            <div className="portal-content-head">
              <p className="eyebrow">{t('sampleLabel')}</p>
              <span className="example-stamp">{t('sampleStatus')}</span>
            </div>
            <h2 id="sample-title">{t('sampleTitle')}</h2>
            <p className="portal-intro">{t('sampleBody')}</p>
            <div className="day-list" aria-label={t('sampleStatus')}>
              {sampleDays.map((day, index) => (
                <div className="day-row" key={day}>
                  <span className="day-number">0{index + 1}</span>
                  <span>{day}</span>
                  <span className="day-line" aria-hidden="true" />
                  <span className="day-status">{t('sampleStatus')}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

function NotFound() {
  const { t } = useTranslation();
  return <><Header /><main className="not-found"><p className="eyebrow">404</p><h1>{t('notFoundTitle')}</h1><p>{t('notFoundBody')}</p><Link className="button button-dark" to="/">{t('notFoundAction')}</Link></main><Footer /></>;
}

export function App() {
  return <Routes><Route path="/" element={<HomePage />} /><Route path="/planera" element={<PortalPreview />} /><Route path="*" element={<NotFound />} /></Routes>;
}
