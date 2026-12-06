import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Pin,
  PinOff,
  EyeOff,
  Eye,
  GripVertical,
  Maximize2,
  Minimize2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store';
import {
  reorderComponentsLocal,
  resizeComponentLocal,
  togglePinLocal,
  toggleVisibilityLocal,
} from '../../store/workspaceSlice';
import { updatePreferencesThunk } from '../../store/authSlice';
import { resolveSafeComponent } from './componentRegistry';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../ui/primitives';
import type { LayoutComponentConfig } from '../../types/morphui';

function getColSpanClass(colSpan: number, viewport: string): string {
  if (viewport === 'mobile') return 'col-span-12';
  if (viewport === 'tablet') {
    return colSpan >= 8 ? 'col-span-12' : 'col-span-12 md:col-span-6';
  }
  const clamped = Math.min(12, Math.max(3, colSpan));
  const map: Record<number, string> = {
    3: 'col-span-12 md:col-span-6 xl:col-span-3',
    4: 'col-span-12 md:col-span-6 xl:col-span-4',
    5: 'col-span-12 md:col-span-6 xl:col-span-5',
    6: 'col-span-12 lg:col-span-6',
    7: 'col-span-12 lg:col-span-7',
    8: 'col-span-12 lg:col-span-8',
    9: 'col-span-12 lg:col-span-9',
    10: 'col-span-12 lg:col-span-10',
    11: 'col-span-12 lg:col-span-11',
    12: 'col-span-12',
  };
  return map[clamped] || 'col-span-12 lg:col-span-6';
}

export const DynamicWorkspaceRenderer: React.FC = () => {
  const dispatch = useAppDispatch();
  const { components, viewport } = useAppSelector((s) => s.workspace);
  const prefs = useAppSelector((s) => s.auth.user?.preferences);
  const reducedMotion = Boolean(prefs?.reducedMotion);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const visibleComponents = components.filter((c) => c.visible);
  const hiddenComponents = components.filter((c) => !c.visible);

  const handleTogglePin = async (comp: LayoutComponentConfig) => {
    dispatch(togglePinLocal(comp.id));
    const currentPins = new Set(prefs?.pinnedWidgets ?? []);
    if (comp.pinned || currentPins.has(comp.component)) {
      currentPins.delete(comp.component);
    } else {
      currentPins.add(comp.component);
    }
    await dispatch(updatePreferencesThunk({ pinnedWidgets: Array.from(currentPins) }));
  };

  const handleHide = async (comp: LayoutComponentConfig) => {
    dispatch(toggleVisibilityLocal({ id: comp.id, visible: false }));
    const currentHidden = new Set(prefs?.hiddenWidgets ?? []);
    currentHidden.add(comp.component);
    await dispatch(updatePreferencesThunk({ hiddenWidgets: Array.from(currentHidden) }));
  };

  const handleRestore = async (comp: LayoutComponentConfig) => {
    dispatch(toggleVisibilityLocal({ id: comp.id, visible: true }));
    const nextHidden = (prefs?.hiddenWidgets ?? []).filter((h) => h !== comp.component);
    await dispatch(updatePreferencesThunk({ hiddenWidgets: nextHidden }));
  };

  const handleResizeCycle = async (comp: LayoutComponentConfig) => {
    const nextSize: 'compact' | 'standard' | 'expanded' =
      comp.size === 'expanded' ? 'compact' : comp.size === 'compact' ? 'standard' : 'expanded';
    const nextSpan = nextSize === 'expanded' ? 12 : nextSize === 'compact' ? 4 : 6;
    dispatch(resizeComponentLocal({ id: comp.id, size: nextSize, colSpan: nextSpan }));
    await dispatch(
      updatePreferencesThunk({
        widgetSizes: { ...(prefs?.widgetSizes ?? {}), [comp.component]: nextSize },
      })
    );
  };

  const handleMove = async (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= components.length) return;
    dispatch(reorderComponentsLocal({ fromIndex, toIndex }));
    const next = [...components];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    await dispatch(updatePreferencesThunk({ widgetOrder: next.map((c) => c.component) }));
  };

  return (
    <div className="space-y-4">
      {hiddenComponents.length > 0 && (
        <div className="rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground font-medium">Hidden widgets:</span>
          {hiddenComponents.map((hc) => (
            <Button
              key={hc.id}
              variant="outline"
              size="sm"
              onClick={() => handleRestore(hc)}
              className="h-7 text-[11px]"
            >
              <Eye className="h-3 w-3" /> Restore {hc.component}
            </Button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-12 gap-4" data-testid="dynamic-workspace-grid">
        {visibleComponents.map((comp) => {
          const resolved = resolveSafeComponent(comp.component, comp.props);
          if (!resolved.valid) {
            return null;
          }

          const fullIndex = components.findIndex((c) => c.id === comp.id);
          const title = (comp.props?.title as string) || resolved.entry.label;
          const isHighlighted = Boolean(comp.props?.highlight) || comp.priority === 'critical';

          return (
            <motion.div
              key={comp.id}
              layout={!reducedMotion}
              transition={{ duration: reducedMotion ? 0 : 0.22, ease: 'easeOut' }}
              draggable
              onDragStart={() => setDragIndex(fullIndex)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== fullIndex) {
                  handleMove(dragIndex, fullIndex);
                }
                setDragIndex(null);
              }}
              className={getColSpanClass(comp.colSpan, viewport)}
              data-component-id={comp.component}
            >
              <Card
                className={`h-full flex flex-col ${
                  comp.pinned
                    ? 'border-[#EA4C2B]/60 ring-1 ring-[#EA4C2B]/25'
                    : isHighlighted
                      ? 'border-[#EA4C2B]/35 shadow-md'
                      : 'border-border/75'
                }`}
              >
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-2.5 border-b border-border/40">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="cursor-grab text-muted-foreground hover:text-foreground hidden sm:inline"
                      title="Drag to reorder widget"
                    >
                      <GripVertical className="h-3.5 w-3.5" />
                    </span>
                    <CardTitle className="truncate">{title}</CardTitle>
                    {comp.pinned && (
                      <Badge variant="accent" className="text-[10px]">
                        Pinned
                      </Badge>
                    )}
                    {comp.priority === 'critical' && !comp.pinned && (
                      <Badge variant="outline" className="text-[10px] hidden sm:inline-flex">
                        Priority
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMove(fullIndex, fullIndex - 1)}
                      disabled={fullIndex <= 0}
                      aria-label={`Move ${title} up`}
                      title="Move widget earlier"
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(fullIndex, fullIndex + 1)}
                      disabled={fullIndex >= components.length - 1}
                      aria-label={`Move ${title} down`}
                      title="Move widget later"
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResizeCycle(comp)}
                      aria-label={`Resize ${title}`}
                      title={`Resize widget (current: ${comp.size || 'standard'})`}
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                    >
                      {comp.colSpan >= 12 ? (
                        <Minimize2 className="h-3.5 w-3.5" />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePin(comp)}
                      aria-label={comp.pinned ? `Unpin ${title}` : `Pin ${title}`}
                      title={
                        comp.pinned
                          ? 'Unpin widget'
                          : 'Pin widget so AI cannot hide or move it'
                      }
                      className={`p-1 rounded hover:bg-muted ${
                        comp.pinned ? 'text-[#FF6F52]' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {comp.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                    </button>
                    {!comp.pinned && (
                      <button
                        type="button"
                        onClick={() => handleHide(comp)}
                        aria-label={`Hide ${title}`}
                        title="Hide widget"
                        className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-rose-400"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="pt-3 flex-1">
                  {resolved.entry.render(resolved.props)}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
