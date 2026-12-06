import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Customer, type ICustomer } from '../models/Customer.js';
import {
  Transaction,
  type GatewayName,
  type RegionName,
  type TransactionStatus,
} from '../models/Transaction.js';
import { SavedLayout } from '../models/SavedLayout.js';
import { IntentHistory } from '../models/IntentHistory.js';
import { Workflow } from '../models/Workflow.js';

const REGIONS: RegionName[] = ['North America', 'Europe', 'APAC', 'LATAM'];
const GATEWAYS: GatewayName[] = ['Stripe', 'Adyen', 'Braintree', 'PayPal', 'Checkout.com'];
const PAYMENT_METHODS: Array<'Card' | 'ACH' | 'Wire' | 'Wallet'> = ['Card', 'ACH', 'Wire', 'Wallet'];

const CUSTOMER_SEEDS = [
  { name: 'Elena Vance', company: 'Northstar Logistics', region: 'North America' as RegionName, tier: 'Enterprise' as const, daysAgo: 2 },
  { name: 'Marcus Chen', company: 'Pacific Cloud Systems', region: 'APAC' as RegionName, tier: 'Enterprise' as const, daysAgo: 4 },
  { name: 'Sofia Lindqvist', company: 'Nordic Pay AB', region: 'Europe' as RegionName, tier: 'Enterprise' as const, daysAgo: 1 },
  { name: 'Mateo Silva', company: 'Andes Commerce', region: 'LATAM' as RegionName, tier: 'Growth' as const, daysAgo: 3 },
  { name: 'Rachel Green', company: 'Beacon Retail Group', region: 'North America' as RegionName, tier: 'Enterprise' as const, daysAgo: 0 },
  { name: 'Kenji Takahashi', company: 'Kuroda Robotics', region: 'APAC' as RegionName, tier: 'Growth' as const, daysAgo: 5 },
  { name: 'Claire Dubois', company: 'Lumiere Media', region: 'Europe' as RegionName, tier: 'Growth' as const, daysAgo: 6 },
  { name: 'Lucas Ferreira', company: 'Rio Fintech Labs', region: 'LATAM' as RegionName, tier: 'Starter' as const, daysAgo: 9 },
  { name: 'Hannah Abbott', company: 'Crestline Health', region: 'North America' as RegionName, tier: 'Enterprise' as const, daysAgo: 1 },
  { name: 'Arjun Mehta', company: 'Deccan SaaS', region: 'APAC' as RegionName, tier: 'Growth' as const, daysAgo: 7 },
  { name: 'Lukas Weber', company: 'Rhein Industrial', region: 'Europe' as RegionName, tier: 'Enterprise' as const, daysAgo: 2 },
  { name: 'Camila Rojas', company: 'Solara Energy', region: 'LATAM' as RegionName, tier: 'Growth' as const, daysAgo: 12 },
  { name: 'Devon Brooks', company: 'Atlas Freight', region: 'North America' as RegionName, tier: 'Growth' as const, daysAgo: 3 },
  { name: 'Yuna Park', company: 'Seoul Digital', region: 'APAC' as RegionName, tier: 'Enterprise' as const, daysAgo: 8 },
  { name: 'Giulia Conti', company: 'Milano Design Co', region: 'Europe' as RegionName, tier: 'Starter' as const, daysAgo: 14 },
  { name: 'Diego Morales', company: 'Azteca Markets', region: 'LATAM' as RegionName, tier: 'Growth' as const, daysAgo: 10 },
  { name: 'Noah Sterling', company: 'Sterling Analytics', region: 'North America' as RegionName, tier: 'Enterprise' as const, daysAgo: 1 },
  { name: 'Priya Nair', company: 'Malabar Ventures', region: 'APAC' as RegionName, tier: 'Growth' as const, daysAgo: 11 },
  { name: 'Henrik Olsen', company: 'Fjord Mobility', region: 'Europe' as RegionName, tier: 'Growth' as const, daysAgo: 4 },
  { name: 'Valentina Cruz', company: 'Pampa AgroTech', region: 'LATAM' as RegionName, tier: 'Starter' as const, daysAgo: 18 },
  { name: 'Owen Gallagher', company: 'Celtic Cloud', region: 'Europe' as RegionName, tier: 'Growth' as const, daysAgo: 15 },
  { name: 'Chloe Kim', company: 'Vanguard Bio', region: 'North America' as RegionName, tier: 'Starter' as const, daysAgo: 21 },
  { name: 'Tariq Al-Mansoor', company: 'Oasis FinServ', region: 'Europe' as RegionName, tier: 'Enterprise' as const, daysAgo: 3 },
  { name: 'Mei-Ling Wu', company: 'Formosa Chips', region: 'APAC' as RegionName, tier: 'Enterprise' as const, daysAgo: 6 },
  // 12 customers inactive > 30 days for realistic churn & inactivity queries
  { name: 'Victor Vance', company: 'Ironclad Security', region: 'North America' as RegionName, tier: 'Enterprise' as const, daysAgo: 38 },
  { name: 'Nadia Kowalski', company: 'Baltic Maritime', region: 'Europe' as RegionName, tier: 'Growth' as const, daysAgo: 45 },
  { name: 'Rohan Kapoor', company: 'Indus Retail', region: 'APAC' as RegionName, tier: 'Growth' as const, daysAgo: 52 },
  { name: 'Isabella Gomes', company: 'Cerrado Supply', region: 'LATAM' as RegionName, tier: 'Starter' as const, daysAgo: 61 },
  { name: 'grant.mercer@harbor.io', company: 'Harbor Logistics', region: 'North America' as RegionName, tier: 'Growth' as const, daysAgo: 34, displayName: 'Grant Mercer' },
  { name: 'Anika Richter', company: 'Alpine Software', region: 'Europe' as RegionName, tier: 'Enterprise' as const, daysAgo: 41 },
  { name: 'Sora Watanabe', company: 'Kyoto Textiles', region: 'APAC' as RegionName, tier: 'Starter' as const, daysAgo: 49 },
  { name: 'Gabriel Ortiz', company: 'Monterrey Foods', region: 'LATAM' as RegionName, tier: 'Growth' as const, daysAgo: 36 },
  { name: 'Phoebe Wright', company: 'Summit EduTech', region: 'North America' as RegionName, tier: 'Growth' as const, daysAgo: 55 },
  { name: 'Liam Byrne', company: 'Emerald Payments', region: 'Europe' as RegionName, tier: 'Starter' as const, daysAgo: 67 },
  { name: 'Zara Hassan', company: 'Crescent Telecom', region: 'APAC' as RegionName, tier: 'Enterprise' as const, daysAgo: 43 },
  { name: 'Rafael Mendes', company: 'Lisbon Maritime', region: 'Europe' as RegionName, tier: 'Growth' as const, daysAgo: 32 },
];

