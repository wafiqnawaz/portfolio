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

export interface ProjectCaseStudy {
  readonly problem: string
  readonly features: readonly string[]
  readonly architecture: string
  readonly stack: readonly string[]
  readonly challenges: readonly string[]
  readonly demoDisclosure: string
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
  readonly caseStudy: ProjectCaseStudy
  readonly views: readonly ProjectViewSpec[]
}

/**
 * Extensible featured project manifest.
 * Only verified, published capabilities of the public REMI / RetailMind demo are listed here.
 * Local development iterations (e.g., V3.0D Register / Lens) are intentionally excluded.
 */
export const PROJECTS: readonly ProjectSpec[] = [
  {
    id: 'remi',
    title: 'REMI / RETAILMIND',
    type: 'FULL-STACK',
    status: 'LIVE DEMO',
    headlineLine1: 'REMI /',
    headlineLine2: 'RETAILMIND.',
    overview:
      'Small retailers often have sales logs but no clear way to spot demand shifts, margin leaks, or slow stock. ReMi turns a store’s ledger into an interactive analytics terminal with zero signup required.',
    technical:
      'React 19 · Vite 8 · FastAPI · PostgreSQL · SQLAlchemy Async · NumPy',
    question:
      'Analytics run on a 90-day synthetic demo store. Elasticity scenarios are illustrative; forecasts rely on sales history alone.',
    datasetNote:
      'Public no-signup demo · 90-day synthetic dataset · Live demo and source code verified.',
    repoLink: {
      label: 'SOURCE CODE',
      ariaLabel: 'Source code — REMI / RetailMind repository on GitHub',
      url: 'https://github.com/wafiqnawaz/retailmind',
    },
    demoLink: {
      label: 'LIVE DEMO',
      ariaLabel: 'Live demo — REMI / RetailMind public no-signup demo',
      url: 'https://retailmind-six.vercel.app/',
    },
    caseStudy: {
      problem:
        'Independent retailers typically export transactions into spreadsheets that are hard to interpret day to day. ReMi was built as a lightweight analytics workbench to answer practical questions around revenue health, gross margin, demand trajectory, product mix, and pricing sensitivity without requiring a data team.',
      features: [
        'Sales analysis across 7d, 30d, 90d, and month-to-date windows with revenue, COGS, gross profit, margin targets, and customer channel breakdowns.',
        'Demand forecasting using pure NumPy additive Holt-Winters (7- and 14-day horizons, with a rolling-average fallback for sparse series), plus Z-score spike/drop and 30d+ inactive product alerts.',
        'Product segmentation via standardized K-Means clustering (Best sellers, Volume drivers, Hidden gems, Slow movers) and Pareto ABC revenue priority tiers.',
        'Pricing experiment simulator covering −30% to +30% price changes using explicitly labelled illustrative category elasticity assumptions.',
        'Searchable sales ledger with CSV/XLSX import and export, plus an AI Business Advisor modal shown idle in the public demo with no query submitted.',
      ],
      architecture:
        'The React 19 + Vite 8 frontend (with Recharts visualizations) communicates over REST (/api/v1) with a FastAPI backend backed by PostgreSQL through async SQLAlchemy and Alembic migrations. Visitors land directly in a 90-day synthetic demo store with no signup required; statistical calculations and forecasting execute in Python and NumPy without heavy ML libraries or external LLM calls.',
      stack: [
        'React 19',
        'Vite 8',
        'Recharts',
        'FastAPI',
        'SQLAlchemy Async',
        'Alembic',
        'Pydantic v2',
        'PostgreSQL',
        'NumPy',
        'SlowAPI',
      ],
      challenges: [
        'Keeping gross margin calculations revenue-weighted rather than using unweighted product averages so KPI cards, categories, and ABC tables reconcile accurately across missing or partial cost data (engineering challenge under ongoing refinement, not claimed as resolved in the published demo).',
        'Keeping analytics responsive without heavy ML dependencies by implementing Holt-Winters smoothing and K-Means clustering directly in NumPy.',
        'Designing per-visitor guest isolation so demo imports or resets cannot leak across sessions or affect shared data (engineering challenge under ongoing refinement, not claimed as resolved in the published demo).',
        'Limitations: forecasts degrade on intermittent SKUs or sudden unrecorded shocks; the pricing simulator uses illustrative elasticity assumptions rather than fitted historical elasticity; and sales-only ledgers do not track physical warehouse stock counts.',
      ],
      demoDisclosure:
        'All figures in the screenshots and live demo come from a 90-day synthetic dataset. Features and fixes under local development are not claimed as live in the published demo.',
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
