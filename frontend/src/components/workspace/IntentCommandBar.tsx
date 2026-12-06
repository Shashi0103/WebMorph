import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Sparkles,
  Send,
  History,
  Cpu,
  Wand2,
  RotateCcw,
  BookmarkPlus,
  Undo2,
  Sliders,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store';
import {
  analyzeIntentThunk,
  fetchDefaultLayout,
  generateModeLayoutThunk,
  setAdaptiveEnabled,
  undoLayoutThunk,
  restoreLocalUndo,
  saveLayoutThunk,
} from '../../store/workspaceSlice';
import { updatePreferencesThunk } from '../../store/authSlice';
import { Button, Badge, Input } from '../ui/primitives';
import type { AdaptiveMode } from '../../types/morphui';

const EXAMPLE_PROMPTS = [
  "Investigate today's failed transactions and identify the top three failure reasons",
  'Compare revenue across regions this month',
  'Find customers who have not purchased in 30 days',
  'Show payment gateway performance and identify the least reliable gateway',
  'Prepare a monthly revenue report',
  'Monitor transactions with unusually high failure rates',
];

const MODES: Array<{ id: AdaptiveMode; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'investigation', label: 'Investigation' },
  { id: 'comparison', label: 'Comparison' },
  { id: 'monitoring', label: 'Monitoring' },
  { id: 'reporting', label: 'Reporting' },
];

export const IntentCommandBar: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    mode,
    adaptiveEnabled,
    viewport,
    aiMode,
    recentPrompts,
    transforming,
    components,
    lastPrompt,
    undoStack,
    explanation,
  } = useAppSelector((s) => s.workspace);
  const userRole = useAppSelector((s) => s.auth.user?.role);

  const [prompt, setPrompt] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [layoutName, setLayoutName] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) return;
    if (location.pathname !== '/') {
      navigate('/');
    }
    await dispatch(analyzeIntentThunk({ prompt: trimmed, viewport }));
  };

  const handleExampleClick = async (example: string) => {
    setPrompt(example);
    if (location.pathname !== '/') {
      navigate('/');
    }
    await dispatch(analyzeIntentThunk({ prompt: example, viewport }));
  };

  const handleModeSwitch = async (nextMode: AdaptiveMode) => {
    if (location.pathname !== '/') {
      navigate('/');
    }
    await dispatch(
      generateModeLayoutThunk({
        intent: `Manual switch to ${nextMode} mode`,
        mode: nextMode,
        viewport,
      })
    );
  };

  const handleToggleAdaptive = async () => {
    const next = !adaptiveEnabled;
    dispatch(setAdaptiveEnabled(next));
    await dispatch(updatePreferencesThunk({ adaptiveMode: next }));
  };

  const handleUndo = async () => {
    const res = await dispatch(undoLayoutThunk(viewport));
    if (undoLayoutThunk.rejected.match(res)) {
      dispatch(restoreLocalUndo());
    }
  };

  const handleReset = async () => {
    await dispatch(updatePreferencesThunk({ hiddenWidgets: [], widgetOrder: [], widgetSizes: {} }));
    await dispatch(fetchDefaultLayout(viewport));
  };

  const handleSaveLayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!layoutName.trim()) return;
    const res = await dispatch(
      saveLayoutThunk({
        name: layoutName.trim(),
        intent: lastPrompt || `${mode} workspace layout`,
        mode,
        components,
        viewportProfile: viewport,
        explanationSummary: explanation?.summary,
      })
    );
    if (saveLayoutThunk.fulfilled.match(res)) {
      setSaveMessage(`Saved "${layoutName.trim()}"`);
      setLayoutName('');
      setShowSaveDialog(false);
      setTimeout(() => setSaveMessage(null), 3000);
    }
  };

  return (
    <div className="rounded-xl border border-[#EA4C2B]/30 bg-card/95 backdrop-blur-sm p-3.5 sm:p-4 shadow-sm space-y-3">
      <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1">
          <Sparkles className="h-4 w-4 text-[#EA4C2B] absolute left-3.5 top-3 pointer-events-none" />
          <input
            aria-label="Describe your intent to reshape the workspace"
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Tell MorphUI what you want to do (e.g. Investigate today's failed transactions...)"
            className="w-full h-10 rounded-lg border border-input bg-background/80 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="submit"
            disabled={transforming || !prompt.trim()}
            className="h-10 px-4 bg-[#EA4C2B] hover:bg-[#D63F20] text-[#FAF6EE]"
          >
            <Send className="h-3.5 w-3.5" />
            {transforming ? 'Adapting UI...' : 'Morph Workspace'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleUndo}
            disabled={undoStack.length === 0 && !lastPrompt}
            title="Undo latest UI transformation"
            className="h-10"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Undo</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            title="Reset to default Overview layout"
            className="h-10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>
          {userRole !== 'viewer' && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowSaveDialog((v) => !v)}
              className="h-10"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save Layout</span>
            </Button>
          )}
        </div>
      </form>

      {saveMessage && (
        <div className="text-xs text-emerald-400 font-medium">{saveMessage}</div>
      )}

      {showSaveDialog && (
        <form
          onSubmit={handleSaveLayout}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-2.5"
        >
          <Input
            value={layoutName}
            onChange={(e) => setLayoutName(e.target.value)}
            placeholder="Name this layout (e.g. Payment Incident Triage)"
            className="h-8 text-xs flex-1"
            autoFocus
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              Confirm Save
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowSaveDialog(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {/* Control Strip: Adaptive vs Manual, Mode Selector, AI Source Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 border-t border-border/50">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleToggleAdaptive}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition-colors ${
              adaptiveEnabled
                ? 'border-[#EA4C2B]/45 bg-[#EA4C2B]/15 text-[#FF8468]'
                : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
            }`}
          >
            {adaptiveEnabled ? <Wand2 className="h-3 w-3" /> : <Sliders className="h-3 w-3" />}
            {adaptiveEnabled ? 'Adaptive Mode' : 'Manual Mode'}
          </button>

          <span className="text-muted-foreground text-xs hidden sm:inline">|</span>

          <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Layout modes">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeSwitch(m.id)}
                className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                  mode === m.id
                    ? 'bg-[#EA4C2B] text-[#FAF6EE] border border-[#EA4C2B]'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={aiMode === 'gemini' ? 'success' : 'accent'}>
            <Cpu className="h-3 w-3" />
            {aiMode === 'gemini' ? 'Gemini AI Active' : 'Demo AI Mode'}
          </Badge>
        </div>
      </div>

      {/* Example & Recent Prompts */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground mr-1">
          <History className="h-3 w-3" /> Try:
        </span>
        {EXAMPLE_PROMPTS.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => handleExampleClick(ex)}
            className="rounded-full border border-border/70 bg-background/50 px-2.5 py-0.5 text-[11px] text-muted-foreground hover:text-[#FF8A70] hover:border-[#EA4C2B]/55 transition-colors truncate max-w-[260px]"
            title={ex}
          >
            {ex}
          </button>
        ))}
        {recentPrompts
          .filter((rp) => !EXAMPLE_PROMPTS.includes(rp))
          .slice(0, 2)
          .map((rp) => (
            <button
              key={rp}
              type="button"
              onClick={() => handleExampleClick(rp)}
              className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] text-primary hover:bg-primary/20 transition-colors truncate max-w-[220px]"
              title={`Recent: ${rp}`}
            >
              {rp}
            </button>
          ))}
      </div>
    </div>
  );
};
