import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

const starterLessons = [
  { id: 1, title: 'Get comfortable with JavaScript modules', category: 'Code', minutes: 12, done: true },
  { id: 2, title: 'Sketch your first reusable component', category: 'Design', minutes: 18, done: true },
  { id: 3, title: 'Build a tiny client-side search', category: 'Code', minutes: 20, done: false },
  { id: 4, title: 'Make spacing feel intentional', category: 'Design', minutes: 15, done: false },
  { id: 5, title: 'Write a one-page product brief', category: 'Product', minutes: 10, done: false },
  { id: 6, title: 'Give every interaction a keyboard path', category: 'Product', minutes: 16, done: false },
]

const categories = ['All', 'Code', 'Design', 'Product']
const completionFilters = ['All lessons', 'To do', 'Done']

function isValidLessonList(lessons) {
  return Array.isArray(lessons) && lessons.every((lesson) => (
    Number.isInteger(lesson.id)
    && typeof lesson.title === 'string'
    && lesson.title.trim().length > 0
    && lesson.title.length <= 100
    && categories.slice(1).includes(lesson.category)
    && Number.isInteger(lesson.minutes)
    && lesson.minutes >= 1
    && lesson.minutes <= 180
    && typeof lesson.done === 'boolean'
  )) && new Set(lessons.map((lesson) => lesson.id)).size === lessons.length
}

function loadLessons() {
  try {
    const saved = window.localStorage.getItem('skillibyte-lessons')
    if (!saved) return starterLessons
    const parsed = JSON.parse(saved)
    if (isValidLessonList(parsed)) return parsed
    console.warn('Saved lessons were invalid; using the starter learning path.')
    return starterLessons
  } catch (error) {
    console.error('Could not load saved lessons.', error)
    return starterLessons
  }
}

