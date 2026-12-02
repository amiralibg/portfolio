import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Group } from 'three'
import { ResumeScreen, SunIcon, MoonIcon } from './components/ResumeScreen'
import { Spotlight } from './components/Spotlight'
import { SECTIONS } from './components/sections'
import type { SectionId } from './components/sections'
import { useScrollMode } from './hooks/useScrollMode'
import { resume } from './data/resume'
import { projects } from './data/projects'

// The 3D scene (three.js / R3F / drei) loads as its own chunk behind the loader.
const Scene = lazy(() => import('./components/Scene'))

type Theme = 'dark' | 'light'
type Mode = 'interactive' | 'scroll'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const HIRE_INDEX = SECTIONS.findIndex((s) => s.id === 'hire')

/** Sections whose entries open a Quick Look, and the slugs each one accepts.
 *  Anything else in the hash is ignored rather than trusted. */
const DETAIL_SLUGS: Partial<Record<SectionId, readonly string[]>> = {
  projects: projects.map((p) => p.slug),
  experience: resume.experience.map((j) => j.slug),
}

/** Deep links: `#about` … `#projects/<slug>` … `#experience/<slug>` … `#hire`
 *  (hash-based so it works on any static host, no server rewrites needed). */
function parseHash(): { section: SectionId; slug: string | null } | null {
  const [sec, slug] = window.location.hash.replace(/^#\/?/, '').split('/')
  const known = SECTIONS.find((s) => s.id === sec)
  if (!known) return null
  const allowed = DETAIL_SLUGS[known.id]
  return { section: known.id, slug: slug && allowed?.includes(slug) ? slug : null }
}

export default function App() {
  const [zoomed, setZoomed] = useState(false)
  const [ready, setReady] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion)
  const [overlayClosing, setOverlayClosing] = useState(false)
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem('theme') as Theme) || 'dark',
  )
  // Default: interactive on desktop, guided scroll on mobile (saved choice wins).
  const [mode, setMode] = useState<Mode>(
    () =>
      (localStorage.getItem('mode') as Mode) ||
      (window.matchMedia('(max-width: 820px)').matches ? 'scroll' : 'interactive'),
  )
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 820px)').matches)
  const screenRef = useRef<Group | null>(null)
  const zoomedRef = useRef(false)
  const closingRef = useRef(false)
  useEffect(() => {
    zoomedRef.current = zoomed
  }, [zoomed])

  // ----- scroll mode: guided scroll through the resume -----
  // Desktop drives the 3D camera zoom; mobile walks tabs inside the modal.
  const scrollActive = mode === 'scroll' && !isMobile
  const mobileScrollActive = mode === 'scroll' && isMobile
  const [section, setSection] = useState<SectionId>('about')
  /** Slug of the project whose Quick Look is open (deep links / Spotlight / terminal). */
  const [detailSlug, setDetailSlug] = useState<string | null>(null)
  const [spotlightOpen, setSpotlightOpen] = useState(false)
  /** Deep link captured at mount, applied once the loader reveals the scene. */
  const [pendingLink, setPendingLink] = useState(parseHash)
  const [engaged, setEngaged] = useState(false)
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const zoomProgressRef = useRef(0)
  const engagedRef = useRef(false)
  const sectionIndexRef = useRef(0)
  const pendingEdgeRef = useRef<'top' | 'bottom' | null>(null)

  const setEngagedBoth = useCallback((v: boolean) => {
    engagedRef.current = v
    setEngaged(v)
  }, [])

  // Section changes route through here: a Quick Look slug only means anything
  // inside the tab it came from, so leaving that tab always closes the panel.
  const changeSection = useCallback((id: SectionId) => {
    setSection(id)
    setDetailSlug(null)
  }, [])

  const navigate = useCallback(
    (index: number, edge: 'top' | 'bottom') => {
      pendingEdgeRef.current = edge
      // Keep the index ref current synchronously so a fast fling can't act on a
      // stale value before the [section] effect below catches up.
      sectionIndexRef.current = index
      changeSection(SECTIONS[index].id)
    },
    [changeSection],
  )

  const modalRef = useRef<HTMLDivElement | null>(null)

  // Mobile scroll: map the intro progress to the modal's scale-open scrub. The
  // camera nudges toward the laptop first (CameraRig, capped), then from
  // MODAL_START on the modal scales + fades in until fully open. No-op on desktop.
  //
  // Desktop uses the same overlay as a full-size desktop: the camera flies in
  // until the panel covers the viewport, and the overlay only fades (no scale —
  // it has to land exactly on the 3D screen behind it). `glide` is for jumps
  // that skip the scrub (rail, deep links, Esc): it lets CSS ease the opacity,
  // waiting on the way in for the camera to arrive.
  const applyIntro = useCallback(
    (p: number, glide = false) => {
      const el = modalRef.current
      if (!el) return
      const MODAL_START = isMobile ? 0.9 : 0.86
      const mp = Math.min(1, Math.max(0, (p - MODAL_START) / (1 - MODAL_START)))
      const e = mp * mp * (3 - 2 * mp) // smoothstep
      el.classList.toggle('glide', glide)
      el.style.transitionDelay = glide && e > 0.5 ? '0.5s' : '0s'
      el.style.opacity = String(e)
      if (isMobile) {
        el.style.transform = `scale(${0.82 + 0.18 * e})`
        el.style.borderRadius = `${(1 - e) * 34}px`
      }
      el.style.pointerEvents = e > 0.98 ? 'auto' : 'none'
    },
    [isMobile],
  )

  // The scrub overlay only mounts once the loader reveals, which is the same
  // tick a deep link calls openAt — so applyIntro(1) runs against a null ref
  // and the modal stays at opacity 0 over a "open" state. Re-apply whatever
  // progress we're at the moment the element attaches.
  const attachModal = useCallback(
    (el: HTMLDivElement | null) => {
      modalRef.current = el
      if (el) applyIntro(zoomProgressRef.current)
    },
    [applyIntro],
  )

  const exitScroll = useCallback(() => {
    zoomProgressRef.current = 0
    applyIntro(0, !isMobile)
    setEngagedBoth(false)
  }, [applyIntro, setEngagedBoth, isMobile])

  const onSceneReady = useCallback(() => setSceneReady(true), [])

  // The overlay plays its exit first, then unmounts. On desktop the camera
  // starts pulling back in the same moment (see zoomed3D), so the fade reveals
  // the laptop already receding.
  const closeResume = useCallback(() => {
    if (!zoomedRef.current || closingRef.current) return
    closingRef.current = true
    setOverlayClosing(true)
    setTimeout(
      () => {
        closingRef.current = false
        setOverlayClosing(false)
        setZoomed(false)
      },
      isMobile ? 420 : 320,
    )
  }, [isMobile])

  // Jump straight to the screen (desktop click / rail) at a specific tab.
  const jumpTo = useCallback(
    (index: number) => {
      zoomProgressRef.current = 1
      applyIntro(1, true)
      setEngagedBoth(true)
      navigate(index, 'top')
    },
    [navigate, setEngagedBoth, applyIntro],
  )

  // Mobile scroll: tapping the laptop opens the modal fully (skips the scrub).
  const engageMobile = useCallback(() => {
    changeSection('about')
    zoomProgressRef.current = 1
    applyIntro(1)
    setEngagedBoth(true)
  }, [changeSection, applyIntro, setEngagedBoth])

  // Open the resume at a tab — and optionally a project's Quick Look —
  // whatever mode/device we're in. Used by the header chip, deep links,
  // Spotlight and the notification.
  const openAt = useCallback(
    (id: SectionId, slug: string | null = null) => {
      const index = SECTIONS.findIndex((s) => s.id === id)
      if (scrollActive) {
        jumpTo(index)
      } else if (mobileScrollActive) {
        engageMobile()
        navigate(index, 'top')
      } else {
        changeSection(id)
        setZoomed(true)
      }
      // Set last — the mode-specific opening above clears any stale slug.
      setDetailSlug(slug)
    },
    [scrollActive, mobileScrollActive, jumpTo, engageMobile, navigate, changeSection],
  )

  // Loader finished: reveal the scene and apply any deep link from the URL.
  const reveal = useCallback(() => {
    setReady(true)
    if (pendingLink) {
      openAt(pendingLink.section, pendingLink.slug)
      setPendingLink(null)
    }
  }, [pendingLink, openAt])

  // Keep the index ref in sync so the controller can read it synchronously.
  useEffect(() => {
    sectionIndexRef.current = SECTIONS.findIndex((s) => s.id === section)
  }, [section])

  // ----- deep links -----

  // Follow hash edits made while browsing (pasted links, back/forward).
  useEffect(() => {
    const onHash = () => {
      const t = parseHash()
      if (t) openAt(t.section, t.slug)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [openAt])

  // Mirror the open location into the URL (replaceState — no history spam).
  useEffect(() => {
    if (pendingLink) return
    const open = scrollActive || mobileScrollActive ? engaged : zoomed
    const hash = !open ? '' : detailSlug ? `#${section}/${detailSlug}` : `#${section}`
    if (window.location.hash !== hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search + hash)
    }
  }, [pendingLink, scrollActive, mobileScrollActive, engaged, zoomed, section, detailSlug])

  // ----- Spotlight (⌘K / Ctrl+K) -----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSpotlightOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // ----- availability notification: one nudge per session, ~40s in -----
  const [notifState, setNotifState] = useState<'hidden' | 'in' | 'out'>('hidden')
  const dismissNotif = useCallback(() => setNotifState((s) => (s === 'in' ? 'out' : s)), [])

  useEffect(() => {
    if (!ready || !resume.availability.open) return
    if (sessionStorage.getItem('hire-nudge')) return
    const t = setTimeout(() => {
      // Mission already accomplished if the visitor is reading the hire tab.
      const onHire =
        sectionIndexRef.current === HIRE_INDEX && (engagedRef.current || zoomedRef.current)
      if (onHire) return
      sessionStorage.setItem('hire-nudge', '1')
      setNotifState('in')
    }, 40_000)
    return () => clearTimeout(t)
  }, [ready])

  // Slide out on its own after a while, then unmount after the exit animation.
  useEffect(() => {
    if (notifState !== 'in') return
    const t = setTimeout(dismissNotif, 14_000)
    return () => clearTimeout(t)
  }, [notifState, dismissNotif])

  useEffect(() => {
    if (notifState !== 'out') return
    const t = setTimeout(() => setNotifState('hidden'), 400)
    return () => clearTimeout(t)
  }, [notifState])

  // After a scroll-driven tab change, settle the new body at the right edge.
  useLayoutEffect(() => {
    const edge = pendingEdgeRef.current
    const body = bodyRef.current
    if (!edge || !body) return
    body.scrollTop = edge === 'bottom' ? body.scrollHeight : 0
    pendingEdgeRef.current = null
  }, [section])

  // Switch mode, resetting the guided state and remembering the choice.
  const changeMode = (next: Mode) => {
    if (next === mode) return
    setMode(next)
    localStorage.setItem('mode', next)
    zoomProgressRef.current = 0
    applyIntro(0)
    setEngagedBoth(false)
    changeSection('about')
    setZoomed(false)
  }

  useScrollMode({
    enabled: ready && (scrollActive || mobileScrollActive),
    zoomProgressRef,
    engagedRef,
    setEngaged: setEngagedBoth,
    bodyRef,
    sectionCount: SECTIONS.length,
    sectionIndexRef,
    navigate,
    exit: exitScroll,
    snap: reducedMotion,
    // Drives the overlay: a scale-open scrub on mobile, a late fade on desktop.
    onIntroProgress: applyIntro,
  })

  // Desktop: the camera is flown into the screen. It lets go the moment the
  // overlay starts closing. (Mobile never zooms; it opens a modal instead.)
  const zoomed3D = zoomed && !isMobile && !overlayClosing
  // Whether the on-screen resume is "live": engaged in scroll mode, zoomed otherwise
  const screenActive = scrollActive || mobileScrollActive ? engaged : zoomed3D

  // Once the full-size desktop has settled over the canvas there is nothing
  // left to see behind it, so stop rendering the scene. The delay covers the
  // fly-in and the fade; it resets as soon as the desktop starts to leave.
  const covered = !isMobile && (mode === 'scroll' ? engaged : zoomed && !overlayClosing)
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    if (!covered) return
    const t = setTimeout(() => setSettled(true), 1400)
    return () => {
      clearTimeout(t)
      setSettled(false)
    }
  }, [covered])

  const guided = scrollActive || mobileScrollActive
  const overlayClass = isMobile ? 'mobile-overlay' : 'os-fullbleed'
  const overlayVariant = isMobile ? 'overlay' : 'screen'

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0a0a10' : '#f6f7fa')
  }, [theme])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 820px)')
    const onChange = () => setIsMobile(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Esc closes the resume
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeResume()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closeResume])

  // While the resume is open: double-click outside it (desktop) or double-tap
  // non-interactive space (mobile) dismisses it. Works for the interactive
  // modal and the engaged mobile-scroll modal alike.
  useEffect(() => {
    const guidedMobile = mobileScrollActive && engaged
    if (!zoomed && !guidedMobile) return
    const close = guidedMobile ? exitScroll : closeResume
    const onDblClick = (e: MouseEvent) => {
      const t = e.target
      if (t instanceof Element && t.closest('.screen-content, .mobile-overlay, .os-fullbleed, button')) return
      close()
    }
    let lastTap = 0
    const onTouchEnd = (e: TouchEvent) => {
      const t = e.target
      if (t instanceof Element && t.closest('a, button, .tab')) return
      const now = Date.now()
      if (now - lastTap < 320) close()
      lastTap = now
    }
    document.addEventListener('dblclick', onDblClick)
    document.addEventListener('touchend', onTouchEnd)
    return () => {
      document.removeEventListener('dblclick', onDblClick)
      document.removeEventListener('touchend', onTouchEnd)
    }
  }, [zoomed, mobileScrollActive, engaged, closeResume, exitScroll])

  return (
    <div className={`page${zoomed3D ? ' is-zoomed' : ''}${ready ? ' is-ready' : ''}`}>
      <Suspense fallback={null}>
        <Scene
          ready={ready}
          zoomed={zoomed3D}
          active={screenActive}
          theme={theme}
          onToggleTheme={toggleTheme}
          screenRef={screenRef}
          onScreenClick={
            scrollActive
              ? () => jumpTo(sectionIndexRef.current)
              : mobileScrollActive
                ? engageMobile
                : () => setZoomed(true)
          }
          scrollMode={scrollActive || mobileScrollActive}
          cameraMaxZoom={mobileScrollActive ? 0.5 : 1}
          cover={!isMobile}
          paused={covered && settled}
          zoomProgressRef={zoomProgressRef}
          section={section}
          onSectionChange={changeSection}
          detailSlug={detailSlug}
          onDetailSlugChange={setDetailSlug}
          onOpenSpotlight={() => setSpotlightOpen(true)}
          notifState={notifState}
          onNotifClick={() => {
            openAt('hire')
            dismissNotif()
          }}
          onNotifDismiss={dismissNotif}
          reducedMotion={reducedMotion}
          onReady={onSceneReady}
        />
      </Suspense>

      <div className="vignette" />
      <div className="grain" />
      <LoadingScreen sceneReady={sceneReady} onReveal={reveal} />

      <header className="ui top ui-fade">
        <span className="wordmark">
          {resume.name.split(' ')[0].toLowerCase()}
          <i>.</i>
        </span>
        <div className="top-actions">
          {resume.availability.open && (
            <button
              className="avail-chip"
              onClick={() => openAt('hire')}
              title="Open the hire-me tab"
            >
              <i className="avail-dot" aria-hidden />
              <span className="avail-chip-long">available for projects</span>
              <span className="avail-chip-short">available</span>
            </button>
          )}
          <button
            className="cmdk-hint"
            onClick={() => setSpotlightOpen(true)}
            title="Search sections, projects, actions"
          >
            <kbd>{IS_MAC ? '⌘K' : 'Ctrl K'}</kbd>
          </button>
          <div className="mode-switch" role="radiogroup" aria-label="Viewing mode">
            <button
              role="radio"
              aria-checked={mode === 'interactive'}
              className={mode === 'interactive' ? 'active' : ''}
              onClick={() => changeMode('interactive')}
            >
              interactive
            </button>
            <button
              role="radio"
              aria-checked={mode === 'scroll'}
              className={mode === 'scroll' ? 'active' : ''}
              onClick={() => changeMode('scroll')}
            >
              scroll
            </button>
          </div>
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>

      {/* Portrait phones only (CSS): the laptop is width-bound there, which
          leaves the top half of the screen empty — and the name never appears
          in readable type until the resume opens. */}
      {(scrollActive || mobileScrollActive ? !engaged : !zoomed) && (
        <div className="mobile-intro ui">
          <p className="mobile-intro-name">{resume.name}</p>
          <p className="mobile-intro-line">
            {/* Wrap between items, never inside one ("AI-|integrated"). */}
            {resume.tagline.split(' • ').map((item, i) => (
              <span key={item}>
                {i > 0 && ' • '}
                <span className="nowrap">{item}</span>
              </span>
            ))}
          </p>
        </div>
      )}

      <span className="corner bl ui ui-fade">{resume.title}</span>
      <span className="corner br ui ui-fade">© {new Date().getFullYear()}</span>

      {(scrollActive || mobileScrollActive ? !engaged : !zoomed) && (
        <div className={`hint${scrollActive || mobileScrollActive ? ' scroll-cue' : ''}`}>
          {scrollActive || mobileScrollActive ? (
            <>
              scroll to explore
              <span className="cue-chevrons" aria-hidden>
                <span />
                <span />
              </span>
            </>
          ) : isMobile ? (
            'tap the screen to read the resume'
          ) : (
            'click the screen to read the resume'
          )}
        </div>
      )}

      {/* Hidden once engaged: the full-size desktop has its own tabs, and page
          chrome floating over it would break the illusion. */}
      {scrollActive && ready && !engaged && (
        <nav className="scroll-rail" aria-label="Resume sections">
          <button
            className={`rail-item${engaged ? '' : ' active'}`}
            onClick={exitScroll}
            aria-current={engaged ? undefined : 'true'}
          >
            <span>intro</span>
            <i />
          </button>
          {SECTIONS.map((s, i) => (
            <button
              key={s.id}
              className={`rail-item${engaged && s.id === section ? ' active' : ''}`}
              onClick={() => jumpTo(i)}
              aria-current={engaged && s.id === section ? 'true' : undefined}
            >
              <span>{s.label}</span>
              <i />
            </button>
          ))}
        </nav>
      )}

      {/* The desktop people actually use. Mobile: a fullscreen modal over the
          laptop. Desktop: the full-size OS, fading in once the camera has
          flown the 3D screen up to cover the viewport. */}
      {zoomed && (
        <div key={overlayClass} className={`${overlayClass}${overlayClosing ? ' closing' : ''}`}>
          <ResumeScreen
            zoomed
            theme={theme}
            onToggleTheme={toggleTheme}
            variant={overlayVariant}
            onExit={isMobile ? undefined : closeResume}
            section={section}
            onSectionChange={changeSection}
            detailSlug={detailSlug}
            onDetailSlugChange={setDetailSlug}
            onOpenSpotlight={() => setSpotlightOpen(true)}
            notifState={notifState}
            onNotifClick={() => {
              openAt('hire')
              dismissNotif()
            }}
            onNotifDismiss={dismissNotif}
          />
        </div>
      )}

      {/* Scroll mode: always mounted, opened by the scroll scrub. */}
      {guided && ready && (
        <div key={overlayClass} className={`${overlayClass} scroll-scrub`} ref={attachModal}>
          <ResumeScreen
            zoomed={engaged}
            theme={theme}
            onToggleTheme={toggleTheme}
            variant={overlayVariant}
            scrollMode
            onExit={isMobile ? undefined : exitScroll}
            section={section}
            onSectionChange={changeSection}
            detailSlug={detailSlug}
            onDetailSlugChange={setDetailSlug}
            onOpenSpotlight={() => setSpotlightOpen(true)}
            notifState={notifState}
            onNotifClick={() => {
              openAt('hire')
              dismissNotif()
            }}
            onNotifDismiss={dismissNotif}
            bodyRef={bodyRef}
          />
        </div>
      )}

      <Spotlight
        open={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
        openAt={openAt}
        theme={theme}
        onToggleTheme={toggleTheme}
        mode={mode}
        onChangeMode={changeMode}
      />
    </div>
  )
}

