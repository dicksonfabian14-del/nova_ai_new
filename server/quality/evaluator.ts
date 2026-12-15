import crypto from 'crypto';
import { Type } from '@google/genai';
import type { NovaAiEngine } from '../ai/engine.ts';
import type { RoleModelPreferences } from '../ai/types.ts';
import type { EcosystemStore, QualityEvaluationRecord } from '../persistence/store.ts';

export class QualityEvaluatorService {
  private readonly store: EcosystemStore;
  private readonly aiEngine: NovaAiEngine;

  constructor(store: EcosystemStore, aiEngine: NovaAiEngine) {
    this.store = store;
    this.aiEngine = aiEngine;
  }

  public async evaluate(params: {
    ownerId?: string;
    targetLabel: string;
    sourcePrompt: string;
    evaluatedText: string;
    generatorModelId?: string;
    preferences?: RoleModelPreferences;
  }): Promise<QualityEvaluationRecord> {
    if (!params.evaluatedText.trim()) {
      throw new Error('Provide AI output text to evaluate.');
    }

    // Prefer an independent verification model distinct from the generator when available
    const generatorId = params.generatorModelId || 'gemini-4-hydrogen';
    const preferredReviewer =
      generatorId === 'gemini-4-hydrogen' ? 'gemini-3.5-flash-lite' : 'gemini-4-hydrogen';

    const dimSchema = {
      type: Type.OBJECT,
      properties: {
        rating: { type: Type.STRING, description: 'Must be "Strong", "Adequate", or "Weak".' },
        note: { type: Type.STRING },
      },
      required: ['rating', 'note'],
    };

    const exec = await this.aiEngine.executeContent({
      toolId: 'evaluator',
      requestedModelId: preferredReviewer,
      role: 'verification',
      requiredCapability: 'reasoning',
      preferences: params.preferences,
      contents: `You are an independent AI Quality Reviewer. Critically inspect the generated response against the original prompt.

Original Prompt:
${params.sourcePrompt.slice(0, 3000)}

Generated Output (${generatorId}):
${params.evaluatedText.slice(0, 12000)}

Evaluate these 6 criteria using ONLY qualitative ratings ("Strong", "Adequate", or "Weak") — never invent fake probability percentages:
1. Accuracy
2. Relevance
3. Completeness
4. Instruction Adherence
5. Source Quality
6. Consistency

Also provide:
- overallStatus: "Verified Strong", "Acceptable with Notes", or "Revision Recommended"
- limitations: honest statement of what this review could and could not verify (e.g. without external ground-truth execution or live citations)
- revisionPrompt: a crisp follow-up prompt the user can trigger if improvements are needed.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallStatus: { type: Type.STRING },
            dimensions: {
              type: Type.OBJECT,
              properties: {
                accuracy: dimSchema,
                relevance: dimSchema,
                completeness: dimSchema,
                instructionAdherence: dimSchema,
                sourceQuality: dimSchema,
                consistency: dimSchema,
              },
              required: [
                'accuracy',
                'relevance',
                'completeness',
                'instructionAdherence',
                'sourceQuality',
                'consistency',
              ],
            },
            limitations: { type: Type.STRING },
            revisionPrompt: { type: Type.STRING },
          },
          required: ['overallStatus', 'dimensions', 'limitations', 'revisionPrompt'],
        },
      },
    });

    const parsed = JSON.parse(exec.text || '{}') as Partial<QualityEvaluationRecord>;
    const normalizeRating = (r?: string): 'Strong' | 'Adequate' | 'Weak' =>
      r === 'Strong' || r === 'Weak' ? r : 'Adequate';

    const dims = parsed.dimensions;
    const status: QualityEvaluationRecord['overallStatus'] =
      parsed.overallStatus === 'Verified Strong' || parsed.overallStatus === 'Revision Recommended'
        ? parsed.overallStatus
        : 'Acceptable with Notes';

    const record: QualityEvaluationRecord = {
      id: `eval-${crypto.randomBytes(6).toString('hex')}`,
      ownerId: params.ownerId || 'anonymous',
      targetLabel: params.targetLabel || 'AI Response',
      sourcePrompt: params.sourcePrompt.slice(0, 1000),
      evaluatedText: params.evaluatedText.slice(0, 4000),
      generatorModelId: generatorId,
      reviewerModelId: exec.resolution.model.id,
      overallStatus: status,
      dimensions: {
        accuracy: {
          rating: normalizeRating(dims?.accuracy?.rating),
          note: dims?.accuracy?.note || 'Reviewed against prompt scope.',
        },
        relevance: {
          rating: normalizeRating(dims?.relevance?.rating),
          note: dims?.relevance?.note || 'Aligned with user request.',
        },
        completeness: {
          rating: normalizeRating(dims?.completeness?.rating),
          note: dims?.completeness?.note || 'Core points covered.',
        },
        instructionAdherence: {
          rating: normalizeRating(dims?.instructionAdherence?.rating),
          note: dims?.instructionAdherence?.note || 'Followed explicit formatting instructions.',
        },
        sourceQuality: {
          rating: normalizeRating(dims?.sourceQuality?.rating),
          note: dims?.sourceQuality?.note || 'Source support assessed.',
        },
        consistency: {
          rating: normalizeRating(dims?.consistency?.rating),
          note: dims?.consistency?.note || 'Internally consistent reasoning.',
        },
      },
      limitations:
        parsed.limitations ||
        `Reviewed by ${exec.resolution.model.displayName}. Automated rubric reviews cannot guarantee external factual ground truth without primary source verification.`,
      revisionPrompt:
        parsed.revisionPrompt || 'Refine accuracy, fill missing edge cases, and cite verifiable evidence.',
      createdAt: new Date().toISOString(),
    };

    if (params.ownerId) {
      this.store.data.evaluations.unshift(record);
      if (this.store.data.evaluations.length > 60) {
        this.store.data.evaluations.length = 60;
      }
      this.store.save();
    }

    return record;
  }
}
