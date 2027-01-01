import React from 'react';
import { PROJECT_TAGS } from './tags';

export const PROJECTS = [
  {
    id: 'hatifize',
    title: 'Hatifize',
    category: 'Cost-Splitting Web App',
    categoryColor: 'text-cyan',
    variant: 'cyan',
    siteUrl: 'https://hatifize.com',
    tags: PROJECT_TAGS.hatifize,
    tagClass: 'tech-tag',
    description: (
      <>
        Built a Filipino cost-splitting web app for sharing restaurant bills, rent, and trips with friends and groups.
        Expenses can be split equally, by exact amount, by percentage, or item by item, with running balances and recorded settlements.
        Runs a <span className="text-cyan">Next.js</span> frontend and a <span className="text-gold">FastAPI</span> backend over <span className="text-cyan">PostgreSQL</span>, deployed on <span className="text-gold">DigitalOcean App Platform</span>.
      </>
    )
  },
  {
    id: 'interviewBot',
    title: 'AI Mock Interviewer',
    category: 'AI-Powered Voice Interview Platform',
    categoryColor: 'text-gold',
    variant: 'gold',
    repoUrl: 'https://github.com/dbumacod06/ai-mock-interviewer',
    tags: PROJECT_TAGS.interviewBot,
    tagClass: 'tech-tag-gold',
    description: (
      <>
        Architected a stateless, AI-powered voice interview platform that conducts fully automated job interviews from start to finish.
        Combines <span className="text-gold">OpenAI's speech-to-text</span> for accurate transcription with LLM-driven agents managed through a <span className="text-gold">LangGraph</span> state machine enforcing a structured multi-phase interview flow.
        Built with a <span className="text-gold">FastAPI</span> backend and <span className="text-cyan">React</span> voice assistant UI, with all session state persisted in <span className="text-gold">Supabase</span> for zero session affinity and horizontal scalability.
      </>
    )
  },
  {
    id: 'kafkaSystem',
    title: 'Kafka Order Processing System',
    category: 'Microservices & Data Streaming',
    categoryColor: 'text-cyan',
    variant: 'cyan',
    repoUrl: 'https://github.com/dbumacod06/simple-kafka-system',
    tags: PROJECT_TAGS.kafkaSystem,
    tagClass: 'tech-tag',
    description: (
      <>
        Engineered a resilient event-driven microservices architecture to process simulated orders at scale.
        Leveraged <span className="text-cyan">Apache Kafka</span> for message brokering and <span className="text-cyan">Redis</span> for real-time analytics.
        Deployed the entire multi-consumer topology (including database persistence and automated email notifications) via <span className="text-gold">Kubernetes (Minikube)</span> utilizing Supabase for inventory state tracking.
      </>
    )
  },
  {
    id: 'dhobyAI',
    title: "Dhoby's AI Personal Assistant",
    category: 'AI Engineering',
    categoryColor: 'text-gold',
    variant: 'gold',
    repoUrl: 'https://github.com/dbumacod06/pydantic-ai-assistant',
    tags: PROJECT_TAGS.dhobyAI,
    tagClass: 'tech-tag-gold',
    description: (
      <>
        Developed a conversational AI agent designed to dynamically comprehend user intent via natural language and directly execute utility tasks.
        Built with <span className="text-gold">PydanticAI</span> and the Minimax M2.5 model, the agent seamlessly integrates with OAuth2 APIs to autonomously schedule <span className="text-cyan">Google Calendar/Meet events</span> and draft/send professional emails via <span className="text-cyan">Gmail SMTP</span> exactly as requested by the user.
      </>
    )
  }
];
