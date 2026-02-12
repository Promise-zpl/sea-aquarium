import NProgress from 'nprogress'

const START_KEY = '__seaAquariumNProgressStart'
const MIN_DURATION_MS = 250

export function startNavigationProgress() {
  if (typeof window === 'undefined') return

  const now = Date.now()
  ;(window as any)[START_KEY] = now
  NProgress.start()
}

export function doneNavigationProgress() {
  if (typeof window === 'undefined') return

  const startTime = (window as any)[START_KEY] as number | undefined
  const elapsed = startTime ? Date.now() - startTime : 0
  const remaining = Math.max(0, MIN_DURATION_MS - elapsed)

  window.setTimeout(() => {
    NProgress.done()
    ;(window as any)[START_KEY] = undefined
  }, remaining)
}
