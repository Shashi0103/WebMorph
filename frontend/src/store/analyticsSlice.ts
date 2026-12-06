import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { apiRequest, buildQueryString } from '../services/api';
import type { CustomerItem, DashboardFilters, TransactionItem } from '../types/morphui';

export interface OverviewData {
  simulated: boolean;
  kpis: {
    grossVolume: number;
    netRevenue: number;
    avgOrderValue: number;
    totalTransactions: number;
    succeededCount: number;
    failedCount: number;
    pendingCount: number;
    failedVolume: number;
    successRate: number;
    failureRate: number;
    totalCustomers: number;
    activeCustomers: number;
    inactive30dCount: number;
    highRiskCount: number;
  };
  conversionFunnel: Array<{ stage: string; count: number; rate: number }>;
}

export interface FailuresData {
  simulated: boolean;
  totalFailed: number;
  totalTransactions: number;
  failureRate: number;
  topReasons: Array<{
    reason: string;
    count: number;
    amount: number;
    percentage: number;
    gateways: string[];
  }>;
  dailySeries: Array<{ date: string; succeeded: number; failed: number; pending: number }>;
  rootCauses: Array<{
    id: string;
    severity: string;
    title: string;
    detail: string;
    impactedAmount: number;
  }>;
  resolutions: Array<{
    id: string;
    priority: string;
    action: string;
    expectedImpact: string;
    status: string;
  }>;
}

export interface RevenueData {
  simulated: boolean;
  dailyRevenue: Array<{ date: string; revenue: number; volume: number; failedRevenue: number }>;
  regionalBreakdown: Array<{
    region: string;
    revenue: number;
    orders: number;
    failed: number;
    totalTx: number;
    avgOrderValue: number;
    failureRate: number;
  }>;
}

export interface GatewayMetric {
  gateway: string;
  totalTransactions: number;
  succeeded: number;
  failed: number;
  pending: number;
  settledVolume: number;
  successRate: number;
  failureRate: number;
  avgLatencyMs: number;
  status: 'healthy' | 'warning' | 'degraded';
}

export interface GatewaysData {
  simulated: boolean;
  gateways: GatewayMetric[];
  leastReliableGateway: GatewayMetric | null;
  mostReliableGateway: GatewayMetric | null;
}

export interface ActivityEvent {
  id: string;
  type: string;
  title: string;
  detail: string;
  timestamp: string;
  severity: string;
}

interface AnalyticsState {
  overview: OverviewData | null;
  transactions: {
    items: TransactionItem[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  } | null;
  failures: FailuresData | null;
  revenue: RevenueData | null;
  gateways: GatewaysData | null;
  customers: CustomerItem[];
  activity: ActivityEvent[];
  loading: boolean;
  error: string | null;
}

const initialState: AnalyticsState = {
  overview: null,
  transactions: null,
  failures: null,
  revenue: null,
  gateways: null,
  customers: [],
  activity: [],
  loading: false,
  error: null,
};

export const fetchAllAnalytics = createAsyncThunk(
  'analytics/fetchAll',
  async (params: { filters: DashboardFilters; page?: number; limit?: number; inactiveDays?: number }) => {
    const qs = buildQueryString({
      search: params.filters.search,
      status: params.filters.status,
      gateway: params.filters.gateway,
      region: params.filters.region,
      timeframe: params.filters.timeframe,
    });
    const txQs = buildQueryString({
      search: params.filters.search,
      status: params.filters.status,
      gateway: params.filters.gateway,
      region: params.filters.region,
      timeframe: params.filters.timeframe,
      page: params.page ?? 1,
      limit: params.limit ?? 12,
    });
    const custQs = buildQueryString({
      region: params.filters.region,
      inactiveDays: params.inactiveDays,
      limit: 50,
    });

    const [overview, transactions, failures, revenue, gateways, customersRes, activityRes] =
      await Promise.all([
        apiRequest<OverviewData>(`/dashboard/overview${qs}`),
        apiRequest<{
          items: TransactionItem[];
          pagination: { page: number; limit: number; total: number; totalPages: number };
        }>(`/transactions${txQs}`),
        apiRequest<FailuresData>(`/analytics/failures${qs}`),
        apiRequest<RevenueData>(`/analytics/revenue${qs}`),
        apiRequest<GatewaysData>(`/analytics/gateways${qs}`),
        apiRequest<{ customers: CustomerItem[] }>(`/analytics/customers${custQs}`),
        apiRequest<{ events: ActivityEvent[] }>('/analytics/activity?limit=12'),
      ]);

    return {
      overview,
      transactions,
      failures,
      revenue,
      gateways,
      customers: customersRes.customers,
      activity: activityRes.events,
    };
  }
);

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllAnalytics.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllAnalytics.fulfilled, (state, action) => {
        state.loading = false;
        state.overview = action.payload.overview;
        state.transactions = action.payload.transactions;
        state.failures = action.payload.failures;
        state.revenue = action.payload.revenue;
        state.gateways = action.payload.gateways;
        state.customers = action.payload.customers;
        state.activity = action.payload.activity;
      })
      .addCase(fetchAllAnalytics.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to load analytics data';
      });
  },
});

export default analyticsSlice.reducer;