/* Awwwards-style loader: staggered letter reveal, progress line, big counter,
   then the two background panels split apart to reveal the scene. The progress
   is synthetic — it eases toward 100% and lands there once the lazy 3D scene
   (chunk + model) has loaded, so this stays free of any three.js imports. */
function LoadingScreen({ sceneReady, onReveal }: { sceneReady: boolean; onReveal: () => void }) {
  const [progress, setProgress] = useState(0)
  const [phase, setPhase] = useState<'loading' | 'exit' | 'gone'>('loading')
  const [mountedAt] = useState(() => Date.now())

  // Ease toward the target: ~92% while loading, snapping briskly to 100% when ready.
  useEffect(() => {
    if (phase !== 'loading') return
    let raf = 0
    const tick = () => {
      setProgress((p) => {
        const target = sceneReady ? 100 : 92
        const rate = sceneReady ? 0.22 : 0.06
        const next = p + (target - p) * rate
        return sceneReady && next > 99.5 ? 100 : next
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase, sceneReady])

  useEffect(() => {
    if (new URLSearchParams(location.search).has('loader')) return // debug: freeze loader
    if (phase !== 'loading' || !sceneReady || progress < 99.9) return
    const wait = Math.max(0, 450 - (Date.now() - mountedAt))
    const t = setTimeout(() => setPhase('exit'), wait)
    return () => clearTimeout(t)
  }, [sceneReady, progress, phase, mountedAt])

  // Failsafe: reveal the page even if the scene never reports ready. A single
  // unreachable asset inside the Suspense boundary used to strand visitors on
  // this screen indefinitely; a portfolio that won't open is worse than one
  // whose laptop is still popping in.
  useEffect(() => {
    if (new URLSearchParams(location.search).has('loader')) return
    if (phase !== 'loading') return
    const t = setTimeout(() => {
      console.warn('[loader] scene did not report ready in 12s — revealing anyway')
      setPhase('exit')
    }, 12_000)
    return () => clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (phase !== 'exit') return
    onReveal()
    const t = setTimeout(() => setPhase('gone'), 950)
    return () => clearTimeout(t)
  }, [phase, onReveal])

  if (phase === 'gone') return null

  return (
    <div className={`loading ${phase}`}>
      <div className="loading-panel top" />
      <div className="loading-panel bottom" />
      <div className="loading-center">
        <h1 className="loading-title" aria-label={resume.name}>
          {resume.name.split('').map((ch, i) => (
            <span className="loading-letter-mask" key={i} aria-hidden>
              <span className="loading-letter" style={{ '--i': i } as React.CSSProperties}>
                {ch === ' ' ? ' ' : ch}
              </span>
            </span>
          ))}
        </h1>
        <div className="loading-line">
          <div style={{ transform: `scaleX(${progress / 100})` }} />
        </div>
        <span className="loading-sub">portfolio — {new Date().getFullYear()}</span>
      </div>
      <span className="loading-counter">{Math.round(progress)}</span>
    </div>
  )
}
