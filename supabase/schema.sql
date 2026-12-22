create extension if not exists pgcrypto;

create table if not exists public.client_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default 'Client',
  company text not null default 'Client account',
  role text not null default 'Client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  client_name text not null,
  client_company text not null,
  client_email text not null,
  title text not null,
  summary text not null default '',
  status text not null default 'Awaiting approval',
  valid_until date,
  timeline text not null default 'TBC',
  notes text not null default '',
  contact_email text not null default 'hello@noventisdigital.co.uk',
  scope text[] not null default '{}',
  line_items jsonb not null default '[]'::jsonb,
  milestones jsonb not null default '[]'::jsonb,
  documents jsonb not null default '[]'::jsonb,
  total_amount numeric(10, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.portal_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id) on delete cascade,
  subject_user_id uuid references auth.users(id) on delete set null,
  scope text not null check (scope in ('client_portal', 'admin_console')),
  event_type text not null,
  route text,
  quote_id uuid references public.quotes(id) on delete set null,
  document_path text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists portal_audit_logs_actor_created_at_idx
on public.portal_audit_logs (actor_user_id, created_at desc);

create index if not exists portal_audit_logs_scope_created_at_idx
on public.portal_audit_logs (scope, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_admin_user(target_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where id = coalesce(target_user_id, auth.uid())
  );
$$;

grant execute on function public.is_admin_user(uuid) to authenticated, service_role;

drop trigger if exists client_profiles_set_updated_at on public.client_profiles;

create trigger client_profiles_set_updated_at
before update on public.client_profiles
for each row
execute function public.set_updated_at();

drop trigger if exists quotes_set_updated_at on public.quotes;

create trigger quotes_set_updated_at
before update on public.quotes
for each row
execute function public.set_updated_at();

create or replace function public.handle_auth_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.client_profiles (
    id,
    email,
    full_name,
    company,
    role
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, 'client'), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'company', new.raw_user_meta_data ->> 'organisation', 'Client account'),
    coalesce(new.raw_user_meta_data ->> 'role', 'Client')
  )
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = excluded.full_name,
    company = excluded.company,
    role = excluded.role;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_auth_user_profile();

insert into public.client_profiles (
  id,
  email,
  full_name,
  company,
  role
)
select
  users.id,
  coalesce(users.email, ''),
  coalesce(users.raw_user_meta_data ->> 'full_name', users.raw_user_meta_data ->> 'name', split_part(coalesce(users.email, 'client'), '@', 1)),
  coalesce(users.raw_user_meta_data ->> 'company', users.raw_user_meta_data ->> 'organisation', 'Client account'),
  coalesce(users.raw_user_meta_data ->> 'role', 'Client')
from auth.users as users
on conflict (id) do update
set
  email = excluded.email,
  full_name = excluded.full_name,
  company = excluded.company,
  role = excluded.role;

alter table public.client_profiles enable row level security;
alter table public.quotes enable row level security;
alter table public.admin_users enable row level security;
alter table public.portal_audit_logs enable row level security;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'client-documents',
  'client-documents',
  false,
  10485760,
  array['application/pdf']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Clients can view own profile" on public.client_profiles;
drop policy if exists "Clients can update own profile" on public.client_profiles;
drop policy if exists "Service role can manage profiles" on public.client_profiles;
drop policy if exists "Admins can view own admin record" on public.admin_users;
drop policy if exists "Service role can manage admin records" on public.admin_users;
drop policy if exists "Admins can view audit logs" on public.portal_audit_logs;
drop policy if exists "Authenticated users can insert own audit logs" on public.portal_audit_logs;
drop policy if exists "Service role can manage audit logs" on public.portal_audit_logs;

create policy "Clients can view own profile"
on public.client_profiles
for select
using (auth.uid() = id);

create policy "Clients can update own profile"
on public.client_profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Service role can manage profiles"
on public.client_profiles
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

create policy "Admins can view own admin record"
on public.admin_users
for select
using (auth.uid() = id);

create policy "Service role can manage admin records"
on public.admin_users
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

drop policy if exists "Clients can view own quotes" on public.quotes;
drop policy if exists "Service role can manage quotes" on public.quotes;
drop policy if exists "Clients can view own storage documents" on storage.objects;
drop policy if exists "Service role can manage storage documents" on storage.objects;

create policy "Clients can view own quotes"
on public.quotes
for select
using (auth.uid() = auth_user_id);

create policy "Service role can manage quotes"
on public.quotes
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

