import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MarkdownContent } from '../components/MarkdownContent'
import { SiteFooter, SiteHeader } from '../components/SiteChrome'
import { formatDate } from '../lib/formatting'
import {
  estimateReadingMinutes,
  getNoteBySlug,
  isSignedInAdmin,
  listPublishedNotes,
} from '../lib/notesService'
import type { NoteRecord } from '../types'

export function NotesPage() {
  const { slug } = useParams<{ slug?: string }>()
  const [notes, setNotes] = useState<NoteRecord[]>([])
  const [activeNote, setActiveNote] = useState<NoteRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    let active = true
    void isSignedInAdmin().then((result) => {
      if (active) setIsAdmin(result)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true

    type NotesLoadResult =
      | { kind: 'single'; note: NoteRecord | null }
      | { kind: 'list'; list: NoteRecord[] }
      | null

    void Promise.resolve()
      .then(async (): Promise<NotesLoadResult> => {
        if (!active) return null
        setLoading(true)
        setError(null)
        if (slug) {
          const note = await getNoteBySlug(slug)
          return { kind: 'single', note }
        }
        const list = await listPublishedNotes()
        return { kind: 'list', list }
      })
      .then((result) => {
        if (!active || !result) return
        if (result.kind === 'single') {
          setActiveNote(result.note)
        } else {
          setNotes(result.list)
          setActiveNote(null)
        }
      })
      .catch((caught: unknown) => {
        if (!active) return
        setError(
          caught instanceof Error ? caught.message : 'Unable to load notes right now.',
        )
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [slug])

  useEffect(() => {
    if (slug && activeNote) {
      document.title = `${activeNote.title} | Notes | Noventis Digital`
      const desc = document.head.querySelector('meta[name="description"]')
      if (desc && activeNote.summary) {
        desc.setAttribute('content', activeNote.summary)
      }
    }
  }, [slug, activeNote])

  if (slug) {
    return (
      <div className="pub">
        <a className="skip" href="#main">
          Skip to content
        </a>
        <div className="wrap">
          <SiteHeader />

          <main className="note-detail-main" id="main">
            <div className="note-detail-top">
              <Link className="text-link" to="/notes">
                &larr; All notes
              </Link>
              {isAdmin && activeNote ? (
                <Link className="btn btn--ghost" to={`/admin/notes/${activeNote.id}`}>
                  Edit in admin
                </Link>
              ) : null}
            </div>

            {loading ? (
              <div className="card note-state">Loading note...</div>
            ) : error ? (
              <div className="card note-state">{error}</div>
            ) : !activeNote ? (
              <div className="card note-state">
                <h1>Note not found</h1>
                <p>This note may still be in draft or the link may have changed.</p>
                <Link className="btn btn--secondary" to="/notes">
                  Back to all notes
                </Link>
              </div>
            ) : (
              <article className="note-article">
                {activeNote.status === 'draft' ? (
                  <div className="note-draft-banner">
                    Draft preview. Only visible to you while signed in as admin.
                  </div>
                ) : null}

                <header className="note-article__head">
                  <p className="eyebrow">
                    Note · {formatDate(activeNote.publishedAt ?? activeNote.updatedAt)} ·{' '}
                    {estimateReadingMinutes(activeNote.bodyMarkdown)} min read
                  </p>
                  <h1>{activeNote.title}</h1>
                  {activeNote.summary ? (
                    <p className="lead">{activeNote.summary}</p>
                  ) : null}
                </header>

                <MarkdownContent source={activeNote.bodyMarkdown} />

                <aside className="card note-cta">
                  <div>
                    <strong>Dealing with something similar?</strong>
                    <p>
                      Send a short note about what is stuck. No obligation, and I will reply directly from
                      hello@noventisdigital.co.uk.
                    </p>
                  </div>
                  <a className="btn btn--primary" href="/#contact">
                    Send a note
                  </a>
                </aside>
              </article>
            )}
          </main>

          <SiteFooter />
        </div>
      </div>
    )
  }

  return (
    <div className="pub">
      <a className="skip" href="#main">
        Skip to content
      </a>

      <div className="hero-band">
        <div className="wrap">
          <SiteHeader />

          <section className="notes-hero" aria-labelledby="notes-title">
            <div className="notes-hero__copy">
              <p className="eyebrow">Notes</p>
              <h1 id="notes-title">Practical writing on software, AI, and running technology.</h1>
              <p className="lead">
                Short notes from real engineering and advisory work: when to build versus buy, how to get AI into daily
                use, and how to keep technical suppliers accountable.
              </p>
            </div>
            {isAdmin ? (
              <div className="notes-hero__admin">
                <Link className="btn btn--secondary" to="/admin/notes">
                  Manage notes in admin
                </Link>
              </div>
            ) : null}
          </section>
        </div>
      </div>

      <div className="wrap">
        <main className="notes-index-main" id="main">
          {loading ? (
            <div className="card note-state">Loading notes...</div>
          ) : error ? (
            <div className="card note-state">{error}</div>
          ) : notes.length ? (
            <div className="notes-list">
              {notes.map((note) => (
                <Link className="card note-row" key={note.id} to={`/notes/${note.slug}`}>
                  <div className="note-row__meta">
                    <span>{formatDate(note.publishedAt ?? note.updatedAt)}</span>
                    <span>{estimateReadingMinutes(note.bodyMarkdown)} min read</span>
                  </div>
                  <h2>{note.title}</h2>
                  {note.summary ? <p>{note.summary}</p> : null}
                </Link>
              ))}
            </div>
          ) : (
            <div className="card note-state">
              <h2>Notes are being prepared</h2>
              <p>
                Nothing is published here yet. In the meantime, explore the 24 interactive browser experiments in Labs
                or send a note directly.
              </p>
              <div className="hero__actions">
                <Link className="btn btn--secondary" to="/labs">
                  Browse Labs
                </Link>
                <a className="btn btn--primary" href="/#contact">
                  Send a note
                </a>
              </div>
            </div>
          )}
        </main>

        <SiteFooter />
      </div>
    </div>
  )
}
