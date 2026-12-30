import remiOverview from '../assets/work/remi-overview.webp'
import remiForecast from '../assets/work/remi-forecast.webp'
import remiAdvisor from '../assets/work/remi-advisor.webp'

export interface ProjectLink {
  readonly label: string
  readonly ariaLabel: string
  readonly url: string
}

export interface ProjectViewSpec {
  readonly id: string
  readonly tabLabel: string
  readonly shortCaption: string
  readonly evidenceBadge: string
  readonly captureSource: 'live-demo' | 'source-preview' | 'pending'
  readonly src: string
  readonly width: number
  readonly height: number
  readonly alt: string
  readonly objectPosition?: string
}

export interface ProjectSpec {
  readonly id: string
  readonly title: string
  readonly type: string
  readonly status: string
  readonly headlineLine1: string
  readonly headlineLine2: string
  readonly overview: string
  readonly technical: string
  readonly question: string
  readonly datasetNote: string
  readonly repoLink: ProjectLink
  readonly demoLink?: ProjectLink
  readonly views: readonly ProjectViewSpec[]
}

/**
 * Extensible featured project manifest.
 * Swap any screenshot by replacing the local asset import and metadata here
 * without touching showcase or transition logic. Only verified projects live here.
 */
export const PROJECTS: readonly ProjectSpec[] = [
  {
    id: 'remi',
    title: 'REMI / RETAILMIND',
    type: 'PROJECT',
    status: 'EXPERIMENT',
    headlineLine1: 'IT WAS SUPPOSED',
    headlineLine2: 'TO BE SIMPLE.',
    overview:
      'ReMi started with a fairly reasonable question: can small retailers make sense of their own data? Naturally, machine learning got involved.',
    technical: 'Demand forecasting, product clustering and a conversational AI advisor.',
    question: 'Can sophisticated analytics feel simple enough for a small business?',
    datasetNote: 'All figures shown are 90-day synthetic demo data from the public no-signup demo.',
    repoLink: {
      label: 'INSPECT THE EVIDENCE',
      ariaLabel: 'Inspect the evidence — REMI / RetailMind repository on GitHub',
      url: 'https://github.com/wafiqnawaz/retailmind',
    },
    demoLink: {
      label: 'VIEW LIVE DEMO',
      ariaLabel: 'View live demo — REMI / RetailMind public no-signup demo',
      url: 'https://retailmind-six.vercel.app/',
    },
    views: [
      {
        id: 'overview',
        tabLabel: 'Overview',
        shortCaption:
          'Dashboard overview with sales, profit, margin targets, and an executive briefing drawn from the 90-day synthetic sample dataset.',
        evidenceBadge: 'DEMO DATA · 90-DAY SAMPLE',
        captureSource: 'live-demo',
        src: remiOverview,
        width: 1600,
        height: 1000,
        alt: 'ReMi dashboard overview running on synthetic 90-day demo data showing store financial health receipt cards and executive briefing',
        objectPosition: '50% 0%',
      },
      {
        id: 'forecast',
        tabLabel: 'Forecasting',
        shortCaption:
          '14-day Holt-Winters demand forecast and stock-alert module highlighting projected velocity, reorder windows, and inactive items on sample sales.',
        evidenceBadge: 'DEMO DATA · 90-DAY SAMPLE',
        captureSource: 'live-demo',
        src: remiForecast,
        width: 1600,
        height: 1000,
        alt: 'ReMi Demand Forecast and Stock Alerts module running on synthetic demo data with 14-day stockout timeline cards and projected demand rows',
        objectPosition: '50% 24%',
      },
      {
        id: 'advisor',
        tabLabel: 'AI Advisor',
        shortCaption:
          'Conversational AI Business Advisor interface scoped to retail ledger context — shown idle in demo mode with no query submitted.',
        evidenceBadge: 'DEMO UI · NO QUERY SENT',
        captureSource: 'live-demo',
        src: remiAdvisor,
        width: 1600,
        height: 1000,
        alt: 'ReMi AI Business Advisor modal interface in idle demo state displaying greeting, quick query suggestions, and prompt input with no query submitted',
        objectPosition: '50% 50%',
      },
    ],
  },
] as const

export const PRIMARY_PROJECT = PROJECTS[0]
