import React from 'react';
import { z } from 'zod';
import {
  RevenueOverviewCard,
  FailedTransactionsCard,
  CustomerInsightsCard,
} from '../widgets/KpiWidgets';
import {
  FailureAnalyticsChart,
  RevenueTrendChart,
  RegionalSalesChart,
  ConversionFunnel,
} from '../widgets/ChartWidgets';
import {
  FilterPanel,
  TransactionTable,
  CustomerList,
} from '../widgets/TableAndControlWidgets';
import {
  GatewayPerformanceCard,
  RootCausePanel,
  ResolutionPanel,
  ReportPreview,
  ActivityTimeline,
  WorkflowProgress,
} from '../widgets/DiagnosticsAndWorkflowWidgets';

export const ALLOWED_FRONTEND_COMPONENTS = [
  'RevenueOverviewCard',
  'FailedTransactionsCard',
  'TransactionTable',
  'FailureAnalyticsChart',
  'RevenueTrendChart',
  'CustomerList',
  'CustomerInsightsCard',
  'GatewayPerformanceCard',
  'RegionalSalesChart',
  'ConversionFunnel',
  'FilterPanel',
  'RootCausePanel',
  'ResolutionPanel',
  'ReportPreview',
  'ActivityTimeline',
  'WorkflowProgress',
] as const;

export type SafeComponentName = (typeof ALLOWED_FRONTEND_COMPONENTS)[number];

const SafePropsSchema = z
  .object({
    title: z.string().max(100).optional(),
    subtitle: z.string().max(200).optional(),
    timeframe: z.enum(['today', '7d', '30d', '90d', 'month']).optional(),
    compact: z.boolean().optional(),
    highlight: z.boolean().optional(),
    statusFilter: z.enum(['all', 'succeeded', 'pending', 'failed']).optional(),
    gatewayFilter: z.string().max(40).optional(),
    regionFilter: z.string().max(40).optional(),
    pageSize: z.number().int().min(5).max(50).optional(),
    showFailureReason: z.boolean().optional(),
    chartMode: z.enum(['reasons', 'status_split', 'both']).optional(),
    topN: z.number().int().min(3).max(10).optional(),
    granularity: z.enum(['daily', 'weekly', 'monthly']).optional(),
    comparePrevious: z.boolean().optional(),
    inactiveDays: z.number().int().min(0).max(365).optional(),
    churnRiskFilter: z.enum(['all', 'low', 'medium', 'high']).optional(),
    limit: z.number().int().min(5).max(50).optional(),
    sortBy: z.enum(['reliability', 'volume', 'latency']).optional(),
    highlightUnhealthy: z.boolean().optional(),
    metric: z.enum(['revenue', 'volume', 'failureRate']).optional(),
    showTable: z.boolean().optional(),
    reportType: z.enum(['monthly_revenue', 'incident_summary', 'gateway_audit', 'executive']).optional(),
    includeCharts: z.boolean().optional(),
    showGateway: z.boolean().optional(),
    showRegion: z.boolean().optional(),
    showStatus: z.boolean().optional(),
    showDateRange: z.boolean().optional(),
  })
  .strip();

export interface RegistryEntry {
  label: string;
  render: (props: Record<string, unknown>) => React.ReactNode;
}

export const SAFE_COMPONENT_REGISTRY: Record<SafeComponentName, RegistryEntry> = {
  RevenueOverviewCard: {
    label: 'Revenue Overview',
    render: (p) => <RevenueOverviewCard title={p.title as string} compact={Boolean(p.compact)} />,
  },
  FailedTransactionsCard: {
    label: 'Failed Transactions Alert',
    render: (p) => <FailedTransactionsCard title={p.title as string} compact={Boolean(p.compact)} />,
  },
  CustomerInsightsCard: {
    label: 'Customer Retention Health',
    render: (p) => <CustomerInsightsCard title={p.title as string} compact={Boolean(p.compact)} />,
  },
  FilterPanel: {
    label: 'Live Data Filters',
    render: (p) => (
      <FilterPanel
        showGateway={p.showGateway !== false}
        showRegion={p.showRegion !== false}
        showStatus={p.showStatus !== false}
        showDateRange={p.showDateRange !== false}
      />
    ),
  },
  WorkflowProgress: {
    label: 'Adaptive Workflow Progress',
    render: () => <WorkflowProgress />,
  },
  FailureAnalyticsChart: {
    label: 'Failure Distribution Analytics',
    render: (p) => (
      <FailureAnalyticsChart
        chartMode={(p.chartMode as 'reasons' | 'status_split' | 'both') || 'reasons'}
        topN={(p.topN as number) || 6}
      />
    ),
  },
  RevenueTrendChart: {
    label: 'Revenue Trend',
    render: () => <RevenueTrendChart />,
  },
  RegionalSalesChart: {
    label: 'Regional Revenue Comparison',
    render: (p) => <RegionalSalesChart showTable={p.showTable !== false} />,
  },
  GatewayPerformanceCard: {
    label: 'Gateway Reliability Matrix',
    render: (p) => <GatewayPerformanceCard highlightUnhealthy={Boolean(p.highlightUnhealthy)} />,
  },
  ConversionFunnel: {
    label: 'Checkout Conversion Funnel',
    render: () => <ConversionFunnel />,
  },
  TransactionTable: {
    label: 'Transactions Ledger',
    render: (p) => (
      <TransactionTable
        statusFilter={p.statusFilter as 'all' | 'succeeded' | 'pending' | 'failed' | undefined}
        pageSize={(p.pageSize as number) || 8}
        showFailureReason={p.showFailureReason !== false}
      />
    ),
  },
  CustomerList: {
    label: 'Customer Directory',
    render: (p) => (
      <CustomerList
        inactiveDays={(p.inactiveDays as number) || 0}
        limit={(p.limit as number) || 20}
      />
    ),
  },
  RootCausePanel: {
    label: 'Root Cause Diagnostics',
    render: () => <RootCausePanel />,
  },
  ResolutionPanel: {
    label: 'Recommended Resolutions',
    render: () => <ResolutionPanel />,
  },
  ReportPreview: {
    label: 'Executive Report Builder',
    render: () => <ReportPreview />,
  },
  ActivityTimeline: {
    label: 'Operational Activity Timeline',
    render: () => <ActivityTimeline />,
  },
};

export function resolveSafeComponent(
  componentName: string,
  rawProps: Record<string, unknown>
): { valid: true; entry: RegistryEntry; props: Record<string, unknown> } | { valid: false } {
  if (!(ALLOWED_FRONTEND_COMPONENTS as readonly string[]).includes(componentName)) {
    return { valid: false };
  }
  const parsed = SafePropsSchema.safeParse(rawProps ?? {});
  const safeProps = parsed.success ? parsed.data : {};
  return {
    valid: true,
    entry: SAFE_COMPONENT_REGISTRY[componentName as SafeComponentName],
    props: safeProps,
  };
}
