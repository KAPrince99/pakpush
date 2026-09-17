import type {
  ApplyResume,
  ApplySkillCategory,
} from "@/schemas/apply-ai/profile.schema";

const HEADLINE = "Frontend-Focused Full-Stack Engineer";

const SUMMARY =
  "Frontend-focused Full-Stack Engineer specializing in React, Next.js, and TypeScript, with hands-on experience building and shipping AI-powered products. Experienced with Node.js, API integrations, PostgreSQL/Supabase, authentication, payments, and real-time applications. Built a production AI voice companion SaaS from concept to launch, owning core frontend experiences, backend integrations, authentication, payments, and real-time AI interactions. Contributed to production AI image and video generation workflows. Strong at turning product ideas into polished, responsive experiences and delivering features end-to-end.";

const CODRESS_BULLETS = [
  "Built production image and video generation workflows for an AI fashion platform that turns designer sketches into fashion visuals.",
  "Developed React/Next.js interfaces connecting uploads, generation requests, asynchronous results, credits, and user interactions with the FastAPI backend.",
  "Integrated AI image and video generation features with the FastAPI backend and the application's Supabase-backed data layer.",
  "Helped consolidate separate image and video creation flows into a shared studio workflow, creating a more consistent experience and reducing duplicated product flows.",
  "Improved application performance through Next.js image optimization, lazy loading, prefetching, and rendering improvements.",
  "Built generation history and favorites functionality while improving accessibility across modals and interactive components.",
  "Collaborated remotely with the CTO and engineering team on product decisions, FastAPI integrations, generation pipelines, and production issues.",
];

const STANECT_BULLETS = [
  "Built and shipped a production AI voice companion SaaS from concept to launch, owning core frontend experiences, backend integrations, authentication, payments, and real-time AI interactions.",
  "Designed the frontend architecture and product experience for real-time voice conversations, including onboarding, companion creation, conversations, and transcripts.",
  "Integrated Vapi AI and OpenAI APIs to power conversational voice experiences and connect user interactions with real-time AI responses.",
  "Implemented real-time communication and streaming interactions to keep voice conversations responsive as AI responses were generated.",
  "Built authentication, user management, backend logic, and data flows using Clerk, Supabase/PostgreSQL, and server-side functionality.",
  "Improved performance using Next.js and React Server Components, while refining onboarding and conversational flows based on user feedback.",
];

const GAF_BULLETS = [
  "Maintained mission-critical technical systems with 99.9% uptime across network, hardware, and infrastructure environments.",
  "Diagnosed and resolved technical issues involving system integrations, enterprise networking, and operational workflows.",
  "Standardized device configurations and maintenance procedures to improve system stability, reliability, and security.",
  "Provided technical troubleshooting and support across multiple departments.",
];

const PETRY_BULLETS = [
  "Built a Kanban project management application with React and Next.js for creating boards, managing tasks, and moving work across workflow stages.",
  "Implemented drag-and-drop interactions with dnd-kit and optimized state updates to reduce unnecessary UI re-renders.",
  "Built reusable components and modular frontend architecture to make new workflow features easier to develop and maintain.",
  "Implemented optimistic UI updates to keep task interactions responsive while synchronizing changes with Supabase.",
  "Added authentication and route protection with Clerk and resolved hydration issues in interactive components.",
];

const SKILL_GROUPS: Array<{ category: ApplySkillCategory; names: string[] }> = [
  { category: "language", names: ["TypeScript", "JavaScript", "Python"] },
  {
    category: "frontend",
    names: [
      "React",
      "Next.js",
      "Tailwind CSS",
      "Responsive Design",
      "Component Architecture",
      "SSR",
      "React Server Components",
      "Accessibility",
      "Animation",
    ],
  },
  {
    category: "state",
    names: [
      "TanStack Query",
      "Zustand",
      "Redux",
      "Context API",
      "Data Fetching",
    ],
  },
  {
    category: "backend",
    names: [
      "Node.js",
      "FastAPI",
      "REST APIs",
      "API Integration",
      "Authentication",
      "Authorization",
      "Backend Logic",
    ],
  },
  { category: "database", names: ["PostgreSQL", "Supabase"] },
  {
    category: "ai",
    names: [
      "OpenAI APIs",
      "Vapi AI",
      "Gemini",
      "AI SDKs",
      "WebSockets",
      "Streaming",
      "Image/Video Generation APIs",
    ],
  },
  {
    category: "payments",
    names: ["Clerk", "Stripe", "Paystack", "OAuth 2.0"],
  },
  {
    category: "tool",
    names: ["Git", "GitHub", "Vercel", "Railway", "Postman", "Jest", "CI/CD"],
  },
];

function keyOf(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function matchKey(value: string, key: string) {
  return keyOf(value).includes(key);
}

function namedSkills(existing: ApplyResume["skills"]) {
  const byName = new Map(
    existing.map((skill) => [skill.name.trim().toLowerCase(), skill]),
  );

  return SKILL_GROUPS.flatMap((group) =>
    group.names.map((name) => {
      const previous = byName.get(name.trim().toLowerCase());

      return {
        id: previous?.id ?? crypto.randomUUID(),
        name,
        category: group.category,
      };
    }),
  );
}

export function tightenBaseResume(resume: ApplyResume): ApplyResume {
  return {
    ...resume,
    headline: HEADLINE,
    professionalSummary: SUMMARY,
    location: resume.location.trim() || "Accra, Ghana (Remote Ready)",
    skills: namedSkills(resume.skills),
    experiences: resume.experiences.map((item) => {
      if (matchKey(item.company, "codress")) {
        return {
          ...item,
          title: "Full-Stack Engineer (Frontend-Focused)",
          bullets: CODRESS_BULLETS,
        };
      }

      if (matchKey(item.company, "stanect")) {
        return {
          ...item,
          title: "Founder & Full-Stack Engineer",
          bullets: STANECT_BULLETS,
        };
      }

      if (
        matchKey(item.company, "ghanaarmedforces") ||
        matchKey(item.title, "itsolutions")
      ) {
        return {
          ...item,
          title: "IT Solutions Engineer",
          company: "Ghana Armed Forces",
          bullets: GAF_BULLETS,
        };
      }

      return item;
    }),
    projects: resume.projects.flatMap((item) => {
      if (matchKey(item.name, "tiny45")) {
        return [];
      }

      if (matchKey(item.name, "petry")) {
        return [
          {
            ...item,
            name: "Petry",
            description: "Kanban Project Management App",
            bullets: PETRY_BULLETS,
          },
        ];
      }

      return [item];
    }),
  };
}
