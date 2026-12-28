export type ProjectStatus =
  | "In progress"
  | "Beta"
  | "Active"
  | "Complete"
  | "Archived";
export type Project = {
  slug: string;
  title: string;
  category: string;
  status: ProjectStatus;
  summary: string;
  problem: string;
  contribution: string;
  current: string;
  tools: string[];
  href?: string;
  demoHref?: string;
  github?: string;
};
export const projects: Project[] = [
  {
    slug: "forecast-audit",
    title: "Forecast Audit",
    category: "Personal project · Weather analytics",
    status: "Beta",
    summary: "Which forecast came closest? Compare three weather models and an experimental blend against airport readings across New England.",
    problem: "A weather app changes its forecast throughout the day. How accurate was the prediction you saw two days ago?",
    contribution: "Matched archived temperature forecasts to airport observations and tested a blend that corrects for recent errors.",
    current: "Six stations with 24, 48 and 72 hour comparisons, daily data downloads and a Boston storm report.",
    tools: ["JavaScript", "Open Meteo", "Iowa Mesonet"],
    href: "/weather",
  },
  {
    slug: "apres-boston",
    title: "Après Boston",
    category: "Personal project · Community",
    status: "Beta",
    summary:
      "A community app for Boston skiers to plan trips, find their crew, and meet up for après.",
    problem:
      "Ski plans and meetup details are often scattered across conversations.",
    contribution:
      "Built a place for trip planning, friends, ski logs, and après meetups.",
    current:
      "A working beta with sign in and community features. Testing and refinement are ongoing.",
    tools: ["React", "TypeScript", "Supabase"],
    href: "https://apresboston.app/",
  },
  {
    slug: "the-cure-club",
    title: "The Cure Club",
    category: "Personal project · Brand design",
    status: "In progress",
    summary:
      "A Boston cured salmon storefront concept. Explore a four flavor tasting flight and a home curing kit.",
    problem:
      "How do you help someone choose a salmon cure they’ve never tasted?",
    contribution:
      "Designed the brand and built a storefront with tasting notes, serving ideas and an interactive shopping bag.",
    current:
      "A working storefront demo with sample pricing. Orders and payments are disabled.",
    tools: ["HTML", "CSS", "JavaScript"],
    href: "/projects/the-cure-club",
  },
  {
    slug: "rolevista",
    title: "RoleVista",
    category: "Personal project · Career exploration",
    status: "In progress",
    summary:
      "A career assessment project exploring how interests and skills can inform career direction.",
    problem:
      "People exploring their next career move need a structured way to think about what fits them.",
    contribution:
      "Built a career assessment application with a React frontend and a Node.js backend, including assessment and results flows.",
    current:
      "Development project. The source is available; it is not presented here as a finished commercial service.",
    tools: ["React", "Node.js", "SQLite"],
    github: "https://github.com/Maxlobel/rolevista",
  },
  {
    slug: "clockmiester",
    title: "ClockMiester",
    category: "Collaboration · Product configurator",
    status: "Beta",
    summary:
      "An interactive color configurator for a handmade, 3D printed mechanical clock with exposed gears and a pendulum.",
    problem:
      "Customizing a clock is difficult when buyers cannot see how their chosen colors work together across individual parts.",
    contribution:
      "Designed and built an interactive concept that lets people select clock components and preview color combinations, using a photo of the physical clock as a visual reference.",
    current:
      "Interactive visual demo complete. Exact CAD geometry, verified manufacturing color options, live pricing, and automated part ordering are planned but not connected yet.",
    tools: ["Interactive prototype", "Product visualization", "Color customization"],
    href: "/projects/clockmeister",
    demoHref: "/projects/clockmeister",
  },
];
