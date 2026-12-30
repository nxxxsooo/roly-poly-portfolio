const name = "Your Name";
const email = "hello@example.com";
const url = "https://example.com";

/**
 * Everything that is specific to one site: name, links, navigation, homepage copy,
 * and the three words printed on the figure's blocks.
 */
export const site = {
  name,
  role: "Designer and maker",
  url,
  email,
  avatar: "/images/avatar.png",

  socials: [
    { name: "GitHub", icon: "github" as const, href: "https://github.com/example", sameAs: true },
    { name: "Email", icon: "email" as const, href: `mailto:${email}` },
    { name: "RSS", icon: "rss" as const, href: `${url}/rss.xml` },
  ],

  nav: [
    { label: "Home", href: "/", icon: "home" as const, blurb: "Sample homepage" },
    { label: "Projects", href: "/work", icon: "grid" as const, blurb: "Sample project index" },
    { label: "Notes", href: "/blog", icon: "book" as const, blurb: "Sample notes" },
    { label: "Objects", href: "/gallery", icon: "gallery" as const, blurb: "Sample pictures" },
  ],

  figureBlocks: [
    { name: "notes", bg: "#2a1f66", fg: "#ffe9cf" },
    { name: "work", bg: "#c9f13d", fg: "#14103a" },
    { name: "play", bg: "#ff9ecb", fg: "#14103a" },
  ],

  projectColours: {
    "field-notes": "#8e78ff",
  } as Record<string, string>,

  home: {
    title: name,
    description: "Sample homepage for this template. Replace the copy in site.config.ts.",
    headline: name,
    subline: "Sample line under the name. The figure can be dragged.",
    primary: { label: "Read the notes", href: "/blog" },
    featuredSlugs: ["field-notes"],
    moreSlugs: ["paper-kit"],
    image: "/og.png",
  },

  proof: [
    { value: "Sample", label: "Replace these three lines in site.config.ts" },
    { value: "2 notes", label: "Example posts, one of them in two languages" },
    { value: "2 projects", label: "Example case studies with covers" },
  ],

  about: {
    label: "About",
    intro: "Sample introduction. Say who you are in a sentence or two.",
    capabilities: [
      {
        title: "Sample: writing",
        description: "Replace this card with something you actually do.",
        proof: "Labelled sample.",
      },
      {
        title: "Sample: making",
        description: "A second sample card, wired to the same grid.",
        proof: "Labelled sample.",
      },
      {
        title: "Sample: showing",
        description: "The number below is placeholder text, not a metric.",
        proof: "Replace the number.",
        stat: "00",
      },
      {
        title: "Sample: checking",
        description: "A fourth sample card so the grid keeps its shape.",
        proof: "Labelled sample.",
      },
    ],
    timeline: {
      label: "Sample timeline",
      title: "Replace these entries",
      items: [
        { year: "2024", title: "Sample start", description: "A labelled placeholder, not a real event." },
        { year: "2026", title: "Sample now", description: "Add the work you want to show." },
      ],
    },
    engagements: {
      title: "Sample offers",
      description: "Replace this with how people can work with you.",
      types: ["A conversation", "A small build"],
      link: "/work",
      linkLabel: "See projects",
    },
    belief: "Sample sentence. Replace it with a line you mean.",
    calendar: { display: false, link: "" },
  },

  blog: {
    label: "Notes",
    title: "Notes",
    description: "Sample notes. Replace them with your own MDX files.",
    lede: "Two example notes. One is in English and Chinese.",
    topics: [
      { name: "Sample", cn: "示例" },
    ],
  },

  work: {
    label: "Projects",
    title: "Projects",
    description: "Sample projects. Replace them with your own case studies.",
    lede: "Two example projects. The first is featured.",
  },

  gallery: {
    label: "Objects",
    title: "Objects",
    description: "Sample pictures drawn in the site palette.",
    lede: "Example pictures, not photographs. Swap in your own.",
    groups: [
      {
        title: "Samples",
        note: undefined as { text: string; links: { label: string; href: string }[] } | undefined,
        images: [
          { src: "/images/gallery/field.png", alt: "Sample: orange field with a cream circle" },
          { src: "/images/gallery/lime.png", alt: "Sample: lime block on a violet ground" },
          { src: "/images/gallery/pink.png", alt: "Sample: pink circle on cream" },
          { src: "/images/gallery/stack.png", alt: "Sample: three stacked blocks in the site colours" },
        ],
      },
    ],
  },

  featuredProjects: [
    {
      slug: "field-notes",
      title: "Field notes",
      summary: "Sample project. A short case study you can replace.",
      status: "Sample",
    },
  ],
}
