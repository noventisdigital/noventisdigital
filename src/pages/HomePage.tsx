import type { FormEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { SiteFooter, SiteHeader } from '../components/SiteChrome'
import { WorkbenchStage, type WorkbenchTabId } from '../components/WorkbenchStage'
import { submitPublicContactForm } from '../lib/publicSiteService'

const SERVICES = [
  {
    id: 'build',
    tag: 'Build',
    title: 'Replace manual work',
    body: 'When important processes are still held together by spreadsheets, copy-pasting, or one person’s memory, I build straightforward software to replace them. You own the system, with backups, access control, and logging built in.',
  },
  {
    id: 'adopt',
    tag: 'Adopt',
    title: 'Get AI into daily use',
    body: 'Many teams have seen demos or paid for a pilot that nobody opens a month later. I pick a practical use case, build it into how your staff already work, and add checks so you know when something needs attention.',
  },
  {
    id: 'run',
    tag: 'Run',
    title: 'Part-time CTO leadership',
    body: 'For established companies without an in-house CTO, I sit on your side of the table to challenge agencies, review suppliers, cut subscription waste, and help you decide what to build, buy, or leave alone.',
  },
]

const PREVIOUS_WORK = [
  {
    sector: 'Hospitality',
    title: 'Booking system and portal',
    summary: 'End-to-end booking system and portal built for the hospitality industry.',
  },
  {
    sector: 'Sales & Ops',
    title: 'Lead management software',
    summary: 'Software built for capturing, routing, and managing inbound leads.',
  },
  {
    sector: 'Search',
    title: 'Bespoke SEO suite of tools',
    summary: 'A custom suite of internal SEO tools built around day-to-day research and reporting workflows.',
  },
  {
    sector: 'Engineering',
    title: 'Engineering measurement software',
    summary: 'Specialist software built for engineering measurement workflows.',
  },
  {
    sector: 'Paid media',
    title: 'PPC management tools',
    summary: 'Custom tools built to manage, monitor, and streamline paid search campaigns.',
  },
  {
    sector: 'Advisory',
    title: 'Engineering and process change',
    summary: 'Consultancy engagements focused on engineering practices, technical direction, and process change.',
  },
]

const LAB_HIGHLIGHTS = [
  { id: 'rag', name: 'Semantic search' },
  { id: 'pathfind', name: 'A* vs Dijkstra' },
  { id: 'cache', name: 'LRU cache' },
  { id: 'city', name: 'Code city' },
  { id: 'orbit', name: 'Three bodies' },
]

const WAYS_OF_WORKING = [
  {
    title: 'Working software early',
    body: 'Proof is something running, not a slide deck. Most projects have working software in front of you inside the first week.',
  },
  {
    title: 'Own more than you rent',
    body: 'I help replace recurring subscriptions and manual work with owned systems where that pays back, and say plainly when buying off the shelf is better.',
  },
  {
    title: 'Reliable plumbing first',
    body: 'Logging, access control, backups, deployment, and cost limits come before the clever parts.',
  },
  {
    title: 'Plain English throughout',
    body: 'Options, costs, and risks explained clearly so you can make informed decisions without a translator.',
  },
]

type FormState = 'idle' | 'sending' | 'sent' | 'failed'

export function HomePage() {
  const [activeTab, setActiveTab] = useState<WorkbenchTabId>('migrate')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('')
  const [formState, setFormState] = useState<FormState>('idle')
  const statusRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (formState === 'sent' || formState === 'failed') {
      statusRef.current?.focus()
    }
  }, [formState])

  const handleContactSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormState('sending')
    try {
      await submitPublicContactForm({ name, email, company, message, website })
      setFormState('sent')
    } catch {
      setFormState('failed')
    }
  }

  return (
    <div className="pub">
      <a className="skip" href="#main">
        Skip to content
      </a>

      <div className="hero-band">
        <div className="wrap">
          <SiteHeader />

          <section className="hero" aria-labelledby="hero-title">
            <div className="hero__copy">
              <p className="pill">
                <span aria-hidden="true" className="pill__dot" />
                John Byrne · Software Engineer, AI Expert, Fractional CTO
              </p>
              <h1 id="hero-title">Software built for how your team actually works.</h1>
              <p className="lead">
                I build internal tools to replace manual work, get AI into daily use with your staff, and step in as a
                part-time CTO when nobody senior is owning technology decisions.
              </p>

              <div className="hero__actions">
                <a className="btn btn--primary" href="#contact">
                  Send a note
                </a>
                <a className="btn btn--ghost" href="#work">
                  What I do
                </a>
              </div>

              <div className="hero__byline">
                <img alt="John Byrne" height="44" src="/images/john-byrne.png" width="44" />
                <div>
                  <strong>John Byrne</strong>
                  <span>East Midlands, UK. Direct work, no agency layer.</span>
                </div>
              </div>
            </div>

            <div className="hero__stage">
              <WorkbenchStage activeTab={activeTab} onSelectTab={setActiveTab} />
            </div>
          </section>
        </div>
      </div>

      <div className="wrap">
        <main id="main">
          <section className="section" id="work" aria-labelledby="work-title">
            <div className="section__head">
              <div>
                <p className="eyebrow">What I do</p>
                <h2 id="work-title">Three ways businesses bring me in</h2>
              </div>
              <p className="section__sub">
                One person handles all three, so the advice you get comes from someone who still writes and runs the
                code.
              </p>
            </div>

            <div className="service-grid">
              {SERVICES.map((item) => (
                <article className="card service" id={item.id} key={item.id}>
                  <span className="tag">{item.tag}</span>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="section" id="experience" aria-labelledby="experience-title">
            <div className="section__head">
              <div>
                <p className="eyebrow">Previous work</p>
                <h2 id="experience-title">Systems and engagements I have delivered</h2>
              </div>
              <p className="section__sub">
                A cross-section of production software and consultancy work across commercial, operational, and
                engineering teams.
              </p>
            </div>

            <div className="work-grid">
              {PREVIOUS_WORK.map((item) => (
                <article className="card work-item" key={item.title}>
                  <span className="work-item__sector">{item.sector}</span>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                </article>
              ))}
            </div>

            <div className="labs-strip">
              <div className="labs-strip__copy">
                <span className="eyebrow">Noventis Labs</span>
                <p>
                  24 small browser experiments, algorithms, and simulations written from scratch to stay sharp.
                </p>
              </div>
              <div className="labs-strip__links">
                {LAB_HIGHLIGHTS.map((lab) => (
                  <Link className="lab-chip" key={lab.id} to={`/labs?pick=${lab.id}`}>
                    {lab.name}
                  </Link>
                ))}
                <Link className="btn btn--secondary" to="/labs">
                  Browse all 24
                </Link>
              </div>
            </div>
          </section>

          <section className="section" id="about" aria-labelledby="about-title">
            <div className="section__head">
              <div>
                <p className="eyebrow">About</p>
                <h2 id="about-title">John Byrne</h2>
              </div>
              <p className="section__sub">Software Engineer, AI Expert, Fractional CTO.</p>
            </div>

            <div className="about-grid">
              <aside className="about-aside">
                <div className="portrait-frame">
                  <img alt="John Byrne" height="280" src="/images/john-byrne.png" width="280" />
                </div>
                <div className="about-meta">
                  <strong>John Byrne</strong>
                  <span>East Midlands, UK</span>
                  <a
                    className="text-link"
                    href="https://www.linkedin.com/in/jmbyrne/"
                    rel="noreferrer"
                    target="_blank"
                  >
                    LinkedIn profile
                  </a>
                </div>
              </aside>

              <div className="about-body">
                <p className="about-lead">
                  I spent my career as a software engineer, then running engineering teams, then as a CTO. Through
                  Noventis Digital I point that experience at custom software, practical AI adoption, and technical
                  leadership for a small number of outside clients.
                </p>
                <p>
                  I came to AI after learning how software actually gets shipped and kept running in production, not the
                  other way round. Security, backups, deployment, and sensible running costs are part of every build. If
                  a project is not the right fit, I will say so early and point you towards someone better suited.
                </p>

                <div className="principles-grid" aria-label="How I work">
                  {WAYS_OF_WORKING.map((item) => (
                    <div className="principle" key={item.title}>
                      <h3>{item.title}</h3>
                      <p>{item.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="section" id="contact" aria-labelledby="contact-title">
            <div className="enq">
              <div className="enq__text">
                <p className="eyebrow">Contact</p>
                <h2 id="contact-title">Send a note</h2>
                <p>
                  A short message saying what you are trying to solve is plenty to start with. There is no obligation,
                  and it ends either with a clear next step or an honest recommendation for someone better suited.
                </p>
                <p>
                  Or email{' '}
                  <a className="text-link" href="mailto:hello@noventisdigital.co.uk">
                    hello@noventisdigital.co.uk
                  </a>{' '}
                  directly.
                </p>
              </div>

              {formState === 'sent' ? (
                <div className="card sent" ref={statusRef} role="status" tabIndex={-1}>
                  <span className="tag tag--ok">Sent</span>
                  <h3>Got it, thanks.</h3>
                  <p>I read every note myself and reply from hello@noventisdigital.co.uk.</p>
                </div>
              ) : (
                <form className="card form" onSubmit={handleContactSubmit}>
                  <div className="form-grid">
                    <label className="field">
                      <span>Name</span>
                      <input
                        autoComplete="name"
                        className="input"
                        id="contact-name"
                        name="name"
                        onChange={(event) => setName(event.target.value)}
                        required
                        type="text"
                        value={name}
                      />
                    </label>
                    <label className="field">
                      <span>Email</span>
                      <input
                        autoComplete="email"
                        className="input"
                        id="contact-email"
                        name="email"
                        onChange={(event) => setEmail(event.target.value)}
                        required
                        type="email"
                        value={email}
                      />
                    </label>
                    <label className="field field--wide">
                      <span>Company (optional)</span>
                      <input
                        autoComplete="organization"
                        className="input"
                        id="contact-company"
                        name="company"
                        onChange={(event) => setCompany(event.target.value)}
                        type="text"
                        value={company}
                      />
                    </label>
                    <label aria-hidden="true" className="field field--hidden">
                      <span>Website</span>
                      <input
                        autoComplete="off"
                        className="input"
                        name="website"
                        onChange={(event) => setWebsite(event.target.value)}
                        tabIndex={-1}
                        type="text"
                        value={website}
                      />
                    </label>
                    <label className="field field--wide">
                      <span>What are you trying to solve?</span>
                      <textarea
                        className="input"
                        id="contact-message"
                        name="message"
                        onChange={(event) => setMessage(event.target.value)}
                        required
                        rows={5}
                        value={message}
                      />
                    </label>
                  </div>

                  {formState === 'failed' ? (
                    <div className="status" ref={statusRef} role="alert" tabIndex={-1}>
                      <span className="tag tag--warn">Not sent</span>
                      <span>
                        That did not go through. Your message is still in the box above, so try again or email{' '}
                        <a className="text-link" href="mailto:hello@noventisdigital.co.uk">
                          hello@noventisdigital.co.uk
                        </a>
                        .
                      </span>
                    </div>
                  ) : null}

                  <div className="form-actions">
                    <button className="btn btn--primary" disabled={formState === 'sending'} type="submit">
                      {formState === 'sending' ? 'Sending...' : 'Send a note'}
                    </button>
                    <p className="form-note">
                      By sending this, you agree I can use your details to reply. See the{' '}
                      <Link className="text-link" to="/privacy">
                        privacy policy
                      </Link>
                      .
                    </p>
                  </div>
                </form>
              )}
            </div>
          </section>
        </main>

        <SiteFooter />
      </div>
    </div>
  )
}