create policy "Admins can view audit logs"
on public.portal_audit_logs
for select
using (public.is_admin_user());

create policy "Authenticated users can insert own audit logs"
on public.portal_audit_logs
for insert
to authenticated
with check (
  auth.uid() = actor_user_id
  and (
    scope = 'client_portal'
    or public.is_admin_user()
  )
  and (
    subject_user_id is null
    or subject_user_id = actor_user_id
    or public.is_admin_user()
  )
);

create policy "Service role can manage audit logs"
on public.portal_audit_logs
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

create policy "Clients can view own storage documents"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'client-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Admins can read all client-documents" on storage.objects;

create policy "Admins can read all client-documents"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'client-documents'
  and public.is_admin_user()
);

drop policy if exists "Clients can read their visible invoice PDFs" on storage.objects;

create policy "Clients can read their visible invoice PDFs"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'client-documents'
  and exists (
    select 1
    from public.invoices i
    where i.pdf_path = storage.objects.name
      and i.auth_user_id = auth.uid()
      and i.visible_to_client = true
  )
);

create policy "Service role can manage storage documents"
on storage.objects
for all
to service_role
using (bucket_id = 'client-documents')
with check (bucket_id = 'client-documents');

create table if not exists public.client_uploads (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  quote_id uuid references public.quotes(id) on delete set null,
  file_path text not null,
  file_name text not null,
  file_size bigint,
  content_type text,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists client_uploads_auth_user_id_created_at_idx
on public.client_uploads (auth_user_id, created_at desc);

alter table public.client_uploads enable row level security;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'client-uploads',
  'client-uploads',
  false,
  26214400,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Clients can view own uploads" on public.client_uploads;
drop policy if exists "Clients can insert own uploads" on public.client_uploads;
drop policy if exists "Admins can view all uploads" on public.client_uploads;
drop policy if exists "Service role can manage client uploads" on public.client_uploads;

create policy "Clients can view own uploads"
on public.client_uploads
for select
to authenticated
using (auth.uid() = auth_user_id);

create policy "Clients can insert own uploads"
on public.client_uploads
for insert
to authenticated
with check (auth.uid() = auth_user_id);

create policy "Admins can view all uploads"
on public.client_uploads
for select
to authenticated
using (public.is_admin_user());

create policy "Service role can manage client uploads"
on public.client_uploads
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

drop policy if exists "Clients can upload to own client-uploads folder" on storage.objects;
drop policy if exists "Clients can read own client-uploads" on storage.objects;
drop policy if exists "Admins can read all client-uploads" on storage.objects;
drop policy if exists "Service role can manage client-uploads storage" on storage.objects;

create policy "Clients can upload to own client-uploads folder"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'client-uploads'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Clients can read own client-uploads"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'client-uploads'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Admins can read all client-uploads"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'client-uploads'
  and public.is_admin_user()
);

create policy "Service role can manage client-uploads storage"
on storage.objects
for all
to service_role
using (bucket_id = 'client-uploads')
with check (bucket_id = 'client-uploads');

comment on table public.client_profiles is 'Client directory rows used by the Noventis Digital portal.';
comment on table public.quotes is 'Client-facing quote records surfaced in the Noventis Digital portal.';
comment on table public.admin_users is 'Users allowed to access the Noventis admin console.';
comment on table public.portal_audit_logs is 'Audit trail for client portal activity and admin console actions.';
comment on table public.client_uploads is 'Files uploaded by portal clients back to Noventis.';
create sequence if not exists public.invoices_sequence start 1;

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text unique,
  invoice_sequence integer unique,
  auth_user_id uuid references auth.users(id) on delete set null,
  client_name text not null,
  client_company text not null,
  client_email text not null,
  billing_email text,
  issue_date date not null default current_date,
  due_date date not null,
  line_items jsonb not null default '[]'::jsonb,
  notes text not null default '',
  terms text not null default 'Payment due within 14 days of invoice date.',
  subtotal numeric(10, 2) not null default 0,
  total_amount numeric(10, 2) not null default 0,
  currency text not null default 'GBP',
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'cancelled')),
  visible_to_client boolean not null default false,
  pdf_path text,
  sent_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists invoices_auth_user_id_created_at_idx
on public.invoices (auth_user_id, created_at desc);

create index if not exists invoices_status_idx
on public.invoices (status);

create or replace function public.assign_invoice_number()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.invoice_sequence is null then
    new.invoice_sequence := nextval('public.invoices_sequence');
  end if;
  new.invoice_number := 'NOV-' || lpad(new.invoice_sequence::text, 4, '0');
  return new;
