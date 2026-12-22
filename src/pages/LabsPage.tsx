import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SiteFooter, SiteHeader } from '../components/SiteChrome'

type Experiment = {
  id: string
  name: string
  src: string
}

const EXPERIMENTS: Experiment[] = [
  { id: 'migrate', name: 'Spreadsheet to system', src: '/previews/migrate.html' },
  { id: 'cutover', name: 'Switching the database under traffic', src: '/previews/cutover.html' },
  { id: 'rag', name: 'Semantic search', src: '/previews/rag.html' },
  { id: 'pathfind', name: 'A* vs Dijkstra', src: '/previews/pathfind.html' },
  { id: 'cache', name: 'LRU cache', src: '/previews/cache.html' },
  { id: 'diffusion', name: 'Reaction-diffusion', src: '/previews/diffusion.html' },
  { id: 'orbit', name: 'Three bodies', src: '/previews/orbit.html' },
  { id: 'city', name: 'Code city', src: '/previews/city.html' },
  { id: 'system', name: 'Exploded system', src: '/previews/system.html' },
  { id: 'cars', name: 'Cars learn to drive', src: '/previews/cars.html' },
  { id: 'teach', name: 'Teach it a shape', src: '/previews/teach.html' },
  { id: 'balance', name: 'Keep it balanced', src: '/previews/balance.html' },
  { id: 'eventloop', name: 'The event loop', src: '/previews/eventloop.html' },
  { id: 'snake-learns', name: 'Snake learns', src: '/previews/snake-learns.html' },
  { id: 'portrait', name: 'Portrait in particles', src: '/previews/portrait.html' },
  { id: 'flock', name: 'Migration', src: '/previews/flock.html' },
  { id: 'wfc', name: 'Wave function collapse', src: '/previews/wfc.html' },
  { id: 'ast', name: 'Navigating the code universe', src: '/previews/ast.html' },
  { id: 'glyph', name: 'Morphing glyph', src: '/previews/glyph.html' },
  { id: 'snake', name: 'Snake playing itself', src: '/previews/snake.html' },
  { id: 'pacman', name: 'Pac-Man playing itself', src: '/previews/pacman.html' },
  { id: 'hacking', name: 'Terminal hack', src: '/previews/hacking.html' },
  { id: 'special', name: 'S.P.E.C.I.A.L.', src: '/previews/special.html' },
  { id: 'lockpick', name: 'Lockpicking', src: '/previews/lockpick.html' },
]

const LAST_KEY = 'noventis-labs-last'

function pickRandomExperiment(excludeId?: string | null): Experiment {
  if (typeof window === 'undefined') return EXPERIMENTS[0]
  let last = excludeId ?? null
  if (!last) {
    try {
      last = sessionStorage.getItem(LAST_KEY)
    } catch {
      // sessionStorage may be unavailable
    }
  }
  const pool = last ? EXPERIMENTS.filter((e) => e.id !== last) : EXPERIMENTS
  const choices = pool.length > 0 ? pool : EXPERIMENTS
  const chosen = choices[Math.floor(Math.random() * choices.length)]
  try {
    sessionStorage.setItem(LAST_KEY, chosen.id)
  } catch {
    // noop
  }
  return chosen
}

export function LabsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [fallbackPick, setFallbackPick] = useState<Experiment>(() => pickRandomExperiment())
  const requestedId = searchParams.get('pick')
  const pick = (requestedId ? EXPERIMENTS.find((e) => e.id === requestedId) : undefined) ?? fallbackPick

  const selectExperiment = useCallback(
    (exp: Experiment) => {
      setFallbackPick(exp)
      setSearchParams({ pick: exp.id }, { replace: true })
      try {
        sessionStorage.setItem(LAST_KEY, exp.id)
      } catch {
        // noop
      }
    },
    [setSearchParams],
  )

  const showAnother = useCallback(() => {
    selectExperiment(pickRandomExperiment(pick.id))
  }, [pick.id, selectExperiment])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (e.key === 'r' || e.key === 'R') {
        showAnother()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showAnother])

  const index = EXPERIMENTS.findIndex((e) => e.id === pick.id) + 1
  const itemNo = String(index).padStart(2, '0')

  return (
    <div className="pub">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="wrap">
        <SiteHeader />

        <main className="labs" id="main">
          <div className="labs__head">
            <div>
              <p className="eyebrow">
                Labs · {itemNo} of {String(EXPERIMENTS.length).padStart(2, '0')}
              </p>
              <h1>{pick.name}</h1>
            </div>
            <div className="labs-actions">
              <button className="btn btn--primary" onClick={showAnother} type="button">
                Random experiment
              </button>
              <a className="btn btn--ghost" href={pick.src} rel="noreferrer" target="_blank">
                Full screen
              </a>
              <span className="labs-hint">
                or press <kbd>R</kbd>
              </span>
            </div>
          </div>

          <figure className="wb labs-stage">
            <iframe
              className="labs-frame"
              key={pick.id}
              src={pick.src}
              title={`Noventis Labs experiment: ${pick.name}`}
            />
            <figcaption className="wb__foot">
              <span className="wb__caption">{pick.name} · written from scratch · runs live in your browser</span>
              <Link className="wb__open" to="/">
                Back to homepage
              </Link>
            </figcaption>
          </figure>

          <section aria-label="Choose an experiment" className="labs-picker">
            <div className="labs-picker__head">
              <span className="eyebrow">All {EXPERIMENTS.length} experiments</span>
              <p>Small tools, simulations, and visual algorithms I build to stay sharp.</p>
            </div>
            <div className="labs-chips">
              {EXPERIMENTS.map((exp) => {
                const active = exp.id === pick.id
                return (
                  <button
                    className={active ? 'lab-chip is-active' : 'lab-chip'}
                    key={exp.id}
                    onClick={() => selectExperiment(exp)}
                    type="button"
                  >
                    {exp.name}
                  </button>
                )
              })}
            </div>
          </section>
        </main>

        <SiteFooter />
      </div>
    </div>
  )
}
