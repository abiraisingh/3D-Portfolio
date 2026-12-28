export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  tech: string;
  accentColor: string;
  surfaceTint: string;
  headingColor: string;
  repoUrl: string;
  liveUrl?: string;
  liveAction?: 'home';
  screenTheme: 'velnora' | 'neoid' | 'villagers' | 'portfolio';
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'velnora',
    index: '01',
    title: 'Velnora',
    subtitle: 'Full-Stack E-Commerce Storefront',
    description:
      'Responsive e-commerce platform with catalog filtering, login-protected checkout, customer order history, admin dashboard, Supabase PostgreSQL RLS policies, and server-side Cashfree webhook payments.',
    tech: 'React · TypeScript · Vite · Supabase · Cashfree API · Cloudflare Workers',
    accentColor: '#9a3412',
    surfaceTint: '#fff4ed',
    headingColor: 'text-[#9a3412]',
    repoUrl: 'https://github.com/abiraisingh/Velnora',
    liveUrl: 'https://velnora.velnora.workers.dev/',
    screenTheme: 'velnora',
  },
  {
    id: 'neoid',
    index: '02',
    title: 'NeoID (IdentityFirst)',
    subtitle: 'Address-Free Digital Identity Platform',
    description:
      'Privacy-first welfare platform generating cryptographic unique ID cards for unhoused individuals without address proof — with masked verification, zero photo storage, IP rate limiting, and Razorpay donations.',
    tech: 'React · Vite · Node.js · Express · MongoDB · Razorpay API · Tailwind CSS',
    accentColor: '#0f766e',
    surfaceTint: '#edf9f7',
    headingColor: 'text-[#115e59]',
    repoUrl: 'https://github.com/abiraisingh/id-for-all-cards',
    liveUrl: 'https://neo-id.vercel.app/',
    screenTheme: 'neoid',
  },
  {
    id: 'the-villagers',
    index: '03',
    title: 'The Villagers',
    subtitle: 'Geolocation Community Heritage Platform',
    description:
      'Digital cultural archive clustering community stories, recipes, specialties, and media by postal pincode, powered by TanStack Query caching and indexed relational schemas via Prisma ORM on PostgreSQL.',
    tech: 'React · TypeScript · Node.js · Express · PostgreSQL · Prisma ORM · TanStack Query',
    accentColor: '#14532d',
    surfaceTint: '#eef8f1',
    headingColor: 'text-[#14532d]',
    repoUrl: 'https://github.com/abiraisingh/The-Villagers',
    liveUrl: 'https://the-villagers-app.vercel.app/',
    screenTheme: 'villagers',
  },
  {
    id: 'portfolio-3d',
    index: '04',
    title: 'Interactive 3D Portfolio',
    subtitle: 'Creative Web · Personal Project',
    description:
      'Multi-page interactive developer portfolio featuring custom procedural 3D scenes, smooth camera framing, live GitHub activity tracking, EmailJS contact form, and accessible high-contrast typography.',
    tech: 'React · TypeScript · Three.js · Tailwind CSS · EmailJS',
    accentColor: '#4c1d95',
    surfaceTint: '#f5f2ff',
    headingColor: 'text-[#4c1d95]',
    repoUrl: 'https://github.com/abiraisingh',
    liveAction: 'home',
    screenTheme: 'portfolio',
  },
];