function App() {
  const [lessons, setLessons] = useState(loadLessons)
  const [category, setCategory] = useState('All')
  const [completionFilter, setCompletionFilter] = useState('All lessons')
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [newCategory, setNewCategory] = useState('Code')
  const [minutes, setMinutes] = useState('15')
  const searchRef = useRef(null)
  const importInputRef = useRef(null)
  const [lastDeleted, setLastDeleted] = useState(null)
  const [importError, setImportError] = useState('')

  useEffect(() => {
    window.localStorage.setItem('skillibyte-lessons', JSON.stringify(lessons))
  }, [lessons])

  useEffect(() => {
    function handleSearchShortcut(event) {
      const target = event.target
      const typing = target instanceof HTMLElement
        && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

      if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault()
        searchRef.current?.focus()
      }

      if (event.key === 'Escape' && document.activeElement === searchRef.current) {
        setQuery('')
        searchRef.current.blur()
      }
    }

    window.addEventListener('keydown', handleSearchShortcut)
    return () => window.removeEventListener('keydown', handleSearchShortcut)
  }, [])

  const completedCount = lessons.filter((lesson) => lesson.done).length
  const progress = lessons.length ? Math.round((completedCount / lessons.length) * 100) : 0
  const visibleLessons = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return lessons.filter((lesson) => {
      const matchesCategory = category === 'All' || lesson.category === category
      const matchesQuery = !normalizedQuery || lesson.title.toLowerCase().includes(normalizedQuery)
      const matchesCompletion = completionFilter === 'All lessons'
        || (completionFilter === 'Done' ? lesson.done : !lesson.done)
      return matchesCategory && matchesQuery && matchesCompletion
    })
  }, [category, completionFilter, lessons, query])

  function toggleLesson(id) {
    setLessons((current) => current.map((lesson) => (
      lesson.id === id ? { ...lesson, done: !lesson.done } : lesson
    )))
  }

  function removeLesson(lesson) {
    setLessons((current) => current.filter((item) => item.id !== lesson.id))
    setLastDeleted([lesson])
  }

  function restoreLesson() {
    if (!lastDeleted) return
    setLessons((current) => [...lastDeleted, ...current])
    setLastDeleted(null)
  }

  function clearCompletedLessons() {
    const completed = lessons.filter((lesson) => lesson.done)
    if (!completed.length || !window.confirm(`Remove all ${completed.length} completed lessons?`)) return
    setLessons((current) => current.filter((lesson) => !lesson.done))
    setLastDeleted(completed)
  }

  function exportBackup() {
    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      lessons,
    }
    const file = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `skillibyte-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function importBackup(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const backup = JSON.parse(await file.text())
      if (backup?.version !== 1 || !isValidLessonList(backup.lessons)) {
        throw new Error('This file is not a valid Skillibyte backup.')
      }
      if (!window.confirm('Importing this backup replaces your current lesson list. Continue?')) return
      setLessons(backup.lessons)
      setLastDeleted(null)
      setImportError('')
    } catch (error) {
      console.error('Could not import lesson backup.', error)
      setImportError(error instanceof SyntaxError ? 'The selected file is not valid JSON.' : error.message)
    }
  }

  function addLesson(event) {
    event.preventDefault()
    const cleanTitle = title.trim()
    const duration = Number(minutes)
    if (!cleanTitle || !Number.isFinite(duration) || duration < 1 || duration > 180) return

    setLessons((current) => [
      { id: Date.now(), title: cleanTitle, category: newCategory, minutes: duration, done: false },
      ...current,
    ])
    setTitle('')
    setMinutes('15')
    setShowForm(false)
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Skillibyte home">
          <span className="brand-mark">s.</span>
          <span>skillibyte</span>
        </a>
        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className="nav-item active" href="#today"><span className="nav-icon">◷</span> Today <span className="nav-count">{lessons.length - completedCount}</span></a>
          <a className="nav-item" href="#library"><span className="nav-icon">▤</span> Learning path</a>
        </nav>
        <div className="sidebar-label track-label">YOUR TRACKS</div>
        <div className="track-links">
          <button className={`track-link ${category === 'Code' ? 'selected' : ''}`} onClick={() => setCategory(category === 'Code' ? 'All' : 'Code')}><span className="track-dot code-dot" /> Code</button>
          <button className={`track-link ${category === 'Design' ? 'selected' : ''}`} onClick={() => setCategory(category === 'Design' ? 'All' : 'Design')}><span className="track-dot design-dot" /> Design</button>
          <button className={`track-link ${category === 'Product' ? 'selected' : ''}`} onClick={() => setCategory(category === 'Product' ? 'All' : 'Product')}><span className="track-dot product-dot" /> Product</button>
        </div>
        <div className="sidebar-bottom">
          <div className="avatar">S</div>
          <div><strong>My learning space</strong><span>Small steps, every day</span></div>
          <span className="more-icon" aria-hidden="true">···</span>
        </div>
      </aside>

      <section className="main-content" id="today">
        <header className="topbar">
          <div className="breadcrumb">My space <span>/</span> <strong>Today</strong></div>
          <div className="topbar-right">
            <label className="search-box">
              <span aria-hidden="true">⌕</span>
              <input ref={searchRef} aria-label="Search lessons" placeholder="Search lessons..." value={query} onChange={(event) => setQuery(event.target.value)} />
              <kbd>/</kbd>
            </label>
            <button className="avatar small-avatar" aria-label="Your profile">S</button>
          </div>
        </header>

        <div className="content-wrap">
          <section className="welcome-row">
            <div>
              <p className="eyebrow">YOUR DAILY LEARNING SPACE</p>
              <h1>Make today <span>count.</span></h1>
              <p className="welcome-copy">A little progress adds up. Pick up where you left off.</p>
            </div>
            <div className="welcome-actions">
              <button className="secondary-button" onClick={exportBackup}>Export backup</button>
              <button className="secondary-button" onClick={() => importInputRef.current?.click()}>Import backup</button>
              <input ref={importInputRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={importBackup} aria-label="Choose a Skillibyte backup file" />
              <button className="primary-button" onClick={() => setShowForm((open) => !open)}>
                <span aria-hidden="true">＋</span> Add a lesson
              </button>
            </div>
          </section>
          {importError && <p className="import-error" role="alert">{importError}</p>}

          <section className="summary-grid" aria-label="Learning progress">
            <article className="summary-card progress-card">
              <div className="summary-heading"><span className="summary-icon purple-icon">↗</span><span>This week</span><span className="summary-trend">YOUR PROGRESS</span></div>
              <div className="progress-value">{progress}<span>%</span></div>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
              <p>{completedCount} of {lessons.length} lessons completed</p>
            </article>
            <article className="summary-card">
              <div className="summary-heading"><span className="summary-icon orange-icon">✳</span><span>Next milestone</span></div>
              <div className="summary-value">{Math.ceil((completedCount + 1) / 5) * 5} <span>lessons</span></div>
              <p className="summary-note"><span className="warm-dot" /> {5 - (completedCount % 5)} to your next checkpoint</p>
            </article>
            <article className="summary-card">
              <div className="summary-heading"><span className="summary-icon green-icon">◷</span><span>Time invested</span></div>
              <div className="summary-value">{lessons.filter((lesson) => lesson.done).reduce((total, lesson) => total + lesson.minutes, 0)} <span>min</span></div>
              <p className="summary-note">Every minute moves you forward</p>
            </article>
          </section>

          {showForm && (
            <form className="add-form" onSubmit={addLesson}>
              <div className="form-heading"><div><strong>Add a lesson</strong><span>Keep it small enough to finish in one sitting.</span></div><button type="button" className="close-button" onClick={() => setShowForm(false)} aria-label="Close form">×</button></div>
              <label className="field-label">What would you like to learn?
                <input autoFocus required maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Learn CSS grid basics" />
              </label>
              <div className="form-row">
                <label className="field-label">Track
                  <select value={newCategory} onChange={(event) => setNewCategory(event.target.value)}>
                    {categories.slice(1).map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="field-label">Minutes
                  <input type="number" min="1" max="180" required value={minutes} onChange={(event) => setMinutes(event.target.value)} />
                </label>
                <button className="primary-button form-submit" type="submit">Save lesson</button>
              </div>
            </form>
          )}

          {lastDeleted && (
            <div className="undo-notice" role="status">
              <span>{lastDeleted.length === 1 ? `“${lastDeleted[0].title}” removed` : `${lastDeleted.length} lessons removed`}</span>
              <button onClick={restoreLesson}>Undo</button>
              <button className="dismiss-notice" onClick={() => setLastDeleted(null)} aria-label="Dismiss removal notice">×</button>
            </div>
          )}

          <section className="lesson-section" id="library">
            <div className="section-heading">
              <div><p className="eyebrow">YOUR LEARNING PATH</p><h2>Today's lessons <span className="lesson-total">{visibleLessons.length}</span></h2></div>
              <div className="filter-groups">
                <div className="filter-tabs" role="group" aria-label="Filter lessons by track">
                  {categories.map((item) => <button key={item} className={category === item ? 'filter-tab selected' : 'filter-tab'} onClick={() => setCategory(item)} aria-pressed={category === item}>{item}</button>)}
                </div>
                <div className="filter-tabs status-tabs" role="group" aria-label="Filter lessons by completion">
                  {completionFilters.map((item) => <button key={item} className={completionFilter === item ? 'filter-tab selected' : 'filter-tab'} onClick={() => setCompletionFilter(item)} aria-pressed={completionFilter === item}>{item}</button>)}
                </div>
                {completedCount > 0 && <button className="clear-completed" onClick={clearCompletedLessons}>Clear completed</button>}
              </div>
            </div>

            <div className="lesson-list">
              {visibleLessons.map((lesson) => (
                <article className={`lesson-row ${lesson.done ? 'is-done' : ''}`} key={lesson.id}>
                  <button className={`lesson-check ${lesson.done ? 'checked' : ''}`} onClick={() => toggleLesson(lesson.id)} aria-label={`${lesson.done ? 'Mark incomplete' : 'Complete'}: ${lesson.title}`} aria-pressed={lesson.done}>{lesson.done && <span>✓</span>}</button>
                  <div className="lesson-info"><h3>{lesson.title}</h3><div className="lesson-meta"><span className={`category-pill ${lesson.category.toLowerCase()}`}>{lesson.category}</span><span className="meta-dot">·</span><span>{lesson.minutes} min</span></div></div>
                  <button className="delete-lesson" onClick={() => removeLesson(lesson)} aria-label={`Remove lesson: ${lesson.title}`}>×</button>
                  <span className="lesson-arrow" aria-hidden="true">↗</span>
                </article>
              ))}
              {visibleLessons.length === 0 && <div className="empty-state"><span>⌕</span><strong>No lessons found</strong><p>Try another search or add a new lesson to your path.</p></div>}
            </div>
            <p className="list-footnote">Small lessons. Real momentum.</p>
          </section>
          <footer className="page-footer"><span>Made for curious minds.</span><span>One byte at a time <span className="footer-heart">♥</span></span></footer>
        </div>
      </section>
    </main>
  )
}

export default App
