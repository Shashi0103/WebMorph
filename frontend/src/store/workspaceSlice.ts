import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { apiRequest } from '../services/api';
import type {
  AdaptiveMode,
  DashboardFilters,
  IntentHistoryItem,
  LayoutComponentConfig,
  SavedLayout,
  UIExplanation,
  ViewportProfile,
  Workflow,
} from '../types/morphui';

interface LayoutSnapshot {
  mode: AdaptiveMode;
  components: LayoutComponentConfig[];
  explanation: UIExplanation | null;
  navigationFocus: string;
}

interface WorkspaceState {
  mode: AdaptiveMode;
  adaptiveEnabled: boolean;
  viewport: ViewportProfile;
  components: LayoutComponentConfig[];
  navigationFocus: string;
  explanation: UIExplanation | null;
  aiMode: 'gemini' | 'deterministic_demo';
  lastPrompt: string;
  recentPrompts: string[];
  activeWorkflow: Workflow | null;
  workflows: Workflow[];
  savedLayouts: SavedLayout[];
  history: IntentHistoryItem[];
  filters: DashboardFilters;
  selectedTransactionId: string | null;
  undoStack: LayoutSnapshot[];
  transforming: boolean;
  error: string | null;
}

const DEFAULT_PROMPTS = [
  "Investigate today's failed transactions and identify the top three failure reasons",
  'Compare revenue across regions this month',
  'Find customers who have not purchased in 30 days',
  'Show payment gateway performance and identify the least reliable gateway',
  'Prepare a monthly revenue report',
  'Monitor transactions with unusually high failure rates',
];

const initialState: WorkspaceState = {
  mode: 'overview',
  adaptiveEnabled: true,
  viewport: 'desktop',
  components: [],
  navigationFocus: 'dashboard',
  explanation: null,
  aiMode: 'deterministic_demo',
  lastPrompt: '',
  recentPrompts: DEFAULT_PROMPTS.slice(0, 4),
  activeWorkflow: null,
  workflows: [],
  savedLayouts: [],
  history: [],
  filters: {
    search: '',
    status: 'all',
    gateway: 'all',
    region: 'all',
    timeframe: '30d',
  },
  selectedTransactionId: null,
  undoStack: [],
  transforming: false,
  error: null,
};

export const fetchDefaultLayout = createAsyncThunk(
  'workspace/fetchDefault',
  async (viewport: ViewportProfile) => {
    return apiRequest<{
      aiMode: 'gemini' | 'deterministic_demo';
      layout: {
        mode: AdaptiveMode;
        viewport: ViewportProfile;
        components: LayoutComponentConfig[];
        navigationFocus: string;
      };
      explanation: UIExplanation;
    }>(`/layout/default?viewport=${viewport}`);
  }
);

