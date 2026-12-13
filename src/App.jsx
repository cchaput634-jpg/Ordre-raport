import { useState } from 'react'
import SearchView from './components/SearchView.jsx'
import PresetView from './preset/PresetView.jsx'
import { UiProvider } from './components/ToastContext.jsx'

const TABS = [
  { id: 'search', label: 'Recherche' },
  { id: 'preset', label: 'Documents' },
]

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <line x1="20" y1="20" x2="16.2" y2="16.2" />
    </svg>
  )
}

function DocumentIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="13" y2="17" />
    </svg>
  )
}

export default function App() {
  const [tab, setTab] = useState('search')

  return (
    <UiProvider>
      <div className="app">
        <header className="app-header">
          <div className="brand">
            <img
              className="brand-crest"
              src="/asset-sceau-ordre.svg"
              alt="Emblème de l'Ordre"
              width="40"
              height="44"
            />
            <div className="brand-text">
              <span className="brand-kicker">Registre officiel</span>
              <h1>L&rsquo;Ordre &mdash; Rapports &amp; Code</h1>
            </div>
          </div>
          <nav className="tabs" aria-label="Navigation principale">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={tab === t.id ? 'tab active' : 'tab'}
                onClick={() => setTab(t.id)}
              >
                <span className="tab-icon" aria-hidden="true">
                  {t.id === 'search' ? <SearchIcon /> : <DocumentIcon />}
                </span>
                <span>{t.label}</span>
              </button>
            ))}
          </nav>
        </header>

        <main className="app-main">
          {tab === 'search' ? <SearchView /> : <PresetView />}
        </main>
      </div>
    </UiProvider>
  )
}
