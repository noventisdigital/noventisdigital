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