end;
$$;

drop trigger if exists invoices_assign_number on public.invoices;
create trigger invoices_assign_number
before insert on public.invoices
for each row
execute function public.assign_invoice_number();

drop trigger if exists invoices_set_updated_at on public.invoices;
create trigger invoices_set_updated_at
before update on public.invoices
for each row
execute function public.set_updated_at();

alter table public.invoices enable row level security;

drop policy if exists "Clients can view own visible invoices" on public.invoices;
drop policy if exists "Service role can manage invoices" on public.invoices;

create policy "Clients can view own visible invoices"
on public.invoices
for select
to authenticated
using (auth.uid() = auth_user_id and visible_to_client = true);

create policy "Service role can manage invoices"
on public.invoices
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

comment on table public.invoices is 'UK GBP invoices issued to portal clients. Sequential numbering enforced by trigger.';

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  summary text not null default '',
  body_markdown text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notes_status_published_idx
on public.notes (status, published_at desc nulls last, updated_at desc);

drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at
before update on public.notes
for each row
execute function public.set_updated_at();

grant select on public.notes to anon, authenticated;
grant insert, update, delete on public.notes to authenticated;

alter table public.notes enable row level security;

drop policy if exists "Public can view published notes" on public.notes;
drop policy if exists "Authenticated can view published or admin notes" on public.notes;
drop policy if exists "Admins can manage all notes" on public.notes;
drop policy if exists "Admins can insert notes" on public.notes;
drop policy if exists "Admins can update notes" on public.notes;
drop policy if exists "Admins can delete notes" on public.notes;
drop policy if exists "Service role can manage notes" on public.notes;

create policy "Public can view published notes"
on public.notes
for select
to anon
using (status = 'published');

create policy "Authenticated can view published or admin notes"
on public.notes
for select
to authenticated
using (status = 'published' or (select public.is_admin_user()));

create policy "Admins can insert notes"
on public.notes
for insert
to authenticated
with check ((select public.is_admin_user()));

create policy "Admins can update notes"
on public.notes
for update
to authenticated
using ((select public.is_admin_user()))
with check ((select public.is_admin_user()));

create policy "Admins can delete notes"
on public.notes
for delete
to authenticated
using ((select public.is_admin_user()));

comment on table public.notes is 'Long-form essays and field notes edited in /admin/notes and published at /notes.';

