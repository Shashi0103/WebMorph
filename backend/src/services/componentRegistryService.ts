import { z } from 'zod';
import type { LayoutComponentConfig } from '../models/SavedLayout.js';

export const ALLOWED_COMPONENTS = [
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

export type AllowedComponentName = (typeof ALLOWED_COMPONENTS)[number];

const BasePropsSchema = z
  .object({
    title: z.string().max(100).optional(),
    subtitle: z.string().max(200).optional(),
    timeframe: z.enum(['today', '7d', '30d', '90d', 'month']).optional(),
    compact: z.boolean().optional(),
    highlight: z.boolean().optional(),
  })
  .strict();

const TransactionTablePropsSchema = BasePropsSchema.extend({
  statusFilter: z.enum(['all', 'succeeded', 'pending', 'failed']).optional(),
  gatewayFilter: z.string().max(40).optional(),
  regionFilter: z.string().max(40).optional(),
  pageSize: z.number().int().min(5).max(50).optional(),
  showFailureReason: z.boolean().optional(),
}).strict();

const FailureChartPropsSchema = BasePropsSchema.extend({
  chartMode: z.enum(['reasons', 'status_split', 'both']).optional(),
  topN: z.number().int().min(3).max(10).optional(),
}).strict();

const RevenueChartPropsSchema = BasePropsSchema.extend({
  granularity: z.enum(['daily', 'weekly', 'monthly']).optional(),
  comparePrevious: z.boolean().optional(),
}).strict();

const CustomerListPropsSchema = BasePropsSchema.extend({
  inactiveDays: z.number().int().min(0).max(365).optional(),
  churnRiskFilter: z.enum(['all', 'low', 'medium', 'high']).optional(),
  regionFilter: z.string().max(40).optional(),
  limit: z.number().int().min(5).max(50).optional(),
}).strict();

const GatewayPropsSchema = BasePropsSchema.extend({
  sortBy: z.enum(['reliability', 'volume', 'latency']).optional(),
  highlightUnhealthy: z.boolean().optional(),
}).strict();

const RegionalPropsSchema = BasePropsSchema.extend({
  metric: z.enum(['revenue', 'volume', 'failureRate']).optional(),
  showTable: z.boolean().optional(),
}).strict();

const ReportPropsSchema = BasePropsSchema.extend({
  reportType: z.enum(['monthly_revenue', 'incident_summary', 'gateway_audit', 'executive']).optional(),
  includeCharts: z.boolean().optional(),
}).strict();

const FilterPropsSchema = BasePropsSchema.extend({
  showGateway: z.boolean().optional(),
  showRegion: z.boolean().optional(),
  showStatus: z.boolean().optional(),
  showDateRange: z.boolean().optional(),
}).strict();

export interface ComponentDefinition {
  name: AllowedComponentName;
  label: string;
  category: 'kpi' | 'chart' | 'table' | 'analysis' | 'workflow' | 'controls';
  description: string;
  defaultColSpan: number;
  minColSpan: number;
  maxColSpan: number;
  propsSchema: z.ZodObject<z.ZodRawShape>;
}

export const COMPONENT_REGISTRY: Record<AllowedComponentName, ComponentDefinition> = {
  RevenueOverviewCard: {
    name: 'RevenueOverviewCard',
    label: 'Revenue Overview',
    category: 'kpi',
    description: 'Displays gross volume, net revenue, average order value, and period delta.',
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    propsSchema: BasePropsSchema,
  },
  FailedTransactionsCard: {
    name: 'FailedTransactionsCard',
    label: 'Failed Transactions Alert',
    category: 'kpi',
    description: 'Highlights failed payment count, failure rate, revenue at risk, and top decline reason.',
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    propsSchema: BasePropsSchema,
  },
  CustomerInsightsCard: {
    name: 'CustomerInsightsCard',
    label: 'Customer Health & Retention',
    category: 'kpi',
    description: 'Active customers, 30-day inactive cohort, and high-churn-risk accounts.',
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    propsSchema: BasePropsSchema,
  },
  FilterPanel: {
    name: 'FilterPanel',
    label: 'Live Data Filters',
    category: 'controls',
    description: 'Interactive search, status, gateway, region, and timeframe filter controls.',
    defaultColSpan: 12,
    minColSpan: 6,
    maxColSpan: 12,
    propsSchema: FilterPropsSchema,
  },
  WorkflowProgress: {
    name: 'WorkflowProgress',
    label: 'Adaptive Workflow Progress',
    category: 'workflow',
    description: 'Interactive stage tracker for guided multi-step operational workflows.',
    defaultColSpan: 12,
    minColSpan: 6,
    maxColSpan: 12,
    propsSchema: BasePropsSchema,
  },
  FailureAnalyticsChart: {
    name: 'FailureAnalyticsChart',
    label: 'Failure Distribution Analytics',
    category: 'chart',
    description: 'Recharts visualization of top failure reasons and succeeded vs failed split.',
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    propsSchema: FailureChartPropsSchema,
  },
  RevenueTrendChart: {
    name: 'RevenueTrendChart',
    label: 'Revenue & Volume Trend',
    category: 'chart',
    description: 'Time-series revenue and transaction trend chart.',
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    propsSchema: RevenueChartPropsSchema,
  },
  RegionalSalesChart: {
    name: 'RegionalSalesChart',
    label: 'Regional Revenue Comparison',
    category: 'chart',
    description: 'Side-by-side comparison of revenue, order volume, and failure rates across regions.',
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    propsSchema: RegionalPropsSchema,
  },
  GatewayPerformanceCard: {
    name: 'GatewayPerformanceCard',
    label: 'Gateway Reliability Matrix',
    category: 'analysis',
    description: 'Compares Stripe, Adyen, Braintree, PayPal, and Checkout.com success rates and latency.',
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    propsSchema: GatewayPropsSchema,
  },
  ConversionFunnel: {
    name: 'ConversionFunnel',
    label: 'Checkout Conversion Funnel',
    category: 'chart',
    description: 'Conversion steps from payment initiation through gateway authorization and settlement.',
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    propsSchema: BasePropsSchema,
  },
  TransactionTable: {
    name: 'TransactionTable',
    label: 'Transactions Ledger',
    category: 'table',
    description: 'Searchable, paginated ledger of simulated transactions with detail drawer.',
    defaultColSpan: 12,
    minColSpan: 6,
    maxColSpan: 12,
    propsSchema: TransactionTablePropsSchema,
  },
  CustomerList: {
    name: 'CustomerList',
    label: 'Customer Directory & Retention',
    category: 'table',
    description: 'Customer accounts filterable by region, inactivity window, and churn risk.',
    defaultColSpan: 12,
    minColSpan: 6,
    maxColSpan: 12,
    propsSchema: CustomerListPropsSchema,
  },
  RootCausePanel: {
    name: 'RootCausePanel',
    label: 'Root Cause Diagnostics',
    category: 'analysis',
    description: 'Correlates failed transactions across gateways, failure codes, and regions.',
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    propsSchema: BasePropsSchema,
  },
  ResolutionPanel: {
    name: 'ResolutionPanel',
    label: 'Recommended Resolutions',
    category: 'analysis',
    description: 'Actionable mitigation steps for payment failures and gateway degradation.',
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    propsSchema: BasePropsSchema,
  },
  ReportPreview: {
    name: 'ReportPreview',
    label: 'Executive Report Builder',
    category: 'analysis',
    description: 'Formatted report summary with downloadable JSON/CSV export controls.',
    defaultColSpan: 12,
    minColSpan: 6,
    maxColSpan: 12,
    propsSchema: ReportPropsSchema,
  },
  ActivityTimeline: {
    name: 'ActivityTimeline',
    label: 'Operational Activity Timeline',
    category: 'analysis',
    description: 'Chronological stream of payment incidents, gateway alerts, and workspace adaptations.',
    defaultColSpan: 6,
    minColSpan: 4,
    maxColSpan: 12,
    propsSchema: BasePropsSchema,
  },
};

export function isAllowedComponent(name: string): name is AllowedComponentName {
  return (ALLOWED_COMPONENTS as readonly string[]).includes(name);
}

const RawComponentConfigSchema = z.object({
  id: z.string().min(1).max(80).optional(),
  component: z.string().min(1),
  order: z.number().int().min(0).max(100).optional(),
  priority: z.enum(['critical', 'high', 'medium', 'low']).optional().default('medium'),
  visible: z.boolean().optional().default(true),
  colSpan: z.number().int().optional(),
  rowSpan: z.number().int().min(1).max(4).optional().default(1),
  pinned: z.boolean().optional().default(false),
  size: z.enum(['compact', 'standard', 'expanded']).optional().default('standard'),
  props: z.record(z.unknown()).optional().default({}),
  reason: z.string().max(300).optional(),
});

export interface ValidationResult {
  validComponents: LayoutComponentConfig[];
  rejectedComponents: Array<{ component: string; reason: string }>;
}

/**
 * Validates raw AI-generated or client-submitted layout components against the
 * predefined safe component registry. Unknown components and invalid props are
 * safely rejected or sanitized — never executed.
 */
export function validateAndSanitizeComponents(rawComponents: unknown[]): ValidationResult {
  const validComponents: LayoutComponentConfig[] = [];
  const rejectedComponents: Array<{ component: string; reason: string }> = [];
  const seenIds = new Set<string>();

  rawComponents.forEach((rawItem, idx) => {
    const parsedBase = RawComponentConfigSchema.safeParse(rawItem);
    if (!parsedBase.success) {
      rejectedComponents.push({
        component: String((rawItem as Record<string, unknown>)?.component ?? `index:${idx}`),
        reason: 'Malformed component configuration structure',
      });
      return;
    }

    const item = parsedBase.data;
    if (!isAllowedComponent(item.component)) {
      rejectedComponents.push({
        component: item.component,
        reason: `Component "${item.component}" is not in the MorphUI safe registry`,
      });
      return;
    }

    const def = COMPONENT_REGISTRY[item.component];
    // Validate props safely: strip unrecognized keys if any, or reject invalid types
    const rawProps = item.props ?? {};
    const propsCheck = def.propsSchema.safeParse(rawProps);

    let sanitizedProps: Record<string, unknown> = {};
    if (propsCheck.success) {
      sanitizedProps = propsCheck.data;
    } else {
      // Strip unknown/invalid properties while keeping valid known properties
      const stripped: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(rawProps)) {
        const single = def.propsSchema.safeParse({ [k]: v });
        if (single.success) {
          Object.assign(stripped, single.data);
        }
      }
      sanitizedProps = stripped;
    }

    const baseId = item.id || item.component;
    const uniqueId = seenIds.has(baseId) ? `${baseId}_${idx}` : baseId;
    seenIds.add(uniqueId);

    const colSpan = Math.min(
      def.maxColSpan,
      Math.max(def.minColSpan, item.colSpan ?? def.defaultColSpan)
    );

    validComponents.push({
      id: uniqueId,
      component: item.component,
      order: item.order ?? idx,
      priority: item.priority,
      visible: item.visible,
      colSpan,
      rowSpan: item.rowSpan,
      pinned: item.pinned,
      size: item.size,
      props: sanitizedProps,
      reason: item.reason,
    });
  });

  // Normalize sequential ordering
  validComponents.sort((a, b) => a.order - b.order);
  validComponents.forEach((c, i) => {
    c.order = i;
  });

  return { validComponents, rejectedComponents };
}

export function getRegistryMetadata() {
  return Object.values(COMPONENT_REGISTRY).map((def) => ({
    name: def.name,
    label: def.label,
    category: def.category,
    description: def.description,
    defaultColSpan: def.defaultColSpan,
    minColSpan: def.minColSpan,
    maxColSpan: def.maxColSpan,
  }));
}