export const analyzeIntentThunk = createAsyncThunk(
  'workspace/analyzeIntent',
  async (payload: { prompt: string; viewport: ViewportProfile }) => {
    return apiRequest<{
      aiMode: 'gemini' | 'deterministic_demo';
      detectedIntent: {
        objective: string;
        mode: AdaptiveMode;
        workflowType: string;
        entities?: {
          statuses?: string[];
          gateways?: string[];
          regions?: string[];
          timeframe?: string;
        };
      };
      layout: {
        mode: AdaptiveMode;
        viewport: ViewportProfile;
        components: LayoutComponentConfig[];
        navigationFocus: string;
      };
      workflow: Workflow;
      explanation: UIExplanation;
    }>('/intent/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
);

export const generateModeLayoutThunk = createAsyncThunk(
  'workspace/generateModeLayout',
  async (payload: { intent: string; mode: AdaptiveMode; viewport: ViewportProfile }) => {
    return apiRequest<{
      layout: {
        mode: AdaptiveMode;
        viewport: ViewportProfile;
        components: LayoutComponentConfig[];
        navigationFocus: string;
      };
      explanation: UIExplanation;
    }>('/layout/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
);

export const transitionWorkflowStageThunk = createAsyncThunk(
  'workspace/transitionStage',
  async (payload: {
    workflowId: string;
    stageIndex: number;
    status?: 'completed' | 'current' | 'pending' | 'blocked';
    viewport: ViewportProfile;
  }) => {
    return apiRequest<{
      workflow: Workflow;
      layout: {
        mode: AdaptiveMode;
        viewport: ViewportProfile;
        components: LayoutComponentConfig[];
        navigationFocus: string;
      };
      explanation: UIExplanation;
    }>(`/workflows/${payload.workflowId}/stage`, {
      method: 'PUT',
      body: JSON.stringify({
        stageIndex: payload.stageIndex,
        status: payload.status,
        viewport: payload.viewport,
      }),
    });
  }
);

export const undoLayoutThunk = createAsyncThunk(
  'workspace/undoLayout',
  async (viewport: ViewportProfile) => {
    return apiRequest<{
      layout: {
        mode: AdaptiveMode;
        viewport: ViewportProfile;
        components: LayoutComponentConfig[];
        navigationFocus: string;
      };
      explanation: UIExplanation;
    }>('/layout/undo', {
      method: 'POST',
      body: JSON.stringify({ viewport }),
    });
  }
);

export const fetchSavedLayoutsThunk = createAsyncThunk('workspace/fetchSavedLayouts', async () => {
  const res = await apiRequest<{ layouts: SavedLayout[] }>('/layout/saved');
  return res.layouts;
});

export const saveLayoutThunk = createAsyncThunk(
  'workspace/saveLayout',
  async (payload: {
    name: string;
    intent: string;
    mode: AdaptiveMode;
    components: LayoutComponentConfig[];
    viewportProfile: ViewportProfile;
    explanationSummary?: string;
  }) => {
    const res = await apiRequest<{ layout: SavedLayout }>('/layout/save', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.layout;
  }
);

export const deleteSavedLayoutThunk = createAsyncThunk(
  'workspace/deleteSavedLayout',
  async (id: string) => {
    await apiRequest(`/layout/${id}`, { method: 'DELETE' });
    return id;
  }
);

export const fetchWorkflowsThunk = createAsyncThunk('workspace/fetchWorkflows', async () => {
  const res = await apiRequest<{ workflows: Workflow[] }>('/workflows');
  return res.workflows;
});

export const fetchHistoryThunk = createAsyncThunk('workspace/fetchHistory', async () => {
  const res = await apiRequest<{ history: IntentHistoryItem[] }>('/history');
  return res.history;
});

const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    setViewport(state, action: PayloadAction<ViewportProfile>) {
      state.viewport = action.payload;
    },
    setAdaptiveEnabled(state, action: PayloadAction<boolean>) {
      state.adaptiveEnabled = action.payload;
    },
    setFilters(state, action: PayloadAction<Partial<DashboardFilters>>) {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters(state) {
      state.filters = initialState.filters;
    },
    setSelectedTransactionId(state, action: PayloadAction<string | null>) {
      state.selectedTransactionId = action.payload;
    },
    togglePinLocal(state, action: PayloadAction<string>) {
      const target = state.components.find(
        (c) => c.id === action.payload || c.component === action.payload
      );
      if (target) {
        target.pinned = !target.pinned;
      }
    },
    toggleVisibilityLocal(state, action: PayloadAction<{ id: string; visible: boolean }>) {
      const target = state.components.find(
        (c) => c.id === action.payload.id || c.component === action.payload.id
      );
      if (target) {
        target.visible = action.payload.visible;
      }
    },
    reorderComponentsLocal(state, action: PayloadAction<{ fromIndex: number; toIndex: number }>) {
      const { fromIndex, toIndex } = action.payload;
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= state.components.length ||
        toIndex >= state.components.length
      ) {
        return;
      }
      const next = [...state.components];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      state.components = next.map((c, idx) => ({ ...c, order: idx }));
    },
    resizeComponentLocal(
      state,
      action: PayloadAction<{ id: string; size: 'compact' | 'standard' | 'expanded'; colSpan: number }>
    ) {
      const target = state.components.find(
        (c) => c.id === action.payload.id || c.component === action.payload.id
      );
      if (target) {
        target.size = action.payload.size;
        target.colSpan = action.payload.colSpan;
      }
    },
    restoreSavedLayoutLocal(state, action: PayloadAction<SavedLayout>) {
      state.undoStack.push({
        mode: state.mode,
        components: state.components,
        explanation: state.explanation,
        navigationFocus: state.navigationFocus,
      });
      state.mode = action.payload.mode;
      state.components = action.payload.components;
      state.lastPrompt = action.payload.intent;
      state.explanation = {
        summary: `Restored saved layout "${action.payload.name}" (${action.payload.mode} mode).`,
        detectedIntent: action.payload.intent,
        selectedMode: action.payload.mode,
        selectedComponents: action.payload.components
          .filter((c) => c.visible)
          .map((c) => c.component),
        deprioritizedComponents: [],
        prioritizationReasons: [
          {
            component: action.payload.components[0]?.component || 'Workspace',
            reason: `Restored from saved layout "${action.payload.name}"`,
          },
        ],
        userOverrideApplied: true,
        overrideDetails: [`Loaded user saved layout "${action.payload.name}"`],
      };
    },
    restoreLocalUndo(state) {
      const prev = state.undoStack.pop();
      if (prev) {
        state.mode = prev.mode;
        state.components = prev.components;
        state.explanation = prev.explanation;
        state.navigationFocus = prev.navigationFocus;
      }
    },
    setActiveWorkflowLocal(state, action: PayloadAction<Workflow | null>) {
      state.activeWorkflow = action.payload;
    },
    clearWorkspaceError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDefaultLayout.pending, (state) => {
        state.transforming = true;
        state.error = null;
      })
      .addCase(fetchDefaultLayout.fulfilled, (state, action) => {
        state.transforming = false;
        state.aiMode = action.payload.aiMode;
        state.mode = action.payload.layout.mode;
        state.components = action.payload.layout.components;
        state.navigationFocus = action.payload.layout.navigationFocus;
        state.explanation = action.payload.explanation;
      })
      .addCase(fetchDefaultLayout.rejected, (state, action) => {
        state.transforming = false;
        state.error = action.error.message || 'Failed to load default workspace';
      })
      .addCase(analyzeIntentThunk.pending, (state) => {
        state.transforming = true;
        state.error = null;
      })
      .addCase(analyzeIntentThunk.fulfilled, (state, action) => {
        state.transforming = false;
        if (state.components.length > 0) {
          state.undoStack.push({
            mode: state.mode,
            components: state.components,
            explanation: state.explanation,
            navigationFocus: state.navigationFocus,
          });
        }
        state.aiMode = action.payload.aiMode;
        state.mode = action.payload.layout.mode;
        state.components = action.payload.layout.components;
        state.navigationFocus = action.payload.layout.navigationFocus;
        state.explanation = action.payload.explanation;
        state.activeWorkflow = action.payload.workflow;
        const prompt = action.meta.arg.prompt;
        state.lastPrompt = prompt;
        state.recentPrompts = [
          prompt,
          ...state.recentPrompts.filter((p) => p !== prompt),
        ].slice(0, 6);

        // Sync dashboard filters to detected entities cleanly
        const entities = action.payload.detectedIntent.entities;
        state.filters = {
          search: '',
          status:
            entities?.statuses?.[0] === 'failed'
              ? 'failed'
              : entities?.statuses?.[0] === 'pending'
                ? 'pending'
                : entities?.statuses?.[0] === 'succeeded'
                  ? 'succeeded'
                  : 'all',
          gateway: entities?.gateways?.[0] || 'all',
          region: entities?.regions?.[0] || 'all',
          timeframe:
            entities?.timeframe === 'today' ||
            entities?.timeframe === '7d' ||
            entities?.timeframe === '30d' ||
            entities?.timeframe === '90d' ||
            entities?.timeframe === 'month'
              ? entities.timeframe
              : '30d',
        };
      })
      .addCase(analyzeIntentThunk.rejected, (state, action) => {
        state.transforming = false;
        state.error = action.error.message || 'Failed to analyze intent';
      })
      .addCase(generateModeLayoutThunk.pending, (state) => {
        state.transforming = true;
      })
      .addCase(generateModeLayoutThunk.fulfilled, (state, action) => {
        state.transforming = false;
        if (state.components.length > 0) {
          state.undoStack.push({
            mode: state.mode,
            components: state.components,
            explanation: state.explanation,
            navigationFocus: state.navigationFocus,
          });
        }
        state.mode = action.payload.layout.mode;
        state.components = action.payload.layout.components;
        state.navigationFocus = action.payload.layout.navigationFocus;
        state.explanation = action.payload.explanation;
      })
      .addCase(generateModeLayoutThunk.rejected, (state, action) => {
        state.transforming = false;
        state.error = action.error.message || 'Failed to switch mode';
      })
      .addCase(transitionWorkflowStageThunk.fulfilled, (state, action) => {
        state.activeWorkflow = action.payload.workflow;
        state.mode = action.payload.layout.mode;
        state.components = action.payload.layout.components;
        state.navigationFocus = action.payload.layout.navigationFocus;
        state.explanation = action.payload.explanation;
      })
      .addCase(undoLayoutThunk.fulfilled, (state, action) => {
        state.undoStack.pop();
        state.mode = action.payload.layout.mode;
        state.components = action.payload.layout.components;
        state.navigationFocus = action.payload.layout.navigationFocus;
        state.explanation = action.payload.explanation;
      })
      .addCase(fetchSavedLayoutsThunk.fulfilled, (state, action) => {
        state.savedLayouts = action.payload;
      })
      .addCase(saveLayoutThunk.fulfilled, (state, action) => {
        state.savedLayouts = [action.payload, ...state.savedLayouts];
      })
      .addCase(deleteSavedLayoutThunk.fulfilled, (state, action) => {
        state.savedLayouts = state.savedLayouts.filter((l) => l._id !== action.payload);
      })
      .addCase(fetchWorkflowsThunk.fulfilled, (state, action) => {
        state.workflows = action.payload;
        if (!state.activeWorkflow) {
          const active = action.payload.find((w) => w.status === 'active');
          if (active) state.activeWorkflow = active;
        }
      })
      .addCase(fetchHistoryThunk.fulfilled, (state, action) => {
        state.history = action.payload;
      });
  },
});

export const {
  setViewport,
  setAdaptiveEnabled,
  setFilters,
  resetFilters,
  setSelectedTransactionId,
  togglePinLocal,
  toggleVisibilityLocal,
  reorderComponentsLocal,
  resizeComponentLocal,
  restoreSavedLayoutLocal,
  restoreLocalUndo,
  setActiveWorkflowLocal,
  clearWorkspaceError,
} = workspaceSlice.actions;

export default workspaceSlice.reducer;
