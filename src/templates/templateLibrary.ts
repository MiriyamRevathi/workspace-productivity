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
    id: 'project_launch',
    name: 'Product & Project Launch',
    category: 'Projects',
    description: 'End-to-end launch checklist with milestones, QA gates, documentation, and release tasks.',
    targetView: 'projects',
    includes: ['Launch Project + 3 Milestones', '5 launch tasks', 'Launch Runbook Note'],
    project: {
      name: 'Release Launch Plan',
      description: 'Coordinated shipping plan covering final QA, launch assets, and post-release monitoring.',
      color: '#6D4CC3',
      durationDays: 21,
      milestones: ['Feature Freeze & QA Signoff', 'Launch Collateral Ready', 'Public Release Complete'],
    },
    tasks: [
      { title: 'Finalize Launch Scope & Success Metrics', priority: 'urgent', dueOffsetDays: 2, estimatedMinutes: 60, tags: ['launch', 'planning'] },
      { title: 'Run End-to-End QA & Accessibility Audit', priority: 'high', dueOffsetDays: 7, estimatedMinutes: 120, tags: ['launch', 'qa'] },
      { title: 'Draft Release Notes & Onboarding Guide', priority: 'medium', dueOffsetDays: 10, estimatedMinutes: 75, tags: ['launch', 'docs'] },
      { title: 'Execute Release Checklist & Smoke Verification', priority: 'urgent', dueOffsetDays: 14, estimatedMinutes: 60, tags: ['launch'] },
    ],
    note: {
      title: 'Launch Runbook',
      tags: ['launch', 'operations'],
      content: `# Launch Runbook\n\n## Pre-Flight Verification\n- All critical tasks verified\n- Backup snapshot created\n\n## Go-Live Sequence\n1. Final build validation\n2. Publish release notes\n3. Collect first-week feedback\n`,
    },
  },
  {
    id: 'habit_building',
    name: 'Habit Building System',
    category: 'Growth',
    description: 'Establish a balanced triad of keystone daily rituals for energy, clarity, and deep output.',
    targetView: 'habits',
    includes: ['3 Keystone Habits', '30-Day Consistency Goal'],
    habits: [
      { name: 'Morning Hydration & Sunlight (10m)', category: 'Health', color: '#8EBF9C' },
      { name: '90-Minute Distraction-Free Deep Work', category: 'Focus', color: '#6D4CC3' },
      { name: 'Read 20 Pages Non-Fiction', category: 'Growth', color: '#D96B98' },
    ],
    goal: {
      title: 'Achieve 85% Habit Consistency Over 30 Days',
      description: 'Lock in morning energy, distraction-free focus, and evening reading rituals.',
      horizon: 'short_term',
      deadlineOffsetDays: 30,
      milestones: ['Complete 7-Day Streak', 'Complete 14-Day Streak', 'Finish Full 30-Day Cycle'],
    },
  },
  {
    id: 'meeting_notes',
    name: 'Executive Meeting Notes',
    category: 'Knowledge',
    description: 'Structured note template for agenda alignment, decisions logged, and follow-up tasks.',
    targetView: 'notes',
    includes: ['Structured Meeting Note', 'Follow-up Action Task'],
    note: {
      title: `Sync & Decisions — ${new Date().toLocaleDateString()}`,
      tags: ['meeting', 'decisions'],
      content: `# Sync & Decisions\n\n## Context\nCapture the purpose of this session and desired outcome.\n\n## Discussion Highlights\n- Key insight 1\n- Open question 2\n\n## Decisions Logged\n- Approved direction for next sprint\n\n## Follow-Up Owners\n- [ ] Share summary and next milestones\n`,
    },
    tasks: [
      { title: 'Circulate Meeting Summary & Confirm Owners', priority: 'medium', dueOffsetDays: 1, estimatedMinutes: 20, tags: ['meeting', 'follow-up'] },
    ],
  },
  {
    id: 'goal_tracking',
    name: 'Quarterly OKR & Goal Tracker',
    category: 'Growth',
    description: 'Create a measurable quarterly goal backed by clear milestones and weekly check-in tasks.',
    targetView: 'goals',
    includes: ['Quarterly Goal + 3 Milestones', 'Weekly KPI Check-in Task'],
    goal: {
      title: 'Quarterly Personal Mastery Objective',
      description: 'Deliver measurable progress across primary career, creative, and learning milestones.',
      horizon: 'long_term',
      deadlineOffsetDays: 90,
      milestones: ['Baseline Audit Complete', 'Mid-Quarter 50% Checkpoint', 'Final Outcome Shipped'],
    },
    tasks: [
      { title: 'Weekly Goal Progress Checkpoint', priority: 'high', dueOffsetDays: 7, estimatedMinutes: 30, tags: ['okr', 'review'] },
    ],
  },
  {
    id: 'freelance_workflow',
    name: 'Freelance Client Delivery',
    category: 'Freelance',
    description: 'Client onboarding, scoped deliverables, milestone approvals, and invoice follow-up.',
    targetView: 'projects',
    includes: ['Client Engagement Project', '4 freelance tasks', 'Client Scope Note'],
    project: {
      name: 'Client Engagement Workspace',
      description: 'Manage discovery, deliverable reviews, time billing, and final handoff smoothly.',
      color: '#D96B98',
      durationDays: 28,
      milestones: ['Discovery & Proposal Signed', 'First Deliverable Review', 'Final Handoff & Invoice Paid'],
    },
    tasks: [
      { title: 'Send Discovery Questionnaire & Kickoff Agenda', priority: 'high', dueOffsetDays: 1, estimatedMinutes: 30, tags: ['freelance', 'client'] },
      { title: 'Deliver First Draft & Collect Structured Feedback', priority: 'urgent', dueOffsetDays: 8, estimatedMinutes: 180, tags: ['freelance', 'deliverable'] },
      { title: 'Finalize Revisions & Package Assets', priority: 'high', dueOffsetDays: 15, estimatedMinutes: 120, tags: ['freelance', 'handoff'] },
      { title: 'Export Tracked Hours & Issue Final Invoice', priority: 'medium', dueOffsetDays: 18, estimatedMinutes: 25, tags: ['freelance', 'billing'] },
    ],
    note: {
      title: 'Client Scope & Communications Log',
      tags: ['freelance', 'scope'],
      content: `# Client Scope & Communications Log\n\n## Agreed Deliverables\n- Core milestone deliverables\n- Two structured revision rounds\n\n## Billing & Hours\nTrack all work under the Client Engagement project in Time Tracking.\n`,
    },
  },
];
