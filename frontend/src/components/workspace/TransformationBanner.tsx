import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info, ShieldAlert, CheckCircle2, EyeOff } from 'lucide-react';
import { useAppSelector } from '../../store';
import { Badge } from '../ui/primitives';

export const TransformationBanner: React.FC = () => {
  const { explanation, mode, adaptiveEnabled, transforming } = useAppSelector((s) => s.workspace);
  const [expanded, setExpanded] = useState(false);

  if (!explanation) return null;

  return (
    <div
      className="rounded-xl border border-[#EA4C2B]/35 bg-gradient-to-r from-[#EA4C2B]/10 via-card to-primary/10 px-4 py-3 text-sm transition-all"
      aria-live="polite"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <Info className="h-4 w-4 text-[#FF6F52] shrink-0 mt-0.5" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-xs uppercase tracking-wider text-[#FF8468]">
                {transforming ? 'Reconfiguring UI...' : `${mode} Mode Active`}
              </span>
              {!adaptiveEnabled && (
                <Badge variant="warning">Manual Override Mode</Badge>
              )}
              {explanation.userOverrideApplied && (
                <Badge variant="accent">User Preferences Applied</Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs sm:text-sm text-foreground/90">
              {explanation.summary}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#FF8468] hover:underline shrink-0 self-end sm:self-center"
          aria-expanded={expanded}
        >
          {expanded ? 'Hide AI Reasoning' : 'Why UI Changed'}
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-border/60 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1.5">
            <div className="font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">
              Intent & Mode
            </div>
            <div>
              <span className="text-muted-foreground">Objective: </span>
              <span className="text-foreground font-medium">{explanation.detectedIntent}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Layout Mode: </span>
              <span className="capitalize font-medium text-foreground">{explanation.selectedMode}</span>
            </div>
            {explanation.workflowStage && (
              <div>
                <span className="text-muted-foreground">Workflow Stage: </span>
                <span className="font-medium text-foreground">{explanation.workflowStage}</span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">
              Prioritized Components ({explanation.selectedComponents.length})
            </div>
            <ul className="space-y-1">
              {explanation.prioritizationReasons.map((item) => (
                <li key={item.component} className="flex items-start gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-medium text-foreground">{item.component}:</strong>{' '}
                    <span className="text-muted-foreground">{item.reason}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <div>
              <div className="font-semibold text-muted-foreground uppercase tracking-wider text-[10px] mb-1">
                Deprioritized / Hidden ({explanation.deprioritizedComponents.length})
              </div>
              <div className="flex flex-wrap gap-1">
                {explanation.deprioritizedComponents.length > 0 ? (
                  explanation.deprioritizedComponents.slice(0, 6).map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1 rounded bg-muted/60 px-1.5 py-0.5 text-[11px] text-muted-foreground"
                    >
                      <EyeOff className="h-2.5 w-2.5" />
                      {c}
                    </span>
                  ))
                ) : (
                  <span className="text-muted-foreground">None</span>
                )}
              </div>
            </div>

            {explanation.userOverrideApplied && explanation.overrideDetails && (
              <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2">
                <div className="flex items-center gap-1 font-semibold text-amber-400 text-[11px]">
                  <ShieldAlert className="h-3.5 w-3.5" /> Preference Overrides
                </div>
                <ul className="mt-1 space-y-0.5 text-[11px] text-foreground/85">
                  {explanation.overrideDetails.map((d, i) => (
                    <li key={i}>• {d}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
