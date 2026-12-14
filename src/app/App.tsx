import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import i18n, { saveLanguage, type Language } from '../i18n';

function ArrowUpRight() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d="M5 19 19 5M8 5h11v11" /></svg>;
}

function usePageMetadata(titleKey: string, descriptionKey: string) {
  const { t, i18n: currentI18n } = useTranslation();

  useEffect(() => {
    document.documentElement.lang = currentI18n.resolvedLanguage?.startsWith('en') ? 'en' : 'sv';
    document.title = t(titleKey);
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    description?.setAttribute('content', t(descriptionKey));
  }, [currentI18n.resolvedLanguage, descriptionKey, t, titleKey]);
}

function LanguageSwitch() {
  const { t } = useTranslation();
  const currentLanguage: Language = (i18n.resolvedLanguage ?? i18n.language).startsWith('en') ? 'en' : 'sv';

  async function changeLanguage(next: Language) {
    saveLanguage(next);
    await i18n.changeLanguage(next);
  }

  return (
    <div className="language-switch" role="group" aria-label={t('languageLabel')}>
      <button type="button" aria-pressed={currentLanguage === 'sv'} onClick={() => void changeLanguage('sv')}>SV</button>
      <span aria-hidden="true">/</span>
      <button type="button" aria-pressed={currentLanguage === 'en'} onClick={() => void changeLanguage('en')}>EN</button>
    </div>
  );
}

