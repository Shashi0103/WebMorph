import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  Legend,
} from 'recharts';
import { useAppSelector } from '../../store';
import { Badge, Skeleton } from '../ui/primitives';

const CHART_COLORS = ['#EA4C2B', '#E59A3C', '#5C9B7A', '#87B89D', '#D97254', '#A3B899'];

const TOOLTIP_STYLE = {
  backgroundColor: '#121E18',
  border: '1px solid #2A4236',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#F4EFE6',
};

export const FailureAnalyticsChart: React.FC<{
  chartMode?: 'reasons' | 'status_split' | 'both';
  topN?: number;
}> = ({ chartMode = 'reasons', topN = 6 }) => {
  const { failures, loading } = useAppSelector((s) => s.analytics);
  const [view, setView] = useState<'reasons' | 'status_split'>(
    chartMode === 'status_split' ? 'status_split' : 'reasons'
  );

  if (loading && !failures) {
    return <Skeleton className="h-64 w-full" />;
  }

  const reasons = (failures?.topReasons || []).slice(0, topN);
  const daily = (failures?.dailySeries || []).slice(-14);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs text-muted-foreground">
          {view === 'reasons'
            ? `Top ${reasons.length} decline reasons across ${failures?.totalFailed ?? 0} failed payments`
            : 'Succeeded vs. Failed transactions (recent 14 active days)'}
        </div>
        <div className="flex rounded-lg bg-muted/60 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setView('reasons')}
            className={`px-2 py-1 rounded-md font-medium ${
              view === 'reasons' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
            }`}
          >
            Top Reasons
          </button>
          <button
            type="button"
            onClick={() => setView('status_split')}
            className={`px-2 py-1 rounded-md font-medium ${
              view === 'status_split' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
            }`}
          >
            Success vs Failed
          </button>
        </div>
      </div>

      {view === 'reasons' ? (
        reasons.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-xs text-muted-foreground">
            No failed transactions match the current filters.
          </div>
        ) : (
          <div className="h-60 w-full" role="img" aria-label="Top payment failure reasons chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reasons} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(214,209,194,0.12)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#B5B0A3' }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="reason"
                  width={135}
                  tick={{ fontSize: 11, fill: '#F4EFE6' }}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value: unknown, _name: unknown, item: { payload?: { amount?: number; percentage?: number } }) => [
                    `${value} declines ($${(item?.payload?.amount ?? 0).toLocaleString()} • ${item?.payload?.percentage ?? 0}%)`,
                    'Failures',
                  ]}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {reasons.map((_, index) => (
                    <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )
      ) : (
        <div className="h-60 w-full" role="img" aria-label="Succeeded versus failed transactions chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 5, right: 15, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(214,209,194,0.12)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#B5B0A3' }} tickFormatter={(v) => String(v).slice(5)} />
              <YAxis tick={{ fontSize: 11, fill: '#B5B0A3' }} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="succeeded" name="Succeeded" fill="#589E78" radius={[4, 4, 0, 0]} />
              <Bar dataKey="failed" name="Failed" fill="#EA4C2B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export const RevenueTrendChart: React.FC = () => {
  const { revenue, loading } = useAppSelector((s) => s.analytics);
  const series = revenue?.dailyRevenue || [];

  if (loading && !revenue) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="space-y-2">
      <div className="text-xs text-muted-foreground">
        Daily settled USD revenue across filtered transactions
      </div>
      {series.length === 0 ? (
        <div className="h-56 flex items-center justify-center text-xs text-muted-foreground">
          No revenue data for the selected filters.
        </div>
      ) : (
        <div className="h-60 w-full" role="img" aria-label="Revenue over time area chart">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 10, right: 15, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id="morphRevGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#66A684" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#66A684" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(214,209,194,0.12)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#B5B0A3' }} tickFormatter={(v) => String(v).slice(5)} />
              <YAxis tick={{ fontSize: 11, fill: '#B5B0A3' }} tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value: unknown) => [`$${Number(value).toLocaleString()}`, 'Revenue']}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#66A684"
                strokeWidth={2}
                activeDot={{ r: 5, fill: '#EA4C2B', stroke: '#F4EFE6', strokeWidth: 2 }}
                fillOpacity={1}
                fill="url(#morphRevGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export const RegionalSalesChart: React.FC<{ showTable?: boolean }> = ({ showTable = true }) => {
  const { revenue, loading } = useAppSelector((s) => s.analytics);
  const regions = revenue?.regionalBreakdown || [];

  if (loading && !revenue) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="space-y-3">
      <div className="h-52 w-full" role="img" aria-label="Regional sales comparison bar chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={regions} margin={{ top: 8, right: 15, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(214,209,194,0.12)" />
            <XAxis dataKey="region" tick={{ fontSize: 11, fill: '#F4EFE6' }} />
            <YAxis tick={{ fontSize: 11, fill: '#B5B0A3' }} tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(value: unknown) => [`$${Number(value).toLocaleString()}`, 'Settled Revenue']}
            />
            <Bar dataKey="revenue" radius={[6, 6, 0, 0]}>
              {regions.map((_, idx) => (
                <Cell key={idx} fill={idx === 0 ? '#EA4C2B' : '#5C9B7A'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {showTable && regions.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/60 text-muted-foreground text-left">
                <th className="py-1.5 font-medium">Region</th>
                <th className="py-1.5 font-medium text-right">Revenue</th>
                <th className="py-1.5 font-medium text-right">Orders</th>
                <th className="py-1.5 font-medium text-right">AOV</th>
                <th className="py-1.5 font-medium text-right">Fail Rate</th>
              </tr>
            </thead>
            <tbody>
              {regions.map((r) => (
                <tr key={r.region} className="border-b border-border/40 last:border-0">
                  <td className="py-1.5 font-medium">{r.region}</td>
                  <td className="py-1.5 text-right font-mono">${r.revenue.toLocaleString()}</td>
                  <td className="py-1.5 text-right">{r.orders}</td>
                  <td className="py-1.5 text-right font-mono">${r.avgOrderValue.toFixed(0)}</td>
                  <td className="py-1.5 text-right">
                    <Badge variant={r.failureRate > 15 ? 'danger' : 'outline'}>
                      {r.failureRate}%
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const ConversionFunnel: React.FC = () => {
  const { overview, loading } = useAppSelector((s) => s.analytics);
  const funnel = overview?.conversionFunnel || [];

  if (loading && !overview) {
    return <Skeleton className="h-56 w-full" />;
  }

  return (
    <div className="space-y-3 py-1">
      <div className="text-xs text-muted-foreground">
        Payment authorization & settlement conversion across checkout funnel
      </div>
      <div className="space-y-2.5">
        {funnel.map((step, idx) => (
          <div key={step.stage} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">
                {idx + 1}. {step.stage}
              </span>
              <span className="font-mono text-muted-foreground">
                {step.count} ({step.rate}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-muted/60 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#3D6E55] via-[#5C9B7A] to-[#EA4C2B] transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(4, step.rate))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
