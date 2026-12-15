import crypto from 'crypto';
import type { EcosystemStore } from '../persistence/store.ts';

export type SearchScope =
  | 'all'
  | 'conversations'
  | 'projects'
  | 'documents'
  | 'notes'
  | 'files'
  | 'generated';

export interface UniversalSearchHit {
  id: string;
  category: Exclude<SearchScope, 'all'>;
  title: string;
  preview: string;
  parentTitle?: string;
  projectId?: string;
  updatedAt: string;
}

export class UniversalSearchService {
  private readonly store: EcosystemStore;

  constructor(store: EcosystemStore) {
    this.store = store;
  }

  private buildSnippet(text: string, query: string): string {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!query) return clean.slice(0, 180);
    const idx = clean.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return clean.slice(0, 180);
    const start = Math.max(0, idx - 55);
    return (start > 0 ? '...' : '') + clean.slice(start, start + 190);
  }

  public search(params: {
    ownerId: string;
    query: string;
    filter?: SearchScope;
    recordHistory?: boolean;
  }): {
    results: UniversalSearchHit[];
    counts: Record<SearchScope, number>;
    history: EcosystemStore['data']['searchHistory'];
  } {
    const q = params.query.trim();
    const qLower = q.toLowerCase();
    const filter: SearchScope = params.filter || 'all';
    const hits: UniversalSearchHit[] = [];

    const matches = (text: string) => !qLower || text.toLowerCase().includes(qLower);

    // 1. Owned Conversations
    for (const conv of this.store.data.conversations) {
      if (conv.ownerId !== params.ownerId) continue;
      const joined = `${conv.title} ${conv.messages.map((m) => m.content).join(' ')}`;
      if (matches(joined)) {
        hits.push({
          id: conv.id,
          category: 'conversations',
          title: conv.title,
          preview: this.buildSnippet(
            conv.messages[conv.messages.length - 1]?.content || conv.title,
            q
          ),
          projectId: conv.projectId ?? undefined,
          updatedAt: conv.updatedAt,
        });
      }
    }

    // 2. Owned Projects + Notes + Documents + Files
    for (const proj of this.store.data.projects) {
      if (proj.ownerId !== params.ownerId) continue;

      if (matches(`${proj.name} ${proj.description}`)) {
        hits.push({
          id: proj.id,
          category: 'projects',
          title: proj.name,
          preview: this.buildSnippet(proj.description || 'Workspace project', q),
          projectId: proj.id,
          updatedAt: proj.updatedAt,
        });
      }

      for (const doc of proj.documents) {
        if (matches(`${doc.title} ${doc.content}`)) {
          hits.push({
            id: doc.id,
            category: 'documents',
            title: doc.title,
            preview: this.buildSnippet(doc.content, q),
            parentTitle: proj.name,
            projectId: proj.id,
            updatedAt: doc.createdAt,
          });
        }
      }

      for (const note of proj.notes) {
        if (matches(`${note.title} ${note.content}`)) {
          hits.push({
            id: note.id,
            category: 'notes',
            title: note.title,
            preview: this.buildSnippet(note.content, q),
            parentTitle: proj.name,
            projectId: proj.id,
            updatedAt: note.updatedAt,
          });
        }
      }

      for (const file of proj.files) {
        if (matches(`${file.name} ${file.contentPreview}`)) {
          hits.push({
            id: file.id,
            category: 'files',
            title: file.name,
            preview: this.buildSnippet(file.contentPreview || `${file.mimeType} (${file.size} B)`, q),
            parentTitle: proj.name,
            projectId: proj.id,
            updatedAt: file.createdAt,
          });
        }
      }
    }

    // 3. Owned Generated Outputs (Agent deliverables + Workflow outputs)
    for (const agent of this.store.data.agentRuns) {
      if (agent.ownerId !== params.ownerId) continue;
      if (agent.finalDeliverable && matches(`${agent.goal} ${agent.finalDeliverable}`)) {
        hits.push({
          id: agent.id,
          category: 'generated',
          title: `Agent: ${agent.goal.slice(0, 72)}`,
          preview: this.buildSnippet(agent.finalDeliverable, q),
          projectId: agent.projectId ?? undefined,
          updatedAt: agent.updatedAt,
        });
      }
    }

    for (const wfRun of this.store.data.workflowRuns) {
      if (wfRun.ownerId !== params.ownerId) continue;
      if (wfRun.finalOutput && matches(`${wfRun.workflowName} ${wfRun.finalOutput}`)) {
        hits.push({
          id: wfRun.id,
          category: 'generated',
          title: `Workflow: ${wfRun.workflowName}`,
          preview: this.buildSnippet(wfRun.finalOutput, q),
          updatedAt: wfRun.completedAt || wfRun.startedAt,
        });
      }
    }

    const counts: Record<SearchScope, number> = {
      all: hits.length,
      conversations: hits.filter((h) => h.category === 'conversations').length,
      projects: hits.filter((h) => h.category === 'projects').length,
      documents: hits.filter((h) => h.category === 'documents').length,
      notes: hits.filter((h) => h.category === 'notes').length,
      files: hits.filter((h) => h.category === 'files').length,
      generated: hits.filter((h) => h.category === 'generated').length,
    };

    const filtered = filter === 'all' ? hits : hits.filter((h) => h.category === filter);
    filtered.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    if (params.recordHistory && q.length >= 2) {
      this.store.data.searchHistory.unshift({
        id: `srch-${crypto.randomBytes(4).toString('hex')}`,
        ownerId: params.ownerId,
        query: q,
        filter,
        resultCount: filtered.length,
        timestamp: new Date().toISOString(),
      });
      this.store.data.searchHistory = this.store.data.searchHistory.slice(0, 80);
      this.store.save();
    }

    return {
      results: filtered.slice(0, 60),
      counts,
      history: this.store.data.searchHistory.filter((h) => h.ownerId === params.ownerId).slice(0, 15),
    };
  }
}
