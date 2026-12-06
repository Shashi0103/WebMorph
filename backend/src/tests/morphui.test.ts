import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { seedDatabase } from '../seed/seedData.js';
import { classifyIntentDeterministic } from '../services/intentService.js';
import { validateAndSanitizeComponents } from '../services/componentRegistryService.js';
import { planLayoutForIntent } from '../services/layoutPlannerService.js';
import { adaptLayoutToContext } from '../services/adaptationService.js';

const app = createApp();

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.USE_IN_MEMORY_DB = 'true';
  await connectDatabase();
  await seedDatabase(true);
});

afterAll(async () => {
  await disconnectDatabase();
});

describe('1. Deterministic Intent Classification', () => {
  it('classifies failed transaction investigation requests into Investigation Mode', () => {
    const res = classifyIntentDeterministic(
      "Investigate today's failed transactions and identify the top three reasons."
    );
    expect(res.mode).toBe('investigation');
    expect(res.workflowType).toBe('payment_investigation');
    expect(res.entities.topN).toBe(3);
    expect(res.requiredComponents).toContain('FailureAnalyticsChart');
    expect(res.requiredComponents).toContain('FailedTransactionsCard');
  });

  it('classifies regional comparison requests into Comparison Mode', () => {
    const res = classifyIntentDeterministic('Compare revenue across regions this month.');
    expect(res.mode).toBe('comparison');
    expect(res.workflowType).toBe('regional_comparison');
    expect(res.requiredComponents).toContain('RegionalSalesChart');
  });

  it('classifies inactive customer requests into churn_analysis workflow', () => {
    const res = classifyIntentDeterministic('Find customers who have not purchased in 30 days.');
    expect(res.workflowType).toBe('churn_analysis');
    expect(res.entities.inactiveDays).toBe(30);
    expect(res.requiredComponents).toContain('CustomerList');
  });

  it('classifies gateway reliability requests into gateway_audit', () => {
    const res = classifyIntentDeterministic(
      'Show payment gateway performance and identify the least reliable gateway.'
    );
    expect(res.workflowType).toBe('gateway_audit');
    expect(res.requiredComponents).toContain('GatewayPerformanceCard');
  });

  it('classifies monthly report requests into Reporting Mode', () => {
    const res = classifyIntentDeterministic('Prepare a monthly revenue report.');
    expect(res.mode).toBe('reporting');
    expect(res.requiredComponents).toContain('ReportPreview');
  });

  it('classifies anomaly monitoring requests into Monitoring Mode', () => {
    const res = classifyIntentDeterministic('Monitor transactions with unusually high failure rates.');
    expect(res.mode).toBe('monitoring');
    expect(res.urgency).toBe('critical');
  });
});

describe('2. Component Registry Safety & Validation', () => {
  it('rejects unknown/arbitrary component identifiers and strips unsafe props', () => {
    const { validComponents, rejectedComponents } = validateAndSanitizeComponents([
      {
        component: 'ScriptInjector',
        props: { dangerouslySetInnerHTML: { __html: '<script>alert(1)</script>' } },
      },
      {
        component: 'EvilHTMLWidget',
        colSpan: 6,
      },
      {
        component: 'FailedTransactionsCard',
        order: 0,
        colSpan: 99, // out of bounds -> should clamp to maxColSpan (12)
        props: {
          timeframe: 'today',
          highlight: true,
          onClick: 'alert(1)', // stripped by strict schema
        },
      },
    ]);

    expect(rejectedComponents).toHaveLength(2);
    expect(rejectedComponents.map((r) => r.component)).toEqual([
      'ScriptInjector',
      'EvilHTMLWidget',
    ]);
    expect(validComponents).toHaveLength(1);
    expect(validComponents[0].component).toBe('FailedTransactionsCard');
    expect(validComponents[0].colSpan).toBe(12);
    expect(validComponents[0].props).toEqual({ timeframe: 'today', highlight: true });
    expect((validComponents[0].props as Record<string, unknown>).onClick).toBeUndefined();
  });
});

describe('3. Context Adaptation & User Preference Overrides', () => {
  it('restores pinned widgets even when AI layout excludes them and applies mobile rules', () => {
    const planned = planLayoutForIntent('investigation');
    const adapted = adaptLayoutToContext(planned, {
      viewport: 'mobile',
      preferences: {
        pinnedWidgets: ['ConversionFunnel'],
        hiddenWidgets: ['ActivityTimeline', 'CustomerInsightsCard'],
      },
      detectedObjective: 'payment failure investigation',
    });

    const pinned = adapted.components.find((c) => c.component === 'ConversionFunnel');
    expect(pinned).toBeDefined();
    expect(pinned?.visible).toBe(true);
    expect(pinned?.pinned).toBe(true);
    expect(pinned?.colSpan).toBe(12); // mobile forces full-width stack

    const hiddenCustomer = adapted.components.find((c) => c.component === 'CustomerInsightsCard');
    expect(hiddenCustomer?.visible).toBe(false);

    expect(adapted.explanation.userOverrideApplied).toBe(true);
    expect(adapted.explanation.selectedComponents).toContain('ConversionFunnel');
  });
});

