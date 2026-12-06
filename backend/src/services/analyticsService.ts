import { Transaction } from '../models/Transaction.js';
import { Customer } from '../models/Customer.js';
import { AppError } from '../middleware/errorHandler.js';

export interface AnalyticsFilter {
  search?: string;
  status?: string;
  gateway?: string;
  region?: string;
  timeframe?: string;
  startDate?: string;
  endDate?: string;
}

function buildTransactionQuery(filter: AnalyticsFilter = {}) {
  const query: Record<string, unknown> = {};

  if (filter.status && filter.status !== 'all') {
    query.status = filter.status;
  }
  if (filter.gateway && filter.gateway !== 'all') {
    query.gateway = filter.gateway;
  }
  if (filter.region && filter.region !== 'all') {
    query.region = filter.region;
  }
  if (filter.search && filter.search.trim()) {
    const regex = new RegExp(filter.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [
      { transactionId: regex },
      { customerName: regex },
      { customerEmail: regex },
      { failureReason: regex },
      { gateway: regex },
      { region: regex },
    ];
  }

  const now = new Date();
  const dateQuery: Record<string, Date> = {};

  if (filter.timeframe === 'today') {
    const startOfToday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    dateQuery.$gte = startOfToday;
  } else if (filter.timeframe === '7d') {
    dateQuery.$gte = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (filter.timeframe === '30d' || filter.timeframe === 'month') {
    dateQuery.$gte = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else if (filter.timeframe === '90d') {
    dateQuery.$gte = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  }

  if (filter.startDate) {
    const d = new Date(filter.startDate);
    if (!isNaN(d.getTime())) dateQuery.$gte = d;
  }
  if (filter.endDate) {
    const d = new Date(filter.endDate);
    if (!isNaN(d.getTime())) dateQuery.$lte = d;
  }

  if (Object.keys(dateQuery).length > 0) {
    query.createdAt = dateQuery;
  }

  return query;
}

export async function getDashboardOverview(filter: AnalyticsFilter = {}) {
  const query = buildTransactionQuery(filter);
  const [transactions, customers] = await Promise.all([
    Transaction.find(query).lean(),
    Customer.find(filter.region && filter.region !== 'all' ? { region: filter.region } : {}).lean(),
  ]);

  const totalCount = transactions.length;
  const succeeded = transactions.filter((t) => t.status === 'succeeded');
  const failed = transactions.filter((t) => t.status === 'failed');
  const pending = transactions.filter((t) => t.status === 'pending');

  const grossVolume = Number(transactions.reduce((acc, t) => acc + t.amount, 0).toFixed(2));
  const netRevenue = Number(succeeded.reduce((acc, t) => acc + t.amount, 0).toFixed(2));
  const failedVolume = Number(failed.reduce((acc, t) => acc + t.amount, 0).toFixed(2));
  const avgOrderValue = succeeded.length > 0 ? Number((netRevenue / succeeded.length).toFixed(2)) : 0;
  const successRate = totalCount > 0 ? Number(((succeeded.length / totalCount) * 100).toFixed(1)) : 0;
  const failureRate = totalCount > 0 ? Number(((failed.length / totalCount) * 100).toFixed(1)) : 0;

  const now = Date.now();
  const inactive30dCount = customers.filter(
    (c) => (now - new Date(c.lastPurchaseDate).getTime()) / (1000 * 60 * 60 * 24) >= 30
  ).length;
  const highRiskCount = customers.filter((c) => c.churnRisk === 'high').length;

  // Conversion funnel stages derived coherently from transaction volume
  const initiatedCount = Math.round(totalCount * 1.18);
  const authenticatedCount = Math.round(totalCount * 1.06);
  const authorizedCount = totalCount - failed.filter((f) => f.failureReason === '3DS Verification Failed').length;
  const settledCount = succeeded.length;

  const conversionFunnel = [
    { stage: 'Checkout Initiated', count: initiatedCount, rate: 100 },
    { stage: '3DS / Auth Passed', count: authenticatedCount, rate: initiatedCount ? Number(((authenticatedCount / initiatedCount) * 100).toFixed(1)) : 0 },
    { stage: 'Gateway Routed', count: authorizedCount, rate: initiatedCount ? Number(((authorizedCount / initiatedCount) * 100).toFixed(1)) : 0 },
    { stage: 'Settled Payments', count: settledCount, rate: initiatedCount ? Number(((settledCount / initiatedCount) * 100).toFixed(1)) : 0 },
  ];

  return {
    simulated: true,
    kpis: {
      grossVolume,
      netRevenue,
      avgOrderValue,
      totalTransactions: totalCount,
      succeededCount: succeeded.length,
      failedCount: failed.length,
      pendingCount: pending.length,
      failedVolume,
      successRate,
      failureRate,
      totalCustomers: customers.length,
      activeCustomers: customers.length - inactive30dCount,
      inactive30dCount,
      highRiskCount,
    },
    conversionFunnel,
  };
}

export async function getTransactionsList(
  filter: AnalyticsFilter & { page?: number; limit?: number; sortBy?: string; sortDir?: 'asc' | 'desc' }
) {
  const query = buildTransactionQuery(filter);
  const page = Math.max(1, filter.page ?? 1);
  const limit = Math.min(100, Math.max(1, filter.limit ?? 15));
  const skip = (page - 1) * limit;

  const sortField = filter.sortBy === 'amount' ? 'amount' : 'createdAt';
  const sortOrder = filter.sortDir === 'asc' ? 1 : -1;

  const [items, total] = await Promise.all([
    Transaction.find(query)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(query),
  ]);

  return {
    simulated: true,
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getTransactionById(idOrCode: string) {
  const tx = await Transaction.findOne({
    $or: [
      { transactionId: idOrCode },
      ...(idOrCode.match(/^[a-f\d]{24}$/i) ? [{ _id: idOrCode }] : []),
    ],
  }).lean();

  if (!tx) {
    throw new AppError('Transaction not found', 404);
  }

  const customer = await Customer.findById(tx.customerId).lean();
  const relatedGatewayTx = await Transaction.find({ gateway: tx.gateway })
    .select('status latencyMs')
    .lean();

  const gwTotal = relatedGatewayTx.length;
  const gwFailed = relatedGatewayTx.filter((t) => t.status === 'failed').length;
  const gwAvgLatency = gwTotal
    ? Math.round(relatedGatewayTx.reduce((a, b) => a + b.latencyMs, 0) / gwTotal)
    : tx.latencyMs;

  return {
    simulated: true,
    transaction: tx,
    customer,
    gatewayContext: {
      gateway: tx.gateway,
      totalTransactions: gwTotal,
      failureRate: gwTotal ? Number(((gwFailed / gwTotal) * 100).toFixed(1)) : 0,
      avgLatencyMs: gwAvgLatency,
    },
  };
}

export async function getFailureAnalytics(filter: AnalyticsFilter = {}) {
  const query = buildTransactionQuery(filter);
  const transactions = await Transaction.find(query).sort({ createdAt: 1 }).lean();

  const failed = transactions.filter((t) => t.status === 'failed');
  const reasonMap = new Map<string, { reason: string; count: number; amount: number; gateways: Set<string> }>();

  for (const tx of failed) {
    const reason = tx.failureReason || 'Unknown Error';
    const entry = reasonMap.get(reason) ?? { reason, count: 0, amount: 0, gateways: new Set<string>() };
    entry.count += 1;
    entry.amount = Number((entry.amount + tx.amount).toFixed(2));
    entry.gateways.add(tx.gateway);
    reasonMap.set(reason, entry);
  }

  const topReasons = Array.from(reasonMap.values())
    .map((r) => ({
      reason: r.reason,
      count: r.count,
      amount: r.amount,
      percentage: failed.length ? Number(((r.count / failed.length) * 100).toFixed(1)) : 0,
      gateways: Array.from(r.gateways),
    }))
    .sort((a, b) => b.count - a.count);

  // Daily failed vs succeeded series
  const dailyMap = new Map<string, { date: string; succeeded: number; failed: number; pending: number }>();
  for (const tx of transactions) {
    const dateKey = new Date(tx.createdAt).toISOString().slice(0, 10);
    const day = dailyMap.get(dateKey) ?? { date: dateKey, succeeded: 0, failed: 0, pending: 0 };
    if (tx.status === 'succeeded') day.succeeded += 1;
    else if (tx.status === 'failed') day.failed += 1;
    else day.pending += 1;
    dailyMap.set(dateKey, day);
  }

  // Root cause correlations derived directly from the data
  const gatewayFailCounts = new Map<string, { total: number; failed: number; timeouts: number }>();
  for (const tx of transactions) {
    const gw = gatewayFailCounts.get(tx.gateway) ?? { total: 0, failed: 0, timeouts: 0 };
    gw.total += 1;
    if (tx.status === 'failed') {
      gw.failed += 1;
      if (tx.failureReason === 'Gateway Timeout') gw.timeouts += 1;
    }
    gatewayFailCounts.set(tx.gateway, gw);
  }

  const worstGateway = Array.from(gatewayFailCounts.entries())
    .map(([gateway, stats]) => ({
      gateway,
      failureRate: stats.total ? Number(((stats.failed / stats.total) * 100).toFixed(1)) : 0,
      failed: stats.failed,
      total: stats.total,
      timeouts: stats.timeouts,
    }))
    .sort((a, b) => b.failureRate - a.failureRate)[0];

  const rootCauses = [
    ...(worstGateway
      ? [
          {
            id: 'rc-gateway',
            severity: worstGateway.failureRate > 20 ? 'critical' : 'high',
            title: `${worstGateway.gateway} Elevated Decline & Timeout Rate (${worstGateway.failureRate}%)`,
            detail: `${worstGateway.failed} of ${worstGateway.total} transactions routed via ${worstGateway.gateway} failed (${worstGateway.timeouts} timeouts).`,
            impactedAmount: Number(
              failed
                .filter((t) => t.gateway === worstGateway.gateway)
                .reduce((a, b) => a + b.amount, 0)
                .toFixed(2)
            ),
          },
        ]
      : []),
    ...topReasons.slice(0, 2).map((r, idx) => ({
      id: `rc-reason-${idx}`,
      severity: idx === 0 ? 'high' : 'medium',
      title: `${r.reason} accounts for ${r.percentage}% of declines`,
      detail: `${r.count} failed payments totaling $${r.amount.toLocaleString()} across ${r.gateways.join(', ')}.`,
      impactedAmount: r.amount,
    })),
  ];

  const resolutions = [
    ...(worstGateway
      ? [
          {
            id: 'res-failover',
            priority: 'Immediate',
            action: `Shift primary card routing away from ${worstGateway.gateway} to Stripe/Adyen`,
            expectedImpact: `Recovers ~${Math.round(worstGateway.failed * 0.65)} failed transactions based on Stripe 95% baseline`,
            status: 'recommended',
          },
        ]
      : []),
    {
      id: 'res-retry',
      priority: 'High',
      action: 'Enable smart exponential retry for soft declines & Gateway Timeouts',
      expectedImpact: 'Reduces transient timeout losses by 30-40%',
      status: 'recommended',
    },
    {
      id: 'res-3ds',
      priority: 'Medium',
      action: 'Trigger adaptive 3DS2 fallback & pre-auth card updater for expired tokens',
      expectedImpact: 'Mitigates 3DS Verification Failed & Card Expired declines',
      status: 'recommended',
    },
  ];

  return {
    simulated: true,
    totalFailed: failed.length,
    totalTransactions: transactions.length,
    failureRate: transactions.length ? Number(((failed.length / transactions.length) * 100).toFixed(1)) : 0,
    topReasons,
    dailySeries: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    rootCauses,
    resolutions,
  };
}

export async function getRevenueAnalytics(filter: AnalyticsFilter = {}) {
  const query = buildTransactionQuery(filter);
  const transactions = await Transaction.find(query).sort({ createdAt: 1 }).lean();

  const dailyMap = new Map<string, { date: string; revenue: number; volume: number; failedRevenue: number }>();
  const regionMap = new Map<
    string,
    { region: string; revenue: number; orders: number; failed: number; totalTx: number }
  >();

  for (const tx of transactions) {
    const dateKey = new Date(tx.createdAt).toISOString().slice(0, 10);
    const day = dailyMap.get(dateKey) ?? { date: dateKey, revenue: 0, volume: 0, failedRevenue: 0 };
    day.volume += 1;
    if (tx.status === 'succeeded') {
      day.revenue = Number((day.revenue + tx.amount).toFixed(2));
    } else if (tx.status === 'failed') {
      day.failedRevenue = Number((day.failedRevenue + tx.amount).toFixed(2));
    }
    dailyMap.set(dateKey, day);

    const reg = regionMap.get(tx.region) ?? {
      region: tx.region,
      revenue: 0,
      orders: 0,
      failed: 0,
      totalTx: 0,
    };
    reg.totalTx += 1;
    if (tx.status === 'succeeded') {
      reg.revenue = Number((reg.revenue + tx.amount).toFixed(2));
      reg.orders += 1;
    } else if (tx.status === 'failed') {
      reg.failed += 1;
    }
    regionMap.set(tx.region, reg);
  }

  const regionalBreakdown = Array.from(regionMap.values())
    .map((r) => ({
      ...r,
      avgOrderValue: r.orders ? Number((r.revenue / r.orders).toFixed(2)) : 0,
      failureRate: r.totalTx ? Number(((r.failed / r.totalTx) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  return {
    simulated: true,
    dailyRevenue: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    regionalBreakdown,
  };
}

export async function getGatewayAnalytics(filter: AnalyticsFilter = {}) {
  const query = buildTransactionQuery(filter);
  const transactions = await Transaction.find(query).lean();

  const gwMap = new Map<
    string,
    {
      gateway: string;
      total: number;
      succeeded: number;
      failed: number;
      pending: number;
      volume: number;
      latencySum: number;
    }
  >();

  for (const tx of transactions) {
    const entry = gwMap.get(tx.gateway) ?? {
      gateway: tx.gateway,
      total: 0,
      succeeded: 0,
      failed: 0,
      pending: 0,
      volume: 0,
      latencySum: 0,
    };
    entry.total += 1;
    entry.latencySum += tx.latencyMs;
    if (tx.status === 'succeeded') {
      entry.succeeded += 1;
      entry.volume = Number((entry.volume + tx.amount).toFixed(2));
    } else if (tx.status === 'failed') {
      entry.failed += 1;
    } else {
      entry.pending += 1;
    }
    gwMap.set(tx.gateway, entry);
  }

  const gateways = Array.from(gwMap.values())
    .map((g) => {
      const successRate = g.total ? Number(((g.succeeded / g.total) * 100).toFixed(1)) : 0;
      const failureRate = g.total ? Number(((g.failed / g.total) * 100).toFixed(1)) : 0;
      const avgLatencyMs = g.total ? Math.round(g.latencySum / g.total) : 0;
      const status =
        failureRate >= 20 ? 'degraded' : failureRate >= 10 ? 'warning' : 'healthy';

      return {
        gateway: g.gateway,
        totalTransactions: g.total,
        succeeded: g.succeeded,
        failed: g.failed,
        pending: g.pending,
        settledVolume: g.volume,
        successRate,
        failureRate,
        avgLatencyMs,
        status,
      };
    })
    .sort((a, b) => a.successRate - b.successRate);

  return {
    simulated: true,
    gateways,
    leastReliableGateway: gateways[0] ?? null,
    mostReliableGateway: gateways[gateways.length - 1] ?? null,
  };
}

export async function getCustomersAnalytics(params: {
  search?: string;
  region?: string;
  inactiveDays?: number;
  churnRisk?: string;
  limit?: number;
}): Promise<{
  simulated: boolean;
  total: number;
  customers: Array<{
    _id: unknown;
    customerCode: string;
    name: string;
    email: string;
    company: string;
    region: string;
    tier: string;
    totalOrders: number;
    totalSpent: number;
    lastPurchaseDate: Date;
    daysSinceLastPurchase: number;
    churnRisk: string;
  }>;
}> {
  const query: Record<string, unknown> = {};
  if (params.region && params.region !== 'all') {
    query.region = params.region;
  }
  if (params.churnRisk && params.churnRisk !== 'all') {
    query.churnRisk = params.churnRisk;
  }
  if (params.inactiveDays && params.inactiveDays > 0) {
    const cutoff = new Date(Date.now() - params.inactiveDays * 24 * 60 * 60 * 1000);
    query.lastPurchaseDate = { $lte: cutoff };
  }
  if (params.search && params.search.trim()) {
    const regex = new RegExp(params.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ name: regex }, { company: regex }, { email: regex }, { customerCode: regex }];
  }

  const customers = await Customer.find(query)
    .sort({ lastPurchaseDate: 1 })
    .limit(params.limit ?? 50)
    .lean();

  const now = Date.now();
  const enriched = customers.map((c) => ({
    _id: String(c._id),
    customerCode: c.customerCode,
    name: c.name,
    email: c.email,
    company: c.company,
    region: c.region,
    tier: c.tier,
    totalOrders: c.totalOrders,
    totalSpent: c.totalSpent,
    lastPurchaseDate: c.lastPurchaseDate,
    churnRisk: c.churnRisk,
    daysSinceLastPurchase: Math.floor(
      (now - new Date(c.lastPurchaseDate).getTime()) / (1000 * 60 * 60 * 24)
    ),
  }));

  return {
    simulated: true,
    total: enriched.length,
    customers: enriched,
  };
}

export async function getActivityFeed(limit = 12): Promise<Array<{ id: string; type: string; title: string; detail: string; timestamp: Date; severity: string }>> {
  const recentTx = await Transaction.find({})
    .sort({ createdAt: -1 })
    .limit(limit * 2)
    .lean();

  return recentTx.slice(0, limit).map((tx) => ({
    id: tx.transactionId,
    type: tx.status === 'failed' ? 'payment_failure' : tx.status === 'pending' ? 'payment_pending' : 'payment_settled',
    title:
      tx.status === 'failed'
        ? `${tx.gateway} decline on ${tx.transactionId}`
        : tx.status === 'pending'
          ? `Pending auth ${tx.transactionId} (${tx.gateway})`
          : `Settled $${tx.amount.toLocaleString()} from ${tx.customerName}`,
    detail:
      tx.status === 'failed'
        ? `${tx.failureReason || 'Declined'} • ${tx.region} • $${tx.amount.toLocaleString()}`
        : `${tx.paymentMethod} via ${tx.gateway} • ${tx.region} (${tx.latencyMs}ms)`,
    timestamp: tx.createdAt,
    severity: tx.status === 'failed' ? 'critical' : tx.status === 'pending' ? 'warning' : 'info',
  }));
}
