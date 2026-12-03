import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  FolderPlus,
  History,
  Link2,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import { extractInternalLinks, findBacklinks, NOTE_TEMPLATES } from './noteService';
import { LAVENDER_PALETTE } from '../types/domain';
import { EmptyState, Modal } from '../components/Modal';
import { formatTimeFromIso } from '../utils/dates';

function renderSafeMarkdown(
  content: string,
  onNavigateNoteTitle: (title: string) => void
): React.ReactNode {
  const lines = content.split('\n');

  const renderInline = (line: string, lineIdx: number): React.ReactNode[] => {
    const parts = line.split(/(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('[[') && part.endsWith(']]')) {
        const targetTitle = part.slice(2, -2).trim();
        return (
          <button
            key={`${lineIdx}-${idx}`}
            type="button"
            onClick={() => onNavigateNoteTitle(targetTitle)}
            className="mx-0.5 font-semibold text-[#6D4CC3] underline decoration-[#A78BFA] underline-offset-2 hover:text-[#5B3BB0] dark:text-[#C8B2FF]"
          >
            {targetTitle}
          </button>
        );
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={`${lineIdx}-${idx}`} className="font-semibold text-[var(--ws-text)]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={`${lineIdx}-${idx}`}
            className="rounded bg-[var(--ws-soft-lavender)] px-1.5 py-0.5 font-mono text-xs text-[#6D4CC3] dark:text-[#D1C1FF]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={`${lineIdx}-${idx}`}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-[var(--ws-text)]">
      {lines.map((line, i) => {
        if (line.startsWith('# ')) {
          return (
            <h1 key={i} className="font-display text-xl font-bold text-[var(--ws-text)] pt-1">
              {renderInline(line.slice(2), i)}
            </h1>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h2 key={i} className="font-display text-base font-bold text-[var(--ws-text)] pt-2">
              {renderInline(line.slice(3), i)}
            </h2>
          );
        }
        if (line.startsWith('- [x] ') || line.startsWith('- [ ] ')) {
          const checked = line.startsWith('- [x] ');
          return (
            <div key={i} className="flex items-center gap-2 pl-2">
              <span className="font-mono text-xs text-[#6D4CC3]">{checked ? '[x]' : '[ ]'}</span>
              <span className={checked ? 'line-through opacity-65' : ''}>
                {renderInline(line.slice(6), i)}
              </span>
            </div>
          );
        }
        if (line.startsWith('- ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A78BFA]" />
              <span>{renderInline(line.slice(2), i)}</span>
            </div>
          );
        }
        if (/^\d+\.\s/.test(line)) {
          return (
            <p key={i} className="pl-2">
              {renderInline(line, i)}
            </p>
          );
        }
        if (line.trim() === '') return <div key={i} className="h-1.5" />;
        return <p key={i}>{renderInline(line, i)}</p>;
      })}
    </div>
  );
}

export function NotesWorkspace() {
  const notes = useWorkSphereStore((s) => s.notes);
  const notebooks = useWorkSphereStore((s) => s.notebooks);
  const folders = useWorkSphereStore((s) => s.folders);
  const selectedNoteId = useWorkSphereStore((s) => s.selectedNoteId);
  const setSelectedNoteId = useWorkSphereStore((s) => s.setSelectedNoteId);

  const addNotebook = useWorkSphereStore((s) => s.addNotebook);
  const addFolder = useWorkSphereStore((s) => s.addFolder);
  const addNote = useWorkSphereStore((s) => s.addNote);
  const updateNote = useWorkSphereStore((s) => s.updateNote);
  const deleteNote = useWorkSphereStore((s) => s.deleteNote);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [selectedNotebookId, setSelectedNotebookId] = useState<string>('all');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editorMode, setEditorMode] = useState<'split' | 'write' | 'preview'>('split');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [newNotebookModal, setNewNotebookModal] = useState(false);
  const [notebookName, setNotebookName] = useState('');
  const [folderNameInput, setFolderNameInput] = useState('');
  const [tagInput, setTagInput] = useState('');

  const filteredNotes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return notes
      .filter((n) => (selectedNotebookId === 'all' ? true : n.notebookId === selectedNotebookId))
      .filter((n) => (selectedFolderId ? n.folderId === selectedFolderId : true))
      .filter((n) => (favoritesOnly ? n.favorite : true))
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, selectedNotebookId, selectedFolderId, favoritesOnly, searchQuery]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? filteredNotes[0] ?? null,
    [notes, selectedNoteId, filteredNotes]
  );

  const backlinks = useMemo(
    () => (activeNote ? findBacklinks(activeNote, notes) : []),
    [activeNote, notes]
  );

  const outgoingLinks = useMemo(
    () => (activeNote ? extractInternalLinks(activeNote.content) : []),
    [activeNote]
  );

  const handleNavigateByTitle = async (targetTitle: string) => {
    const existing = notes.find((n) => n.title.toLowerCase() === targetTitle.toLowerCase());
    if (existing) {
      setSelectedNoteId(existing.id);
      return;
    }
    const nbId = activeNote?.notebookId ?? notebooks[0]?.id ?? 'nb_systems';
    const created = await addNote({
      title: targetTitle,
      notebookId: nbId,
      content: `# ${targetTitle}\n\nLinked from [[${activeNote?.title ?? 'Workspace'}]].\n`,
    });
    setSelectedNoteId(created.id);
    showToast(`Created linked note "${targetTitle}"`);
  };

  const handleCreateNoteFromTemplate = async (templateId?: string) => {
    let nbId = selectedNotebookId !== 'all' ? selectedNotebookId : notebooks[0]?.id;
    if (!nbId) {
      const createdNb = await addNotebook('General Notes', '#6D4CC3');
      nbId = createdNb.id;
    }
    const tpl = NOTE_TEMPLATES.find((t) => t.id === templateId);
    const created = await addNote({
      title: tpl ? tpl.name : 'Untitled Note',
      content: tpl ? tpl.content : '# Untitled Note\n\nStart writing...',
      tags: tpl ? tpl.tags : [],
      notebookId: nbId,
      folderId: selectedFolderId,
    });
    setSelectedNoteId(created.id);
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNote || !tagInput.trim()) return;
    const tag = tagInput.trim().toLowerCase();
    if (!activeNote.tags.includes(tag)) {
      await updateNote(activeNote.id, { tags: [...activeNote.tags, tag] });
    }
    setTagInput('');
  };

  return (
    <div className="mx-auto max-w-[1420px]">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Column 1: Notebooks, Folders & Note List */}
        <aside className="space-y-4 lg:col-span-3">
          <div className="ws-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xs font-bold text-[var(--ws-text)]">Notebooks</h2>
              <button
                type="button"
                onClick={() => setNewNotebookModal(true)}
                className="rounded-lg p-1 text-[#6D4CC3] hover:bg-[var(--ws-soft-lavender)]"
                aria-label="New notebook"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setSelectedNotebookId('all');
                  setSelectedFolderId(null);
                  setFavoritesOnly(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 font-medium ${
                  selectedNotebookId === 'all' && !favoritesOnly
                    ? 'bg-[var(--ws-soft-lavender)] text-[#6D4CC3]'
                    : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-soft)]'
                }`}
              >
                <span>All Notes</span>
                <span className="font-mono tabular-nums">{notes.length}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFavoritesOnly(!favoritesOnly);
                  setSelectedFolderId(null);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 font-medium ${
                  favoritesOnly
                    ? 'bg-[var(--ws-soft-lavender)] text-[#6D4CC3]'
                    : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-soft)]'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Star className="h-3.5 w-3.5" />
                  <span>Favorites</span>
                </span>
                <span className="font-mono tabular-nums">
                  {notes.filter((n) => n.favorite).length}
                </span>
              </button>

              {notebooks.map((nb) => {
                const nbFolders = folders.filter((f) => f.notebookId === nb.id);
                const active = selectedNotebookId === nb.id && !selectedFolderId;
                return (
                  <div key={nb.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNotebookId(nb.id);
                        setSelectedFolderId(null);
                        setFavoritesOnly(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 font-medium ${
                        active
                          ? 'bg-[var(--ws-soft-lavender)] text-[#6D4CC3]'
                          : 'text-[var(--ws-text)] hover:bg-[var(--ws-surface-soft)]'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: nb.color }}
                        />
                        <span className="truncate">{nb.name}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[var(--ws-text-secondary)]">
                        {notes.filter((n) => n.notebookId === nb.id).length}
                      </span>
                    </button>
                    {nbFolders.map((fld) => (
                      <button
                        key={fld.id}
                        type="button"
                        onClick={() => {
                          setSelectedNotebookId(nb.id);
                          setSelectedFolderId(fld.id);
                          setFavoritesOnly(false);
                        }}
                        className={`mt-0.5 flex w-full items-center justify-between rounded-lg py-1.5 pl-7 pr-2.5 text-[11px] ${
                          selectedFolderId === fld.id
                            ? 'bg-[var(--ws-soft-lavender)] font-semibold text-[#6D4CC3]'
                            : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-soft)]'
                        }`}
                      >
                        <span className="truncate">{fld.name}</span>
                        <span className="font-mono tabular-nums">
                          {notes.filter((n) => n.folderId === fld.id).length}
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>

            {selectedNotebookId !== 'all' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!folderNameInput.trim()) return;
                  await addFolder(selectedNotebookId, folderNameInput.trim());
                  setFolderNameInput('');
                }}
                className="mt-3 flex gap-1.5 border-t border-[var(--ws-border)] pt-3"
              >
                <input
                  type="text"
                  value={folderNameInput}
                  onChange={(e) => setFolderNameInput(e.target.value)}
                  placeholder="New folder..."
                  className="min-w-0 flex-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  aria-label="Add folder"
                  className="rounded-lg bg-[var(--ws-soft-lavender)] px-2 text-[#6D4CC3]"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
          </div>

          <div className="ws-card p-4">
            <div className="mb-3 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ws-text-secondary)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notes..."
                  className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] py-1.5 pl-8 pr-2.5 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => handleCreateNoteFromTemplate()}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#6D4CC3] text-white hover:bg-[#5B3BB0]"
                aria-label="Create note"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[380px] space-y-1.5 overflow-y-auto">
              {filteredNotes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setSelectedNoteId(note.id)}
                  className={`block w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    activeNote?.id === note.id
                      ? 'border-[#6D4CC3] bg-[var(--ws-soft-lavender)]/60'
                      : 'border-transparent hover:bg-[var(--ws-surface-soft)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-[var(--ws-text)]">
                      {note.title}
                    </span>
                    {note.favorite && <Star className="h-3 w-3 shrink-0 fill-[#E8B86D] text-[#E8B86D]" />}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--ws-text-secondary)]">
                    {note.content.replace(/[#*`]/g, '').slice(0, 64)}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Column 2: Markdown Editor & Preview + Backlinks */}
        <section className="lg:col-span-9">
          {activeNote ? (
            <div className="ws-card flex min-h-[640px] flex-col p-6">
              {/* Top Editor Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ws-border)] pb-4">
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                  className="min-w-0 flex-1 bg-transparent font-display text-xl font-bold text-[var(--ws-text)] focus:outline-none"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) handleCreateNoteFromTemplate(e.target.value);
                    }}
                    aria-label="Create note from template"
                    className="h-8 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 text-xs text-[var(--ws-text)]"
                  >
                    <option value="">+ From Template</option>
                    {NOTE_TEMPLATES.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name}
                      </option>
                    ))}
                  </select>

                  <div className="flex rounded-lg bg-[var(--ws-surface-soft)] p-0.5 text-xs">
                    {(['write', 'split', 'preview'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setEditorMode(m)}
                        className={`rounded-md px-2.5 py-1 capitalize font-medium ${
                          editorMode === m
                            ? 'bg-[var(--ws-surface)] text-[#6D4CC3] shadow-sm'
                            : 'text-[var(--ws-text-secondary)]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => updateNote(activeNote.id, { favorite: !activeNote.favorite })}
                    aria-label="Toggle favorite"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--ws-border)] hover:bg-[var(--ws-soft-lavender)]"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        activeNote.favorite ? 'fill-[#E8B86D] text-[#E8B86D]' : 'text-[var(--ws-text-secondary)]'
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await updateNote(activeNote.id, {}, true);
                      showToast('Saved version snapshot');
                    }}
                    className="flex h-8 items-center gap-1 rounded-lg border border-[var(--ws-border)] px-2.5 text-xs font-medium text-[var(--ws-text)] hover:border-[#A78BFA]"
                  >
                    <Clock className="h-3.5 w-3.5 text-[#6D4CC3]" />
                    <span>Snapshot</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHistoryOpen(!historyOpen)}
                    className="flex h-8 items-center gap-1 rounded-lg border border-[var(--ws-border)] px-2.5 text-xs font-medium text-[var(--ws-text)] hover:border-[#A78BFA]"
                  >
                    <History className="h-3.5 w-3.5 text-[#6D4CC3]" />
                    <span>History ({activeNote.versions.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteNote(activeNote.id)}
                    aria-label="Delete note"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ws-error-text)] hover:bg-[#FCE7F3]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Tags & Autosave metadata */}
              <div className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs text-[var(--ws-text-secondary)]">
                <div className="flex flex-wrap items-center gap-2">
                  {activeNote.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        updateNote(activeNote.id, {
                          tags: activeNote.tags.filter((t) => t !== tag),
                        })
                      }
                      className="font-medium text-[#6D4CC3] hover:underline"
                    >
                      #{tag}
                    </button>
                  ))}
                  <form onSubmit={handleAddTag} className="inline-flex">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      placeholder="+ tag"
                      className="w-20 bg-transparent text-xs text-[var(--ws-text)] focus:outline-none"
                    />
                  </form>
                </div>
                <span className="font-mono text-[11px]">
                  Autosaved · Updated {formatTimeFromIso(activeNote.updatedAt)}
                </span>
              </div>

              {/* Version History Strip */}
              {historyOpen && (
                <div className="mb-4 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-soft)] p-3.5">
                  <h4 className="mb-2 text-xs font-bold text-[var(--ws-text)]">Version History</h4>
                  {activeNote.versions.length === 0 ? (
                    <p className="text-xs text-[var(--ws-text-secondary)]">
                      No snapshots yet. Click &ldquo;Snapshot&rdquo; to save a restore point.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {activeNote.versions.map((ver) => (
                        <div key={ver.id} className="flex items-center justify-between text-xs">
                          <span className="text-[var(--ws-text)]">
                            {ver.title} · {new Date(ver.savedAt).toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              updateNote(activeNote.id, { title: ver.title, content: ver.content }, true);
                              showToast('Restored note version');
                            }}
                            className="font-semibold text-[#6D4CC3] hover:underline"
                          >
                            Restore
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Editor / Preview Panes */}
              <div
                className={`grid flex-1 gap-5 ${
                  editorMode === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {(editorMode === 'write' || editorMode === 'split') && (
                  <textarea
                    value={activeNote.content}
                    onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
                    placeholder="Write in Markdown. Use [[Note Title]] to create internal links between notes..."
                    className="min-h-[380px] w-full resize-none rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] p-4 font-mono text-xs leading-relaxed text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
                  />
                )}
                {(editorMode === 'preview' || editorMode === 'split') && (
                  <div className="min-h-[380px] overflow-y-auto rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-5">
                    {renderSafeMarkdown(activeNote.content, handleNavigateByTitle)}
                  </div>
                )}
              </div>

              {/* Links & Backlinks Footer */}
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[var(--ws-border)] pt-4 md:grid-cols-2">
                <div>
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--ws-text)]">
                    <Link2 className="h-3.5 w-3.5 text-[#6D4CC3]" />
                    <span>Backlinks ({backlinks.length})</span>
                  </h4>
                  {backlinks.length === 0 ? (
                    <p className="text-xs text-[var(--ws-text-secondary)]">
                      No other notes reference [[{activeNote.title}]] yet.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-3 text-xs">
                      {backlinks.map((bl) => (
                        <button
                          key={bl.id}
                          type="button"
                          onClick={() => setSelectedNoteId(bl.id)}
                          className="font-semibold text-[#6D4CC3] hover:underline"
                        >
                          {bl.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--ws-text)]">
                    <BookOpen className="h-3.5 w-3.5 text-[#6D4CC3]" />
                    <span>Outgoing Links ({outgoingLinks.length})</span>
                  </h4>
                  {outgoingLinks.length === 0 ? (
                    <p className="text-xs text-[var(--ws-text-secondary)]">
                      Type [[Note Title]] to link concepts together.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-3 text-xs">
                      {outgoingLinks.map((titleLink) => (
                        <button
                          key={titleLink}
                          type="button"
                          onClick={() => handleNavigateByTitle(titleLink)}
                          className="font-semibold text-[#6D4CC3] hover:underline"
                        >
                          [[{titleLink}]]
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              title="No note selected"
              description="Create a knowledge base note to organize ideas, meeting notes, and linked references."
              actionLabel="Create First Note"
              onAction={() => handleCreateNoteFromTemplate()}
            />
          )}
        </section>
      </div>

      <Modal
        open={newNotebookModal}
        onClose={() => setNewNotebookModal(false)}
        title="Create Notebook"
        maxWidth="max-w-md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!notebookName.trim()) return;
            const nb = await addNotebook(
              notebookName.trim(),
              LAVENDER_PALETTE[notebooks.length % LAVENDER_PALETTE.length].hex
            );
            setSelectedNotebookId(nb.id);
            setNotebookName('');
            setNewNotebookModal(false);
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Notebook Name</label>
            <input
              type="text"
              required
              value={notebookName}
              onChange={(e) => setNotebookName(e.target.value)}
              placeholder="e.g., Research & Literature"
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewNotebookModal(false)}
              className="rounded-xl border border-[var(--ws-border)] px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#6D4CC3] px-4 py-2 text-xs font-semibold text-white"
            >
              Create
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
