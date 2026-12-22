import { Link } from 'react-router-dom'

const INDEX = [
  { href: '/#work', label: 'What I do' },
  { href: '/#experience', label: 'Previous work' },
  { href: '/#about', label: 'About' },
]

export function SiteHeader() {
  return (
    <header className="site-head">
      <div className="site-head__top">
        <Link className="wm" to="/">
          <span aria-hidden="true" className="wm__mark" />
          <span className="wm__copy">
            <strong>Noventis</strong>
            <span>Software Engineering, AI Transformation and IT Leadership</span>
          </span>
        </Link>
        <a className="btn btn--nav site-head__cta-mobile" href="/#contact">
          Send a note
        </a>
      </div>

      <nav aria-label="Primary" className="site-nav">
        {INDEX.map((item) => (
          <a href={item.href} key={item.href}>
            {item.label}
          </a>
        ))}
        <Link to="/notes">Notes</Link>
        <Link to="/labs">Labs</Link>
        <Link className="site-nav__subtle" to="/portal">
          Client portal
        </Link>
        <a className="btn btn--nav site-head__cta-desktop" href="/#contact">
          Send a note
        </a>
      </nav>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="colophon">
      <p>
        Noventis Digital is John Byrne. Software engineer, AI expert, fractional CTO. East Midlands, UK, working with
        teams everywhere.
      </p>
      <nav aria-label="Footer">
        <a href="mailto:hello@noventisdigital.co.uk">hello@noventisdigital.co.uk</a>
        <a href="https://www.linkedin.com/in/jmbyrne/" rel="noreferrer" target="_blank">
          LinkedIn
        </a>
        <Link to="/notes">Notes</Link>
        <Link to="/labs">Labs</Link>
        <Link to="/portal">Client portal</Link>
        <Link to="/privacy">Privacy</Link>
      </nav>
    </footer>
  )
}
