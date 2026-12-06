import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { resolveSafeComponent } from '../components/registry/componentRegistry';
import { DynamicWorkspaceRenderer } from '../components/registry/DynamicWorkspaceRenderer';
import { TransformationBanner } from '../components/workspace/TransformationBanner';
import authReducer from '../store/authSlice';
import workspaceReducer from '../store/workspaceSlice';
import analyticsReducer from '../store/analyticsSlice';

function createTestStore(overrides?: {
  mode?: 'overview' | 'investigation' | 'comparison' | 'monitoring' | 'reporting';
  components?: Array<{
    id: string;
    component: string;
    order: number;
    priority: 'critical' | 'high' | 'medium' | 'low';
    visible: boolean;
    colSpan: number;
    props: Record<string, unknown>;
  }>;
}) {
  return configureStore({
    reducer: {
      auth: authReducer,
      workspace: workspaceReducer,
      analytics: analyticsReducer,
    },
    preloadedState: {
      auth: {
        user: {
          id: 'u1',
          name: 'Maya Lin',
          email: 'analyst@morphui.dev',
          role: 'analyst' as const,
          preferences: {
            theme: 'dark' as const,
            reducedMotion: true,
            highContrast: false,
            largerText: false,
            adaptiveMode: true,
            defaultLayoutMode: 'overview' as const,
            pinnedWidgets: [],
            hiddenWidgets: [],
            widgetOrder: [],
            widgetSizes: {},
          },
        },
        token: 'test-token',
        loading: false,
        initialized: true,
        error: null,
      },
      workspace: {
        mode: overrides?.mode ?? 'investigation',
        adaptiveEnabled: true,
        viewport: 'desktop' as const,
        components: overrides?.components ?? [
          {
            id: 'FailedTransactionsCard',
            component: 'FailedTransactionsCard',
            order: 0,
            priority: 'critical' as const,
            visible: true,
            colSpan: 4,
            props: { timeframe: 'today', highlight: true },
          },
          {
            id: 'UnsafeUnknownWidget',
            component: 'UnsafeUnknownWidget',
            order: 1,
            priority: 'low' as const,
            visible: true,
            colSpan: 4,
            props: {},
          },
          {
            id: 'RevenueOverviewCard',
            component: 'RevenueOverviewCard',
            order: 2,
            priority: 'low' as const,
            visible: true,
            colSpan: 4,
            props: {},
          },
        ],
        navigationFocus: 'transactions',
        explanation: {
          summary:
            'We prioritized Failed Transactions Alert for investigating declined payments.',
          detectedIntent: 'Investigate failed payments',
          selectedMode: overrides?.mode ?? 'investigation',
          selectedComponents: ['FailedTransactionsCard', 'RevenueOverviewCard'],
          deprioritizedComponents: ['ConversionFunnel'],
          prioritizationReasons: [
            { component: 'FailedTransactionsCard', reason: 'Critical failure KPI' },
          ],
          userOverrideApplied: false,
        },
        aiMode: 'deterministic_demo' as const,
        lastPrompt: "Investigate today's failed transactions",
        recentPrompts: [],
        activeWorkflow: null,
        workflows: [],
        savedLayouts: [],
        history: [],
        filters: {
          search: '',
          status: 'all' as const,
          gateway: 'all',
          region: 'all',
          timeframe: '30d' as const,
        },
        selectedTransactionId: null,
        undoStack: [],
        transforming: false,
        error: null,
      },
      analytics: {
        overview: {
          simulated: true,
          kpis: {
            grossVolume: 120000,
            netRevenue: 105000,
            avgOrderValue: 850,
            totalTransactions: 156,
            succeededCount: 130,
            failedCount: 22,
            pendingCount: 4,
            failedVolume: 15000,
            successRate: 83.3,
            failureRate: 14.1,
            totalCustomers: 36,
            activeCustomers: 24,
            inactive30dCount: 12,
            highRiskCount: 6,
          },
          conversionFunnel: [],
        },
        transactions: null,
        failures: {
          simulated: true,
          totalFailed: 22,
          totalTransactions: 156,
          failureRate: 14.1,
          topReasons: [
            { reason: 'Gateway Timeout', count: 9, amount: 7200, percentage: 40.9, gateways: ['Braintree'] },
          ],
          dailySeries: [],
          rootCauses: [],
          resolutions: [],
        },
        revenue: null,
        gateways: null,
        customers: [],
        activity: [],
        loading: false,
        error: null,
      },
    },
  });
}

describe('MorphUI Frontend Safety & Dynamic Renderer', () => {
  it('rejects unknown components and strips unsafe props via Zod registry', () => {
    const unsafe = resolveSafeComponent('ArbitraryScriptWidget', {
      dangerouslySetInnerHTML: { __html: '<img src=x onerror=alert(1)>' },
    });
    expect(unsafe.valid).toBe(false);

    const safe = resolveSafeComponent('FailedTransactionsCard', {
      timeframe: 'today',
      highlight: true,
      injectedHandler: 'alert(1)',
    });
    expect(safe.valid).toBe(true);
    if (safe.valid) {
      expect(safe.props).toEqual({ timeframe: 'today', highlight: true });
      expect(safe.props.injectedHandler).toBeUndefined();
    }
  });

  it('renders only safe registered components and ignores unknown component IDs', () => {
    const store = createTestStore();
    render(
      <Provider store={store}>
        <DynamicWorkspaceRenderer />
      </Provider>
    );

    const grid = screen.getByTestId('dynamic-workspace-grid');
    expect(grid.querySelector('[data-component-id="FailedTransactionsCard"]')).toBeTruthy();
    expect(grid.querySelector('[data-component-id="RevenueOverviewCard"]')).toBeTruthy();
    // UnsafeUnknownWidget must NOT be rendered
    expect(grid.querySelector('[data-component-id="UnsafeUnknownWidget"]')).toBeNull();
    // Synthetic KPI figures render cleanly
    expect(screen.getByText('$105,000')).toBeInTheDocument();
  });

  it('expands TransformationBanner to reveal explainable reasoning details', () => {
    const store = createTestStore();
    render(
      <Provider store={store}>
        <TransformationBanner />
      </Provider>
    );

    expect(
      screen.getByText(/We prioritized Failed Transactions Alert/i)
    ).toBeInTheDocument();

    const toggleBtn = screen.getByRole('button', { name: /Why UI Changed/i });
    fireEvent.click(toggleBtn);

    expect(screen.getByText(/Investigate failed payments/i)).toBeInTheDocument();
    expect(screen.getByText(/Critical failure KPI/i)).toBeInTheDocument();
  });

  it('supports pinning and hiding widgets inside DynamicWorkspaceRenderer', () => {
    const store = createTestStore();
    render(
      <Provider store={store}>
        <DynamicWorkspaceRenderer />
      </Provider>
    );

    const pinBtn = screen.getByRole('button', { name: /Pin Failed Transactions Alert/i });
    fireEvent.click(pinBtn);
    expect(store.getState().workspace.components[0].pinned).toBe(true);

    const hideBtn = screen.getByRole('button', { name: /Hide Revenue Overview/i });
    fireEvent.click(hideBtn);
    expect(screen.getByRole('button', { name: /Restore RevenueOverviewCard/i })).toBeInTheDocument();
  });
});
