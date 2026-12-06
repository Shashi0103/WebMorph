import type { AdaptiveMode } from '../models/User.js';
import type { LayoutComponentConfig } from '../models/SavedLayout.js';
import type { DetectedIntent } from './intentService.js';
import {
  ALLOWED_COMPONENTS,
  COMPONENT_REGISTRY,
  isAllowedComponent,
  validateAndSanitizeComponents,
} from './componentRegistryService.js';

export interface PlannedLayout {
  mode: AdaptiveMode;
  components: LayoutComponentConfig[];
  deprioritizedComponents: string[];
  rejectedComponents: Array<{ component: string; reason: string }>;
  navigationFocus: string;
}

function buildModeTemplate(mode: AdaptiveMode, intent?: DetectedIntent): Array<Partial<LayoutComponentConfig> & { component: string }> {
  const timeframe = (intent?.entities?.timeframe as 'today' | '7d' | '30d' | '90d' | 'month' | undefined) || '30d';
  const validTimeframe = ['today', '7d', '30d', '90d', 'month'].includes(timeframe)
    ? (timeframe as 'today' | '7d' | '30d' | '90d' | 'month')
    : '30d';
  const gatewayFilter = intent?.entities?.gateways?.[0];
  const regionFilter = intent?.entities?.regions?.[0];

  // Special adaptation for customer inactivity / churn inside comparison mode
  if (intent?.workflowType === 'churn_analysis') {
    const inactiveDays = intent.entities.inactiveDays ?? 30;
    return [
      {
        id: 'WorkflowProgress',
        component: 'WorkflowProgress',
        order: 0,
        priority: 'high',
        visible: true,
        colSpan: 12,
        props: { title: 'Customer Retention Workflow' },
        reason: 'Tracks multi-stage inactive customer outreach and cohort analysis',
      },
      {
        id: 'CustomerInsightsCard',
        component: 'CustomerInsightsCard',
        order: 1,
        priority: 'critical',
        visible: true,
        colSpan: 6,
        props: { timeframe: '90d', highlight: true },
        reason: `Surfaces ${inactiveDays}-day inactive customer count and high churn risk accounts`,
      },
      {
        id: 'RevenueOverviewCard',
        component: 'RevenueOverviewCard',
        order: 2,
        priority: 'medium',
        visible: true,
        colSpan: 6,
        props: { timeframe: '90d', compact: true },
        reason: 'Provides revenue context for at-risk customer LTV',
      },
      {
        id: 'FilterPanel',
        component: 'FilterPanel',
        order: 3,
        priority: 'high',
        visible: true,
        colSpan: 12,
        props: { showRegion: true, showGateway: false, showStatus: false, showDateRange: true },
        reason: 'Enables filtering inactive accounts by region and tier',
      },
      {
        id: 'CustomerList',
        component: 'CustomerList',
        order: 4,
        priority: 'critical',
        visible: true,
        colSpan: 12,
        props: {
          title: `Customers Inactive ${inactiveDays}+ Days`,
          inactiveDays,
          churnRiskFilter: 'all',
          regionFilter,
          limit: 20,
        },
        reason: `Primary operational directory filtered to accounts without purchases in ${inactiveDays}+ days`,
      },
      {
        id: 'RegionalSalesChart',
        component: 'RegionalSalesChart',
        order: 5,
        priority: 'medium',
        visible: true,
        colSpan: 12,
        props: { metric: 'revenue', showTable: true },
        reason: 'Highlights regional concentration of retained vs at-risk revenue',
      },
    ];
  }

  switch (mode) {
    case 'investigation':
      return [
        {
          id: 'WorkflowProgress',
          component: 'WorkflowProgress',
          order: 0,
          priority: 'high',
          visible: true,
          colSpan: 12,
          props: { title: 'Payment Failure Investigation' },
          reason: 'Guides step-by-step triage from failed transactions to resolution',
        },
        {
          id: 'FailedTransactionsCard',
          component: 'FailedTransactionsCard',
          order: 1,
          priority: 'critical',
          visible: true,
          colSpan: 4,
          props: { timeframe: validTimeframe === '30d' ? 'today' : validTimeframe, highlight: true },
          reason: 'Prioritizes immediate failed transaction volume and revenue at risk',
        },
        {
          id: 'GatewayPerformanceCard',
          component: 'GatewayPerformanceCard',
          order: 2,
          priority: 'critical',
          visible: true,
          colSpan: 8,
          props: { sortBy: 'reliability', highlightUnhealthy: true },
          reason: 'Isolates degraded payment gateways contributing to failures',
        },
        {
          id: 'FailureAnalyticsChart',
          component: 'FailureAnalyticsChart',
          order: 3,
          priority: 'critical',
          visible: true,
          colSpan: 6,
          props: { chartMode: 'reasons', topN: intent?.entities?.topN ?? 3, timeframe: validTimeframe },
          reason: 'Ranks the top failure reasons driving declined payments',
        },
        {
          id: 'RootCausePanel',
          component: 'RootCausePanel',
          order: 4,
          priority: 'high',
          visible: true,
          colSpan: 6,
          props: { timeframe: validTimeframe, highlight: true },
          reason: 'Correlates gateway timeouts, regions, and decline codes',
        },
        {
          id: 'FilterPanel',
          component: 'FilterPanel',
          order: 5,
          priority: 'high',
          visible: true,
          colSpan: 12,
          props: { showGateway: true, showRegion: true, showStatus: true, showDateRange: true },
          reason: 'Allows isolating specific gateways, regions, and failed statuses',
        },
        {
          id: 'TransactionTable',
          component: 'TransactionTable',
          order: 6,
          priority: 'high',
          visible: true,
          colSpan: 8,
          props: {
            title: 'Failed & Impacted Transactions',
            statusFilter: 'failed',
            gatewayFilter,
            regionFilter,
            pageSize: 10,
            showFailureReason: true,
          },
          reason: 'Exposes individual failed transactions and failure reasons for inspection',
        },
        {
          id: 'ResolutionPanel',
          component: 'ResolutionPanel',
          order: 7,
          priority: 'high',
          visible: true,
          colSpan: 4,
          props: { highlight: true },
          reason: 'Provides concrete mitigation and routing failover actions',
        },
        {
          id: 'RevenueOverviewCard',
          component: 'RevenueOverviewCard',
          order: 8,
          priority: 'low',
          visible: true,
          colSpan: 6,
          props: { timeframe: validTimeframe, compact: true },
          reason: 'Demoted to secondary reference during active failure triage',
        },
        {
          id: 'CustomerInsightsCard',
          component: 'CustomerInsightsCard',
          order: 9,
          priority: 'low',
          visible: true,
          colSpan: 6,
          props: { timeframe: validTimeframe, compact: true },
          reason: 'Secondary impact context for affected customer accounts',
        },
      ];

    case 'comparison':
      return [
        {
          id: 'FilterPanel',
          component: 'FilterPanel',
          order: 0,
          priority: 'critical',
          visible: true,
          colSpan: 12,
          props: { showGateway: true, showRegion: true, showStatus: true, showDateRange: true },
          reason: 'Primary comparison controls for slicing regions, gateways, and dates',
        },
        {
          id: 'RegionalSalesChart',
          component: 'RegionalSalesChart',
          order: 1,
          priority: 'critical',
          visible: true,
          colSpan: 6,
          props: { metric: 'revenue', showTable: true, timeframe: validTimeframe },
          reason: 'Side-by-side comparison of regional revenue, volume, and failure rates',
        },
        {
          id: 'RevenueTrendChart',
          component: 'RevenueTrendChart',
          order: 2,
          priority: 'high',
          visible: true,
          colSpan: 6,
          props: { granularity: 'daily', comparePrevious: true, timeframe: validTimeframe },
          reason: 'Compares revenue trajectory across the selected comparison window',
        },
        {
          id: 'GatewayPerformanceCard',
          component: 'GatewayPerformanceCard',
          order: 3,
          priority: 'high',
          visible: true,
          colSpan: 6,
          props: { sortBy: 'volume', highlightUnhealthy: true },
          reason: 'Benchmarks gateway approval rates and latency side by side',
        },
        {
          id: 'RevenueOverviewCard',
          component: 'RevenueOverviewCard',
          order: 4,
          priority: 'medium',
          visible: true,
          colSpan: 6,
          props: { timeframe: validTimeframe },
          reason: 'Aggregated financial benchmark alongside regional breakdowns',
        },
        {
          id: 'TransactionTable',
          component: 'TransactionTable',
          order: 5,
          priority: 'medium',
          visible: true,
          colSpan: 12,
          props: {
            title: 'Regional Transaction Breakdown',
            statusFilter: 'all',
            regionFilter,
            gatewayFilter,
            pageSize: 8,
          },
          reason: 'Detailed ledger filtered to match regional comparison criteria',
        },
      ];

    case 'monitoring':
      return [
        {
          id: 'FailedTransactionsCard',
          component: 'FailedTransactionsCard',
          order: 0,
          priority: 'critical',
          visible: true,
          colSpan: 4,
          props: { timeframe: 'today', highlight: true },
          reason: 'Real-time alert metric for active payment failure rate',
        },
        {
          id: 'GatewayPerformanceCard',
          component: 'GatewayPerformanceCard',
          order: 1,
          priority: 'critical',
          visible: true,
          colSpan: 8,
          props: { sortBy: 'reliability', highlightUnhealthy: true },
          reason: 'Highlights least reliable gateway and live authorization latency',
        },
        {
          id: 'FailureAnalyticsChart',
          component: 'FailureAnalyticsChart',
          order: 2,
          priority: 'high',
          visible: true,
          colSpan: 6,
          props: { chartMode: 'status_split', timeframe: validTimeframe },
          reason: 'Tracks succeeded vs failed transaction waves over time',
        },
        {
          id: 'ActivityTimeline',
          component: 'ActivityTimeline',
          order: 3,
          priority: 'high',
          visible: true,
          colSpan: 6,
          props: { highlight: true },
          reason: 'Live stream of gateway alerts, anomalies, and system events',
        },
        {
          id: 'RevenueTrendChart',
          component: 'RevenueTrendChart',
          order: 4,
          priority: 'medium',
          visible: true,
          colSpan: 6,
          props: { granularity: 'daily' },
          reason: 'Monitors payment throughput stability alongside error rates',
        },
        {
          id: 'FilterPanel',
          component: 'FilterPanel',
          order: 5,
          priority: 'medium',
          visible: true,
          colSpan: 6,
          props: { showGateway: true, showRegion: true, showStatus: true, showDateRange: false },
          reason: 'Quick filtering for live operational triage',
        },
        {
          id: 'TransactionTable',
          component: 'TransactionTable',
          order: 6,
          priority: 'medium',
          visible: true,
          colSpan: 12,
          props: {
            title: 'Live Transaction Stream',
            statusFilter: intent?.entities?.statuses?.[0] === 'failed' ? 'failed' : 'all',
            gatewayFilter,
            pageSize: 8,
            showFailureReason: true,
          },
          reason: 'Inspects recent transactions exhibiting elevated failure rates',
        },
      ];

    case 'reporting':
      return [
        {
          id: 'RevenueOverviewCard',
          component: 'RevenueOverviewCard',
          order: 0,
          priority: 'critical',
          visible: true,
          colSpan: 4,
          props: { timeframe: 'month', highlight: true },
          reason: 'Core monthly revenue KPIs for executive reporting',
        },
        {
          id: 'CustomerInsightsCard',
          component: 'CustomerInsightsCard',
          order: 1,
          priority: 'high',
          visible: true,
          colSpan: 4,
          props: { timeframe: 'month' },
          reason: 'Customer retention and active account metrics for monthly review',
        },
        {
          id: 'FailedTransactionsCard',
          component: 'FailedTransactionsCard',
          order: 2,
          priority: 'medium',
          visible: true,
          colSpan: 4,
          props: { timeframe: 'month', compact: true },
          reason: 'Summarizes monthly revenue leakage from payment declines',
        },
        {
          id: 'ReportPreview',
          component: 'ReportPreview',
          order: 3,
          priority: 'critical',
          visible: true,
          colSpan: 12,
          props: { reportType: 'monthly_revenue', includeCharts: true },
          reason: 'Structured monthly revenue report with CSV/JSON export controls',
        },
        {
          id: 'RevenueTrendChart',
          component: 'RevenueTrendChart',
          order: 4,
          priority: 'high',
          visible: true,
          colSpan: 6,
          props: { granularity: 'daily', comparePrevious: true },
          reason: 'Visualizes monthly revenue performance curve',
        },
        {
          id: 'RegionalSalesChart',
          component: 'RegionalSalesChart',
          order: 5,
          priority: 'high',
          visible: true,
          colSpan: 6,
          props: { metric: 'revenue', showTable: true },
          reason: 'Regional revenue attribution table and chart for the report',
        },
        {
          id: 'TransactionTable',
          component: 'TransactionTable',
          order: 6,
          priority: 'low',
          visible: true,
          colSpan: 12,
          props: { title: 'Audit Appendix: Transactions', pageSize: 8 },
          reason: 'Supporting transaction appendix for financial verification',
        },
      ];

    case 'overview':
    default:
      return [
        {
          id: 'RevenueOverviewCard',
          component: 'RevenueOverviewCard',
          order: 0,
          priority: 'critical',
          visible: true,
          colSpan: 4,
          props: { timeframe: '30d' },
          reason: 'Primary revenue and order volume overview',
        },
        {
          id: 'FailedTransactionsCard',
          component: 'FailedTransactionsCard',
          order: 1,
          priority: 'high',
          visible: true,
          colSpan: 4,
          props: { timeframe: 'today' },
          reason: 'Monitors daily payment failure rate at a glance',
        },
        {
          id: 'CustomerInsightsCard',
          component: 'CustomerInsightsCard',
          order: 2,
          priority: 'high',
          visible: true,
          colSpan: 4,
          props: { timeframe: '30d' },
          reason: 'Tracks customer growth and retention health',
        },
        {
          id: 'FilterPanel',
          component: 'FilterPanel',
          order: 3,
          priority: 'medium',
          visible: true,
          colSpan: 12,
          props: { showGateway: true, showRegion: true, showStatus: true, showDateRange: true },
          reason: 'Global filters synchronized across all overview widgets',
        },
        {
          id: 'RevenueTrendChart',
          component: 'RevenueTrendChart',
          order: 4,
          priority: 'high',
          visible: true,
          colSpan: 6,
          props: { granularity: 'daily' },
          reason: '30-day revenue and payment volume trajectory',
        },
        {
          id: 'ConversionFunnel',
          component: 'ConversionFunnel',
          order: 5,
          priority: 'medium',
          visible: true,
          colSpan: 6,
          props: {},
          reason: 'Payment authorization and settlement conversion funnel',
        },
        {
          id: 'TransactionTable',
          component: 'TransactionTable',
          order: 6,
          priority: 'medium',
          visible: true,
          colSpan: 8,
          props: { statusFilter: 'all', pageSize: 8 },
          reason: 'Recent simulated transactions across all gateways and regions',
        },
        {
          id: 'ActivityTimeline',
          component: 'ActivityTimeline',
          order: 7,
          priority: 'low',
          visible: true,
          colSpan: 4,
          props: {},
          reason: 'Recent payment events and workspace activity',
        },
      ];
  }
}

