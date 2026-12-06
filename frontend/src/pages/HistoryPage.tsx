import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Clock, Cpu, Layers } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store';
import {
  analyzeIntentThunk,
  fetchHistoryThunk,
  fetchWorkflowsThunk,
  setActiveWorkflowLocal,
} from '../store/workspaceSlice';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../components/ui/primitives';

export const HistoryPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { history, workflows, viewport } = useAppSelector((s) => s.workspace);

  useEffect(() => {
    dispatch(fetchHistoryThunk());
    dispatch(fetchWorkflowsThunk());
  }, [dispatch]);

  const handleReplayIntent = async (prompt: string) => {
    await dispatch(analyzeIntentThunk({ prompt, viewport }));
    navigate('/');
  };

  const handleReopenWorkflow = async (wfId: string) => {
    const wf = workflows.find((w) => w._id === wfId);
    if (!wf) return;
    dispatch(setActiveWorkflowLocal(wf));
    await dispatch(analyzeIntentThunk({ prompt: wf.intent, viewport }));
    navigate('/');
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Active & Past Workflows</CardTitle>
        </CardHeader>
        <CardContent>
          {workflows.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4">
              No workflows recorded yet. Submit an intent on the Dashboard to start one.
            </p>
          ) : (
            <div className="space-y-2.5">
              {workflows.map((wf) => (
                <div
                  key={wf._id}
                  className="rounded-lg border border-border/70 bg-background/50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-foreground">{wf.detectedObjective}</span>
                      <Badge variant={wf.status === 'completed' ? 'success' : 'accent'}>
                        {wf.status}
                      </Badge>
                      <Badge variant="outline">
                        Stage {wf.currentStage + 1}/{wf.stages.length}
                      </Badge>
                    </div>
                    <div className="text-muted-foreground">Prompt: “{wf.intent}”</div>
                    <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Updated {new Date(wf.updatedAt).toLocaleString()}
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => handleReopenWorkflow(wf._id)}>
                    <Play className="h-3.5 w-3.5" /> Reopen Workflow
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Intent Transformation History</CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4">No transformation history yet.</p>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <div
                  key={item._id}
                  className="rounded-lg border border-border/70 bg-background/50 p-3.5 space-y-2 text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="font-semibold text-foreground">“{item.prompt}”</div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="accent" className="capitalize">
                        <Layers className="h-3 w-3" /> {item.detectedIntent?.mode}
                      </Badge>
                      <Badge variant="outline">
                        <Cpu className="h-3 w-3" />{' '}
                        {item.detectedIntent?.aiSource === 'gemini' ? 'Gemini' : 'Demo AI'}
                      </Badge>
                    </div>
                  </div>

                  <p className="text-muted-foreground">{item.explanation?.summary}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/40 text-[11px] text-muted-foreground">
                    <span>
                      Task: {item.detectedIntent?.taskType} • Outcome: {item.outcome || 'Adapted'} •{' '}
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleReplayIntent(item.prompt)}
                    >
                      <Play className="h-3 w-3" /> Replay Layout
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
