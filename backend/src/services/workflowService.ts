import { Workflow, type IWorkflow, type WorkflowStage, type WorkflowStageStatus } from '../models/Workflow.js';
import type { WorkflowType } from './intentService.js';
import { AppError } from '../middleware/errorHandler.js';

const WORKFLOW_TEMPLATES: Record<WorkflowType, Array<Omit<WorkflowStage, 'status'>>> = {
  payment_investigation: [
    {
      id: 'review_failed',
      order: 0,
      title: 'Review failed transactions',
      description: 'Inspect today’s failed payment volume, dollar exposure, and recent declined records.',
      recommendedMode: 'investigation',
      focusComponents: ['FailedTransactionsCard', 'TransactionTable', 'FilterPanel'],
    },
    {
      id: 'analyze_distribution',
      order: 1,
      title: 'Analyze failure distribution',
      description: 'Identify the top failure reasons and compare succeeded vs. declined payment trends.',
      recommendedMode: 'investigation',
      focusComponents: ['FailureAnalyticsChart', 'FailedTransactionsCard'],
    },
    {
      id: 'investigate_root_causes',
      order: 2,
      title: 'Investigate root causes',
      description: 'Correlate decline spikes with gateway timeouts, 3DS errors, and regional patterns.',
      recommendedMode: 'investigation',
      focusComponents: ['RootCausePanel', 'FailureAnalyticsChart'],
    },
    {
      id: 'inspect_gateways_customers',
      order: 3,
      title: 'Inspect affected gateways and customers',
      description: 'Evaluate gateway reliability scores and verify impacted enterprise accounts.',
      recommendedMode: 'investigation',
      focusComponents: ['GatewayPerformanceCard', 'TransactionTable', 'CustomerList'],
    },
    {
      id: 'review_resolutions',
      order: 4,
      title: 'Review suggested resolutions',
      description: 'Assess traffic failover options, retry rules, and gateway routing mitigations.',
      recommendedMode: 'investigation',
      focusComponents: ['ResolutionPanel', 'RootCausePanel', 'GatewayPerformanceCard'],
    },
    {
      id: 'generate_report',
      order: 5,
      title: 'Generate a report',
      description: 'Compile incident findings and export a post-mortem summary.',
      recommendedMode: 'reporting',
      focusComponents: ['ReportPreview', 'FailureAnalyticsChart'],
    },
  ],
  regional_comparison: [
    {
      id: 'slice_regions',
      order: 0,
      title: 'Select regional comparison scope',
      description: 'Configure region and timeframe filters for side-by-side revenue benchmarking.',
      recommendedMode: 'comparison',
      focusComponents: ['FilterPanel', 'RegionalSalesChart'],
    },
    {
      id: 'benchmark_revenue',
      order: 1,
      title: 'Benchmark regional revenue & trends',
      description: 'Compare North America, Europe, APAC, and LATAM growth trajectories.',
      recommendedMode: 'comparison',
      focusComponents: ['RegionalSalesChart', 'RevenueTrendChart', 'RevenueOverviewCard'],
    },
    {
      id: 'compare_gateways',
      order: 2,
      title: 'Cross-check gateway performance',
      description: 'Verify whether regional conversion gaps correlate with local gateway latency.',
      recommendedMode: 'comparison',
      focusComponents: ['GatewayPerformanceCard', 'TransactionTable'],
    },
    {
      id: 'export_comparison',
      order: 3,
      title: 'Export comparison brief',
      description: 'Generate a structured regional comparison report.',
      recommendedMode: 'reporting',
      focusComponents: ['ReportPreview', 'RegionalSalesChart'],
    },
  ],
  churn_analysis: [
    {
      id: 'identify_inactive',
      order: 0,
      title: 'Identify 30+ day inactive customers',
      description: 'Filter customer directory to accounts with no purchases in the last 30 days.',
      recommendedMode: 'comparison',
      focusComponents: ['CustomerInsightsCard', 'CustomerList', 'FilterPanel'],
    },
    {
      id: 'segment_regions',
      order: 1,
      title: 'Segment at-risk accounts by region',
      description: 'Review regional concentration and lifetime spend exposure.',
      recommendedMode: 'comparison',
      focusComponents: ['RegionalSalesChart', 'CustomerList'],
    },
    {
      id: 'prepare_retention_report',
      order: 2,
      title: 'Prepare retention summary',
      description: 'Export inactive account roster for customer success outreach.',
      recommendedMode: 'reporting',
      focusComponents: ['ReportPreview', 'CustomerList'],
    },
  ],
  gateway_audit: [
    {
      id: 'rank_gateways',
      order: 0,
      title: 'Benchmark gateway reliability',
      description: 'Compare success rates, failure volume, and p50 latency across all 5 gateways.',
      recommendedMode: 'monitoring',
      focusComponents: ['GatewayPerformanceCard', 'FailedTransactionsCard'],
    },
    {
      id: 'diagnose_weakest',
      order: 1,
      title: 'Diagnose least reliable gateway',
      description: 'Inspect decline codes and latency spikes on the lowest-performing provider.',
      recommendedMode: 'investigation',
      focusComponents: ['RootCausePanel', 'FailureAnalyticsChart', 'TransactionTable'],
    },
    {
      id: 'plan_failover',
      order: 2,
      title: 'Review failover recommendations',
      description: 'Prepare traffic reallocation steps to healthier payment processors.',
      recommendedMode: 'investigation',
      focusComponents: ['ResolutionPanel', 'GatewayPerformanceCard'],
    },
  ],
  revenue_reporting: [
    {
      id: 'verify_kpis',
      order: 0,
      title: 'Verify monthly revenue KPIs',
      description: 'Confirm gross volume, net settled revenue, and active customer totals.',
      recommendedMode: 'reporting',
      focusComponents: ['RevenueOverviewCard', 'RevenueTrendChart'],
    },
    {
      id: 'validate_regions',
      order: 1,
      title: 'Validate regional breakdown',
      description: 'Cross-check regional attribution and payment conversion performance.',
      recommendedMode: 'reporting',
      focusComponents: ['RegionalSalesChart', 'TransactionTable'],
    },
    {
      id: 'export_executive_pack',
      order: 2,
      title: 'Export executive report',
      description: 'Download CSV or JSON summary for finance and leadership review.',
      recommendedMode: 'reporting',
      focusComponents: ['ReportPreview'],
    },
  ],
  realtime_monitoring: [
    {
      id: 'detect_anomalies',
      order: 0,
      title: 'Monitor failure rate spikes',
      description: 'Track live failed payment alerts and gateway health telemetry.',
      recommendedMode: 'monitoring',
      focusComponents: ['FailedTransactionsCard', 'GatewayPerformanceCard', 'ActivityTimeline'],
    },
    {
      id: 'triage_stream',
      order: 1,
      title: 'Triage affected transactions',
      description: 'Filter live ledger to inspect elevated declines and timeout patterns.',
      recommendedMode: 'monitoring',
      focusComponents: ['FailureAnalyticsChart', 'TransactionTable', 'FilterPanel'],
    },
    {
      id: 'apply_mitigation',
      order: 2,
      title: 'Review operational mitigation',
      description: 'Inspect recommended circuit-breaker and failover actions.',
      recommendedMode: 'investigation',
      focusComponents: ['ResolutionPanel', 'RootCausePanel'],
    },
  ],
};

