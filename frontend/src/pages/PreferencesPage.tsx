import React, { useState } from 'react';
import { Accessibility, CheckCircle2, PinOff, Eye, Sliders } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store';
import { updatePreferencesThunk } from '../store/authSlice';
import { fetchDefaultLayout, setAdaptiveEnabled } from '../store/workspaceSlice';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../components/ui/primitives';
import type { AdaptiveMode } from '../types/morphui';

export const PreferencesPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const prefs = useAppSelector((s) => s.auth.user?.preferences);
  const viewport = useAppSelector((s) => s.workspace.viewport);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!prefs) return null;

  const update = async (patch: Partial<typeof prefs>) => {
    if (patch.adaptiveMode !== undefined) {
      dispatch(setAdaptiveEnabled(patch.adaptiveMode));
    }
    if (patch.theme) {
      localStorage.setItem('morphui_theme', patch.theme);
    }
    await dispatch(updatePreferencesThunk(patch));
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {savedNotice && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> Preferences saved to MongoDB and applied immediately.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Accessibility className="h-4 w-4 text-primary" /> Accessibility & Visual Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          {[
            {
              key: 'reducedMotion' as const,
              label: 'Reduced Motion',
              desc: 'Disables Framer Motion layout transitions and CSS animations.',
              value: prefs.reducedMotion,
            },
            {
              key: 'highContrast' as const,
              label: 'High Contrast Mode',
              desc: 'Increases border visibility, foreground contrast, and focus ring clarity.',
              value: prefs.highContrast,
            },
            {
              key: 'largerText' as const,
              label: 'Larger Text Scaling',
              desc: 'Scales base typography to 18px for improved readability across tables and charts.',
              value: prefs.largerText,
            },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 rounded-lg border border-border/70 p-3"
            >
              <div>
                <div className="font-semibold text-foreground">{item.label}</div>
                <div className="text-muted-foreground">{item.desc}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={item.value}
                aria-label={item.label}
                onClick={() => update({ [item.key]: !item.value })}
                className={`h-6 w-11 rounded-full transition-colors p-0.5 ${
                  item.value ? 'bg-primary' : 'bg-muted'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white transition-transform ${
                    item.value ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}

          <div className="flex items-center justify-between gap-4 rounded-lg border border-border/70 p-3">
            <div>
              <div className="font-semibold text-foreground">Interface Theme</div>
              <div className="text-muted-foreground">
                Choose between refined dark-first navy or crisp enterprise light mode.
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={prefs.theme === 'dark' ? 'default' : 'outline'}
                onClick={() => update({ theme: 'dark' })}
              >
                Dark
              </Button>
              <Button
                size="sm"
                variant={prefs.theme === 'light' ? 'default' : 'outline'}
                onClick={() => update({ theme: 'light' })}
              >
                Light
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-primary" /> Adaptive Engine & Widget Overrides
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="flex items-center justify-between gap-4 rounded-lg border border-border/70 p-3">
            <div>
              <div className="font-semibold text-foreground">Default Adaptive Mode</div>
              <div className="text-muted-foreground">
                Allow MorphUI to automatically restructure layouts on intent submission.
              </div>
            </div>
            <Button
              size="sm"
              variant={prefs.adaptiveMode ? 'default' : 'outline'}
              onClick={() => update({ adaptiveMode: !prefs.adaptiveMode })}
            >
              {prefs.adaptiveMode ? 'Adaptive Enabled' : 'Manual Mode'}
            </Button>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-lg border border-border/70 p-3">
            <div>
              <div className="font-semibold text-foreground">Default Starting Mode</div>
              <div className="text-muted-foreground">Mode loaded when opening the workspace.</div>
            </div>
            <select
              aria-label="Default starting layout mode"
              value={prefs.defaultLayoutMode}
              onChange={(e) => update({ defaultLayoutMode: e.target.value as AdaptiveMode })}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs"
            >
              <option value="overview">Overview</option>
              <option value="investigation">Investigation</option>
              <option value="comparison">Comparison</option>
              <option value="monitoring">Monitoring</option>
              <option value="reporting">Reporting</option>
            </select>
          </div>

          <div className="rounded-lg border border-border/70 p-3 space-y-2">
            <div className="font-semibold text-foreground">
              Pinned Widgets ({prefs.pinnedWidgets?.length ?? 0})
            </div>
            <p className="text-muted-foreground">
              AI cannot hide or demote pinned widgets during adaptive transformations.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(prefs.pinnedWidgets ?? []).map((w) => (
                <Badge key={w} variant="accent" className="gap-1.5">
                  {w}
                  <button
                    type="button"
                    onClick={() =>
                      update({ pinnedWidgets: prefs.pinnedWidgets.filter((x) => x !== w) })
                    }
                    aria-label={`Unpin ${w}`}
                  >
                    <PinOff className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              {(prefs.pinnedWidgets?.length ?? 0) === 0 && (
                <span className="text-muted-foreground">No pinned widgets.</span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-border/70 p-3 space-y-2">
            <div className="font-semibold text-foreground">
              Hidden Widgets ({prefs.hiddenWidgets?.length ?? 0})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(prefs.hiddenWidgets ?? []).map((w) => (
                <Button
                  key={w}
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    update({ hiddenWidgets: prefs.hiddenWidgets.filter((x) => x !== w) })
                  }
                >
                  <Eye className="h-3 w-3" /> Restore {w}
                </Button>
              ))}
              {(prefs.hiddenWidgets?.length ?? 0) === 0 && (
                <span className="text-muted-foreground">No hidden widgets.</span>
              )}
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await update({ pinnedWidgets: [], hiddenWidgets: [], widgetOrder: [], widgetSizes: {} });
              await dispatch(fetchDefaultLayout(viewport));
            }}
          >
            Reset All Widget Overrides
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
