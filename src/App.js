import React, { useEffect, useState } from 'react';
import { parseContent, inlineMd } from './content';
import './App.css';

const asset = (path) => {
  if (!path) return '';
  if (/^(https?:|mailto:|#|\/)/.test(path)) return path;
  return `${process.env.PUBLIC_URL}/${path}`;
};

const isExternal = (url) => /^https?:/.test(url);

function Html({ as: Tag = 'span', text, className }) {
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: inlineMd(text) }} />;
}

function Arrow() {
  return <span aria-hidden="true" className="arrow">↗</span>;
}

function LinkOut({ link, className }) {
  if (!link.url) return null;
  const external = isExternal(link.url);
  return (
    <a className={className} href={asset(link.url)} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {link.label}{external && <Arrow />}
    </a>
  );
}

function Nav({ settings, sections }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const goTop = (e) => {
    e.preventDefault();
    setOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.history.replaceState(null, '', window.location.pathname);
  };
  return (
    <header className={`nav ${scrolled ? 'nav--scrolled' : ''}`}>
      <div className="container nav__inner">
        <a href="#top" className="nav__brand" onClick={goTop}>
          <span className="nav__name">{settings.name}</span>
          {settings.nav_subtitle && <span className="nav__subtitle">{settings.nav_subtitle}</span>}
        </a>
        <button className="nav__toggle" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span /><span /><span />
        </button>
        <nav className={`nav__links ${open ? 'is-open' : ''}`}>
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} onClick={() => setOpen(false)}>{s.nav || s.heading}</a>
          ))}
          {settings.nav_button && (() => {
            const b = splitBtn(settings.nav_button);
            return <a className="btn btn--primary btn--small" href={asset(b.url)} onClick={() => setOpen(false)}>{b.label}</a>;
          })()}
          {settings.cv && (
            <a className="btn btn--primary btn--small" href={asset(settings.cv)} target="_blank" rel="noopener noreferrer">Download CV</a>
          )}
        </nav>
      </div>
    </header>
  );
}

function Hero({ settings, intro }) {
  const primary = settings.primary_button ? splitBtn(settings.primary_button) : null;
  const secondary = settings.secondary_button ? splitBtn(settings.secondary_button) : null;
  const links = Array.isArray(settings.links) ? settings.links.filter((l) => l.url) : [];
  return (
    <section className="hero container" id="top">
      <div className="hero__text">
        {settings.eyebrow && <p className="eyebrow">{settings.eyebrow}</p>}
        <h1 className="hero__name">{settings.name}</h1>
        {settings.headline && <p className="hero__headline">{settings.headline}</p>}
        {settings.location && <p className="hero__location">{settings.location}</p>}
        {intro && <Html as="p" className="hero__intro" text={intro} />}
        <div className="hero__actions">
          {(primary || secondary || settings.cv) && (
            <div className="hero__buttons">
              {primary && <a className="btn btn--primary" href={asset(primary.url)}>{primary.label}</a>}
              {settings.cv && <a className="btn btn--ghost" href={asset(settings.cv)} target="_blank" rel="noopener noreferrer">Download CV</a>}
              {secondary && <a className="btn btn--ghost" href={asset(secondary.url)}>{secondary.label}</a>}
            </div>
          )}
          {links.length > 0 && (
            <div className="hero__links">
              {links.map((l) => <LinkOut key={l.label} link={l} />)}
            </div>
          )}
        </div>
      </div>
      {settings.photo && (
        <div className="hero__photo">
          <img
            src={asset(settings.photo)}
            srcSet={settings.photo_hd_small
              ? `${asset(settings.photo_hd_small)} 1400w, ${asset(settings.photo)} 2630w`
              : undefined}
            sizes="(max-width: 860px) 90vw, 420px"
            alt={settings.photo_alt || settings.name}
            fetchpriority="high"
          />
        </div>
      )}
    </section>
  );
}

function splitBtn(value) {
  const i = value.indexOf('|');
  return i === -1 ? { label: value, url: '#' } : { label: value.slice(0, i).trim(), url: value.slice(i + 1).trim() };
}