export function buildStagesForType(workflowType: WorkflowType): WorkflowStage[] {
  const template = WORKFLOW_TEMPLATES[workflowType] || WORKFLOW_TEMPLATES.payment_investigation;
  return template.map((stage, idx) => ({
    ...stage,
    status: idx === 0 ? 'current' : 'pending',
  }));
}

export async function createWorkflowForUser(params: {
  userId: string;
  intent: string;
  detectedObjective: string;
  workflowType: WorkflowType;
}): Promise<IWorkflow> {
  // Pause previous active workflows for cleaner workspace focus
  await Workflow.updateMany(
    { userId: params.userId, status: 'active' },
    { $set: { status: 'paused' } }
  );

  const stages = buildStagesForType(params.workflowType);
  const workflow = await Workflow.create({
    userId: params.userId,
    intent: params.intent,
    detectedObjective: params.detectedObjective,
    workflowType: params.workflowType,
    currentStage: 0,
    stages,
    status: 'active',
  });

  return workflow;
}

export async function transitionWorkflowStage(params: {
  workflowId: string;
  userId: string;
  stageIndex: number;
  explicitStatus?: WorkflowStageStatus;
  notes?: string;
}): Promise<IWorkflow> {
  const workflow = await Workflow.findOne({ _id: params.workflowId, userId: params.userId });
  if (!workflow) {
    throw new AppError('Workflow not found', 404);
  }

  if (params.stageIndex < 0 || params.stageIndex >= workflow.stages.length) {
    throw new AppError('Invalid workflow stage index', 400);
  }

  workflow.stages = workflow.stages.map((stage, idx) => {
    if (params.explicitStatus === 'blocked' && idx === params.stageIndex) {
      return { ...stage, status: 'blocked', notes: params.notes ?? stage.notes };
    }
    if (idx < params.stageIndex) {
      return { ...stage, status: stage.status === 'blocked' ? 'blocked' : 'completed' };
    }
    if (idx === params.stageIndex) {
      return {
        ...stage,
        status: params.explicitStatus ?? 'current',
        notes: params.notes ?? stage.notes,
      };
    }
    return {
      ...stage,
      status: stage.status === 'completed' ? 'completed' : 'pending',
    };
  });

  workflow.currentStage = params.stageIndex;

  const allDone = workflow.stages.every((s) => s.status === 'completed');
  workflow.status = allDone ? 'completed' : 'active';

  await workflow.save();
  return workflow;
}
