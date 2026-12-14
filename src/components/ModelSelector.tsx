import { useState } from 'react';
import { ChevronDown, Check, AlertCircle, Lock, SlidersHorizontal } from 'lucide-react';
import type {
  ModelCapability,
  ModelRegistryEntry,
  ModelRole,
  RoleModelPreferences,
} from '../types/nova';

interface ModelSelectorProps {
  models: ModelRegistryEntry[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  preferences?: RoleModelPreferences;
  onUpdatePreferences?: (prefs: RoleModelPreferences) => void;
  requiredCapability?: ModelCapability;
  accentHex?: string;
  compact?: boolean;
}

const ROLE_LABELS: { id: ModelRole; label: string }[] = [
  { id: 'primary', label: 'Primary' },
  { id: 'reasoning', label: 'Reasoning' },
  { id: 'creative', label: 'Creative' },
  { id: 'coding', label: 'Coding' },
  { id: 'verification', label: 'Verification' },
];

export function ModelSelector({
  models,
  selectedModelId,
  onSelectModel,
  preferences,
  onUpdatePreferences,
  requiredCapability,
  accentHex = '#22D3EE',
  compact = false,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);

  const compatibleModels = requiredCapability
    ? models.filter((m) => m.capabilities.includes(requiredCapability))
    : models;

  const listToRender = compatibleModels.length > 0 ? compatibleModels : models;
  const activeModel =
    listToRender.find((m) => m.id === selectedModelId) ??
    listToRender.find((m) => m.enabled && m.availability === 'operational') ??
    listToRender[0];

  const routingMode = preferences?.routingMode ?? 'manual';

  const getStatusLabel = (m: ModelRegistryEntry) => {
    if (!m.enabled) return 'Disabled by Admin';
    if (m.availability === 'requires_paid_key') return 'Paid Key Required';
    if (m.availability === 'unavailable') return 'Unavailable';
    if (m.availability === 'degraded') return 'Degraded';
    return 'Operational';
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex items-center justify-between gap-2.5 rounded-xl border border-white/15 bg-[#0C1326]/95 text-left transition-all hover:border-white/30 ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
        }`}
      >
        <div className="min-w-0 flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 shrink-0 rounded-full"
            style={{
              backgroundColor:
                activeModel?.availability === 'operational' && activeModel?.enabled
                  ? '#10B981'
                  : '#F59E0B',
            }}
          />
          <span className="truncate font-semibold text-[#F1F5FF]">
            {routingMode === 'auto'
              ? 'Auto Intelligence Router'
              : (activeModel?.displayName ?? selectedModelId)}
          </span>
          {!compact && activeModel && routingMode !== 'auto' && (
            <span className="hidden sm:inline text-[11px] text-[#9CB0D4]">
              · {activeModel.providerName}
            </span>
          )}
        </div>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#9CB0D4]" aria-hidden="true" />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close model menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 cursor-default"
          />
          <div
            role="listbox"
            aria-label="Select AI Model & Routing Mode"
            className="absolute left-0 z-40 mt-2 w-[330px] sm:w-[390px] rounded-2xl border border-white/15 bg-[#0A1022]/98 p-3 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.85)] backdrop-blur-xl"
          >
            {onUpdatePreferences && preferences && (
              <div className="mb-2.5 rounded-xl border border-white/10 bg-[#101830] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#F1F5FF]">
                    <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: accentHex }} aria-hidden="true" />
                    <span>Routing Mode</span>
                  </span>
                  <div className="flex rounded-lg border border-white/15 bg-[#080D1B] p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePreferences({ ...preferences, routingMode: 'auto' })
                      }
                      className={`rounded-md px-2.5 py-1 transition-colors ${
                        routingMode === 'auto'
                          ? 'bg-white text-[#070B16]'
                          : 'text-[#9CB0D4] hover:text-white'
                      }`}
                    >
                      Auto
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePreferences({
                          ...preferences,
                          routingMode: 'manual',
                          manualModelId: selectedModelId,
                        })
                      }
                      className={`rounded-md px-2.5 py-1 transition-colors ${
                        routingMode === 'manual'
                          ? 'bg-white text-[#070B16]'
                          : 'text-[#9CB0D4] hover:text-white'
                      }`}
                    >
                      Manual
                    </button>
                  </div>
                </div>

                {routingMode === 'auto' && (
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {ROLE_LABELS.slice(0, 4).map((r) => (
                      <label key={r.id} className="block text-[10px] font-semibold text-[#9CB0D4]">
                        {r.label} Role
                        <select
                          value={preferences.roleModels?.[r.id] || ''}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              roleModels: {
                                ...preferences.roleModels,
                                [r.id]: e.target.value || undefined,
                              },
                            })
                          }
                          className="mt-0.5 w-full rounded-md border border-white/15 bg-[#070B16] px-1.5 py-1 text-[10px] text-[#F1F5FF]"
                        >
                          <option value="">Studio Default</option>
                          {models
                            .filter((m) => m.enabled && m.availability === 'operational')
                            .map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.displayName}
                              </option>
                            ))}
                        </select>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="px-2 py-1 text-[11px] font-semibold text-[#9CB0D4]">
              Registered Models ({listToRender.length})
            </div>
            <div className="space-y-1 max-h-72 overflow-y-auto">
              {listToRender.map((m) => {
                const isSelected = m.id === activeModel?.id && routingMode !== 'auto';
                const isSelectable =
                  m.enabled &&
                  m.availability !== 'requires_paid_key' &&
                  m.availability !== 'unavailable';
                const statusText = getStatusLabel(m);

                return (
                  <button
                    key={m.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={!isSelectable}
                    onClick={() => {
                      if (isSelectable) {
                        onSelectModel(m.id);
                        if (onUpdatePreferences && preferences) {
                          onUpdatePreferences({
                            ...preferences,
                            routingMode: 'manual',
                            manualModelId: m.id,
                          });
                        }
                        setOpen(false);
                      }
                    }}
                    className={`w-full rounded-xl border p-2.5 text-left transition-all ${
                      isSelected
                        ? 'border-[#22D3EE]/55 bg-[#111B36]'
                        : isSelectable
                          ? 'border-transparent hover:bg-white/6'
                          : 'border-transparent bg-white/3 opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-[#F1F5FF]">
                        {m.displayName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5" style={{ color: accentHex }} />
                        ) : !isSelectable ? (
                          <Lock className="h-3 w-3 text-amber-400" />
                        ) : null}
                        <span
                          className={
                            m.availability === 'operational' && m.enabled
                              ? 'text-emerald-400'
                              : 'text-amber-400'
                          }
                        >
                          {statusText}
                        </span>
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#9CB0D4]">
                      <span>{m.providerName}</span>
                      <span>·</span>
                      <span className="font-mono">{m.id}</span>
                      {m.roles && m.roles.length > 0 && (
                        <>
                          <span>·</span>
                          <span>{m.roles.join(', ')}</span>
                        </>
                      )}
                    </div>

                    {m.unavailableReason && (
                      <p className="mt-1.5 flex items-start gap-1 text-[11px] text-amber-300">
                        <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{m.unavailableReason}</span>
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
