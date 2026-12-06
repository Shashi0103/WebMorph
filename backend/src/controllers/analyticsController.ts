import { Response, NextFunction } from 'express';
import type { AuthRequest } from '../middleware/auth.js';
import {
  getActivityFeed,
  getCustomersAnalytics,
  getDashboardOverview,
  getFailureAnalytics,
  getGatewayAnalytics,
  getRevenueAnalytics,
  getTransactionById,
  getTransactionsList,
  type AnalyticsFilter,
} from '../services/analyticsService.js';

function parseFilter(query: Record<string, unknown>): AnalyticsFilter {
  return {
    search: typeof query.search === 'string' ? query.search : undefined,
    status: typeof query.status === 'string' ? query.status : undefined,
    gateway: typeof query.gateway === 'string' ? query.gateway : undefined,
    region: typeof query.region === 'string' ? query.region : undefined,
    timeframe: typeof query.timeframe === 'string' ? query.timeframe : undefined,
    startDate: typeof query.startDate === 'string' ? query.startDate : undefined,
    endDate: typeof query.endDate === 'string' ? query.endDate : undefined,
  };
}

export async function overview(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getDashboardOverview(parseFilter(req.query as Record<string, unknown>));
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function transactions(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const filter = parseFilter(req.query as Record<string, unknown>);
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 15);
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'createdAt';
    const sortDir = req.query.sortDir === 'asc' ? 'asc' : 'desc';
    const data = await getTransactionsList({ ...filter, page, limit, sortBy, sortDir });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function transactionDetail(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getTransactionById(String(req.params.id));
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function failures(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getFailureAnalytics(parseFilter(req.query as Record<string, unknown>));
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function revenue(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getRevenueAnalytics(parseFilter(req.query as Record<string, unknown>));
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function gateways(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getGatewayAnalytics(parseFilter(req.query as Record<string, unknown>));
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function customers(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getCustomersAnalytics({
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      region: typeof req.query.region === 'string' ? req.query.region : undefined,
      inactiveDays: req.query.inactiveDays ? Number(req.query.inactiveDays) : undefined,
      churnRisk: typeof req.query.churnRisk === 'string' ? req.query.churnRisk : undefined,
      limit: req.query.limit ? Number(req.query.limit) : 50,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function activity(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 12;
    const events = await getActivityFeed(limit);
    res.json({ simulated: true, events });
  } catch (err) {
    next(err);
  }
}
