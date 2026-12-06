import React, { useEffect, useState } from 'react';
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  X,
  ExternalLink,
  ShieldAlert,
  Clock,
  Globe,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store';
import {
  resetFilters,
  setFilters,
  setSelectedTransactionId,
} from '../../store/workspaceSlice';
import { apiRequest } from '../../services/api';
import { Badge, Button, Input, Select, SimulatedDataBadge, Skeleton } from '../ui/primitives';
import type { TransactionItem } from '../../types/morphui';

export const FilterPanel: React.FC<{
  showGateway?: boolean;
  showRegion?: boolean;
  showStatus?: boolean;
  showDateRange?: boolean;
}> = ({ showGateway = true, showRegion = true, showStatus = true, showDateRange = true }) => {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((s) => s.workspace.filters);

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="relative flex-1 min-w-[180px]">
        <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-2.5" />
        <Input
          aria-label="Search transactions or customers"
          value={filters.search}
          onChange={(e) => dispatch(setFilters({ search: e.target.value }))}
          placeholder="Search TXN ID, customer, failure reason..."
          className="pl-8 h-8 text-xs"
        />
      </div>

      {showStatus && (
        <Select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) =>
            dispatch(
              setFilters({ status: e.target.value as 'all' | 'succeeded' | 'pending' | 'failed' })
            )
          }
          className="h-8 text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="succeeded">Succeeded</option>
          <option value="failed">Failed</option>
          <option value="pending">Pending</option>
        </Select>
      )}

      {showGateway && (
        <Select
          aria-label="Filter by payment gateway"
          value={filters.gateway}
          onChange={(e) => dispatch(setFilters({ gateway: e.target.value }))}
          className="h-8 text-xs"
        >
          <option value="all">All Gateways</option>
          <option value="Stripe">Stripe</option>
          <option value="Adyen">Adyen</option>
          <option value="Braintree">Braintree</option>
          <option value="PayPal">PayPal</option>
          <option value="Checkout.com">Checkout.com</option>
        </Select>
      )}

      {showRegion && (
        <Select
          aria-label="Filter by region"
          value={filters.region}
          onChange={(e) => dispatch(setFilters({ region: e.target.value }))}
          className="h-8 text-xs"
        >
          <option value="all">All Regions</option>
          <option value="North America">North America</option>
          <option value="Europe">Europe</option>
          <option value="APAC">APAC</option>
          <option value="LATAM">LATAM</option>
        </Select>
      )}

      {showDateRange && (
        <Select
          aria-label="Filter by timeframe"
          value={filters.timeframe}
          onChange={(e) =>
            dispatch(
              setFilters({
                timeframe: e.target.value as 'today' | '7d' | '30d' | '90d' | 'month',
              })
            )
          }
          className="h-8 text-xs"
        >
          <option value="today">Today (24h)</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="month">This Month</option>
          <option value="90d">Last 90 Days</option>
        </Select>
      )}

      <Button
        variant="ghost"
        size="sm"
        onClick={() => dispatch(resetFilters())}
        className="h-8 text-xs"
      >
        <Filter className="h-3 w-3" /> Reset
      </Button>
    </div>
  );
};

