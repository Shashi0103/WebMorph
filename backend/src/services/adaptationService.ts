import type { AdaptiveMode, UserPreferences } from '../models/User.js';
import type { LayoutComponentConfig } from '../models/SavedLayout.js';
import type { WorkflowStage } from '../models/Workflow.js';
import {
  COMPONENT_REGISTRY,
  isAllowedComponent,
  type AllowedComponentName,
} from './componentRegistryService.js';
import type { PlannedLayout } from './layoutPlannerService.js';

export type ViewportProfile = 'desktop' | 'tablet' | 'mobile';

export interface AdaptationContext {
  viewport: ViewportProfile;
  preferences?: Partial<UserPreferences>;
  activeStage?: WorkflowStage | null;
  detectedObjective?: string;
}

export interface UIExplanation {
  summary: string;
  detectedIntent: string;
  selectedMode: AdaptiveMode;
  selectedComponents: string[];
  deprioritizedComponents: string[];
  workflowStage?: string;
  prioritizationReasons: Array<{ component: string; reason: string }>;
  userOverrideApplied: boolean;
  overrideDetails: string[];
}

export interface AdaptedLayoutResult {
  mode: AdaptiveMode;
  viewport: ViewportProfile;
  components: LayoutComponentConfig[];
  navigationFocus: string;
  explanation: UIExplanation;
}

