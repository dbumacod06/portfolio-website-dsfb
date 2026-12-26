import { PROFESSIONAL_HISTORY } from './history';
import { PROJECTS } from './projects';
import { ARSENAL_TAGS } from './tags';

// Copy that only the Hexcore layout has. Everything else, including the rest of
// each job's bullets, comes from history.js, projects.jsx and tags.js, so those
// stay the source of truth.
const LEAD_BULLETS = {
  'IBM|Senior Python Developer':
    'Worked end to end with stakeholders, from identifying inefficiencies to delivering solutions, applying AI at every step: solution design, feasibility studies and POCs, demos, development, productionization and deployment workflows.',
  'Globe Group|Software Developer':
    'Created automation solutions that saved man-hours, built backend REST APIs for a microservices application, and developed scheduled validation and cleanup tasks on AWS and GCP.',
};

const PROJECT_SUMMARIES = {
  interviewBot:
    'Runs a full job interview by voice. Speech-to-text feeds a LangGraph state machine that moves the conversation through each phase.',
  kafkaSystem:
    'Processes simulated orders through event-driven microservices, with Redis for live analytics and every consumer deployed on Kubernetes.',
  dhobyAI:
    'An agent that understands plain requests, then books Google Calendar and Meet events or drafts and sends the email.',
};

export const JOBS = PROFESSIONAL_HISTORY.map((job) => ({
  ...job,
  bullets: [LEAD_BULLETS[`${job.company}|${job.role}`], ...job.highlightBullets].filter(Boolean),
}));

export const HEX_PROJECTS = PROJECTS.map(({ id, title, category, repoUrl, tags }) => ({
  id,
  title,
  repoUrl,
  tags,
  summary: PROJECT_SUMMARIES[id] ?? category,
}));

export const SKILLS = [
  { name: 'Development', items: ARSENAL_TAGS.development },
  { name: 'Infrastructure', items: ARSENAL_TAGS.infrastructure },
  { name: 'Data', items: [...ARSENAL_TAGS.data, 'Neo4j'] },
  {
    name: 'AI Engineering',
    items: [...ARSENAL_TAGS.aiEngineering, 'Claude', 'Devin', 'Copilot', 'OpenCode'],
  },
];

export const LINKS = {
  linkedin: 'https://www.linkedin.com/in/dhoby-bumacod-2aa8411b3/',
  github: 'https://github.com/dbumacod06',
  // Base64 so the address is not in the page source for scrapers.
  email: 'ZHNmYnVtYWNvZDA2QGdtYWlsLmNvbQ==',
};
