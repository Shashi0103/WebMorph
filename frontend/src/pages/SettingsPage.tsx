import React, { useEffect, useState } from 'react';
import { Shield, Cpu, Database, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useAppSelector } from '../store';
import { apiRequest } from '../services/api';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../components/ui/primitives';

export const SettingsPage: React.FC = () => {
  const user = useAppSelector((s) => s.auth.user);
  const aiMode = useAppSelector((s) => s.workspace.aiMode);
  const [health, setHealth] = useState<{
    status: string;
    dbMode: string;
    aiMode: string;
  } | null>(null);
  const [reseedStatus, setReseedStatus] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<typeof health>('/health')
      .then(setHealth)
      .catch(() => null);
  }, []);

  const handleReseed = async () => {
    try {
      await apiRequest('/admin/reseed', { method: 'POST' });
      setReseedStatus('Demo database reseeded successfully.');
      setTimeout(() => setReseedStatus(null), 3500);
    } catch (err) {
      setReseedStatus((err as Error).message);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" /> Account & Role Permissions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg border border-border/70 p-3">
              <div className="text-muted-foreground">Signed In As</div>
              <div className="mt-1 font-semibold text-foreground">{user?.name}</div>
              <div className="text-[11px] text-muted-foreground">{user?.email}</div>
            </div>
            <div className="rounded-lg border border-border/70 p-3">
              <div className="text-muted-foreground">RBAC Role</div>
              <div className="mt-1">
                <Badge variant="accent" className="capitalize">
                  {user?.role}
                </Badge>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                {user?.role === 'viewer'
                  ? 'Read-only analytics & adaptive exploration'
                  : user?.role === 'admin'
                    ? 'Full workspace + admin diagnostics'
                    : 'Full analytics, workflows & saved layouts'}
              </div>
            </div>
            <div className="rounded-lg border border-border/70 p-3">
              <div className="text-muted-foreground">Security Guardrails</div>
              <div className="mt-1 font-semibold text-emerald-400">Active</div>
              <div className="text-[11px] text-muted-foreground">
                Zod registry validation • Zero AI code execution
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-primary" /> AI & Backend Runtime Diagnostics
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex items-center justify-between rounded-lg border border-border/70 p-3">
            <div>
              <div className="font-semibold text-foreground">Intent & Layout Engine</div>
              <div className="text-muted-foreground">
                Uses Google Gemini structured JSON when GEMINI_API_KEY is set on the server, or deterministic Demo AI fallback.
              </div>
            </div>
            <Badge variant={aiMode === 'gemini' ? 'success' : 'accent'}>
              {aiMode === 'gemini' ? 'Gemini Active' : 'Deterministic Demo AI'}
            </Badge>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border/70 p-3">
            <div>
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5" /> Database Connection
              </div>
              <div className="text-muted-foreground">
                Mode: {health?.dbMode || 'checking...'} • Simulated Fintech Dataset
              </div>
            </div>
            <Badge variant="success">{health?.status === 'ok' ? 'Connected' : 'Checking'}</Badge>
          </div>

          {user?.role === 'admin' && (
            <div className="pt-2 flex items-center gap-3">
              <Button size="sm" variant="outline" onClick={handleReseed}>
                <RefreshCw className="h-3.5 w-3.5" /> Reset & Reseed Demo Dataset
              </Button>
              {reseedStatus && (
                <span className="text-emerald-400 inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {reseedStatus}
                </span>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
