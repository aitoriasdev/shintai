import { Compass, Library } from 'lucide-react'
import type { ReactNode } from 'react'
import { useI18n } from '@/shared/i18n/use-i18n'
import { Badge } from '@/shared/ui/badge'
import { cn } from 'cn'
import type { AppView } from '../model/app-view'
import { AccessibilityMenu } from './accessibility-menu'
import { PreferencesMenu } from './preferences-menu'

interface AppHeaderProps {
  view: AppView
  onViewChange: (view: AppView) => void
  /** Where each view's link leads (Discover keeps its search, sort and filters). */
  hrefs: Record<AppView, string>
  libraryCount: number | undefined
  /** Search control for the current view. */
  search: ReactNode
}

const TABS = [
  { view: 'discover', icon: Compass },
  { view: 'library', icon: Library },
] as const

export function AppHeader({ view, onViewChange, hrefs, libraryCount, search }: AppHeaderProps) {
  const { t } = useI18n()

  return (
    // Narrow screens: logo and buttons, then the search, then the tabs, each row free to wrap so large text never
    // scrolls sideways (1.4.10). Sticky only from `sm` up: three sticky rows would cover a quarter of a small screen
    // (or of a desktop zoomed to 400 %). The DOM keeps the desktop order, which is also the focus order.
    <header className="relative z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl sm:sticky sm:top-0">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <a href={hrefs.discover} className="flex min-w-0 items-center gap-2" onClick={() => onViewChange('discover')}>
          <img src="/favicon.svg" alt="" className="size-8" aria-hidden="true" />
          <span className="text-lg font-bold tracking-tight text-foreground">Shintai</span>
        </a>

        <nav aria-label={t.header.nav} className="order-3 flex w-full flex-wrap gap-1 sm:order-0 sm:w-auto">
          {TABS.map(({ view: tab, icon: Icon }) => (
            <a
              key={tab}
              href={hrefs[tab]}
              aria-current={view === tab ? 'page' : undefined}
              onClick={() => onViewChange(tab)}
              className={cn(
                'flex flex-auto items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors sm:flex-none pointer-coarse:py-3',
                view === tab ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {tab === 'discover' ? t.header.discover : t.header.library}
              {tab === 'library' && libraryCount !== undefined && (
                <>
                  <Badge aria-hidden="true" className="px-1.5 py-0 font-semibold tabular-nums">
                    {t.app.number(libraryCount)}
                  </Badge>
                  <span className="sr-only"> {t.header.libraryCount(libraryCount)}</span>
                </>
              )}
            </a>
          ))}
        </nav>

        <div className="order-2 w-full min-w-0 sm:order-0 sm:ml-auto sm:w-auto sm:max-w-md sm:flex-1">{search}</div>

        <div className="order-1 ml-auto flex items-center gap-2 sm:order-0 sm:ml-0">
          <AccessibilityMenu />
          <PreferencesMenu />
        </div>
      </div>
    </header>
  )
}
