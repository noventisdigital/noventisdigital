import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDate } from '../../lib/formatting.ts'
import {
  createAdminNote,
  deleteAdminNote,
  estimateReadingMinutes,
  listAdminNotes,
  slugifyNoteTitle,
  updateAdminNote,
} from '../../lib/notesService.ts'
import type { NoteRecord, NoteStatus } from '../../types.ts'
import { MarkdownContent } from '../MarkdownContent.tsx'

type NotesViewProps = {
  noteIdFromUrl: string | null
  onNavigateToList: () => void
  onNavigateToNote: (noteId: string) => void
}

type StatusFilter = 'all' | 'draft' | 'published'
type EditorMode = 'write' | 'split' | 'preview'

export function NotesView({
  noteIdFromUrl,
  onNavigateToList,
  onNavigateToNote,
}: NotesViewProps) {
  const [notes, setNotes] = useState<NoteRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [editorMode, setEditorMode] = useState<EditorMode>('split')

  const [isCreating, setIsCreating] = useState(noteIdFromUrl === 'new')
  const [selectedId, setSelectedId] = useState<string | null>(
    noteIdFromUrl && noteIdFromUrl !== 'new' ? noteIdFromUrl : null,
  )

  const [draftTitle, setDraftTitle] = useState('')
  const [draftSlug, setDraftSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [draftSummary, setDraftSummary] = useState('')
  const [draftBody, setDraftBody] = useState('')
  const [draftStatus, setDraftStatus] = useState<NoteStatus>('draft')

  const loadEditorFromNote = useCallback((note: NoteRecord) => {
    setIsCreating(false)
    setSelectedId(note.id)
    setDraftTitle(note.title)
    setDraftSlug(note.slug)
    setSlugTouched(true)
    setDraftSummary(note.summary)
    setDraftBody(note.bodyMarkdown)
    setDraftStatus(note.status)
    setConfirmDelete(false)
  }, [])

  const startNewNote = useCallback(() => {
    setIsCreating(true)
    setSelectedId(null)
    setDraftTitle('')
    setDraftSlug('')
    setSlugTouched(false)
    setDraftSummary('')
    setDraftBody('')
    setDraftStatus('draft')
    setConfirmDelete(false)
    setError(null)
    setNotice(null)
    onNavigateToNote('new')
  }, [onNavigateToNote])

  const fetchNotes = useCallback(async () => {
    const next = await listAdminNotes()
    setNotes(next)
    return next
  }, [])

  useEffect(() => {
    let active = true

    void Promise.resolve()
      .then(() => {
        if (!active) return null
        setLoading(true)
        setError(null)
        return listAdminNotes()
      })
      .then((next) => {
        if (!active || !next) return
        setNotes(next)

        if (noteIdFromUrl === 'new') {
          setIsCreating(true)
          setSelectedId(null)
          return
        }

        const matched =
          (noteIdFromUrl ? next.find((n) => n.id === noteIdFromUrl) : null) ??
          next[0] ??
          null

        if (matched) {
          loadEditorFromNote(matched)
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
  }, [loadEditorFromNote, noteIdFromUrl])

  const selectedNote = useMemo(
    () => (selectedId ? notes.find((n) => n.id === selectedId) ?? null : null),
    [notes, selectedId],
  )

  const filteredNotes = useMemo(() => {
    if (filter === 'all') return notes
    return notes.filter((note) => note.status === filter)
  }, [notes, filter])

  const draftCount = useMemo(
    () => notes.filter((n) => n.status === 'draft').length,
    [notes],
  )
  const publishedCount = notes.length - draftCount

  const isDirty = useMemo(() => {
    if (isCreating) {
      return Boolean(draftTitle.trim() || draftSummary.trim() || draftBody.trim())
    }
    if (!selectedNote) return false
    return (
      draftTitle !== selectedNote.title ||
      draftSlug !== selectedNote.slug ||
      draftSummary !== selectedNote.summary ||
      draftBody !== selectedNote.bodyMarkdown ||
      draftStatus !== selectedNote.status
    )
  }, [isCreating, selectedNote, draftTitle, draftSlug, draftSummary, draftBody, draftStatus])

  const handleSelectNote = (note: NoteRecord) => {
    if (isDirty && !window.confirm('Discard unsaved edits to the current note?')) {
      return
    }
    setError(null)
    setNotice(null)
    loadEditorFromNote(note)
    onNavigateToNote(note.id)
  }

  const handleTitleChange = (value: string) => {
    setDraftTitle(value)
    if (!slugTouched) {
      setDraftSlug(slugifyNoteTitle(value))
    }
  }

  const persistNote = useCallback(
    async (statusOverride?: NoteStatus) => {
      const targetStatus = statusOverride ?? draftStatus
      setSaving(true)
      setError(null)
      setNotice(null)

      try {
        const input = {
          title: draftTitle,
          slug: draftSlug || slugifyNoteTitle(draftTitle),
          summary: draftSummary,
          bodyMarkdown: draftBody,
          status: targetStatus,
        }

        const saved = isCreating || !selectedNote
          ? await createAdminNote(input)
          : await updateAdminNote(selectedNote.id, input, selectedNote.publishedAt)

        const refreshed = await fetchNotes()
        const latest = refreshed.find((n) => n.id === saved.id) ?? saved
        loadEditorFromNote(latest)
        onNavigateToNote(latest.id)

        if (statusOverride === 'published') {
          setNotice(`Published "${latest.title}" at /notes/${latest.slug}.`)
        } else if (statusOverride === 'draft') {
          setNotice(`Moved "${latest.title}" back to drafts.`)
        } else {
          setNotice(`Saved "${latest.title}".`)
        }
      } catch (caught) {
        setError(
          caught instanceof Error ? caught.message : 'Unable to save note right now.',
        )
      } finally {
        setSaving(false)
      }
    },
    [
      draftBody,
      draftSlug,
      draftStatus,
      draftSummary,
      draftTitle,
      fetchNotes,
      isCreating,
      loadEditorFromNote,
      onNavigateToNote,
      selectedNote,
    ],
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (!saving && (isCreating || selectedNote)) {
          void persistNote()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isCreating, persistNote, saving, selectedNote])

  const handleDelete = async () => {
    if (!selectedNote) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    setDeleting(true)
    setError(null)
    setNotice(null)
    try {
      const deletedTitle = selectedNote.title
      await deleteAdminNote(selectedNote.id)
      const remaining = await fetchNotes()
      setConfirmDelete(false)
      if (remaining[0]) {
        loadEditorFromNote(remaining[0])
        onNavigateToNote(remaining[0].id)
      } else {
        setIsCreating(false)
        setSelectedId(null)
        onNavigateToList()
      }
      setNotice(`Deleted "${deletedTitle}".`)
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Unable to delete note right now.',
      )
    } finally {
      setDeleting(false)
    }
  }

  const wordCount = useMemo(() => {
    return draftBody
      .trim()
      .split(/\s+/)
      .filter(Boolean).length
  }, [draftBody])
  const readingMinutes = estimateReadingMinutes(draftBody)
  const cleanPreviewSlug = slugifyNoteTitle(draftSlug || draftTitle)

  return (
    <section className="notes-admin">
      <div className="detail-card notes-admin-head">
        <div>
          <p className="eyebrow">Publishing</p>
          <h2>Notes</h2>
          <p className="admin-stage-note">
            Write in Markdown, preview live, and publish straight to /notes without redeploying.
          </p>
        </div>
        <div className="admin-stage-actions">
          <Link className="ghost-button" to="/notes">
            View /notes
          </Link>
          <button
            className="primary-button"
            onClick={startNewNote}
            type="button"
          >
            New note
          </button>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}
      {notice ? <div className="notice-banner">{notice}</div> : null}

      <div className="notes-admin-grid">
        <aside className="list-card notes-admin-rail">
          <div className="notes-filter-bar" role="tablist" aria-label="Filter notes">
            <button
              className={`notes-filter-pill ${filter === 'all' ? 'is-active' : ''}`}
              onClick={() => setFilter('all')}
              type="button"
            >
              All ({notes.length})
            </button>
            <button
              className={`notes-filter-pill ${filter === 'draft' ? 'is-active' : ''}`}
              onClick={() => setFilter('draft')}
              type="button"
            >
              Drafts ({draftCount})
            </button>
            <button
              className={`notes-filter-pill ${filter === 'published' ? 'is-active' : ''}`}
              onClick={() => setFilter('published')}
              type="button"
            >
              Live ({publishedCount})
            </button>
          </div>

          {loading ? (
            <div className="loading-panel">Loading notes...</div>
          ) : filteredNotes.length ? (
            <div className="quote-list">
              {filteredNotes.map((note) => {
                const isActive = !isCreating && note.id === selectedId
                return (
                  <button
                    className={`quote-list-item ${isActive ? 'is-active' : ''}`}
                    key={note.id}
                    onClick={() => handleSelectNote(note)}
                    type="button"
                  >
                    <span className="quote-list-topline">
                      <span className="quote-list-title">{note.title}</span>
                      <span
                        className={`status-pill ${
                          note.status === 'published' ? 'is-green' : 'is-amber'
                        }`}
                      >
                        {note.status === 'published' ? 'Live' : 'Draft'}
                      </span>
                    </span>
                    <span className="quote-list-meta">
                      <span>/notes/{note.slug}</span>
                      <span>{formatDate(note.updatedAt)}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="empty-state">No notes match this filter.</div>
          )}
        </aside>

        <div className="detail-card notes-editor-card">
          {!isCreating && !selectedNote && !loading ? (
            <div className="empty-state">
              Select a note on the left or create a new draft.
            </div>
          ) : (
            <>
              <div className="notes-editor-toolbar">
                <div className="notes-editor-status">
                  <span
                    className={`status-pill ${
                      draftStatus === 'published' ? 'is-green' : 'is-amber'
                    }`}
                  >
                    {isCreating
                      ? 'New draft'
                      : draftStatus === 'published'
                        ? 'Published'
                        : 'Draft'}
                  </span>
                  {isDirty ? (
                    <span className="notes-dirty-flag">Unsaved changes</span>
                  ) : null}
                </div>

                <div className="notes-mode-switch" role="tablist" aria-label="Editor view">
                  <button
                    className={`notes-mode-btn ${editorMode === 'write' ? 'is-active' : ''}`}
                    onClick={() => setEditorMode('write')}
                    type="button"
                  >
                    Write
                  </button>
                  <button
                    className={`notes-mode-btn ${editorMode === 'split' ? 'is-active' : ''}`}
                    onClick={() => setEditorMode('split')}
                    type="button"
                  >
                    Split
                  </button>
                  <button
                    className={`notes-mode-btn ${editorMode === 'preview' ? 'is-active' : ''}`}
                    onClick={() => setEditorMode('preview')}
                    type="button"
                  >
                    Preview
                  </button>
                </div>
              </div>

              <div className="notes-meta-fields">
                <label className="field-block">
                  <span>Title</span>
                  <input
                    onChange={(event) => handleTitleChange(event.target.value)}
                    placeholder="Short, plain headline"
                    type="text"
                    value={draftTitle}
                  />
                </label>

                <div className="notes-meta-row">
                  <label className="field-block">
                    <span>URL slug (/notes/...)</span>
                    <input
                      onChange={(event) => {
                        setSlugTouched(true)
                        setDraftSlug(event.target.value)
                      }}
                      placeholder="build-vs-saas"
                      type="text"
                      value={draftSlug}
                    />
                  </label>
                  <label className="field-block">
                    <span>One-line summary</span>
                    <input
                      onChange={(event) => setDraftSummary(event.target.value)}
                      placeholder="Shown on the /notes index and page description"
                      type="text"
                      value={draftSummary}
                    />
                  </label>
                </div>
              </div>

              <div className={`notes-workspace is-${editorMode}`}>
                {editorMode !== 'preview' ? (
                  <div className="notes-write-pane">
                    <textarea
                      aria-label="Note body in Markdown"
                      className="notes-textarea"
                      onChange={(event) => setDraftBody(event.target.value)}
                      placeholder="Write in plain Markdown (## headings, **bold**, lists, links)..."
                      rows={18}
                      value={draftBody}
                    />
                    <div className="notes-write-meta">
                      <span>
                        {wordCount} words · {readingMinutes} min read
                      </span>
                      <span>Ctrl/Cmd + S to save</span>
                    </div>
                  </div>
                ) : null}

                {editorMode !== 'write' ? (
                  <div className="notes-preview-pane">
                    <div className="notes-preview-head">
                      <span className="eyebrow">Live preview</span>
                      {cleanPreviewSlug ? (
                        <span className="notes-preview-slug">/notes/{cleanPreviewSlug}</span>
                      ) : null}
                    </div>
                    <h3 className="notes-preview-title">
                      {draftTitle.trim() || 'Untitled note'}
                    </h3>
                    {draftSummary.trim() ? (
                      <p className="notes-preview-summary">{draftSummary}</p>
                    ) : null}
                    <MarkdownContent
                      className="md-prose md-prose--dark"
                      source={draftBody || '*Start writing to preview your note...*'}
                    />
                  </div>
                ) : null}
              </div>

              <div className="notes-editor-footer">
                <div className="admin-stage-actions">
                  <button
                    className="primary-button"
                    disabled={saving || deleting}
                    onClick={() => void persistNote()}
                    type="button"
                  >
                    {saving ? 'Saving...' : 'Save changes'}
                  </button>

                  {draftStatus === 'published' ? (
                    <button
                      className="ghost-button"
                      disabled={saving || deleting}
                      onClick={() => void persistNote('draft')}
                      type="button"
                    >
                      Unpublish
                    </button>
                  ) : (
                    <button
                      className="ghost-button"
                      disabled={saving || deleting}
                      onClick={() => void persistNote('published')}
                      type="button"
                    >
                      Save &amp; publish
                    </button>
                  )}

                  {!isCreating && selectedNote ? (
                    <Link
                      className="ghost-button"
                      target="_blank"
                      to={`/notes/${selectedNote.slug}`}
                    >
                      {selectedNote.status === 'published' ? 'Open live' : 'Preview page'}
                    </Link>
                  ) : null}
                </div>

                {!isCreating && selectedNote ? (
                  <div className="admin-stage-actions">
                    {confirmDelete ? (
                      <button
                        className="ghost-button"
                        onClick={() => setConfirmDelete(false)}
                        type="button"
                      >
                        Cancel
                      </button>
                    ) : null}
                    <button
                      className="ghost-button notes-delete-btn"
                      disabled={saving || deleting}
                      onClick={() => void handleDelete()}
                      type="button"
                    >
                      {deleting
                        ? 'Deleting...'
                        : confirmDelete
                          ? 'Confirm delete'
                          : 'Delete'}
                    </button>
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
