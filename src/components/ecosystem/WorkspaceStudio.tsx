import { useState, useEffect, useRef, type FormEvent } from 'react';
import {
  FolderKanban,
  Plus,
  Archive,
  Trash2,
  FolderPlus,
  Upload,
  FileText,
  CheckSquare,
  MessageSquare,
  Clock,
  Search,
  Pencil,
  AlertTriangle,
} from 'lucide-react';
import { useNovaTheme } from '../../context/ThemeContext';
import type {
  ConversationThread,
  WorkspaceProject,
  WorkspaceUser,
} from '../../types/nova';
import { readFileAsAttachment, formatBytes } from '../../utils/fileReader';
import { WatermarkLayer } from '../WatermarkLayer';
import { ThemeMotif } from '../ThemeMotif';
import { WorkspaceAuthBanner, WorkspaceAuthGate } from '../WorkspaceAuthGate';

interface WorkspaceStudioProps {
  userToken: string | null;
  workspaceUser: WorkspaceUser | null;
  onAuthenticated: (token: string, user: WorkspaceUser) => void;
  onSignOut: () => void;
  threads: ConversationThread[];
  onOpenThread: (threadId: string) => void;
  initialProjectId?: string | null;
}

type ProjectTab = 'notes' | 'tasks' | 'files' | 'documents' | 'conversations' | 'activity';

