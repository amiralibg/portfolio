// ✏️ All resume content lives here — edit this file to update the site.
//
// Employment lives here; personal work lives in projects.ts. Nothing appears in
// both. Each job carries a full case study (story + metrics) so the Experience
// tab can open the same Quick Look panel the Projects tab uses.
import type { CaseStudy } from './caseStudy'

export interface ExperienceItem extends CaseStudy {
  company: string
  period: string
  blurb?: string
  points: string[]
}

export interface SkillGroup {
  group: string
  items: string[]
}

export const resume = {
  name: 'Amirali Beigi',
  title: 'Full-Stack Engineer',
  tagline: 'React • Next.js • TypeScript • Node.js • PostgreSQL',
  email: 'amiralibgi.dev@gmail.com',
  links: {
    github: 'https://github.com/amiralibg',
    linkedin: 'https://linkedin.com/in/amiralibeigi',
    x: 'https://x.com/_amiralibgi',
  },
  // Flip `open` to false to switch the whole site (menubar status, header
  // chip, hire-me banner) to a neutral "open to interesting work" state.
  availability: {
    open: true,
    headline: 'Currently available for new projects',
    closedHeadline: 'Open to interesting work',
    note: 'Taking on full-time roles and select freelance projects — open to remote.',
    timezone: 'GMT+3:30 · Tehran',
    response: 'replies within 24 hours',
  },
  // The "what I can do for you" cards on the hire-me tab.
  services: [
    {
      title: 'End-to-end products',
      blurb:
        'Full-stack web apps from schema to deploy — React / Next.js UIs, Fastify / Node.js APIs, PostgreSQL, Redis, and Docker CI.',
    },
    {
      title: 'AI & MCP systems',
      blurb:
        'Resumable streaming interfaces, AI site builders, MCP servers, and agentic product workflows that feel instant.',
    },
    {
      title: 'Engineering leadership',
      blurb:
        'Mentoring, code-review culture, testing budgets, and scalable component architecture for growing teams.',
    },
  ],
  about:
    'Full-stack engineer with 6+ years of experience, strongest on the frontend. ' +
    'Spent the last four years leading a frontend team at Landin, rebuilding its ' +
    'page editor for mobile and building Landin Studio, a new AI site builder. ' +
    'Recently built Dayere from scratch (20K+ verification inquiries via Instagram ' +
    'workflows) alongside product and integration work at ProDirect, Go/WebSocket ' +
    'tooling, MCP servers, and native macOS apps in Swift and Rust. Maintainer of ' +
    'Unstream (250+ stars) and Doran (85+ stars).',
  highlights: [
    '6+ years of experience',
    'Full-stack delivery',
    'AI & MCP workflows',
    'Open-source maintainer',
  ],
  experience: [
    {
      slug: 'prodirect-dayere',
      company: 'ProDirect & Dayere',
      name: 'ProDirect & Dayere',
      role: 'Full-Stack Engineer · Part-time',
      period: '2026 — Present',
      year: '2026 — Present',
      kind: 'product',
      cover: '/projects/dayere.webp',
      gallery: ['/projects/prodirect.webp', '/projects/edict.webp'],
      tagline: 'Instagram automation SaaS (ProDirect) and seller verification (Dayere)',
      blurb: 'Instagram automation SaaS (ProDirect) and seller verification platform (Dayere).',
      points: [
        'Built Dayere (dayere.ai) from scratch across a Fastify/TypeScript API, PostgreSQL, Redis, React dashboard and admin apps, and an Astro landing page. Scaled to 20K+ verification inquiries, backed by Vitest suites, Docker CI, and a ≥95 Lighthouse performance budget.',
        'Built Dayere’s verification, payment, and Instagram DM/comment workflows with idempotent message handling and Redis-backed concurrency control.',
        'Worked across ProDirect (prodirect.ai), building multi-workspace support, store-builder features, webhook integrations, and the Telegram channel and bilingual RTL inbox UI for its Go/WebSocket help desk.',
        'Co-built Edict (github.com/edicthq/edict), an open-source issue tracker for AI coding agents with a built-in MCP server; built its interactive landing page, desktop tab shell, and email delivery.',
      ],
      story: {
        problem:
          'Instagram sellers needed trustworthy verification under spiky DM and comment ' +
          'traffic, ProDirect needed multi-workspace automation and a unified help desk, ' +
          'and AI coding agents needed an issue tracker built for them.',
        built:
          'Built Dayere from scratch (Fastify/TypeScript API, PostgreSQL, Redis, React ' +
          'dashboard/admin, Astro landing) with idempotent Instagram workflows and Redis ' +
          'concurrency control; shipped multi-workspace, store-builder, webhook, and ' +
          'Telegram/RTL help desk features on ProDirect; and co-built Edict with its MCP ' +
          'server, interactive landing page, desktop tab shell, and email delivery.',
        impact:
          'Dayere scaled to 20K+ verification inquiries, backed by Vitest suites, Docker CI, ' +
          'and a ≥95 Lighthouse performance budget.',
      },
      metrics: [
        { value: '20K+', label: 'inquiries' },
        { value: '≥95', label: 'Lighthouse budget' },
        { value: 'MCP', label: 'agent tracker' },
      ],
      tech: ['TypeScript', 'React 19', 'Fastify', 'Astro', 'Go', 'PostgreSQL', 'Redis', 'Drizzle', 'Docker', 'Vitest', 'MCP'],
      links: { live: 'https://dayere.ai', github: 'https://github.com/edicthq/edict' },
    },
    {
      slug: 'landin',
      company: 'Landin',
      name: 'Landin',
      role: 'Senior Frontend Engineer · Full-time',
      period: '2022 — Present',
      year: '2022 — Present',
      kind: 'product',
      cover: '/projects/landin-studio.webp',
      gallery: ['/projects/landin.webp'],
      tagline: 'No-code landing page builder (1M+ users) and Landin Studio AI builder',
      blurb: 'No-code landing page builder (landin.ir) and AI site studio (landin.studio).',
      points: [
        'Built Landin Studio (landin.studio) from scratch: a new AI website builder where users chat in Persian to generate a live React site they can visually edit and publish, using resumable SSE generation, cross-tab BroadcastChannel sync, and live postMessage iframe patching.',
        'Rebuilt the main page editor solo, taking it from desktop-only to mobile so people can build and publish landing pages from a phone.',
        'Led a team of three frontend engineers, running code reviews, sprint planning, and product handoff; implemented a single-flight JWT refresh layer with transient retry backoff and Vitest coverage across shared modules.',
        'Built 20+ templates and the shared component system behind the builder and its templates; user engagement grew 30% over that period.',
      ],
      story: {
        problem:
          'Non-technical marketers needed both a mobile-ready visual page editor and an AI ' +
          'studio where chatting in Persian produces a live, editable React site without ' +
          'dropping streams or losing edits across tabs.',
        built:
          'Built Landin Studio from scratch with resumable SSE generation, cross-tab ' +
          'BroadcastChannel sync, and live postMessage iframe patching; rebuilt the main ' +
          'page editor solo for mobile; shipped 20+ templates; led three engineers; and ' +
          'implemented single-flight JWT refresh with Vitest coverage across shared modules.',
        impact:
          'The platform serves 1M+ users across mobile and desktop, and the builder and ' +
          'template improvements drove a 30% lift in user engagement.',
      },
      metrics: [
        { value: '1M+', label: 'users' },
        { value: '+30%', label: 'engagement' },
        { value: '20+', label: 'templates' },
      ],
      tech: ['React', 'Next.js', 'TypeScript', 'Vite', 'TailwindCSS', 'Redux', 'TanStack Query', 'Framer Motion', 'Vitest'],
      links: { live: 'https://landin.ir' },
    },
    {
      slug: 'ply',
      company: 'Ply',
      name: 'Ply',
      role: 'Frontend Engineer · Part-time',
      period: '2025 — 2026',
      year: '2025 — 2026',
      kind: 'product',
      tagline: 'AI-powered client products for a UAE design studio',
      blurb: 'Design studio in the UAE building web products for clients.',
      points: [
        'Built AI chat interfaces that stream responses token by token instead of waiting for the full reply.',
        'Took three client products from design handoff to production on Next.js 16 and React 19.',
        'Worked on Ply’s own site and the shared Next.js and shadcn starter new client projects build from.',
      ],
      story: {
        problem:
          'LLM products live or die on perceived latency — a chat UI that waits for a ' +
          'complete response feels broken, however fast the model actually is.',
        built:
          'Built token-by-token streaming AI chat interfaces, took three client products ' +
          'from design handoff to production on Next.js 16 and React 19, and worked on ' +
          'Ply’s own site and shared Next.js + shadcn starter.',
        impact:
          'Shipped three production client products and a reusable studio starter with ' +
          'conversational UX that feels instant from the first token.',
      },
      metrics: [
        { value: '3', label: 'client products' },
        { value: 'live', label: 'token streaming' },
      ],
      tech: ['Next.js 16', 'React 19', 'TypeScript', 'shadcn/ui', 'Supabase', 'Zustand', 'AWS Amplify', 'Sentry'],
    },
    {
      slug: 'cinemac',
      company: 'Cinemac (Jcoders)',
      name: 'Cinemac',
      role: 'Frontend Engineer · Full-time',
      period: '2021 — 2022',
      year: '2021 — 2022',
      kind: 'product',
      tagline: 'Video-on-demand streaming platform, 10,000+ users',
      blurb: 'Video-on-demand streaming platform, 10,000+ users.',
      points: [
        'Built frontend features for the streaming site and video player, including keyboard shortcuts and subtitle support.',
        'Kept a separate Webpack and Babel compatibility build so the site ran reliably on older smart-TV browsers.',
      ],
      story: {
        problem:
          'A streaming service needed a player experience that worked everywhere — ' +
          'including years-old smart-TV browsers with no modern JavaScript support.',
        built:
          'Built frontend features for the streaming site and video player — keyboard ' +
          'shortcuts and subtitle support — alongside a separate Webpack and Babel ' +
          'compatibility build for older smart-TV browsers.',
        impact:
          'Reliable, accessible playback for 10,000+ users across modern desktops and ' +
          'legacy smart TVs.',
      },
      metrics: [
        { value: '10k+', label: 'users' },
        { value: 'TV', label: 'legacy support' },
      ],
      tech: ['Nuxt.js', 'Video.js', 'Webpack', 'Babel', 'SCSS'],
    },
    {
      slug: 'doreddy',
      company: 'Doreddy',
      name: 'Doreddy',
      role: 'Co-founder & Frontend Engineer · Full-time',
      period: '2020 — 2021',
      year: '2020 — 2021',
      kind: 'startup',
      tagline: 'Online classrooms, built when schools closed for COVID',
      blurb: 'Online classrooms, built when schools closed for COVID.',
      points: [
        'Co-founded the product and built most of the frontend, including the WebRTC layer for live video between students and teachers.',
        'Designed the classroom UI and reworked it directly as teachers reported what wasn’t working.',
      ],
      story: {
        problem:
          'COVID closed classrooms overnight, and teachers needed to run real lessons ' +
          'online — not just a video call, but a room built for teaching.',
        built:
          'Co-founded the product and built most of the frontend, including the WebRTC ' +
          'layer for live video between students and teachers, iterating directly on the ' +
          'classroom UI from teacher feedback.',
        impact:
          'A working remote classroom shipped under pandemic time pressure and refined ' +
          'around real classroom workflows.',
      },
      metrics: [
        { value: 'WebRTC', label: 'live video' },
        { value: '0→1', label: 'co-founded' },
      ],
      tech: ['React.js', 'Socket.io', 'WebRTC', 'Material UI', 'Express.js', 'MongoDB'],
    },
  ] satisfies ExperienceItem[],
  skills: [
    { group: 'Languages', items: ['TypeScript', 'JavaScript', 'Swift', 'Go', 'Python', 'Rust', 'HTML', 'CSS'] },
    {
      group: 'Frontend',
      items: ['React', 'Next.js', 'Astro', 'Vue', 'Nuxt', 'TailwindCSS', 'shadcn/ui', 'SCSS', 'Material UI', 'Framer Motion'],
    },
    { group: 'Desktop', items: ['SwiftUI', 'AppKit', 'WebKit', 'Tauri'] },
    { group: 'State & Data', items: ['Zustand', 'Redux', 'TanStack Query'] },
    {
      group: 'Backend',
      items: ['Node.js', 'Fastify', 'Express.js', 'FastAPI', 'PostgreSQL', 'Redis', 'MongoDB', 'Drizzle', 'Supabase', 'REST'],
    },
    {
      group: 'AI',
      items: ['LLM integrations', 'Streaming chat interfaces', 'MCP servers', 'Agent workflows'],
    },
    {
      group: 'Infra & Tools',
      items: ['Docker', 'CI/CD', 'AWS Amplify', 'Git', 'Vite', 'Webpack', 'Vitest', 'Playwright', 'Sentry'],
    },
  ] satisfies SkillGroup[],
}
