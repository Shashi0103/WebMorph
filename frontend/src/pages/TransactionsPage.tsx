import React, { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store';
import { fetchAllAnalytics } from '../store/analyticsSlice';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/primitives';
import {
  FilterPanel,
  TransactionDetailDrawer,
  TransactionTable,
} from '../components/widgets/TableAndControlWidgets';
import {
  FailedTransactionsCard,
  RevenueOverviewCard,
} from '../components/widgets/KpiWidgets';
import { FailureAnalyticsChart } from '../components/widgets/ChartWidgets';

export const TransactionsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((s) => s.workspace.filters);

  useEffect(() => {
    dispatch(fetchAllAnalytics({ filters, page: 1, limit: 15 }));
  }, [dispatch, filters]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Filtered Payment Volume</CardTitle>
          </CardHeader>
          <CardContent>
            <RevenueOverviewCard />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Decline & Failure Exposure</CardTitle>
          </CardHeader>
          <CardContent>
            <FailedTransactionsCard />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transaction Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <FilterPanel />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card className="xl:col-span-7">
          <CardHeader>
            <CardTitle>Simulated Transactions Ledger</CardTitle>
          </CardHeader>
          <CardContent>
            <TransactionTable pageSize={10} />
          </CardContent>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader>
            <CardTitle>Failure Reason Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <FailureAnalyticsChart chartMode="reasons" />
          </CardContent>
        </Card>
      </div>

      <TransactionDetailDrawer />
    </div>
  );
};