export function WorkspaceStudio({
  userToken,
  workspaceUser,
  onAuthenticated,
  onSignOut,
  threads,
  onOpenThread,
  initialProjectId,
}: WorkspaceStudioProps) {
  const theme = useNovaTheme('nyegere');
  const [projects, setProjects] = useState<WorkspaceProject[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialProjectId || null);
  const [showArchived, setShowArchived] = useState(false);
  const [tab, setTab] = useState<ProjectTab>('notes');
  const [projectSearch, setProjectSearch] = useState('');

  // Form states
  const [newProjName, setNewProjName] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [renameMode, setRenameMode] = useState(false);
  const [renameVal, setRenameVal] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [folderName, setFolderName] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [attachThreadId, setAttachThreadId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadProjects = async () => {
    if (!userToken) return;
    try {
      const res = await fetch('/api/workspace/projects', {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        const list = (data.projects || []) as WorkspaceProject[];
        setProjects(list);
        setSelectedId((prev) => prev || initialProjectId || list[0]?.id || null);
      }
    } catch {
      setError('Unable to fetch workspace projects.');
    }
  };

  useEffect(() => {
    void loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userToken]);

  useEffect(() => {
    if (initialProjectId) setSelectedId(initialProjectId);
  }, [initialProjectId]);

  if (!userToken || !workspaceUser) {
    return (
      <WorkspaceAuthGate
        themeId={theme.id}
        moduleTitle="NOVA Workspace"
        moduleDescription="Organize projects, folders, uploaded files, notes, tasks, saved AI documents, and conversations with strict user ownership."
        user={workspaceUser}
        onAuthenticated={onAuthenticated}
      />
    );
  }

  const mutate = async (url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: Record<string, unknown>) => {
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Workspace action failed.');
      if (data.project) {
        setProjects((prev) => {
          const exists = prev.some((p) => p.id === data.project.id);
          return exists
            ? prev.map((p) => (p.id === data.project.id ? data.project : p))
            : [data.project, ...prev];
        });
        setSelectedId(data.project.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workspace request failed.');
    }
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    await mutate('/api/workspace/projects', 'POST', { name: newProjName, description: newProjDesc });
    setNewProjName('');
    setNewProjDesc('');
  };

  const handleDeleteProject = async (id: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/workspace/projects/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${userToken}` },
      });
      if (!res.ok) throw new Error('Delete failed.');
      setProjects((prev) => {
        const next = prev.filter((p) => p.id !== id);
        if (selectedId === id) setSelectedId(next[0]?.id ?? null);
        return next;
      });
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project.');
    }
  };

  const handleUploadFiles = async (files: FileList | null, activeProjectId: string) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const att = await readFileAsAttachment(file);
    await mutate(`/api/workspace/projects/${activeProjectId}/files`, 'POST', {
      name: att.name,
      mimeType: att.mimeType,
      size: att.size,
      contentPreview: att.textContent || `${att.kind} (${formatBytes(att.size)})`,
    });
  };

  const visibleProjects = projects.filter((p) => (showArchived ? p.archived : !p.archived));
  const activeProject = projects.find((p) => p.id === selectedId) ?? visibleProjects[0] ?? null;
  const qLower = projectSearch.trim().toLowerCase();

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Nyegere Savanna Obsidian Dark Theme */}
      <div
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 backdrop-blur-xl"
        style={{
          background: theme.surfaceBackground,
          border: `1px solid ${theme.cardBorder}`,
          boxShadow: theme.cardShadow,
        }}
      >
        <WatermarkLayer themeId={theme.id} />
        <ThemeMotif theme={theme} />

        {/* Header */}
        <div
          className="relative z-20 flex flex-wrap items-center justify-between gap-4 border-b pb-5"
          style={{ borderColor: theme.cardBorder }}
        >
          <div className="flex items-center gap-3.5">
            {theme.watermarkSrc && (
              <div
                className="hidden h-14 w-24 shrink-0 overflow-hidden rounded-xl border sm:block"
                style={{ borderColor: theme.cardBorder, backgroundColor: theme.inputBg }}
              >
                <img
                  src={theme.watermarkSrc}
                  alt={theme.watermarkAlt}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <span
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-xs"
              style={{ background: theme.ctaStyle }}
            >
              <FolderKanban className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p
                className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
                style={{ color: theme.accentHex }}
              >
                {theme.name}
              </p>
              <h1 className="font-display text-2xl font-bold" style={{ color: theme.primaryText }}>
                NOVA Workspace
              </h1>
              <p className="text-sm" style={{ color: theme.secondaryText }}>
                Persistent project spaces for files, notes, tasks, saved AI deliverables, and conversations.
              </p>
            </div>
          </div>

          <WorkspaceAuthBanner
            user={workspaceUser}
            onSignOut={onSignOut}
            accentHex={theme.accentHex}
            chipBorder={theme.chipBorder}
            primaryText={theme.primaryText}
            secondaryText={theme.secondaryText}
          />
        </div>

        {error && (
          <div className="relative z-10 mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/75 p-3.5 text-xs text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="relative z-10 mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Project Rail */}
          <aside className="space-y-4 lg:col-span-4">
            <form
              onSubmit={handleCreateProject}
              className="space-y-2.5 rounded-2xl border p-4 backdrop-blur-md"
              style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
            >
              <p className="text-xs font-bold" style={{ color: theme.primaryText }}>
                New Project
              </p>
              <input
                type="text"
                required
                placeholder="Project name (e.g. Clean Energy Launch)"
                value={newProjName}
                onChange={(e) => setNewProjName(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              />
              <input
                type="text"
                placeholder="Short description (optional)"
                value={newProjDesc}
                onChange={(e) => setNewProjDesc(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                style={{ background: theme.ctaStyle }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Create Project</span>
              </button>
            </form>

            <div
              className="rounded-2xl border p-4 backdrop-blur-md"
              style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
            >
              <div
                className="flex items-center justify-between gap-2 border-b pb-3"
                style={{ borderColor: theme.cardBorder }}
              >
                <span className="text-xs font-bold" style={{ color: theme.primaryText }}>
                  {showArchived ? 'Archived' : 'Active'} Projects ({visibleProjects.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowArchived((v) => !v)}
                  className="text-[11px] font-semibold hover:underline"
                  style={{ color: theme.accentHex }}
                >
                  {showArchived ? 'Show Active' : 'Show Archived'}
                </button>
              </div>

              <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">
                {visibleProjects.length === 0 ? (
                  <p className="py-6 text-center text-xs" style={{ color: theme.secondaryText }}>
                    {showArchived ? 'No archived projects.' : 'Create your first project above.'}
                  </p>
                ) : (
                  visibleProjects.map((p) => {
                    const selected = activeProject?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(p.id);
                          setRenameMode(false);
                        }}
                        className="w-full rounded-xl border p-3 text-left transition-all hover:brightness-110"
                        style={{
                          backgroundColor: selected ? theme.chipBg : theme.inputBg,
                          borderColor: selected ? theme.accentHex : 'rgba(255,255,255,0.08)',
                        }}
                      >
                        <p className="truncate text-sm font-bold" style={{ color: theme.primaryText }}>
                          {p.name}
                        </p>
                        <p className="mt-0.5 text-[11px] tabular-nums" style={{ color: theme.secondaryText }}>
                          {p.notes.length} notes · {p.tasks.length} tasks · {p.files.length} files ·{' '}
                          {p.documents.length} docs
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </aside>

          {/* Main Project Stage */}
          <div className="lg:col-span-8">
            {activeProject ? (
              <div
                className="space-y-5 rounded-2xl border p-5 sm:p-6 backdrop-blur-md"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
              >
                {/* Project Top Bar */}
                <div
                  className="flex flex-wrap items-start justify-between gap-4 border-b pb-4"
                  style={{ borderColor: theme.cardBorder }}
                >
                  <div className="min-w-0 flex-1">
                    {renameMode ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void mutate(`/api/workspace/projects/${activeProject.id}`, 'PATCH', {
                            name: renameVal,
                          });
                          setRenameMode(false);
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={renameVal}
                          onChange={(e) => setRenameVal(e.target.value)}
                          className="rounded-lg border px-2.5 py-1 text-sm font-bold focus:outline-none"
                          style={{
                            backgroundColor: theme.inputBg,
                            borderColor: theme.chipBorder,
                            color: theme.primaryText,
                          }}
                        />
                        <button
                          type="submit"
                          className="rounded-lg px-3 py-1 text-xs font-semibold text-white"
                          style={{ background: theme.ctaStyle }}
                        >
                          Save
                        </button>
                      </form>
                    ) : (
                      <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                        {activeProject.name}
                      </h2>
                    )}
                    <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                      {activeProject.description || 'Persistent project workspace'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRenameVal(activeProject.name);
                        setRenameMode((v) => !v);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Rename</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void mutate(`/api/workspace/projects/${activeProject.id}`, 'PATCH', {
                          archived: !activeProject.archived,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{activeProject.archived ? 'Restore' : 'Archive'}</span>
                    </button>
                    {confirmDeleteId === activeProject.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDeleteProject(activeProject.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeProject.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/65 px-2.5 py-1.5 text-xs font-semibold text-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Search + Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'notes', label: `Notes (${activeProject.notes.length})` },
                        { id: 'tasks', label: `Tasks (${activeProject.tasks.length})` },
                        { id: 'files', label: `Files (${activeProject.files.length})` },
                        { id: 'documents', label: `Documents (${activeProject.documents.length})` },
                        { id: 'conversations', label: `Chats (${activeProject.conversationIds.length})` },
                        { id: 'activity', label: 'Activity' },
                      ] as { id: ProjectTab; label: string }[]
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className="rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors"
                        style={{
                          backgroundColor: tab === t.id ? theme.chipBg : 'transparent',
                          border: `1px solid ${tab === t.id ? theme.accentHex : 'transparent'}`,
                          color: tab === t.id ? theme.primaryText : theme.secondaryText,
                        }}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5"
                      style={{ color: theme.secondaryText }}
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={projectSearch}
                      onChange={(e) => setProjectSearch(e.target.value)}
                      placeholder="Filter inside project..."
                      className="rounded-xl border py-1.5 pl-8 pr-3 text-xs focus:outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    />
                  </div>
                </div>

                {/* Folders strip */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold" style={{ color: theme.secondaryText }}>
                    Folders:
                  </span>
                  {activeProject.folders.map((f) => (
                    <span
                      key={f.id}
                      className="rounded-lg border px-2.5 py-1 font-medium"
                      style={{
                        backgroundColor: theme.chipBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      {f.name}
                    </span>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!folderName.trim()) return;
                      void mutate(`/api/workspace/projects/${activeProject.id}/folders`, 'POST', {
                        name: folderName,
                      });
                      setFolderName('');
                    }}
                    className="inline-flex items-center gap-1"
                  >
                    <input
                      type="text"
                      placeholder="New folder..."
                      value={folderName}
                      onChange={(e) => setFolderName(e.target.value)}
                      className="w-28 rounded-lg border px-2 py-1 text-xs focus:outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    />
                    <button
                      type="submit"
                      aria-label="Add folder"
                      className="inline-flex items-center rounded-lg border p-1"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.accentHex,
                      }}
                    >
                      <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </form>
                </div>

                {/* Tab Views */}
                {tab === 'notes' && (
                  <div className="space-y-4">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!noteTitle.trim()) return;
                        void mutate(`/api/workspace/projects/${activeProject.id}/notes`, 'POST', {
                          title: noteTitle,
                          content: noteContent,
                        });
                        setNoteTitle('');
                        setNoteContent('');
                      }}
                      className="space-y-2.5 rounded-2xl border p-4"
                      style={{ backgroundColor: theme.chipBg, borderColor: theme.chipBorder }}
                    >
                      <input
                        type="text"
                        required
                        placeholder="Note title..."
                        value={noteTitle}
                        onChange={(e) => setNoteTitle(e.target.value)}
                        className="w-full rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.chipBorder,
                          color: theme.primaryText,
                        }}
                      />
                      <textarea
                        rows={3}
                        placeholder="Capture research notes, decisions, or specifications..."
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        className="w-full rounded-xl border p-3 text-xs focus:outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.chipBorder,
                          color: theme.primaryText,
                        }}
                      />
                      <button
                        type="submit"
                        className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                        style={{ background: theme.ctaStyle }}
                      >
                        Save Note
                      </button>
                    </form>

                    <div className="space-y-2.5">
                      {activeProject.notes
                        .filter((n) => !qLower || `${n.title} ${n.content}`.toLowerCase().includes(qLower))
                        .map((note) => (
                          <div
                            key={note.id}
                            className="rounded-xl border p-4"
                            style={{ backgroundColor: theme.inputBg, borderColor: theme.cardBorder }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-sm font-bold" style={{ color: theme.primaryText }}>
                                {note.title}
                              </h3>
                              <button
                                type="button"
                                onClick={() =>
                                  void mutate(
                                    `/api/workspace/projects/${activeProject.id}/notes/${note.id}`,
                                    'DELETE'
                                  )
                                }
                                className="text-rose-400 hover:text-rose-300"
                                aria-label="Delete note"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <p
                              className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed"
                              style={{ color: theme.secondaryText }}
                            >
                              {note.content}
                            </p>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {tab === 'tasks' && (
                  <div className="space-y-4">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!taskTitle.trim()) return;
                        void mutate(`/api/workspace/projects/${activeProject.id}/tasks`, 'POST', {
                          title: taskTitle,
                          priority: taskPriority,
                        });
                        setTaskTitle('');
                      }}
                      className="flex flex-wrap gap-2"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Add project task..."
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        className="min-w-[200px] flex-1 rounded-xl border px-3 py-2 text-xs focus:outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.chipBorder,
                          color: theme.primaryText,
                        }}
                      />
                      <select
                        value={taskPriority}
                        onChange={(e) => setTaskPriority(e.target.value as 'low' | 'medium' | 'high')}
                        className="rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.chipBorder,
                          color: theme.primaryText,
                        }}
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                      <button
                        type="submit"
                        className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                        style={{ background: theme.ctaStyle }}
                      >
                        Add Task
                      </button>
                    </form>

                    <div className="space-y-2">
                      {activeProject.tasks
                        .filter((t) => !qLower || t.title.toLowerCase().includes(qLower))
                        .map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3"
                            style={{ backgroundColor: theme.inputBg, borderColor: theme.cardBorder }}
                          >
                            <div className="flex items-center gap-3">
                              <CheckSquare
                                className={`h-4 w-4 ${t.status === 'done' ? 'text-emerald-400' : 'text-amber-400'}`}
                                aria-hidden="true"
                              />
                              <span
                                className={`text-xs font-semibold ${
                                  t.status === 'done' ? 'line-through opacity-60' : ''
                                }`}
                                style={{ color: theme.primaryText }}
                              >
                                {t.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] uppercase" style={{ color: theme.accentHex }}>
                                {t.priority}
                              </span>
                              <select
                                value={t.status}
                                onChange={(e) =>
                                  void mutate(
                                    `/api/workspace/projects/${activeProject.id}/tasks/${t.id}`,
                                    'PATCH',
                                    { status: e.target.value }
                                  )
                                }
                                className="rounded-lg border px-2 py-1 text-xs focus:outline-none"
                                style={{
                                  backgroundColor: theme.panelBg,
                                  borderColor: theme.chipBorder,
                                  color: theme.primaryText,
                                }}
                              >
                                <option value="todo">To Do</option>
                                <option value="in_progress">In Progress</option>
                                <option value="done">Done</option>
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  void mutate(
                                    `/api/workspace/projects/${activeProject.id}/tasks/${t.id}`,
                                    'DELETE'
                                  )
                                }
                                className="text-rose-400 hover:text-rose-300"
                                aria-label="Delete task"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {tab === 'files' && (
                  <div className="space-y-4">
                    <input
                      ref={fileRef}
                      type="file"
                      onChange={(e) => void handleUploadFiles(e.target.files, activeProject.id)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed p-6 text-xs font-semibold hover:brightness-110"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.accentHex,
                        color: theme.primaryText,
                      }}
                    >
                      <Upload className="h-4 w-4" style={{ color: theme.accentHex }} aria-hidden="true" />
                      <span>Upload Project File (text, CSV, JSON, code, documents)</span>
                    </button>

                    <div className="space-y-2">
                      {activeProject.files
                        .filter((f) => !qLower || `${f.name} ${f.contentPreview}`.toLowerCase().includes(qLower))
                        .map((f) => (
                          <div
                            key={f.id}
                            className="rounded-xl border p-4"
                            style={{ backgroundColor: theme.inputBg, borderColor: theme.cardBorder }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <p className="text-xs font-bold" style={{ color: theme.primaryText }}>
                                  {f.name}
                                </p>
                                <p className="font-mono text-[10px]" style={{ color: theme.secondaryText }}>
                                  {f.mimeType} · {formatBytes(f.size)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  void mutate(
                                    `/api/workspace/projects/${activeProject.id}/files/${f.id}`,
                                    'DELETE'
                                  )
                                }
                                className="text-rose-400 hover:text-rose-300"
                                aria-label="Delete file"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            {f.contentPreview && (
                              <p className="mt-2 line-clamp-3 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                                {f.contentPreview}
                              </p>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {tab === 'documents' && (
                  <div className="space-y-3">
                    {activeProject.documents.length === 0 ? (
                      <p className="py-8 text-center text-xs" style={{ color: theme.secondaryText }}>
                        Generated documents saved from AI Studios or Agent Mode appear here.
                      </p>
                    ) : (
                      activeProject.documents
                        .filter((d) => !qLower || `${d.title} ${d.content}`.toLowerCase().includes(qLower))
                        .map((doc) => (
                          <details
                            key={doc.id}
                            className="rounded-xl border p-4"
                            style={{ backgroundColor: theme.inputBg, borderColor: theme.cardBorder }}
                          >
                            <summary
                              className="flex cursor-pointer items-center justify-between text-xs font-bold"
                              style={{ color: theme.primaryText }}
                            >
                              <span className="inline-flex items-center gap-2">
                                <FileText className="h-4 w-4" style={{ color: theme.accentHex }} aria-hidden="true" />
                                {doc.title}
                              </span>
                              <span className="font-mono text-[10px]" style={{ color: theme.secondaryText }}>
                                {doc.sourceTool} {doc.modelId ? `· ${doc.modelId}` : ''}
                              </span>
                            </summary>
                            <div
                              className="mt-3 whitespace-pre-wrap text-xs leading-relaxed"
                              style={{ color: theme.primaryText }}
                            >
                              {doc.content}
                            </div>
                          </details>
                        ))
                    )}
                  </div>
                )}

                {tab === 'conversations' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={attachThreadId}
                        onChange={(e) => setAttachThreadId(e.target.value)}
                        className="flex-1 rounded-xl border px-3 py-2 text-xs focus:outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.chipBorder,
                          color: theme.primaryText,
                        }}
                      >
                        <option value="">Select a Chat Studio conversation to attach...</option>
                        {threads.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title} ({t.messages.length} msgs)
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!attachThreadId}
                        onClick={() => {
                          const found = threads.find((t) => t.id === attachThreadId);
                          if (!found) return;
                          void mutate(
                            `/api/workspace/projects/${activeProject.id}/conversations`,
                            'POST',
                            {
                              conversationId: found.id,
                              title: found.title,
                              model: found.model,
                              messages: found.messages,
                            }
                          );
                          setAttachThreadId('');
                        }}
                        className="rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                        style={{ background: theme.ctaStyle }}
                      >
                        Attach Thread
                      </button>
                    </div>

                    <div className="space-y-2">
                      {activeProject.conversationIds.map((cid) => {
                        const match = threads.find((t) => t.id === cid);
                        return (
                          <button
                            key={cid}
                            type="button"
                            onClick={() => onOpenThread(cid)}
                            className="flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs font-semibold hover:brightness-110"
                            style={{
                              backgroundColor: theme.inputBg,
                              borderColor: theme.cardBorder,
                              color: theme.primaryText,
                            }}
                          >
                            <span className="inline-flex items-center gap-2">
                              <MessageSquare className="h-4 w-4" style={{ color: theme.accentHex }} aria-hidden="true" />
                              {match?.title || `Conversation ${cid}`}
                            </span>
                            <span className="text-[11px]" style={{ color: theme.accentHex }}>
                              Open in Chat →
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {tab === 'activity' && (
                  <div className="space-y-2">
                    {activeProject.activities.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs"
                        style={{ backgroundColor: theme.inputBg, borderColor: theme.cardBorder }}
                      >
                        <span className="inline-flex items-center gap-2" style={{ color: theme.primaryText }}>
                          <Clock className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
                          <strong>{act.actor}</strong> {act.action}
                        </span>
                        <span className="font-mono text-[10px]" style={{ color: theme.secondaryText }}>
                          {new Date(act.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div
                className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border p-8 text-center backdrop-blur-md"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
              >
                <FolderKanban className="h-9 w-9" style={{ color: theme.accentHex }} aria-hidden="true" />
                <p className="mt-3 font-display text-base font-bold" style={{ color: theme.primaryText }}>
                  Create Your First Workspace Project
                </p>
                <p className="mt-1 max-w-md text-xs" style={{ color: theme.secondaryText }}>
                  Group related documents, research notes, uploaded files, tasks, and AI chat threads
                  in a persistent, user-scoped project vault.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
