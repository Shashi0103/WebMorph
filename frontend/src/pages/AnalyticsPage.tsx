import React, { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store';
import { fetchAllAnalytics } from '../store/analyticsSlice';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/primitives';
import { FilterPanel } from '../components/widgets/TableAndControlWidgets';
import {
  ConversionFunnel,
  FailureAnalyticsChart,
  RegionalSalesChart,
  RevenueTrendChart,
} from '../components/widgets/ChartWidgets';
import { GatewayPerformanceCard } from '../components/widgets/DiagnosticsAndWorkflowWidgets';

export const AnalyticsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((s) => s.workspace.filters);

  useEffect(() => {
    dispatch(fetchAllAnalytics({ filters }));
  }, [dispatch, filters]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Analytics Slice Controls</CardTitle>
        </CardHeader>
        <CardContent>
          <FilterPanel />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Revenue Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <RevenueTrendChart />
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Failure Analytics & Status Split</CardTitle>
          </CardHeader>
          <CardContent>
            <FailureAnalyticsChart chartMode="both" />
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Regional Revenue Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <RegionalSalesChart showTable />
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Gateway Reliability Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <GatewayPerformanceCard />
          </CardContent>
        </Card>

        <Card className="lg:col-span-12">
          <CardHeader>
            <CardTitle>Checkout Conversion Funnel</CardTitle>
          </CardHeader>
          <CardContent>
            <ConversionFunnel />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