export function planLayoutForIntent(
  mode: AdaptiveMode,
  intent?: DetectedIntent
): PlannedLayout {
  const rawTemplate = buildModeTemplate(mode, intent);

  // When Gemini AI selects specific components for a custom/hybrid intent,
  // ensure any valid Gemini-requested components are promoted into the layout.
  if (intent?.aiSource === 'gemini' && intent.requiredComponents.length > 0) {
    const existing = new Set(rawTemplate.map((c) => c.component));
    const geminiRank = new Map(intent.requiredComponents.map((name, i) => [name, i]));

    rawTemplate.forEach((item) => {
      const rank = geminiRank.get(item.component);
      if (rank !== undefined) {
        item.priority = rank < 3 ? 'critical' : 'high';
        item.order = rank;
        item.reason = `Prioritized by Gemini AI for "${intent.objective}"`;
      } else if (item.component !== 'WorkflowProgress' && item.component !== 'FilterPanel') {
        item.order = (item.order ?? 10) + 20;
      }
    });

    intent.requiredComponents.forEach((name, idx) => {
      if (!existing.has(name) && isAllowedComponent(name)) {
        const def = COMPONENT_REGISTRY[name];
        rawTemplate.push({
          id: name,
          component: name,
          order: idx,
          priority: idx < 3 ? 'critical' : 'high',
          visible: true,
          colSpan: def.defaultColSpan,
          props: { highlight: idx < 2 },
          reason: `Selected by Gemini AI for "${intent.objective}"`,
        });
      }
    });
  }

  const { validComponents, rejectedComponents } = validateAndSanitizeComponents(rawTemplate);

  const activeSet = new Set(validComponents.filter((c) => c.visible).map((c) => c.component));
  const deprioritizedComponents = ALLOWED_COMPONENTS.filter((c) => !activeSet.has(c));

  const navigationFocus =
    intent?.workflowType === 'churn_analysis'
      ? 'customers'
      : mode === 'investigation' || mode === 'monitoring'
        ? 'transactions'
        : mode === 'comparison'
          ? 'analytics'
          : mode === 'reporting'
            ? 'reports'
            : 'dashboard';

  return {
    mode,
    components: validComponents,
    deprioritizedComponents,
    rejectedComponents,
    navigationFocus,
  };
}