export function adaptLayoutToContext(
  planned: PlannedLayout,
  context: AdaptationContext
): AdaptedLayoutResult {
  const prefs = context.preferences ?? {};
  const pinnedSet = new Set(prefs.pinnedWidgets ?? []);
  const hiddenSet = new Set(prefs.hiddenWidgets ?? []);
  const customOrder = prefs.widgetOrder ?? [];
  const widgetSizes = prefs.widgetSizes ?? {};
  const overrideDetails: string[] = [];
  let userOverrideApplied = false;

  // Deep clone components so we never mutate template
  let components: LayoutComponentConfig[] = planned.components.map((c) => ({
    ...c,
    props: { ...(c.props ?? {}) },
  }));

  // 1. Apply workflow stage focus if an active stage exists
  if (context.activeStage && context.activeStage.focusComponents.length > 0) {
    const focusSet = new Set(context.activeStage.focusComponents);
    components.forEach((comp) => {
      if (comp.component === 'WorkflowProgress') {
        comp.order = -100;
        comp.priority = 'critical';
        comp.visible = true;
      } else if (focusSet.has(comp.component)) {
        comp.priority = 'critical';
        comp.order -= 20;
        comp.props.highlight = true;
        comp.reason = `Prioritized for stage "${context.activeStage?.title}"`;
      }
    });

    // Ensure every stage focus component is present in the layout
    for (const focusName of context.activeStage.focusComponents) {
      if (!components.some((c) => c.component === focusName) && isAllowedComponent(focusName)) {
        const def = COMPONENT_REGISTRY[focusName];
        components.push({
          id: focusName,
          component: focusName,
          order: -10,
          priority: 'critical',
          visible: true,
          colSpan: def.defaultColSpan,
          props: { highlight: true },
          reason: `Injected for stage "${context.activeStage.title}"`,
        });
      }
    }
  }

  // 2. Enforce pinned widgets (AI cannot hide or drop pinned widgets)
  for (const pinnedName of pinnedSet) {
    if (!isAllowedComponent(pinnedName)) continue;
    const existing = components.find((c) => c.component === pinnedName || c.id === pinnedName);
    if (existing) {
      if (!existing.visible) {
        existing.visible = true;
        userOverrideApplied = true;
        overrideDetails.push(`Restored pinned widget ${pinnedName}`);
      }
      existing.pinned = true;
      // Keep pinned widgets high priority so AI doesn't bury them
      if (existing.priority === 'low') {
        existing.priority = 'high';
        existing.order = Math.min(existing.order, 2);
        userOverrideApplied = true;
        overrideDetails.push(`Protected priority of pinned widget ${pinnedName}`);
      }
    } else {
      const def = COMPONENT_REGISTRY[pinnedName as AllowedComponentName];
      components.unshift({
        id: pinnedName,
        component: pinnedName,
        order: 0,
        priority: 'high',
        visible: true,
        colSpan: def.defaultColSpan,
        pinned: true,
        props: {},
        reason: 'Restored because user pinned this widget',
      });
      userOverrideApplied = true;
      overrideDetails.push(`Added user-pinned widget ${pinnedName}`);
    }
  }

  // 3. Enforce user-hidden widgets (unless pinned, pin wins over hide)
  components.forEach((comp) => {
    if (hiddenSet.has(comp.component) && !pinnedSet.has(comp.component)) {
      if (comp.visible) {
        comp.visible = false;
        userOverrideApplied = true;
        overrideDetails.push(`Hid ${comp.component} per user preference`);
      }
    }
  });

  // 4. Enforce user resize choices
  components.forEach((comp) => {
    const sizePref = widgetSizes[comp.id] || widgetSizes[comp.component];
    if (sizePref) {
      comp.size = sizePref;
      if (sizePref === 'expanded') comp.colSpan = 12;
      else if (sizePref === 'compact') comp.colSpan = Math.max(4, Math.min(comp.colSpan, 4));
      else if (sizePref === 'standard') {
        const def = COMPONENT_REGISTRY[comp.component as AllowedComponentName];
        if (def) comp.colSpan = def.defaultColSpan;
      }
      userOverrideApplied = true;
      overrideDetails.push(`Applied custom "${sizePref}" size to ${comp.component}`);
    }
  });

  // 5. Enforce custom drag-and-drop ordering if present
  if (customOrder.length > 0) {
    const orderMap = new Map(customOrder.map((id, idx) => [id, idx]));
    components.sort((a, b) => {
      const idxA = orderMap.get(a.id) ?? orderMap.get(a.component);
      const idxB = orderMap.get(b.id) ?? orderMap.get(b.component);
      if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
      if (idxA !== undefined) return -1;
      if (idxB !== undefined) return 1;
      return a.order - b.order;
    });
    userOverrideApplied = true;
    overrideDetails.push('Applied custom user widget ordering');
  } else {
    components.sort((a, b) => a.order - b.order);
  }

  // 6. Accessibility protections: ensure FilterPanel stays usable when highContrast or largerText is enabled
  if (prefs.highContrast || prefs.largerText) {
    const filterComp = components.find((c) => c.component === 'FilterPanel');
    if (filterComp && !filterComp.visible) {
      filterComp.visible = true;
    }
  }

  // 7. Apply viewport constraints (task intent drives selection, viewport adapts grid)
  components = components.map((comp, idx) => {
    let colSpan = comp.colSpan;
    const props = { ...comp.props };

    if (context.viewport === 'mobile') {
      colSpan = 12;
      props.compact = true;
    } else if (context.viewport === 'tablet') {
      colSpan = colSpan >= 8 ? 12 : 6;
    }

    return {
      ...comp,
      order: idx,
      colSpan,
      props,
    };
  });

  const visibleComponents = components.filter((c) => c.visible);
  const selectedNames = visibleComponents.map((c) => c.component);
  const topNames = visibleComponents
    .slice(0, 2)
    .map((c) => COMPONENT_REGISTRY[c.component as AllowedComponentName]?.label || c.component);

  const deprioritizedLabels = planned.deprioritizedComponents
    .slice(0, 3)
    .map((name) => COMPONENT_REGISTRY[name as AllowedComponentName]?.label || name);

  const objectiveText = context.detectedObjective || `${planned.mode} analysis`;
  const summary =
    topNames.length > 0
      ? `We prioritized ${topNames.join(' and ')} for ${objectiveText}.${
          deprioritizedLabels.length > 0
            ? ` ${deprioritizedLabels.join(', ')} ${deprioritizedLabels.length === 1 ? 'was' : 'were'} deprioritized.`
            : ''
        }${userOverrideApplied ? ' Your saved preferences and pins were preserved.' : ''}`
      : `Workspace adapted to ${planned.mode} mode.`;

  const explanation: UIExplanation = {
    summary,
    detectedIntent: objectiveText,
    selectedMode: planned.mode,
    selectedComponents: selectedNames,
    deprioritizedComponents: planned.deprioritizedComponents,
    workflowStage: context.activeStage?.title,
    prioritizationReasons: visibleComponents.slice(0, 6).map((c) => ({
      component: c.component,
      reason: c.reason || `Ranked #${c.order + 1} (${c.priority} priority) in ${planned.mode} mode`,
    })),
    userOverrideApplied,
    overrideDetails,
  };

  return {
    mode: planned.mode,
    viewport: context.viewport,
    components,
    navigationFocus: planned.navigationFocus,
    explanation,
  };
}
