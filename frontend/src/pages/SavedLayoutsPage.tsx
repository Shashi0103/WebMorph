import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Trash2, RotateCcw, GitCompare, LayoutGrid } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store';
import {
  deleteSavedLayoutThunk,
  fetchSavedLayoutsThunk,
  restoreSavedLayoutLocal,
} from '../store/workspaceSlice';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../components/ui/primitives';
import type { SavedLayout } from '../types/morphui';

export const SavedLayoutsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { savedLayouts, components: currentComponents, mode: currentMode } = useAppSelector(
    (s) => s.workspace
  );
  const userRole = useAppSelector((s) => s.auth.user?.role);
  const [compareTarget, setCompareTarget] = useState<SavedLayout | null>(null);

  useEffect(() => {
    dispatch(fetchSavedLayoutsThunk());
  }, [dispatch]);

  const handleRestore = (layout: SavedLayout) => {
    dispatch(restoreSavedLayoutLocal(layout));
    navigate('/');
  };

  const handleDelete = async (id: string) => {
    await dispatch(deleteSavedLayoutThunk(id));
    if (compareTarget?._id === id) setCompareTarget(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-base font-semibold">Your Saved Adaptive Layouts</h2>
          <p className="text-xs text-muted-foreground">
            Restore custom widget arrangements or compare them against your active workspace.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/')}>
          Back to Dashboard
        </Button>
      </div>

      {compareTarget && (
        <Card className="border-primary/40">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-primary" /> Layout Comparison: Active ({currentMode}) vs “{compareTarget.name}” ({compareTarget.mode})
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setCompareTarget(null)}>
              Close
            </Button>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg border border-border p-3 space-y-1.5">
              <div className="font-semibold">Current Active Widgets ({currentComponents.filter((c) => c.visible).length})</div>
              <div className="flex flex-wrap gap-1.5">
                {currentComponents
                  .filter((c) => c.visible)
                  .map((c) => (
                    <Badge key={c.id} variant="outline">
                      {c.order + 1}. {c.component} ({c.colSpan} cols)
                    </Badge>
                  ))}
              </div>
            </div>
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-1.5">
              <div className="font-semibold">Saved “{compareTarget.name}” ({compareTarget.components.filter((c) => c.visible).length})</div>
              <div className="flex flex-wrap gap-1.5">
                {compareTarget.components
                  .filter((c) => c.visible)
                  .map((c) => (
                    <Badge key={c.id} variant="accent">
                      {c.order + 1}. {c.component} ({c.colSpan} cols)
                    </Badge>
                  ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {savedLayouts.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-xs text-muted-foreground space-y-2">
            <Bookmark className="h-8 w-8 mx-auto opacity-50" />
            <p>No saved layouts yet. Click “Save Layout” on the Dashboard command bar to save one.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {savedLayouts.map((layout) => (
            <Card key={layout._id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-sm">{layout.name}</CardTitle>
                  <Badge variant="accent" className="capitalize">
                    {layout.mode}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{layout.intent}</p>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5 space-y-1.5">
                  <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                    <LayoutGrid className="h-3 w-3" /> Widget Preview (
                    {layout.components.filter((c) => c.visible).length} visible)
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    {layout.components
                      .filter((c) => c.visible)
                      .slice(0, 6)
                      .map((c) => (
                        <div
                          key={c.id}
                          style={{ gridColumn: `span ${Math.max(3, Math.min(12, c.colSpan))} / span ${Math.max(3, Math.min(12, c.colSpan))}` }}
                          className="rounded bg-primary/15 border border-primary/25 px-1.5 py-1 text-[10px] truncate text-foreground"
                          title={c.component}
                        >
                          {c.component.replace(/(Card|Chart|Panel)$/, '')}
                        </div>
                      ))}
                  </div>
                </div>

                <div className="text-[11px] text-muted-foreground">
                  Saved {new Date(layout.createdAt).toLocaleDateString()} • Profile:{' '}
                  <span className="capitalize">{layout.viewportProfile}</span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button size="sm" className="flex-1" onClick={() => handleRestore(layout)}>
                    <RotateCcw className="h-3.5 w-3.5" /> Restore
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCompareTarget(layout)}
                    title="Compare with active layout"
                  >
                    <GitCompare className="h-3.5 w-3.5" />
                  </Button>
                  {userRole !== 'viewer' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(layout._id)}
                      aria-label={`Delete ${layout.name}`}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
