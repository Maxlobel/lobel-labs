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
    slug: "next-upload",
    title: "Next Upload",
    category: "Personal project · Creator analytics",
    status: "Beta",
    summary: "Plan a YouTube video, write the opening and use your channel’s results to decide what to test next.",
    problem: "How do you choose which video to make next with limited time?",
    contribution: "Connected an idea bank and production briefs to comparisons with a creator’s own uploads.",
    current: "A browser based planner with CSV import and YouTube Partner Program milestones.",
    tools: ["JavaScript", "SVG", "YouTube Analytics"],
    href: "/next-upload",
  },
  {
    slug: "framehouse",
    title: "Framehouse",
    category: "Creative tools · Animation",
    status: "Beta",
    summary: "Turn a short script into a vertical animation. Pick a story, edit five captions, add narration and export the video.",
    problem: "How quickly can you turn a story into a watchable first cut?",
    contribution: "Built an animation editor with reusable scenes, timing controls and browser recording.",
    current: "Three animated templates with local version history.",
    tools: ["Animation", "Video", "Storytelling"],
    href: "/projects/framehouse",
    demoHref: "/projects/framehouse",
  },
  {
    slug: "who-owns-boston",
    title: "Who Owns Boston?",
    category: "Personal project · Local research",
    status: "Beta",
    summary: "Search Boston businesses and buildings to see who owns them, who invested and where the paper trail ends.",
    problem: "Which companies are behind familiar names in Boston?",
    contribution: "Connected places and brands to dated sources and mapped individual properties.",
    current: "A searchable directory of selected records across Greater Boston.",
    tools: ["Leaflet", "OpenStreetMap", "JavaScript"],
    href: "/who-owns-boston",
  },
  {
    slug: "forecast-audit",
    title: "Forecast Audit",
    category: "Personal project · Skiing",
    status: "Beta",
    summary: "Compare predicted snowfall, reported base depth and open trails, then see how forecasters did in past storms.",
    problem: "Where is snow expected before the lifts open, and how close were earlier forecasts?",
    contribution: "Matched snowfall predictions and NOAA estimates for the same mountain areas and morning reporting windows.",
    current: "Plan a trip to 16 ski areas and check historical forecasts against resort reports.",
    tools: ["Open Meteo", "NOAA", "Python"],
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