// repeat: same year as the entry above (year shown once per run of equal years)
// joinNext: the entry below has the same year, so the divider skips the year column
function Entry({ e, repeat, joinNext }) {
  return (
    <article className={`entry${joinNext ? ' entry--join' : ''}`}>
      <div className={`entry__year${repeat ? ' entry__year--repeat' : ''}`}>{e.year}</div>
      <div className="entry__main">
        <Html as="h3" className="entry__title" text={e.title} />
        {e.subtitle && <Html as="p" className="entry__subtitle" text={e.subtitle} />}
        {e.meta && <Html as="p" className="entry__meta" text={e.meta} />}
        {e.paragraphs.map((p, i) => <Html key={i} as="p" className="entry__para" text={p} />)}
        {e.bullets.length > 0 && (
          <ul className="entry__bullets">
            {e.bullets.map((b, i) => <Html key={i} as="li" text={b} />)}
          </ul>
        )}
        {e.tags.length > 0 && (
          <div className="tags">{e.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>
        )}
      </div>
      <div className="entry__side">
        {e.type && <span className="entry__type">{e.type}</span>}
        {e.links.map((l) => <LinkOut key={l.label + l.url} link={l} className="entry__link" />)}
      </div>
    </article>
  );
}

function Section({ s }) {
  return (
    <section className="section" id={s.id}>
      <div className="container">
        {s.label && <p className="eyebrow">{s.label}</p>}
        <h2 className="section__title">{s.title || s.heading}</h2>
        {s.intro && <Html as="p" className="section__intro" text={s.intro} />}
        {s.groups.map((g, gi) => (
          <div className={`group${gi < s.groups.length - 1 ? ' group--followed' : ''}`} key={gi}>
            {g.title && <h3 className="group__title">{g.title}</h3>}
            <div className="entries">
              {g.entries.map((e, i) => {
                const same = (other) => Boolean(e.year && other && other.year === e.year);
                return <Entry key={i} e={e} repeat={same(g.entries[i - 1])} joinNext={same(g.entries[i + 1])} />;
              })}
            </div>
          </div>
        ))}
        {s.note && <p className="section__note">{s.note}</p>}
      </div>
    </section>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };
  return (
    <button type="button" className="copy-btn" onClick={copy} aria-label={`Copy ${text}`}>
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function Contact({ settings }) {
  const emails = Array.isArray(settings.emails) ? settings.emails.filter((e) => e.url) : [];
  if (settings.email && !emails.length) emails.push({ label: 'Email', url: settings.email });
  const links = Array.isArray(settings.links) ? settings.links.filter((l) => l.url) : [];
  if (!emails.length && !links.length) return null;
  return (
    <section className="contact" id="contact">
      <div className="container contact__inner">
        <div>
          <p className="eyebrow">Contact</p>
          <h2 className="section__title contact__title">{settings.contact_title || 'Get in Touch'}</h2>
          {settings.contact_text && <Html as="p" className="contact__text" text={settings.contact_text} />}
        </div>
        <div>
          {emails.length > 0 && (
            <ul className="contact__emails">
              {emails.map((e) => (
                <li key={e.url}>
                  <span className="contact__label">{e.label}</span>
                  <a className="contact__email" href={`mailto:${e.url}`}>{e.url}</a>
                  <CopyButton text={e.url} />
                </li>
              ))}
            </ul>
          )}
          {links.length > 0 && (
            <div className="hero__links contact__links">
              {links.map((l) => <LinkOut key={l.label} link={l} />)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${process.env.PUBLIC_URL}/content.md`, { cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new Error(`content.md: HTTP ${r.status}`); return r.text(); })
      .then((md) => setData(parseContent(md)))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!data) return;
    const { settings } = data;
    const root = document.documentElement;
    if (settings.accent) root.style.setProperty('--accent', settings.accent);
    if (settings.background) root.style.setProperty('--bg', settings.background);
    if (settings.name) document.title = `${settings.name}${settings.nav_subtitle ? ' · ' + settings.nav_subtitle : ''}`;
    if (window.location.hash) {
      const el = document.getElementById(window.location.hash.slice(1));
      if (el) setTimeout(() => el.scrollIntoView(), 0);
    }
  }, [data]);

  if (error) return <div className="container loading">Could not load content ({error}).</div>;
  if (!data) return <div className="container loading" aria-busy="true" />;

  const { settings, intro, sections } = data;
  return (
    <>
      <Nav settings={settings} sections={sections} />
      <main>
        <Hero settings={settings} intro={intro} />
        {sections.map((s) => <Section key={s.id} s={s} />)}
      </main>
      <Contact settings={settings} />
      <footer className="footer">
        <div className="container footer__inner">
          <span>© {new Date().getFullYear()} {settings.name}</span>
        </div>
      </footer>
    </>
  );
}