function Header() {
  const { t } = useTranslation();
  const onHome = useLocation().pathname === '/';

  return (
    <header className="site-header">
      <Link to="/" className="brand-link" aria-label={t('homeLink')}>
        <img src="/brand/wedlumi-wordmark.svg" alt="Wedlumi" />
      </Link>
      <nav className="main-nav" aria-label={t('mainNavigation')}>
        {onHome ? <a href="#story">{t('navStory')}</a> : <Link to="/">{t('navHome')}</Link>}
        {onHome && <Link className="nav-preview" to="/planera">{t('navPreview')}</Link>}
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
  usePageMetadata('homeMetaTitle', 'homeMetaDescription');

  const productAreas = [
    { number: '01', title: t('areaPlanningTitle'), description: t('areaPlanningBody') },
    { number: '02', title: t('areaGuestsTitle'), description: t('areaGuestsBody') },
    { number: '03', title: t('areaPersonalTitle'), description: t('areaPersonalBody') },
  ];

  return (
    <>
      <Header />
      <main>
        <section className="hero" aria-labelledby="home-title">
          <div className="hero-copy">
            <p className="eyebrow">{t('homeEyebrow')}</p>
            <h1 id="home-title" aria-label={`${t('homeTitleFirst')} ${t('homeTitleSecond')}`}><span>{t('homeTitleFirst')}</span><span>{t('homeTitleSecond')}</span></h1>
            <p className="hero-lead">{t('homeLead')}</p>
            <div className="hero-actions">
              <Link className="button button-dark" to="/planera">{t('homePrimary')} <ArrowUpRight /></Link>
              <a className="text-link" href="#story">{t('homeSecondary')}</a>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="seal-field"><img src="/brand/wedlumi-seal.svg" alt="" /></div>
          </div>
        </section>

        <section className="story-section" id="story" aria-labelledby="story-title">
          <div className="story-heading">
            <h2 id="story-title">{t('storyTitle')}</h2>
          </div>
          <div className="product-areas" role="region" aria-label={t('productAreasLabel')}>
            <p className="availability-note">{t('featureAvailability')}</p>
            <ol className="product-area-list">
              {productAreas.map((area) => (
                <li className="product-area" key={area.number}>
                  <span className="area-number" aria-hidden="true">{area.number}</span>
                  <div>
                    <h3>{area.title}</h3>
                    <p>{area.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="closing-section" aria-labelledby="closing-title">
          <h2 id="closing-title">{t('closingTitle')}</h2>
          <p>{t('closingBody')}</p>
          <Link className="text-link" to="/planera">{t('previewLink')} <ArrowUpRight /></Link>
        </section>
      </main>
      <Footer />
    </>
  );
}

function PortalPreview() {
  const { t } = useTranslation();
  usePageMetadata('portalMetaTitle', 'portalMetaDescription');
  const sampleDays = [
    { date: t('sampleDateOne'), dateTime: '2027-06-11', title: t('sampleDayOne'), time: t('sampleTimeOne'), timeDateTime: '2027-06-11T17:00' },
    { date: t('sampleDateTwo'), dateTime: '2027-06-12', title: t('sampleDayTwo'), time: t('sampleTimeTwo'), timeDateTime: '2027-06-12T15:00' },
    { date: t('sampleDateThree'), dateTime: '2027-06-13', title: t('sampleDayThree'), time: t('sampleTimeThree'), timeDateTime: '2027-06-13T11:00' },
  ];
  const futureAreas = [t('portalNavPlan'), t('portalNavGuests'), t('portalNavBudget')];

  return (
    <>
      <Header />
      <main className="portal-shell">
        <aside className="portal-sidebar">
          <div className="sidebar-heading">
            <p className="eyebrow">{t('portalWorkspace')}</p>
            <h1 aria-label={t('portalTitle')}>
              <span className="sidebar-title-desktop">{t('portalTitleDesktopFirst')}<br />{t('portalTitleSecond')}</span>
              <span className="sidebar-title-mobile">{t('portalTitle')}</span>
            </h1>
          </div>
          <nav aria-label={t('portalNavigation')}>
            <ul className="portal-nav-list">
              <li><span className="sidebar-item active" aria-current="page">{t('portalNavOverview')}</span></li>
              {futureAreas.map((area) => (
                <li key={area}>
                  <span className="sidebar-item disabled" aria-disabled="true">
                    <span>{area}</span><span className="coming-soon">{t('comingSoon')}</span>
                  </span>
                </li>
              ))}
            </ul>
          </nav>
          <p className="sidebar-stage">{t('portalStage')}</p>
        </aside>

        <section className="portal-main" aria-labelledby="portal-overview-title">
          <h2 id="portal-overview-title">{t('sampleTitle')}</h2>
          <p className="portal-intro">{t('sampleBody')}</p>

          <div className="preview-warning" role="note">
            <span className="preview-dot" aria-hidden="true" />
            <p>{t('previewNotice')}</p>
          </div>

          <section className="agenda" aria-labelledby="agenda-title">
            <div className="agenda-heading">
              <div>
                <p className="eyebrow">{t('sampleLabel')}</p>
                <h3 id="agenda-title">{t('agendaTitle')}</h3>
              </div>
              <span className="agenda-period">{t('agendaPeriod')}</span>
            </div>
            <ol className="day-list">
              {sampleDays.map((day, index) => (
                <li className="day-row" key={day.dateTime}>
                  <span className="day-number" aria-hidden="true">0{index + 1}</span>
                  <time className="day-date" dateTime={day.dateTime}>{day.date}</time>
                  <span className="day-name">{day.title}</span>
                  <time className="day-time" dateTime={day.timeDateTime}>{day.time}</time>
                </li>
              ))}
            </ol>
          </section>
        </section>
      </main>
      <Footer />
    </>
  );
}

function NotFound() {
  const { t } = useTranslation();
  usePageMetadata('notFoundMetaTitle', 'notFoundMetaDescription');
  return <><Header /><main className="not-found"><p className="eyebrow">{t('notFoundCode')}</p><h1>{t('notFoundTitle')}</h1><p>{t('notFoundBody')}</p><Link className="button button-dark" to="/">{t('notFoundAction')}</Link></main><Footer /></>;
}

export function App() {
  return <Routes><Route path="/" element={<HomePage />} /><Route path="/planera" element={<PortalPreview />} /><Route path="*" element={<NotFound />} /></Routes>;
}
