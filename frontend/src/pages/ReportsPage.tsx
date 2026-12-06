import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageSquare } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store';
import { fetchAllAnalytics } from '../store/analyticsSlice';
import { apiRequest } from '../services/api';
import { Button, Card, CardContent, CardHeader, CardTitle } from '../components/ui/primitives';
import { ReportPreview } from '../components/widgets/DiagnosticsAndWorkflowWidgets';
import { RegionalSalesChart, RevenueTrendChart } from '../components/widgets/ChartWidgets';

export const ReportsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { filters, activeWorkflow } = useAppSelector((s) => s.workspace);

  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    dispatch(fetchAllAnalytics({ filters }));
  }, [dispatch, filters]);

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/feedback', {
      method: 'POST',
      body: JSON.stringify({
        workflowId: activeWorkflow?._id,
        rating,
        comments,
      }),
    });
    setSubmitted(true);
    setComments('');
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Monthly & Executive Revenue Report</CardTitle>
        </CardHeader>
        <CardContent>
          <ReportPreview />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Monthly Revenue Trajectory</CardTitle>
          </CardHeader>
          <CardContent>
            <RevenueTrendChart />
          </CardContent>
        </Card>
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Regional Attribution Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <RegionalSalesChart showTable />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" /> Adaptive Workspace Feedback
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitFeedback} className="space-y-3 max-w-xl text-xs">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Helpfulness rating:</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={`h-7 w-7 rounded-md border font-semibold ${
                    rating >= n
                      ? 'border-primary bg-primary/20 text-primary'
                      : 'border-border text-muted-foreground'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Share notes on how well MorphUI adapted to this reporting workflow..."
              rows={3}
              className="w-full rounded-lg border border-input bg-background/70 p-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="flex items-center gap-3">
              <Button type="submit" size="sm">
                Submit Feedback
              </Button>
              {submitted && (
                <span className="text-emerald-400 inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Saved to MongoDB
                </span>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
