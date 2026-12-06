import React, { useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store';
import {
  clearWorkspaceError,
  fetchDefaultLayout,
  fetchWorkflowsThunk,
} from '../store/workspaceSlice';
import { fetchAllAnalytics } from '../store/analyticsSlice';
import { IntentCommandBar } from '../components/workspace/IntentCommandBar';
import { TransformationBanner } from '../components/workspace/TransformationBanner';
import { DynamicWorkspaceRenderer } from '../components/registry/DynamicWorkspaceRenderer';
import { TransactionDetailDrawer } from '../components/widgets/TableAndControlWidgets';
import { Button, Skeleton } from '../components/ui/primitives';

export const DashboardPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { components, viewport, filters, transforming, error } = useAppSelector(
    (s) => s.workspace
  );

  // Load default layout and active workflow once if empty
  useEffect(() => {
    if (components.length === 0) {
      dispatch(fetchDefaultLayout(viewport));
      dispatch(fetchWorkflowsThunk());
    }
  }, [dispatch, components.length, viewport]);

  // Reload analytics whenever filters change
  useEffect(() => {
    dispatch(fetchAllAnalytics({ filters, page: 1, limit: 12 }));
  }, [dispatch, filters]);

  return (
    <div className="space-y-4">
      <IntentCommandBar />
      <TransformationBanner />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            {error}
          </span>
          <Button variant="ghost" size="sm" onClick={() => dispatch(clearWorkspaceError())}>
            Dismiss
          </Button>
        </div>
      )}

      {transforming && components.length === 0 ? (
        <div className="grid grid-cols-12 gap-4">
          <Skeleton className="col-span-12 md:col-span-4 h-36" />
          <Skeleton className="col-span-12 md:col-span-4 h-36" />
          <Skeleton className="col-span-12 md:col-span-4 h-36" />
          <Skeleton className="col-span-12 h-64" />
        </div>
      ) : (
        <DynamicWorkspaceRenderer />
      )}

      <TransactionDetailDrawer />
    </div>
  );
};
