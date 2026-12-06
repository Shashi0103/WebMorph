import React, { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store';
import { fetchAllAnalytics } from '../store/analyticsSlice';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/primitives';
import { CustomerInsightsCard } from '../components/widgets/KpiWidgets';
import { CustomerList, FilterPanel } from '../components/widgets/TableAndControlWidgets';

export const CustomersPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((s) => s.workspace.filters);

  useEffect(() => {
    dispatch(fetchAllAnalytics({ filters }));
  }, [dispatch, filters]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <Card className="md:col-span-4">
          <CardHeader>
            <CardTitle>Retention & Inactivity Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <CustomerInsightsCard />
          </CardContent>
        </Card>
        <Card className="md:col-span-8">
          <CardHeader>
            <CardTitle>Customer Cohort Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <FilterPanel showGateway={false} showStatus={false} showDateRange={false} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Enterprise & Growth Customer Directory (Simulated)</CardTitle>
        </CardHeader>
        <CardContent>
          <CustomerList limit={50} />
        </CardContent>
      </Card>
    </div>
  );
};
