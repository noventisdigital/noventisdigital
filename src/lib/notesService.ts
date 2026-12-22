import type { NoteRecord, NoteStatus, SaveNoteInput } from '../types'
import { hasSupabase, supabase } from './supabase'

type NoteRow = {
  id: string
  slug: string
  title: string
  summary: string
  body_markdown: string
  status: NoteStatus
  published_at: string | null
  created_at: string
  updated_at: string
}

function mapNoteRow(row: NoteRow): NoteRecord {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary ?? '',
    bodyMarkdown: row.body_markdown ?? '',
    status: row.status === 'published' ? 'published' : 'draft',
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function slugifyNoteTitle(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function estimateReadingMinutes(markdown: string) {
  const words = markdown
    .replace(/[`*_#>\-[\]()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length
  return Math.max(1, Math.round(words / 220))
}

export async function listPublishedNotes(): Promise<NoteRecord[]> {
  if (!hasSupabase || !supabase) {
    return []
  }

  const { data, error } = await supabase
    .from('notes')
    .select('id, slug, title, summary, body_markdown, status, published_at, created_at, updated_at')
    .eq('status', 'published')
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('updated_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return ((data ?? []) as NoteRow[]).map(mapNoteRow)
}

export async function getNoteBySlug(slug: string): Promise<NoteRecord | null> {
  if (!hasSupabase || !supabase) {
    return null
  }

  const { data, error } = await supabase
    .from('notes')
    .select('id, slug, title, summary, body_markdown, status, published_at, created_at, updated_at')
    .eq('slug', slug)
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }

  return data ? mapNoteRow(data as NoteRow) : null
}

export async function isSignedInAdmin(): Promise<boolean> {
  if (!hasSupabase || !supabase) {
    return false
  }

  const { data: sessionData } = await supabase.auth.getSession()
  if (!sessionData.session) {
    return false
  }

  const { data, error } = await supabase.rpc('is_admin_user')
  if (error) {
    return false
  }
  return Boolean(data)
}

export async function listAdminNotes(): Promise<NoteRecord[]> {
  if (!hasSupabase || !supabase) {
    throw new Error('Supabase is not configured.')
  }

  const { data, error } = await supabase
    .from('notes')
    .select('id, slug, title, summary, body_markdown, status, published_at, created_at, updated_at')
    .order('updated_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return ((data ?? []) as NoteRow[]).map(mapNoteRow)
}

export async function createAdminNote(input: SaveNoteInput): Promise<NoteRecord> {
  if (!hasSupabase || !supabase) {
    throw new Error('Supabase is not configured.')
  }

  const cleanSlug = slugifyNoteTitle(input.slug || input.title)
  if (!cleanSlug) {
    throw new Error('Enter a title or URL slug before saving.')
  }

  const payload = {
    slug: cleanSlug,
    title: input.title.trim() || 'Untitled note',
    summary: input.summary.trim(),
    body_markdown: input.bodyMarkdown,
    status: input.status,
    published_at: input.status === 'published' ? new Date().toISOString() : null,
  }

  const { data, error } = await supabase
    .from('notes')
    .insert(payload)
    .select('id, slug, title, summary, body_markdown, status, published_at, created_at, updated_at')
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return mapNoteRow(data as NoteRow)
}

export async function updateAdminNote(
  id: string,
  input: SaveNoteInput,
  existingPublishedAt: string | null,
): Promise<NoteRecord> {
  if (!hasSupabase || !supabase) {
    throw new Error('Supabase is not configured.')
  }

  const cleanSlug = slugifyNoteTitle(input.slug || input.title)
  if (!cleanSlug) {
    throw new Error('Enter a valid URL slug (letters, numbers, and hyphens).')
  }

  const nextPublishedAt =
    input.status === 'published'
      ? existingPublishedAt ?? new Date().toISOString()
      : existingPublishedAt

  const { data, error } = await supabase
    .from('notes')
    .update({
      slug: cleanSlug,
      title: input.title.trim() || 'Untitled note',
      summary: input.summary.trim(),
      body_markdown: input.bodyMarkdown,
      status: input.status,
      published_at: nextPublishedAt,
    })
    .eq('id', id)
    .select('id, slug, title, summary, body_markdown, status, published_at, created_at, updated_at')
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return mapNoteRow(data as NoteRow)
}

export async function deleteAdminNote(id: string): Promise<void> {
  if (!hasSupabase || !supabase) {
    throw new Error('Supabase is not configured.')
  }

  const { error } = await supabase.from('notes').delete().eq('id', id)

  if (error) {
    throw new Error(error.message)
  }
}
