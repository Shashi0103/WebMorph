import React from 'react';
import { DollarSign, AlertTriangle, Users, TrendingUp, TrendingDown, UserX } from 'lucide-react';
import { useAppSelector } from '../../store';
import { Badge, Skeleton } from '../ui/primitives';

export const RevenueOverviewCard: React.FC<{ title?: string; compact?: boolean }> = ({
  title,
  compact,
}) => {
  const { overview, loading } = useAppSelector((s) => s.analytics);
  const kpis = overview?.kpis;

  if (loading && !kpis) {
    return <Skeleton className="h-32 w-full" />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-muted-foreground">{title || 'Net Settled Revenue'}</p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
            ${(kpis?.netRevenue ?? 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </p>
        </div>
        <div className="h-9 w-9 rounded-lg bg-primary/15 border border-primary/35 flex items-center justify-center">
          <DollarSign className="h-4 w-4 text-[#84C9A3]" />
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/60 text-xs">
          <div>
            <span className="text-muted-foreground block text-[11px]">Gross Volume</span>
            <span className="font-semibold">
              ${(kpis?.grossVolume ?? 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block text-[11px]">Avg Order</span>
            <span className="font-semibold">${(kpis?.avgOrderValue ?? 0).toFixed(0)}</span>
          </div>
          <div>
            <span className="text-muted-foreground block text-[11px]">Success Rate</span>
            <span className="font-semibold text-[#84C9A3] inline-flex items-center gap-0.5">
              <TrendingUp className="h-3 w-3" /> {kpis?.successRate ?? 0}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export const FailedTransactionsCard: React.FC<{ title?: string; compact?: boolean }> = ({
  title,
  compact,
}) => {
  const { overview, failures, loading } = useAppSelector((s) => s.analytics);
  const kpis = overview?.kpis;
  const topReason = failures?.topReasons?.[0];

  if (loading && !kpis) {
    return <Skeleton className="h-32 w-full" />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-muted-foreground">{title || 'Failed Transactions'}</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FF6F52]">
              {kpis?.failedCount ?? 0}
            </span>
            <Badge variant="danger">
              <TrendingDown className="h-3 w-3" /> {kpis?.failureRate ?? 0}% rate
            </Badge>
          </div>
        </div>
        <div className="h-9 w-9 rounded-lg bg-[#EA4C2B]/15 border border-[#EA4C2B]/35 flex items-center justify-center">
          <AlertTriangle className="h-4 w-4 text-[#FF6F52]" />
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/60 text-xs">
          <div>
            <span className="text-muted-foreground block text-[11px]">Revenue at Risk</span>
            <span className="font-semibold text-[#FF8A70]">
              ${(kpis?.failedVolume ?? 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block text-[11px]">Top Decline Reason</span>
            <span className="font-semibold truncate block" title={topReason?.reason}>
              {topReason ? `${topReason.reason} (${topReason.count})` : 'None'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export const CustomerInsightsCard: React.FC<{ title?: string; compact?: boolean }> = ({
  title,
  compact,
}) => {
  const { overview, loading } = useAppSelector((s) => s.analytics);
  const kpis = overview?.kpis;

  if (loading && !kpis) {
    return <Skeleton className="h-32 w-full" />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-muted-foreground">{title || 'Customer Retention Health'}</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold tracking-tight">
              {kpis?.activeCustomers ?? 0}
            </span>
            <span className="text-xs text-muted-foreground">
              / {kpis?.totalCustomers ?? 0} active
            </span>
          </div>
        </div>
        <div className="h-9 w-9 rounded-lg bg-primary/15 border border-primary/35 flex items-center justify-center">
          <Users className="h-4 w-4 text-[#9ED6B7]" />
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/60 text-xs">
          <div>
            <span className="text-muted-foreground block text-[11px]">Inactive 30+ Days</span>
            <span className="font-semibold text-amber-400 inline-flex items-center gap-1">
              <UserX className="h-3 w-3" /> {kpis?.inactive30dCount ?? 0} accounts
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block text-[11px]">High Churn Risk</span>
            <span className="font-semibold text-[#FF6F52]">{kpis?.highRiskCount ?? 0} accounts</span>
          </div>
        </div>
      )}
    </div>
  );
};