// Deterministic pseudo-random helper so seeded numbers are coherent and repeatable
function seededValue(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export async function seedDatabase(force = false): Promise<{ seeded: boolean; counts: Record<string, number> }> {
  const existingUsers = await User.countDocuments();
  const existingTx = await Transaction.countDocuments();

  if (!force && existingUsers > 0 && existingTx >= 100) {
    return {
      seeded: false,
      counts: {
        users: existingUsers,
        customers: await Customer.countDocuments(),
        transactions: existingTx,
      },
    };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Customer.deleteMany({}),
      Transaction.deleteMany({}),
      SavedLayout.deleteMany({}),
      IntentHistory.deleteMany({}),
      Workflow.deleteMany({}),
    ]);
  }

  // 1. Create Demo Users
  const analystHash = await bcrypt.hash('DemoPass123!', 10);
  const adminHash = await bcrypt.hash('AdminPass123!', 10);
  const viewerHash = await bcrypt.hash('ViewerPass123!', 10);

  const analystUser = await User.create({
    name: 'Maya Lin',
    email: 'analyst@morphui.dev',
    passwordHash: analystHash,
    role: 'analyst',
    preferences: {
      theme: 'dark',
      reducedMotion: false,
      highContrast: false,
      largerText: false,
      adaptiveMode: true,
      defaultLayoutMode: 'overview',
      pinnedWidgets: [],
      hiddenWidgets: [],
      widgetOrder: [],
      widgetSizes: {},
    },
  });

  await User.create({
    name: 'Alex Rivera',
    email: 'admin@morphui.dev',
    passwordHash: adminHash,
    role: 'admin',
    preferences: {
      theme: 'dark',
      reducedMotion: false,
      highContrast: false,
      largerText: false,
      adaptiveMode: true,
      defaultLayoutMode: 'overview',
      pinnedWidgets: [],
      hiddenWidgets: [],
      widgetOrder: [],
      widgetSizes: {},
    },
  });

  await User.create({
    name: 'Samir Patel',
    email: 'viewer@morphui.dev',
    passwordHash: viewerHash,
    role: 'viewer',
    preferences: {
      theme: 'dark',
      reducedMotion: false,
      highContrast: false,
      largerText: false,
      adaptiveMode: true,
      defaultLayoutMode: 'overview',
      pinnedWidgets: [],
      hiddenWidgets: [],
      widgetOrder: [],
      widgetSizes: {},
    },
  });

  // 2. Create 36 Customers
  const now = new Date();
  const customerDocs: ICustomer[] = [];

  for (let i = 0; i < CUSTOMER_SEEDS.length; i++) {
    const seed = CUSTOMER_SEEDS[i];
    const displayName = 'displayName' in seed && seed.displayName ? seed.displayName : seed.name;
    const slug = displayName.toLowerCase().replace(/[^a-z0-9]+/g, '.');
    const email = seed.name.includes('@') ? seed.name : `${slug}@example-enterprise.test`;
    const lastPurchaseDate = new Date(now.getTime() - seed.daysAgo * 24 * 60 * 60 * 1000);
    const churnRisk = seed.daysAgo >= 40 ? 'high' : seed.daysAgo >= 28 ? 'medium' : 'low';

    const doc = await Customer.create({
      customerCode: `CUS-${String(1001 + i)}`,
      name: displayName,
      email,
      company: seed.company,
      region: seed.region,
      tier: seed.tier,
      totalOrders: 0,
      totalSpent: 0,
      lastPurchaseDate,
      churnRisk,
    });
    customerDocs.push(doc);
  }

  // 3. Generate 156 coherent transactions (spanning today + past 29 days)
  // Gateway reliability profile (so analytics & "least reliable gateway" are crisp and realistic):
  // - Stripe: ~95% success, low latency (~140ms)
  // - Adyen: ~93% success, ~165ms
  // - PayPal: ~88% success, ~220ms
  // - Checkout.com: ~84% success, ~260ms
  // - Braintree: ~68% success, ~410ms (clearly the least reliable gateway!)
  const gatewayConfigs: Array<{
    gateway: GatewayName;
    weight: number;
    failProb: number;
    pendingProb: number;
    baseLatency: number;
  }> = [
    { gateway: 'Stripe', weight: 0.34, failProb: 0.05, pendingProb: 0.02, baseLatency: 135 },
    { gateway: 'Adyen', weight: 0.24, failProb: 0.07, pendingProb: 0.03, baseLatency: 165 },
    { gateway: 'PayPal', weight: 0.16, failProb: 0.11, pendingProb: 0.04, baseLatency: 215 },
    { gateway: 'Checkout.com', weight: 0.13, failProb: 0.15, pendingProb: 0.04, baseLatency: 265 },
    { gateway: 'Braintree', weight: 0.13, failProb: 0.34, pendingProb: 0.06, baseLatency: 420 },
  ];

  const todayReasons = [
    'Gateway Timeout',
    'Gateway Timeout',
    'Gateway Timeout',
    'Insufficient Funds',
    'Insufficient Funds',
    '3DS Verification Failed',
    '3DS Verification Failed',
    'Card Expired',
    'Fraud Rule Triggered',
  ];

  const historicalReasons = [
    'Insufficient Funds',
    'Gateway Timeout',
    '3DS Verification Failed',
    'Card Expired',
    'Fraud Rule Triggered',
    'Currency Mismatch',
  ];

  const transactionsToInsert: Array<Record<string, unknown>> = [];
  const customerTotals = new Map<string, { orders: number; spent: number }>();

  const totalTxCount = 156;
  for (let i = 0; i < totalTxCount; i++) {
    const r1 = seededValue(i + 1);
    const r2 = seededValue(i + 101);
    const r3 = seededValue(i + 303);
    const r4 = seededValue(i + 707);

    // First 32 transactions occur "today" (within last 16 hours) so "today's failed transactions" is rich
    const isToday = i < 32;
    const hoursAgo = isToday ? Math.floor(r1 * 15) : 24 + Math.floor(r1 * 28 * 24);
    const createdAt = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000 - Math.floor(r2 * 50) * 60 * 1000);

    // Pick active customers for recent tx, or older customers for older tx
    const eligiblePool = isToday
      ? customerDocs.slice(0, 24)
      : customerDocs.slice(0, 24);
    const customer = eligiblePool[i % eligiblePool.length];

    // Region weight: North America highest revenue, Europe second, APAC third, LATAM fourth
    const regionPick = r2;
    let region: RegionName = customer.region;
    if (i % 3 === 0) {
      region =
        regionPick < 0.38
          ? 'North America'
          : regionPick < 0.68
            ? 'Europe'
            : regionPick < 0.88
              ? 'APAC'
              : 'LATAM';
    }

    // Pick gateway
    let gAcc = 0;
    let gwConfig = gatewayConfigs[0];
    for (const cfg of gatewayConfigs) {
      gAcc += cfg.weight;
      if (r3 <= gAcc) {
        gwConfig = cfg;
        break;
      }
    }

    // Force an elevated failure cluster today on Braintree & Checkout.com for clear investigation demo
    let status: TransactionStatus = 'succeeded';
    if (isToday && i % 4 === 0) {
      status = 'failed';
      if (i % 8 === 0) gwConfig = gatewayConfigs[4]; // Braintree
    } else if (r4 < gwConfig.failProb) {
      status = 'failed';
    } else if (r4 < gwConfig.failProb + gwConfig.pendingProb) {
      status = 'pending';
    }

    const tierBase =
      customer.tier === 'Enterprise' ? 1850 : customer.tier === 'Growth' ? 680 : 190;
    const regionMultiplier =
      region === 'North America' ? 1.25 : region === 'Europe' ? 1.1 : region === 'APAC' ? 0.95 : 0.75;
    const amount = Number((tierBase * regionMultiplier * (0.55 + r2 * 1.15)).toFixed(2));

    const failureReason =
      status === 'failed'
        ? isToday
          ? todayReasons[i % todayReasons.length]
          : historicalReasons[i % historicalReasons.length]
        : null;

    const paymentMethod = PAYMENT_METHODS[Math.floor(r3 * PAYMENT_METHODS.length) % PAYMENT_METHODS.length];
    const latencyMs = Math.round(
      gwConfig.baseLatency * (0.8 + r4 * 0.65) + (status === 'failed' ? 320 : 0)
    );

    transactionsToInsert.push({
      transactionId: `TXN-${String(90001 + i)}`,
      customerId: customer._id,
      customerCode: customer.customerCode,
      customerName: customer.name,
      customerEmail: customer.email,
      amount,
      currency: 'USD',
      status,
      gateway: gwConfig.gateway,
      region,
      failureReason,
      paymentMethod,
      latencyMs,
      createdAt,
    });

    if (status === 'succeeded') {
      const prev = customerTotals.get(String(customer._id)) ?? { orders: 0, spent: 0 };
      customerTotals.set(String(customer._id), {
        orders: prev.orders + 1,
        spent: Number((prev.spent + amount).toFixed(2)),
      });
    }
  }

  await Transaction.insertMany(transactionsToInsert);

  // Update customer aggregates coherently (and give inactive customers historical totals)
  for (let i = 0; i < customerDocs.length; i++) {
    const c = customerDocs[i];
    const agg = customerTotals.get(String(c._id));
    if (agg) {
      c.totalOrders = agg.orders;
      c.totalSpent = agg.spent;
    } else {
      c.totalOrders = 2 + (i % 5);
      c.totalSpent = Number(((c.tier === 'Enterprise' ? 6400 : 1850) * (1 + (i % 3) * 0.35)).toFixed(2));
    }
    await c.save();
  }

  // 4. Seed one saved layout and one sample intent history entry for the demo analyst
  await SavedLayout.create({
    userId: analystUser._id,
    name: 'Morning Executive Pulse',
    intent: 'Executive overview of revenue, gateway health, and payment conversion',
    mode: 'overview',
    viewportProfile: 'desktop',
    isDefault: true,
    explanationSummary: 'Balanced overview layout prioritizing revenue KPIs, trend charts, and recent transaction activity.',
    components: [
      { id: 'RevenueOverviewCard', component: 'RevenueOverviewCard', order: 0, priority: 'critical', visible: true, colSpan: 4, props: { timeframe: '30d' } },
      { id: 'FailedTransactionsCard', component: 'FailedTransactionsCard', order: 1, priority: 'high', visible: true, colSpan: 4, props: { timeframe: 'today' } },
      { id: 'CustomerInsightsCard', component: 'CustomerInsightsCard', order: 2, priority: 'high', visible: true, colSpan: 4, props: { timeframe: '30d' } },
      { id: 'FilterPanel', component: 'FilterPanel', order: 3, priority: 'medium', visible: true, colSpan: 12, props: { showGateway: true, showRegion: true, showStatus: true, showDateRange: true } },
      { id: 'RevenueTrendChart', component: 'RevenueTrendChart', order: 4, priority: 'high', visible: true, colSpan: 6, props: { granularity: 'daily' } },
      { id: 'ConversionFunnel', component: 'ConversionFunnel', order: 5, priority: 'medium', visible: true, colSpan: 6, props: {} },
      { id: 'TransactionTable', component: 'TransactionTable', order: 6, priority: 'medium', visible: true, colSpan: 8, props: { pageSize: 8 } },
      { id: 'ActivityTimeline', component: 'ActivityTimeline', order: 7, priority: 'low', visible: true, colSpan: 4, props: {} },
    ],
  });

  await IntentHistory.create({
    userId: analystUser._id,
    prompt: 'Show overall fintech health across revenue, conversion, and recent transactions',
    detectedIntent: {
      objective: 'General workspace overview and payment health check',
      taskType: 'general_overview',
      mode: 'overview',
      urgency: 'low',
      entities: { timeframe: '30d' },
      dataSources: ['transactions', 'customers', 'revenue'],
      aiSource: 'deterministic_demo',
      confidence: 0.94,
    },
    generatedConfiguration: {
      mode: 'overview',
      components: ['RevenueOverviewCard', 'FailedTransactionsCard', 'CustomerInsightsCard', 'RevenueTrendChart', 'ConversionFunnel', 'TransactionTable'],
      navigationFocus: 'dashboard',
    },
    explanation: {
      summary: 'Initialized Overview Mode with balanced KPI cards, revenue trends, conversion funnel, and live transaction ledger.',
      detectedIntent: 'General workspace overview and payment health check',
      selectedMode: 'overview',
      selectedComponents: ['RevenueOverviewCard', 'FailedTransactionsCard', 'CustomerInsightsCard', 'RevenueTrendChart', 'ConversionFunnel', 'TransactionTable'],
      deprioritizedComponents: ['RootCausePanel', 'ResolutionPanel', 'ReportPreview'],
      prioritizationReasons: [
        { component: 'RevenueOverviewCard', reason: 'Primary revenue health KPI for executive overview' },
        { component: 'RevenueTrendChart', reason: 'Visualizes 30-day revenue trajectory' },
      ],
      userOverrideApplied: false,
    },
    outcome: 'Default overview rendered',
    timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000),
  });

  return {
    seeded: true,
    counts: {
      users: 3,
      customers: customerDocs.length,
      transactions: transactionsToInsert.length,
    },
  };
}