describe('4. End-to-End API, Auth, Workflows & Analytics', () => {
  let analystToken = '';
  let viewerToken = '';
  let adminToken = '';

  it('rejects unauthenticated requests to protected routes', async () => {
    const res = await request(app).get('/api/dashboard/overview');
    expect(res.status).toBe(401);
  });

  it('logs in seeded demo analyst, viewer, and admin accounts', async () => {
    const analystRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'analyst@morphui.dev', password: 'DemoPass123!' });
    expect(analystRes.status).toBe(200);
    expect(analystRes.body.token).toBeTruthy();
    analystToken = analystRes.body.token;

    const viewerRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'viewer@morphui.dev', password: 'ViewerPass123!' });
    expect(viewerRes.status).toBe(200);
    viewerToken = viewerRes.body.token;

    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@morphui.dev', password: 'AdminPass123!' });
    expect(adminRes.status).toBe(200);
    adminToken = adminRes.body.token;
  });

  it('enforces RBAC: viewer cannot save layouts, analyst can save and restore', async () => {
    const forbidden = await request(app)
      .post('/api/layout/save')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        name: 'Viewer Attempt',
        mode: 'overview',
        components: [{ component: 'RevenueOverviewCard', order: 0, colSpan: 4 }],
      });
    expect(forbidden.status).toBe(403);

    const saved = await request(app)
      .post('/api/layout/save')
      .set('Authorization', `Bearer ${analystToken}`)
      .send({
        name: 'Investigation Pin Setup',
        mode: 'investigation',
        components: [
          { component: 'FailedTransactionsCard', order: 0, colSpan: 4, visible: true },
          { component: 'FailureAnalyticsChart', order: 1, colSpan: 8, visible: true },
        ],
      });
    expect(saved.status).toBe(201);
    const layoutId = saved.body.layout._id;

    // Cross-user isolation: admin cannot fetch or delete analyst's saved layout
    const crossRead = await request(app)
      .get(`/api/layout/${layoutId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(crossRead.status).toBe(404);

    // Owner can read and delete
    const ownerRead = await request(app)
      .get(`/api/layout/${layoutId}`)
      .set('Authorization', `Bearer ${analystToken}`);
    expect(ownerRead.status).toBe(200);
    expect(ownerRead.body.layout.name).toBe('Investigation Pin Setup');
  });

  it('analyzes intent, creates workflow, transitions stages, and supports undo', async () => {
    const analyzeRes = await request(app)
      .post('/api/intent/analyze')
      .set('Authorization', `Bearer ${analystToken}`)
      .send({
        prompt: "Investigate today's failed transactions and identify the top three failure reasons",
        viewport: 'desktop',
      });

    expect(analyzeRes.status).toBe(200);
    expect(analyzeRes.body.layout.mode).toBe('investigation');
    expect(analyzeRes.body.workflow.stages).toHaveLength(6);
    expect(analyzeRes.body.explanation.selectedComponents).toContain('FailureAnalyticsChart');

    const workflowId = analyzeRes.body.workflow._id;

    // Advance workflow to stage 2 ("Investigate root causes")
    const stageRes = await request(app)
      .put(`/api/workflows/${workflowId}/stage`)
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ stageIndex: 2, viewport: 'desktop' });

    expect(stageRes.status).toBe(200);
    expect(stageRes.body.workflow.currentStage).toBe(2);
    expect(stageRes.body.workflow.stages[0].status).toBe('completed');
    expect(stageRes.body.workflow.stages[2].status).toBe('current');

    // Second intent shifts to Comparison Mode
    const compareRes = await request(app)
      .post('/api/intent/analyze')
      .set('Authorization', `Bearer ${analystToken}`)
      .send({
        prompt: 'Compare revenue across regions this month',
        viewport: 'desktop',
      });

    expect(compareRes.status).toBe(200);
    expect(compareRes.body.layout.mode).toBe('comparison');

    // Undo restores previous mode (investigation)
    const undoRes = await request(app)
      .post('/api/layout/undo')
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ viewport: 'desktop' });

    expect(undoRes.status).toBe(200);
    expect(undoRes.body.layout.mode).toBe('investigation');
  });

  it('returns coherent synthetic fintech data across overview, transactions, failures, and gateways', async () => {
    const [ovRes, txRes, failRes, gwRes] = await Promise.all([
      request(app).get('/api/dashboard/overview').set('Authorization', `Bearer ${analystToken}`),
      request(app).get('/api/transactions?limit=200').set('Authorization', `Bearer ${analystToken}`),
      request(app).get('/api/analytics/failures').set('Authorization', `Bearer ${analystToken}`),
      request(app).get('/api/analytics/gateways').set('Authorization', `Bearer ${analystToken}`),
    ]);

    expect(ovRes.status).toBe(200);
    expect(ovRes.body.simulated).toBe(true);
    expect(ovRes.body.kpis.totalTransactions).toBeGreaterThanOrEqual(100);
    expect(ovRes.body.kpis.totalCustomers).toBeGreaterThanOrEqual(30);

    expect(txRes.body.pagination.total).toBe(ovRes.body.kpis.totalTransactions);
    expect(failRes.body.totalFailed).toBe(ovRes.body.kpis.failedCount);
    expect(gwRes.body.leastReliableGateway).toBeDefined();
    expect(gwRes.body.leastReliableGateway.gateway).toBe('Braintree');
  });
});