export const TransactionTable: React.FC<{
  statusFilter?: 'all' | 'succeeded' | 'pending' | 'failed';
  pageSize?: number;
  showFailureReason?: boolean;
}> = ({ statusFilter, pageSize = 8, showFailureReason = true }) => {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((s) => s.workspace.filters);
  const { transactions, loading } = useAppSelector((s) => s.analytics);
  const [page, setPage] = useState(1);

  const effectiveStatus = statusFilter && statusFilter !== 'all' && filters.status === 'all'
    ? statusFilter
    : filters.status;

  const [localItems, setLocalItems] = useState<TransactionItem[] | null>(null);
  const [localTotal, setLocalTotal] = useState(0);

  // Use global analytics transactions when page=1 and status matches, otherwise fetch page
  useEffect(() => {
    let active = true;
    const loadPage = async () => {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
        status: effectiveStatus,
        gateway: filters.gateway,
        region: filters.region,
        timeframe: filters.timeframe,
        ...(filters.search ? { search: filters.search } : {}),
      }).toString();
      try {
        const res = await apiRequest<{
          items: TransactionItem[];
          pagination: { total: number };
        }>(`/transactions?${qs}`);
        if (active) {
          setLocalItems(res.items);
          setLocalTotal(res.pagination.total);
        }
      } catch {
        // fallback to store items
      }
    };
    loadPage();
    return () => {
      active = false;
    };
  }, [page, pageSize, effectiveStatus, filters.gateway, filters.region, filters.timeframe, filters.search]);

  useEffect(() => {
    setPage(1);
  }, [effectiveStatus, filters.gateway, filters.region, filters.timeframe, filters.search]);

  const items = localItems ?? transactions?.items ?? [];
  const total = localItems ? localTotal : (transactions?.pagination.total ?? items.length);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (loading && items.length === 0) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border/70 text-muted-foreground text-left">
              <th className="py-2 pr-3 font-medium">Transaction</th>
              <th className="py-2 pr-3 font-medium">Customer</th>
              <th className="py-2 pr-3 font-medium">Gateway</th>
              <th className="py-2 pr-3 font-medium">Region</th>
              <th className="py-2 pr-3 font-medium text-right">Amount</th>
              <th className="py-2 pr-3 font-medium">Status</th>
              {showFailureReason && <th className="py-2 font-medium">Failure / Note</th>}
            </tr>
          </thead>
          <tbody>
            {items.map((tx) => (
              <tr
                key={tx.transactionId}
                onClick={() => dispatch(setSelectedTransactionId(tx.transactionId))}
                className="border-b border-border/40 last:border-0 hover:bg-muted/40 cursor-pointer transition-colors"
              >
                <td className="py-2 pr-3 font-mono font-medium text-primary whitespace-nowrap">
                  <span className="inline-flex items-center gap-1">
                    {tx.transactionId}
                    <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                  </span>
                </td>
                <td className="py-2 pr-3">
                  <div className="font-medium text-foreground">{tx.customerName}</div>
                  <div className="text-[10px] text-muted-foreground">
                    {new Date(tx.createdAt).toLocaleString()}
                  </div>
                </td>
                <td className="py-2 pr-3 font-medium">{tx.gateway}</td>
                <td className="py-2 pr-3 text-muted-foreground">{tx.region}</td>
                <td className="py-2 pr-3 text-right font-mono font-semibold">
                  ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
                <td className="py-2 pr-3">
                  <Badge
                    variant={
                      tx.status === 'succeeded'
                        ? 'success'
                        : tx.status === 'failed'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {tx.status}
                  </Badge>
                </td>
                {showFailureReason && (
                  <td className="py-2 text-muted-foreground">
                    {tx.failureReason ? (
                      <span className="text-[#FF6F52] font-medium">{tx.failureReason}</span>
                    ) : (
                      <span>{tx.paymentMethod} • {tx.latencyMs}ms</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-muted-foreground">
                  No simulated transactions match your active filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
        <span>
          Showing page {page} of {totalPages} ({total} simulated records)
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Previous transactions page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            aria-label="Next transactions page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export const CustomerList: React.FC<{
  inactiveDays?: number;
  limit?: number;
}> = ({ inactiveDays = 0, limit = 20 }) => {
  const customers = useAppSelector((s) => s.analytics.customers);
  const filters = useAppSelector((s) => s.workspace.filters);
  const [minInactive, setMinInactive] = useState<number>(inactiveDays);

  useEffect(() => {
    setMinInactive(inactiveDays);
  }, [inactiveDays]);

  const filtered = customers
    .filter((c) => {
      if (minInactive > 0 && c.daysSinceLastPurchase < minInactive) return false;
      if (filters.region !== 'all' && c.region !== filters.region) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.company.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .slice(0, limit);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">
          {filtered.length} accounts shown
          {minInactive > 0 ? ` (no purchases in ${minInactive}+ days)` : ''}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMinInactive(0)}
            className={`px-2 py-1 rounded border text-[11px] ${
              minInactive === 0 ? 'border-primary bg-primary/15 text-primary' : 'border-border text-muted-foreground'
            }`}
          >
            All Customers
          </button>
          <button
            type="button"
            onClick={() => setMinInactive(30)}
            className={`px-2 py-1 rounded border text-[11px] ${
              minInactive === 30 ? 'border-amber-500/50 bg-amber-500/15 text-amber-400' : 'border-border text-muted-foreground'
            }`}
          >
            Inactive 30+ Days
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border/70 text-muted-foreground text-left">
              <th className="py-2 pr-3 font-medium">Customer</th>
              <th className="py-2 pr-3 font-medium">Region</th>
              <th className="py-2 pr-3 font-medium">Tier</th>
              <th className="py-2 pr-3 font-medium text-right">Orders</th>
              <th className="py-2 pr-3 font-medium text-right">Lifetime Spend</th>
              <th className="py-2 pr-3 font-medium text-right">Last Purchase</th>
              <th className="py-2 font-medium">Churn Risk</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.customerCode} className="border-b border-border/40 last:border-0">
                <td className="py-2 pr-3">
                  <div className="font-medium text-foreground">{c.name}</div>
                  <div className="text-[10px] text-muted-foreground">{c.company}</div>
                </td>
                <td className="py-2 pr-3 text-muted-foreground">{c.region}</td>
                <td className="py-2 pr-3">
                  <Badge variant="outline">{c.tier}</Badge>
                </td>
                <td className="py-2 pr-3 text-right font-mono">{c.totalOrders}</td>
                <td className="py-2 pr-3 text-right font-mono font-semibold">
                  ${c.totalSpent.toLocaleString()}
                </td>
                <td className="py-2 pr-3 text-right">
                  <span className={c.daysSinceLastPurchase >= 30 ? 'text-amber-400 font-semibold' : 'text-muted-foreground'}>
                    {c.daysSinceLastPurchase}d ago
                  </span>
                </td>
                <td className="py-2">
                  <Badge
                    variant={
                      c.churnRisk === 'high'
                        ? 'danger'
                        : c.churnRisk === 'medium'
                          ? 'warning'
                          : 'success'
                    }
                  >
                    {c.churnRisk}
                  </Badge>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="py-6 text-center text-muted-foreground">
                  No customers match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const TransactionDetailDrawer: React.FC = () => {
  const dispatch = useAppDispatch();
  const selectedId = useAppSelector((s) => s.workspace.selectedTransactionId);
  const [detail, setDetail] = useState<{
    transaction: TransactionItem;
    customer?: { name: string; company: string; tier: string; totalSpent: number };
    gatewayContext?: { gateway: string; totalTransactions: number; failureRate: number; avgLatencyMs: number };
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let active = true;
    setLoading(true);
    apiRequest<typeof detail>(`/transactions/${selectedId}`)
      .then((res) => {
        if (active) setDetail(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  if (!selectedId) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={() => dispatch(setSelectedTransactionId(null))}
      />
      <aside
        role="dialog"
        aria-label="Simulated transaction details"
        className="relative z-10 w-full max-w-md bg-card border-l border-border h-full overflow-y-auto p-5 space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold font-mono">{selectedId}</h2>
              <SimulatedDataBadge />
            </div>
            <p className="text-xs text-muted-foreground">Transaction Telemetry Drawer</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => dispatch(setSelectedTransactionId(null))}
            aria-label="Close transaction drawer"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {loading || !detail ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-border bg-muted/30 p-4 flex items-center justify-between">
              <div>
                <div className="text-muted-foreground">Amount</div>
                <div className="text-2xl font-bold font-mono">
                  ${detail.transaction.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    {detail.transaction.currency}
                  </span>
                </div>
              </div>
              <Badge
                variant={
                  detail.transaction.status === 'succeeded'
                    ? 'success'
                    : detail.transaction.status === 'failed'
                      ? 'danger'
                      : 'warning'
                }
              >
                {detail.transaction.status}
              </Badge>
            </div>

            {detail.transaction.failureReason && (
              <div className="rounded-xl border border-[#EA4C2B]/40 bg-[#EA4C2B]/10 p-3.5 flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 text-[#FF6F52] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#FF8A70]">
                    Decline Reason: {detail.transaction.failureReason}
                  </div>
                  <p className="mt-0.5 text-muted-foreground">
                    Simulated gateway response logged during authorization step.
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-xl border border-border p-3.5 space-y-2">
              <div className="font-semibold text-foreground">Payment Routing</div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gateway</span>
                <span className="font-medium">{detail.transaction.gateway}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Method</span>
                <span>{detail.transaction.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground inline-flex items-center gap-1">
                  <Globe className="h-3 w-3" /> Region
                </span>
                <span>{detail.transaction.region}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Auth Latency
                </span>
                <span className="font-mono">{detail.transaction.latencyMs} ms</span>
              </div>
            </div>

            {detail.gatewayContext && (
              <div className="rounded-xl border border-border p-3.5 space-y-1.5">
                <div className="font-semibold text-foreground">
                  {detail.gatewayContext.gateway} Health Context
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Gateway Failure Rate</span>
                  <span className="font-semibold text-[#FF6F52]">
                    {detail.gatewayContext.failureRate}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Average Latency</span>
                  <span className="font-mono">{detail.gatewayContext.avgLatencyMs} ms</span>
                </div>
              </div>
            )}

            {detail.customer && (
              <div className="rounded-xl border border-border p-3.5 space-y-1.5">
                <div className="font-semibold text-foreground">Customer Profile</div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Account</span>
                  <span className="font-medium">{detail.customer.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Organization</span>
                  <span>{detail.customer.company}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tier</span>
                  <Badge variant="outline">{detail.customer.tier}</Badge>
                </div>
              </div>
            )}

            <p className="text-[11px] text-muted-foreground italic">
              Note: This is simulated synthetic fintech telemetry. No live payment or refund action
              is connected.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};
