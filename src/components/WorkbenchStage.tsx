import { Link } from 'react-router-dom'

export type WorkbenchTabId = 'migrate' | 'rag' | 'cutover'

type WorkbenchTab = {
  id: WorkbenchTabId
  label: string
  shortLabel?: string
  caption: string
  previewHref: string
  iframeSrc: string
  iframeTitle: string
}

const TABS: WorkbenchTab[] = [
  {
    id: 'migrate',
    label: 'Spreadsheet → System',
    shortLabel: 'CSV → System',
    caption: 'Messy spreadsheet rows cleaned, validated, and quarantined in real time. Demo data.',
    iframeSrc: '/previews/migrate.html?embed=1&accent=blue',
    iframeTitle: 'Live simulation: cleaning spreadsheet rows into a structured system',
    previewHref: '/labs?pick=migrate',
  },
  {
    id: 'rag',
    label: 'Semantic search',
    caption: 'Move or drag your pointer across the map to retrieve the closest documents by meaning.',
    iframeSrc: '/previews/rag.html?embed=1&accent=blue',
    iframeTitle: 'Live simulation: semantic vector search across demo documents',
    previewHref: '/labs?pick=rag',
  },
  {
    id: 'cutover',
    label: 'DB cutover',
    caption: 'Switching a live database under traffic: dual write, backfill, shift reads, retire old.',
    iframeSrc: '/previews/cutover.html?embed=1&accent=blue',
    iframeTitle: 'Live simulation: zero-downtime database migration under traffic',
    previewHref: '/labs?pick=cutover',
  },
]

type WorkbenchStageProps = {
  activeTab: WorkbenchTabId
  onSelectTab: (tab: WorkbenchTabId) => void
}

export function WorkbenchStage({ activeTab, onSelectTab }: WorkbenchStageProps) {
  const current = TABS.find((t) => t.id === activeTab) ?? TABS[0]

  return (
    <div className="wb" id="workbench">
      <div className="wb__bar">
        <div aria-label="Live demonstrations" className="wb__tabs" role="tablist">
          {TABS.map((tab) => {
            const selected = tab.id === current.id
            return (
              <button
                aria-controls={`wb-panel-${tab.id}`}
                aria-selected={selected}
                className={selected ? 'wb__tab is-active' : 'wb__tab'}
                id={`wb-tab-${tab.id}`}
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                role="tab"
                type="button"
              >
                {tab.shortLabel ? (
                  <>
                    <span className="wb__label-full">{tab.label}</span>
                    <span className="wb__label-short">{tab.shortLabel}</span>
                  </>
                ) : (
                  tab.label
                )}
              </button>
            )
          })}
        </div>
        <Link className="wb__labs-link" to="/labs">
          All 24 in Labs
        </Link>
      </div>

      <div
        aria-labelledby={`wb-tab-${current.id}`}
        className="wb__stage"
        id={`wb-panel-${current.id}`}
        role="tabpanel"
      >
        <iframe
          className="wb__frame"
          key={current.id}
          src={current.iframeSrc}
          title={current.iframeTitle}
        />
      </div>

      <div className="wb__foot">
        <p className="wb__caption">{current.caption}</p>
        <Link className="wb__open" to={current.previewHref}>
          Open in Labs
        </Link>
      </div>
    </div>
  )
}
