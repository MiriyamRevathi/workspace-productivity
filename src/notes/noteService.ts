import type { Note } from '../types/domain';
import { generateId } from '../utils/dates';

export function extractInternalLinks(content: string): string[] {
  const matches = content.matchAll(/\[\[([^\]]+)\]\]/g);
  const titles = new Set<string>();
  for (const match of matches) {
    const cleaned = match[1].trim();
    if (cleaned) titles.add(cleaned);
  }
  return Array.from(titles);
}

export function findBacklinks(targetNote: Note, allNotes: Note[]): Note[] {
  const targetTitleLower = targetNote.title.trim().toLowerCase();
  if (!targetTitleLower) return [];

  return allNotes.filter((other) => {
    if (other.id === targetNote.id) return false;
    const links = extractInternalLinks(other.content);
    return links.some((l) => l.toLowerCase() === targetTitleLower);
  });
}

export function createNoteEntity(
  partial: Partial<Note> & { title: string; notebookId: string }
): Note {
  const now = new Date().toISOString();
  return {
    id: partial.id ?? generateId('nte'),
    title: partial.title.trim() || 'Untitled Note',
    content: partial.content ?? '',
    notebookId: partial.notebookId,
    folderId: partial.folderId ?? null,
    tags: partial.tags ?? [],
    favorite: partial.favorite ?? false,
    pinned: partial.pinned ?? false,
    versions: partial.versions ?? [],
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
  };
}

export function appendVersionSnapshot(note: Note): Note {
  const latest = note.versions[0];
  if (latest && latest.content === note.content && latest.title === note.title) {
    return note;
  }
  const nextVersions = [
    {
      id: generateId('ver'),
      savedAt: new Date().toISOString(),
      title: note.title,
      content: note.content,
    },
    ...note.versions,
  ].slice(0, 15);

  return {
    ...note,
    versions: nextVersions,
  };
}

export const NOTE_TEMPLATES: { id: string; name: string; content: string; tags: string[] }[] = [
  {
    id: 'meeting',
    name: 'Meeting Notes',
    tags: ['meeting', 'notes'],
    content: `# Meeting Summary\n\n**Date:** ${new Date().toLocaleDateString()}\n**Participants:** \n\n## Agenda\n- Key topic 1\n- Key topic 2\n\n## Decisions Made\n- Decision summary\n\n## Action Items\n- [ ] Follow up with stakeholders\n- [ ] Update project timeline\n`,
  },
  {
    id: 'project_brief',
    name: 'Project Brief',
    tags: ['project', 'planning'],
    content: `# Project Brief\n\n## Objective\nDefine the primary outcome and measurable success criteria.\n\n## Scope & Deliverables\n- Deliverable A\n- Deliverable B\n\n## Risks & Dependencies\n- Reference related notes using [[Note Title]] syntax.\n`,
  },
  {
    id: 'daily_journal',
    name: 'Daily Reflection',
    tags: ['journal', 'daily'],
    content: `# Daily Reflection\n\n## Top 3 Priorities\n1. \n2. \n3. \n\n## Key Insights & Notes\nCapture thoughts, ideas, and learnings from today.\n\n## Evening Check-In\n- What went well?\n- What can improve tomorrow?\n`,
  },
  {
    id: 'research_digest',
    name: 'Research Synthesis',
    tags: ['research', 'knowledge'],
    content: `# Research Synthesis\n\n## Core Question\nWhat are we trying to learn or validate?\n\n## Key Findings\n- Finding 1\n- Finding 2\n\n## Connected Concepts\nLink to existing notes: [[Workspace Architecture]]\n`,
  },
];
