import React, { useState } from 'react';
import {
  ServerCrash,
  CheckCircle2,
  Wrench,
  Download,
  Clock,
  AlertCircle,
  Play,
  SkipForward,
  Ban,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store';
import { transitionWorkflowStageThunk } from '../../store/workspaceSlice';
import { Badge, Button, Skeleton } from '../ui/primitives';

export const GatewayPerformanceCard: React.FC<{ highlightUnhealthy?: boolean }> = () => {
  const { gateways, loading } = useAppSelector((s) => s.analytics);

  if (loading && !gateways) {
    return <Skeleton className="h-56 w-full" />;
  }

  const list = gateways?.gateways || [];
  const leastReliable = gateways?.leastReliableGateway;

  return (
    <div className="space-y-3">
      {leastReliable && (
        <div className="rounded-lg border border-[#EA4C2B]/40 bg-[#EA4C2B]/12 px-3 py-2 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <ServerCrash className="h-4 w-4 text-[#FF6F52] shrink-0" />
            <span>
              Least reliable gateway: <strong className="text-foreground">{leastReliable.gateway}</strong>{' '}
              ({leastReliable.successRate}% success, {leastReliable.avgLatencyMs}ms avg latency)
            </span>
          </div>
          <Badge variant="danger">{leastReliable.failureRate}% fail</Badge>
        </div>
      )}

      <div className="space-y-2.5">
        {list.map((gw) => (
          <div
            key={gw.gateway}
            className="rounded-lg border border-border/60 bg-background/40 p-2.5 space-y-1.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">{gw.gateway}</span>
                <Badge
                  variant={
                    gw.status === 'degraded'
                      ? 'danger'
                      : gw.status === 'warning'
                        ? 'warning'
                        : 'success'
                  }
                >
                  {gw.status}
                </Badge>
              </div>
              <div className="flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
                <span>{gw.totalTransactions} tx</span>
                <span>{gw.avgLatencyMs}ms</span>
                <span className="font-semibold text-foreground">{gw.successRate}% ok</span>
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  gw.status === 'degraded'
                    ? 'bg-[#EA4C2B]'
                    : gw.status === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-[#589E78]'
                }`}
                style={{ width: `${gw.successRate}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const RootCausePanel: React.FC = () => {
  const { failures, loading } = useAppSelector((s) => s.analytics);
  const causes = failures?.rootCauses || [];

  if (loading && !failures) {
    return <Skeleton className="h-48 w-full" />;
  }

  return (
    <div className="space-y-2.5">
      {causes.length === 0 ? (
        <div className="text-xs text-muted-foreground py-4">
          No active root-cause anomalies detected for the current filter.
        </div>
      ) : (
        causes.map((rc) => (
          <div
            key={rc.id}
            className="rounded-lg border border-border/70 bg-background/50 p-3 space-y-1 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground">{rc.title}</span>
              <Badge variant={rc.severity === 'critical' ? 'danger' : 'warning'}>
                {rc.severity}
              </Badge>
            </div>
            <p className="text-muted-foreground leading-relaxed">{rc.detail}</p>
            <div className="text-[11px] font-mono text-[#FF6F52]">
              Impacted Volume: ${rc.impactedAmount.toLocaleString()}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export const ResolutionPanel: React.FC = () => {
  const resolutions = useAppSelector((s) => s.analytics.failures?.resolutions || []);
  const [appliedIds, setAppliedIds] = useState<string[]>([]);

  const handleSimulateAction = (id: string) => {
    setAppliedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  return (
    <div className="space-y-2.5">
      <div className="text-[11px] text-muted-foreground">
        Simulated mitigation runbook — actions preview operational impact without executing live gateway changes.
      </div>
      {resolutions.map((res) => {
        const applied = appliedIds.includes(res.id);
        return (
          <div
            key={res.id}
            className="rounded-lg border border-border/70 bg-background/50 p-3 space-y-2 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <Badge variant={res.priority === 'Immediate' ? 'danger' : 'accent'}>
                  {res.priority}
                </Badge>
                <div className="mt-1.5 font-medium text-foreground">{res.action}</div>
                <div className="mt-0.5 text-[11px] text-emerald-400">{res.expectedImpact}</div>
              </div>
            </div>
            <Button
              size="sm"
              variant={applied ? 'secondary' : 'outline'}
              onClick={() => handleSimulateAction(res.id)}
              disabled={applied}
              className="w-full"
            >
              {applied ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Staged in Simulation
                </>
              ) : (
                <>
                  <Wrench className="h-3.5 w-3.5" /> Stage Simulated Mitigation
                </>
              )}
            </Button>
          </div>
        );
      })}
    </div>
  );
};

export const ReportPreview: React.FC = () => {
  const { overview, revenue, gateways, failures } = useAppSelector((s) => s.analytics);
  const mode = useAppSelector((s) => s.workspace.mode);

  const exportCsv = () => {
    const rows = [
      ['Region', 'Settled Revenue (USD)', 'Orders', 'Avg Order Value', 'Failure Rate %'],
      ...(revenue?.regionalBreakdown || []).map((r) => [
        r.region,
        String(r.revenue),
        String(r.orders),
        String(r.avgOrderValue),
        String(r.failureRate),
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `morphui-${mode}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      simulatedData: true,
      kpis: overview?.kpis,
      regionalBreakdown: revenue?.regionalBreakdown,
      gateways: gateways?.gateways,
      topFailureReasons: failures?.topReasons,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `morphui-${mode}-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div>
          <div className="text-sm font-semibold text-foreground">
            Executive Fintech Performance Brief (Simulated)
          </div>
          <div className="text-muted-foreground">
            Generated {new Date().toLocaleDateString()} • Covers {overview?.kpis.totalTransactions ?? 0}{' '}
            transactions across 4 global regions
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
          <Button variant="default" size="sm" onClick={exportJson}>
            <Download className="h-3.5 w-3.5" /> Export JSON
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-lg border border-border/70 bg-background/50 p-3">
          <div className="text-muted-foreground">Settled Revenue</div>
          <div className="mt-1 text-lg font-bold font-mono">
            ${(overview?.kpis.netRevenue ?? 0).toLocaleString()}
          </div>
        </div>
        <div className="rounded-lg border border-border/70 bg-background/50 p-3">
          <div className="text-muted-foreground">Approval Rate</div>
          <div className="mt-1 text-lg font-bold text-[#84C9A3]">
            {overview?.kpis.successRate ?? 0}%
          </div>
        </div>
        <div className="rounded-lg border border-border/70 bg-background/50 p-3">
          <div className="text-muted-foreground">Top Region</div>
          <div className="mt-1 text-lg font-bold">
            {revenue?.regionalBreakdown?.[0]?.region || 'N/A'}
          </div>
        </div>
        <div className="rounded-lg border border-border/70 bg-background/50 p-3">
          <div className="text-muted-foreground">Weakest Gateway</div>
          <div className="mt-1 text-lg font-bold text-[#FF6F52]">
            {gateways?.leastReliableGateway?.gateway || 'N/A'}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ActivityTimeline: React.FC = () => {
  const activity = useAppSelector((s) => s.analytics.activity);

  return (
    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
      {activity.map((ev) => (
        <div key={ev.id} className="flex items-start gap-2.5 text-xs border-b border-border/40 pb-2 last:border-0">
          <div className="mt-0.5">
            {ev.severity === 'critical' ? (
              <AlertCircle className="h-3.5 w-3.5 text-[#FF6F52]" />
            ) : ev.severity === 'warning' ? (
              <Clock className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#84C9A3]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-medium text-foreground truncate">{ev.title}</div>
            <div className="text-[11px] text-muted-foreground">{ev.detail}</div>
          </div>
          <span className="text-[10px] text-muted-foreground shrink-0">
            {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      ))}
    </div>
  );
};

export const WorkflowProgress: React.FC = () => {
  const dispatch = useAppDispatch();
  const { activeWorkflow, viewport } = useAppSelector((s) => s.workspace);

  if (!activeWorkflow) {
    return (
      <div className="text-xs text-muted-foreground py-2">
        Submit an intent above to launch an adaptive multi-stage workflow.
      </div>
    );
  }

  const currentStage = activeWorkflow.stages[activeWorkflow.currentStage];
  const hasNext = activeWorkflow.currentStage < activeWorkflow.stages.length - 1;

  const handleGoToStage = (idx: number, status?: 'completed' | 'current' | 'blocked') => {
    dispatch(
      transitionWorkflowStageThunk({
        workflowId: activeWorkflow._id,
        stageIndex: idx,
        status,
        viewport,
      })
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              {activeWorkflow.detectedObjective}
            </span>
            <Badge variant={activeWorkflow.status === 'completed' ? 'success' : 'accent'}>
              Stage {activeWorkflow.currentStage + 1} of {activeWorkflow.stages.length}
            </Badge>
          </div>
          {currentStage && (
            <p className="mt-0.5 text-xs text-muted-foreground">{currentStage.description}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasNext ? (
            <Button
              size="sm"
              onClick={() => handleGoToStage(activeWorkflow.currentStage + 1)}
            >
              <SkipForward className="h-3.5 w-3.5" /> Complete & Next Stage
            </Button>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => handleGoToStage(activeWorkflow.currentStage, 'completed')}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Finish Workflow
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleGoToStage(activeWorkflow.currentStage, 'blocked')}
            title="Mark current stage blocked"
          >
            <Ban className="h-3.5 w-3.5 text-amber-400" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2">
        {activeWorkflow.stages.map((stage, idx) => {
          const isCurrent = stage.status === 'current';
          const isCompleted = stage.status === 'completed';
          const isBlocked = stage.status === 'blocked';
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => handleGoToStage(idx)}
              className={`text-left rounded-lg border p-2.5 transition-all text-xs ${
                isCurrent
                  ? 'border-[#EA4C2B] bg-[#EA4C2B]/14 ring-1 ring-[#EA4C2B]/35'
                  : isCompleted
                    ? 'border-primary/45 bg-primary/10'
                    : isBlocked
                      ? 'border-amber-500/40 bg-amber-500/10'
                      : 'border-border/70 bg-background/40 hover:border-[#EA4C2B]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-mono text-muted-foreground">0{idx + 1}</span>
                {isCompleted ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#84C9A3]" />
                ) : isCurrent ? (
                  <Play className="h-3.5 w-3.5 text-[#FF6F52]" />
                ) : isBlocked ? (
                  <Ban className="h-3 w-3 text-amber-400" />
                ) : null}
              </div>
              <div className="mt-1 font-medium text-foreground line-clamp-2">{stage.title}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