-- Initial 10 draft notes (idempotent: never overwrites edits once seeded).
insert into public.notes (slug, title, summary, body_markdown, status)
values
  (
    'build-vs-saas',
    'When to build an internal tool, and when to keep paying for SaaS',
    'A practical test for deciding when a monthly subscription is fine and when bespoke software pays back.',
    $note1$Most established businesses end up paying for far more software than they realise. A CRM for sales, a separate quoting tool, a booking calendar, a reporting add-on, and two or three connectors trying to keep them all in sync. Individually none of those invoices look fatal. Together they add up to tens of thousands of pounds a year, and staff still spend half their week exporting CSVs between them.

That does not mean you should build everything yourself. You should almost never build accounting software, payroll, email, or standard HR systems. Those problems are well understood, heavily regulated, and cheap to rent from specialists who keep up with HMRC rules and edge cases for a living.

Building starts to pay back when a piece of software sits right on top of how your business actually makes money, and off-the-shelf tools force your staff to work backwards. Three signs usually give it away:

1. **Per-seat pricing punishes growth.** You want twenty operational staff to log updates or view status, so a £45-per-seat licence turns a simple internal workflow into a £10,000 annual bill.
2. **You only use ten percent of the product.** You are paying for an enterprise suite because you need one specific scheduling rule, approval step, or pricing calculation, and everything else is clutter your team ignores.
3. **The real process lives in spreadsheets around the tool.** When staff export data out of a paid system every Monday morning to do the actual work in Excel, the subscription is not solving the problem.

Modern web stacks and sensible tooling have dropped the cost of building focused internal software sharply. A clean, owned tool that does one job well, fits your exact workflow, and runs on modest cloud hosting often pays back inside its first year and stops your costs climbing every time you hire.

The rule I use is straightforward: rent commodity plumbing, build the workflows that are specific to your operation, and be honest when a £40 subscription is genuinely the cheaper option.$note1$,
    'draft'
  ),
  (
    'why-ai-pilots-stall',
    'Why most SME AI pilots stall after week two',
    'Demos work on clean examples. Daily operations do not. Here is what separates a pilot nobody opens from software staff rely on.',
    $note2$A lot of businesses I speak to have already paid for an AI pilot or spent a few afternoons testing tools. The demo looked promising. Someone pasted a tidy PDF into a chat window, got a neat summary back, and everyone agreed there was something in it. Three weeks later, nobody on the team is using it.

This happens for boring, predictable reasons rather than a lack of ambition.

First, **a separate chat box asks staff to change their habits**. If an operations coordinator already works out of an inbox, a booking system, and a shared folder, opening a fourth browser tab to copy-paste text and prompt a model adds friction. On a busy Tuesday morning, people fall back to what they already know.

Second, **real business data is messy**. Demo inputs are clean. Real supplier sheets have trailing spaces, mixed date formats, missing fields, scanned attachments, and odd exceptions from long-standing customers. The first time an AI tool silently invents a figure or drops an edge case, staff stop trusting it and go back to doing the job by hand.

Third, **nobody owns what happens when it gets something wrong**. Without a clear review step for low-confidence cases, basic logging, and a way to check output quality over time, a pilot stays a toy.

Getting AI into daily use looks much less dramatic than a keynote slide. Pick one repetitive task that staff already dislike, such as reading inbound enquiries, extracting fields from supplier documents, or drafting routine status summaries. Wire it directly into the workflow they already use, put a clear quarantine or human approval step on anything uncertain, and log every run so you can see where it helps and where it slips.

When AI lands properly inside a business, it rarely feels like "AI transformation". It just feels like a tedious part of the week quietly disappeared.$note2$,
    'draft'
  ),
  (
    'first-two-weeks-fractional-cto',
    'What a part-time CTO actually checks in the first two weeks',
    'Before writing a roadmap, there are five operational basics worth checking in any company without a full-time CTO.',
    $note3$When a managing director brings in a part-time CTO, they often expect a long strategy document at the end of month one. In practice, the highest-value work in the first two weeks is much closer to a mechanical inspection.

Before talking about new features, replatforming, or AI, I look at five things:

1. **Ownership of the keys.** Does the company directly own its domain registrar account, DNS, cloud hosting, source code repositories, and payment gateways, or are they sitting under an agency or an ex-employee's email address?
2. **Backups and recovery.** Are databases and critical files backed up automatically, off the main server, and has anyone actually tested restoring one? A backup nobody has restored is an assumption, not a safeguard.
3. **Single points of failure.** Which systems, spreadsheets, or servers would stall the business if one person were off sick for two weeks?
4. **Supplier and subscription value.** What is currently being paid each month across SaaS licences, hosting, and agency retainers, and what has actually been delivered over the last six months?
5. **The real bottleneck.** Talking to the people doing the day-to-day operational work, not only the leadership team, to see where hours are genuinely being lost.

None of this requires six weeks of workshops. Most of it can be mapped in a few days of reading invoices, inspecting accounts, and sitting alongside staff while they work.

Once those basics are clear, technical priorities stop being guesswork. You know what is fragile, what is wasted spend, what an agency needs to be challenged on, and which one or two software improvements will actually make the business calmer and faster.$note3$,
    'draft'
  ),
  (
    'replacing-the-critical-spreadsheet',
    'The hidden cost of the spreadsheet nobody dares to touch',
    'Almost every growing SME runs part of the business on one fragile workbook. Here is how to replace it without disrupting the team.',
    $note4$If you run a company of twenty to two hundred people, there is a strong chance part of your operation depends on a single Excel workbook. It started cleanly five years ago. Since then it has picked up fourteen tabs, fragile formulas, colour-coded notes, and an unspoken rule that nobody sorts column G because it broke invoicing in 2023.

Spreadsheets are brilliant for exploring numbers and proving a process works. They are poor long-term databases. There is no real access control, no audit trail of who changed a cell, no validation when someone pastes text into a date field, and no easy way for five people to work safely at once.

The real cost is rarely just the hours spent maintaining it. It is the risk sitting underneath it: quiet formula errors, slow quoting, and complete dependence on the one person who remembers how the tabs connect.

The mistake companies make when trying to move off a critical spreadsheet is jumping straight to a huge, expensive software rewrite that tries to solve every department's wishlist at once. That drags on for nine months and still misses the small quirks the team relies on.

A safer approach is incremental:

- Map the exact inputs, outputs, and edge cases of the current workbook.
- Build a focused replacement that imports real data and flags bad rows instead of silently breaking.
- Run the new tool alongside the spreadsheet for a short overlap period so staff can verify that every figure matches.
- Switch over once the team trusts the numbers, and keep the spreadsheet as a read-only archive.

Replacing a critical spreadsheet should feel uneventful. If the team barely notices the handover except that Monday morning takes twenty minutes instead of three hours, the build did its job.$note4$,
    'draft'
  ),
  (
    'challenging-an-agency-quote',
    'Five questions to ask an agency when nobody on your team writes code',
    'You do not need to be a software engineer to tell a grounded technical proposal from an expensive fog.',
    $note5$Managing directors without a technical co-founder or CTO are put in an awkward position when buying software. An agency presents a polished deck, quotes £45,000 for "discovery and phase one", and uses enough architectural jargon that pushing back feels risky.

You do not need to read code to protect your company. Five plain questions usually tell you everything you need to know about how a supplier works:

1. **Will the source code, domains, and cloud accounts sit in our own accounts from day one?** If the answer is hesitant or tied to their proprietary platform, think twice. You are paying for the work; you should own the result.
2. **Who specifically will write the code?** Senior partners often run the sales call while junior developers deliver the build. Ask to meet the engineer who will actually do the work.
3. **What will be working in front of us inside the first two weeks?** Beware of multi-month discovery phases that only produce wireframes and slide decks. Early working software surfaces misunderstandings cheaply.
4. **What are the ongoing running costs once you hand it over?** Ask for an itemised estimate of hosting, third-party APIs, licences, and maintenance before you sign, not after launch.
5. **If we parted ways next year, how easily could another competent engineer pick this up?** Good suppliers use mainstream technologies, automated deployments, and plain documentation. They keep you because the work is good, not because leaving is painful.

Good agencies welcome these questions because they already work that way. If a supplier gets defensive or hides behind complexity, that tells you far more than their case studies ever will.$note5$,
    'draft'
  ),
  (
    'own-your-keys',
    'Own your domains, your code, and your cloud account',
    'Three accounts every business should control directly, before a supplier relationship turns awkward.',
    $note6$One of the most avoidable headaches I see in SMEs has nothing to do with clever engineering. It is discovering, usually right when a website goes down or an agency relationship ends, that the business does not actually hold admin access to its own infrastructure.

Three accounts matter above everything else:

- **Your domain registrar and DNS.** Whoever controls DNS controls your website and your company email. It should be registered in your company's name, paid on your company card, with a director holding primary admin access.
- **Your source code repository.** Whether it is GitHub, GitLab, or Bitbucket, the organisation account should belong to your business. Agencies and contractors get invited in as collaborators and removed cleanly when an engagement finishes.
- **Your cloud and database accounts.** AWS, Azure, Supabase, Cloudflare, and similar platforms should sit under your company's billing account. That keeps your costs transparent and stops your live data being bundled inside a supplier's shared tenancy.

Sorting this out while everyone is on good terms takes an afternoon. Trying to untangle it during a billing dispute, an acquisition, or after a freelancer disappears takes weeks and causes real operational risk.

If you are not sure right now where your domains, repositories, and hosting live, asking for a one-page list of accounts and owners this week is one of the highest-return ten-minute jobs a business owner can do.$note6$,
    'draft'
  ),
  (
    'ai-seats-vs-workflows',
    'Buying AI seats vs. building small AI workflows',
    'Why paying per user for generic AI add-ons often underperforms a single narrow automation running on an API key.',
    $note7$Software vendors are currently adding "AI" tiers to almost every business product, usually for an extra £20 to £40 per user each month. For a fifty-person business, turning that switch on across two or three platforms quietly adds £25,000 a year to your software bill.

Sometimes a general assistant is worth paying for, especially for people who write, research, or code all day. For everyone else, those licences often sit mostly unused after the novelty wears off, because staff have to invent their own prompts and remember to open the sidebar.

An alternative that is rarely pitched by SaaS vendors is building one narrow, automated workflow directly against a model API.

Take a common operational task: classifying inbound emails, pulling structured fields out of supplier quotes, or checking uploaded documents against a checklist. Instead of paying fifty people a monthly licence to paste text into a chat window, a small piece of software runs the exact same step automatically in the background, validates the output against strict rules, and only asks a human to look at exceptions.

The economics are completely different. API usage is billed on actual volume rather than headcount, so a workflow processing thousands of real business items a month often costs tens of pounds in model fees rather than thousands in seat licences. You also control the prompt, keep a test suite of real edge cases, set hard monthly spend caps, and can switch models whenever pricing or quality moves.

Before upgrading every seat in the company to an AI add-on, ask a simpler question: what is the one repetitive task we would happily automate for everybody at once?$note7$,
    'draft'
  ),
  (
    'boring-infrastructure-first',
    'Boring infrastructure: five things that stop bespoke software becoming a liability',
    'Business owners worry custom software traps them with one developer. Good plumbing is what prevents that.',
    $note8$Whenever an owner-manager hesitates about building custom software, the worry is almost always sensible: "If you build this for us, are we stuck relying on you forever?"

That is a real risk when bespoke software is built casually. Over-engineered stacks, obscure frameworks, manual server tweaks, and zero documentation turn a small internal tool into a black box nobody else wants to touch.

Good engineering prevents that from day one by prioritising unglamorous plumbing before anything clever:

1. **Mainstream technology.** Boring, widely known languages and databases (Postgres, TypeScript, standard web tooling) mean any competent UK engineer can read the codebase without a month of ramp-up.
2. **Automated backups and access control.** Role permissions enforced at the database layer, encrypted nightly backups, and secrets kept cleanly out of client code.
3. **Repeatable deployments.** Shipping a fix should be a single automated pipeline from version control, never someone dragging files onto a server by hand.
4. **Plain logging and cost caps.** When a background job fails or an external API slows down, you want a clear log entry and an alert, not silence until a customer complains.
5. **A readable handover pack.** A short, plain-English runbook explaining where everything runs, how credentials are rotated, how to deploy, and how to recover from a fault.

None of these show up nicely in a sales demo, which is why rushed builds skip them. Yet they are the exact difference between an owned business asset that runs quietly for years and a fragile side project.$note8$,
    'draft'
  ),
  (
    'switching-systems-safely',
    'Switching systems without stopping the business',
    'Why big-bang weekend migrations go wrong, and how staged cutovers keep live operations calm.',
    $note9$Replacing an old database, booking tool, or internal system makes every operational leader nervous, and for good reason. Almost everyone has a story about a "Friday night switchover" that was still broken on Monday morning with staff queuing up and customers waiting.

Big-bang cutovers fail because they ask you to verify two hard things at the exact same moment: that all your historical data cleaned up properly, and that the new software behaves properly under live work. If either one has an unexpected snag, your only option is a messy rollback under pressure.

In production engineering, we avoid that drama by breaking a migration into calm, reversible steps:

1. **Clean historical data early with a quarantine list.** Run an automated import against a copy of your real records first. Fix formatting differences cleanly (dates, currency, casing) and put broken or duplicate records into a visible exceptions list so humans can resolve them before launch day.
2. **Write to both places.** During transition, new changes are recorded in both the old system and the new one so the two stay in step.
3. **Verify counts and shift gradually.** Check that totals, balances, and key records match between old and new. Move read-only reporting or a small group of users across first.
4. **Retire the old system last.** Only turn the legacy tool off once the new one has carried full live traffic cleanly and nobody misses the old screen.

It takes slightly more planning up front than hoping for the best over a bank holiday weekend, and it saves far more stress. A good cutover is one your customers never even realise happened.$note9$,
    'draft'
  ),
  (
    'what-to-automate-first',
    'What to automate first, and what to leave alone',
    'A straightforward filter for picking your first automation project without wasting money on the wrong problem.',
    $note10$When a business decides to invest in automation, the temptation is either to tackle the biggest, hairiest process in the building first, or to automate something minor just because a clever tool exists for it. Both usually disappoint.

The best first candidates share four traits:

- **High frequency.** Something your team does every day or every week, not once a quarter. Even twenty minutes saved per person per day compounds fast across a year.
- **Clear inputs and rules.** Re-keying supplier price lists, routing inbound leads, generating standard packs and invoices, reconciling orders, or checking required fields before work moves to the next stage.
- **Expensive or embarrassing mistakes.** Manual copy-pasting causes typos, missed follow-ups, and quoting errors. Removing human transcription cuts error rates immediately.
- **Unhappy staff doing it.** Nobody fights an automation that takes away the dullest two hours of their Monday morning. Adoption is effortless when the team genuinely wants the job gone.

Just as important is knowing what to leave alone. Do not automate rare edge cases that change every time they appear; the maintenance costs more than doing them by hand. Do not automate sensitive customer conversations where human judgement and tone actually win the account. And never automate a broken process without simplifying the steps first, or you simply produce the wrong answer faster.

Start with one clear, repeatable bottleneck, get something working inside the first week, measure the time returned, and let that result pay for whatever comes next.$note10$,
    'draft'
  )
on conflict (slug) do nothing;
