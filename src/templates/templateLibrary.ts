import type { WorkspaceView } from '../types/domain';

export interface ProductivityTemplate {
  id: string;
  name: string;
  category: 'Planning' | 'Projects' | 'Academic' | 'Growth' | 'Freelance' | 'Knowledge';
  description: string;
  targetView: WorkspaceView;
  includes: string[];
  project?: {
    name: string;
    description: string;
    color: string;
    durationDays: number;
    milestones: string[];
  };
  tasks?: {
    title: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    dueOffsetDays: number;
    estimatedMinutes: number;
    tags: string[];
  }[];
  note?: {
    title: string;
    content: string;
    tags: string[];
  };
  habits?: {
    name: string;
    category: string;
    color: string;
  }[];
  goal?: {
    title: string;
    description: string;
    horizon: 'short_term' | 'long_term';
    deadlineOffsetDays: number;
    milestones: string[];
  };
}

export const PRODUCTIVITY_TEMPLATES: ProductivityTemplate[] = [
  {
    id: 'daily_planning',
    name: 'Daily Planning Blueprint',
    category: 'Planning',
    description: 'Structure your top 3 priorities, morning deep-work block, and evening shutdown review.',
    targetView: 'tasks',
    includes: ['3 prioritized daily tasks', 'Daily Shutdown Note'],
    tasks: [
      { title: 'Deep Work Block: Most Important Deliverable', priority: 'urgent', dueOffsetDays: 0, estimatedMinutes: 90, tags: ['daily-plan', 'deep-work'] },
      { title: 'Inbox Zero & Stakeholder Follow-ups', priority: 'medium', dueOffsetDays: 0, estimatedMinutes: 30, tags: ['daily-plan', 'comms'] },
      { title: 'Evening Shutdown & Tomorrow Top 3', priority: 'high', dueOffsetDays: 0, estimatedMinutes: 15, tags: ['daily-plan', 'review'] },
    ],
    note: {
      title: `Daily Plan — ${new Date().toLocaleDateString()}`,
      tags: ['daily', 'planning'],
      content: `# Daily Plan\n\n## Top 3 Outcomes\n1. Complete core deep-work session before noon\n2. Clear pending communications\n3. Prepare tomorrow's priority list\n\n## Energy & Focus Notes\n- Best focus window: 09:00 – 11:30\n`,
    },
  },
  {
    id: 'weekly_planning',
    name: 'Weekly Executive Reset',
    category: 'Planning',
    description: 'Align weekly deliverables, audit calendar commitments, and clear backlog drift.',
    targetView: 'tasks',
    includes: ['4 weekly reset tasks', 'Weekly Strategy Note'],
    tasks: [
      { title: 'Audit Calendar & Protect 3 Deep-Work Blocks', priority: 'high', dueOffsetDays: 1, estimatedMinutes: 30, tags: ['weekly-reset'] },
      { title: 'Review Active Project Milestones & Dependencies', priority: 'high', dueOffsetDays: 1, estimatedMinutes: 45, tags: ['weekly-reset'] },
      { title: 'Triage Backlog & Archive Completed Work', priority: 'medium', dueOffsetDays: 2, estimatedMinutes: 25, tags: ['weekly-reset'] },
      { title: 'Friday Performance & Habit Review', priority: 'medium', dueOffsetDays: 5, estimatedMinutes: 30, tags: ['weekly-reset', 'review'] },
    ],
    note: {
      title: 'Weekly Strategy Brief',
      tags: ['weekly', 'strategy'],
      content: `# Weekly Strategy Brief\n\n## Core Theme of the Week\nDefine the single theme that makes this week a clear success.\n\n## Key Deliverables\n- [ ] Milestone 1\n- [ ] Milestone 2\n\n## Risks to Watch\n- Meeting overload mid-week\n`,
    },
  },
  {
    id: 'student_planner',
    name: 'Student Semester Planner',
    category: 'Academic',
    description: 'Manage coursework, exam prep milestones, study habits, and structured lecture synthesis.',
    targetView: 'projects',
    includes: ['Semester Study Project', '4 study tasks', '2 study habits', 'Lecture Index Note'],
    project: {
      name: 'Semester Study Sprint',
      description: 'Structured coursework execution, active recall sessions, and final exam readiness.',
      color: '#9D5BD2',
      durationDays: 35,
      milestones: ['Complete Lecture Summaries', 'Practice Exam Pass 1', 'Final Exam Readiness'],
    },
    tasks: [
      { title: 'Summarize Week Lecture Notes into Concept Cards', priority: 'high', dueOffsetDays: 2, estimatedMinutes: 60, tags: ['study', 'notes'] },
      { title: 'Solve Problem Set & Check Edge Cases', priority: 'urgent', dueOffsetDays: 4, estimatedMinutes: 90, tags: ['study', 'homework'] },
      { title: 'Spaced Repetition Active Recall Review', priority: 'medium', dueOffsetDays: 6, estimatedMinutes: 45, tags: ['study', 'recall'] },
    ],
    habits: [
      { name: '45m Active Recall Study', category: 'Learning', color: '#9D5BD2' },
      { name: 'Review Flashcards Before Sleep', category: 'Learning', color: '#A78BFA' },
    ],
    note: {
      title: 'Course Study Index',
      tags: ['academic', 'study'],
      content: `# Course Study Index\n\n## Key Topics\n- Core Foundations\n- Applied Problem Solving\n- Exam Synthesis\n\n## Exam Formula & Concept Links\nUse [[Topic Name]] to link related lecture notes.\n`,
    },
  },
  {
