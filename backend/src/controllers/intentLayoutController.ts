import { Response, NextFunction } from 'express';
import {
  AnalyzeIntentSchema,
  GenerateLayoutSchema,
  PreferencesSchema,
  SaveLayoutSchema,
  UpdateLayoutSchema,
} from '../validators/schemas.js';
import type { AuthRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { analyzeUserIntent, getModeNavigationFocus } from '../services/intentService.js';
import { planLayoutForIntent } from '../services/layoutPlannerService.js';
import { adaptLayoutToContext } from '../services/adaptationService.js';
import {
  getRegistryMetadata,
  validateAndSanitizeComponents,
} from '../services/componentRegistryService.js';
import { createWorkflowForUser } from '../services/workflowService.js';
import { getUserPreferences, updateUserPreferences } from '../services/preferenceService.js';
import { SavedLayout } from '../models/SavedLayout.js';
import { IntentHistory } from '../models/IntentHistory.js';
import { emitWorkspaceUpdate } from '../utils/socket.js';
import { env } from '../config/env.js';

export async function analyzeIntent(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const body = AnalyzeIntentSchema.parse(req.body);

    const viewport =
      body.viewport ||
      (body.viewportWidth
        ? body.viewportWidth < 640
          ? 'mobile'
          : body.viewportWidth < 1024
            ? 'tablet'
            : 'desktop'
        : 'desktop');

    const [detectedIntent, preferences] = await Promise.all([
      analyzeUserIntent(body.prompt),
      getUserPreferences(req.user.id),
    ]);

    const workflow = await createWorkflowForUser({
      userId: req.user.id,
      intent: body.prompt,
      detectedObjective: detectedIntent.objective,
      workflowType: detectedIntent.workflowType,
    });

    const activeStage = workflow.stages[workflow.currentStage] ?? null;
    const planned = planLayoutForIntent(detectedIntent.mode, detectedIntent);
    const adapted = adaptLayoutToContext(planned, {
      viewport,
      preferences,
      activeStage,
      detectedObjective: detectedIntent.objective,
    });

    await IntentHistory.create({
      userId: req.user.id,
      prompt: body.prompt,
      detectedIntent: {
        ...detectedIntent,
      },
      generatedConfiguration: {
        mode: adapted.mode,
        components: adapted.components,
        navigationFocus: adapted.navigationFocus,
      },
      explanation: adapted.explanation,
      outcome: `Transformed to ${adapted.mode} mode`,
      timestamp: new Date(),
    });

    emitWorkspaceUpdate(req.user.id, 'layout:transformed', {
      mode: adapted.mode,
      objective: detectedIntent.objective,
      aiSource: detectedIntent.aiSource,
    });

    res.json({
      aiMode: detectedIntent.aiSource === 'gemini' ? 'gemini' : 'deterministic_demo',
      geminiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
      detectedIntent,
      layout: {
        mode: adapted.mode,
        viewport: adapted.viewport,
        components: adapted.components,
        navigationFocus: adapted.navigationFocus,
      },
      workflow,
      explanation: adapted.explanation,
    });
  } catch (err) {
    next(err);
  }
}

export async function generateLayout(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const body = GenerateLayoutSchema.parse(req.body);
    const preferences = await getUserPreferences(req.user.id);

    const detectedIntent = body.detectedIntent
      ? undefined
      : await analyzeUserIntent(body.intent);

    const mode = body.mode || detectedIntent?.mode || 'overview';
    const planned = planLayoutForIntent(mode, detectedIntent);
    const adapted = adaptLayoutToContext(planned, {
      viewport: body.viewport,
      preferences,
      detectedObjective: detectedIntent?.objective || body.intent,
    });

    res.json({
      layout: {
        mode: adapted.mode,
        viewport: adapted.viewport,
        components: adapted.components,
        navigationFocus: adapted.navigationFocus || getModeNavigationFocus(mode),
      },
      explanation: adapted.explanation,
      rejectedComponents: planned.rejectedComponents,
    });
  } catch (err) {
    next(err);
  }
}

export async function getDefaultLayout(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const viewport = (req.query.viewport as 'desktop' | 'tablet' | 'mobile') || 'desktop';
    const preferences = await getUserPreferences(req.user.id);
    const mode = preferences.defaultLayoutMode || 'overview';

    const planned = planLayoutForIntent(mode);
    const adapted = adaptLayoutToContext(planned, {
      viewport,
      preferences,
      detectedObjective: 'Default enterprise fintech workspace',
    });

    res.json({
      aiMode: env.GEMINI_API_KEY?.trim() ? 'gemini' : 'deterministic_demo',
      geminiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
      layout: {
        mode: adapted.mode,
        viewport: adapted.viewport,
        components: adapted.components,
        navigationFocus: adapted.navigationFocus,
      },
      explanation: adapted.explanation,
      registry: getRegistryMetadata(),
    });
  } catch (err) {
    next(err);
  }
}

export async function listSavedLayouts(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const layouts = await SavedLayout.find({ userId: req.user.id })
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ layouts });
  } catch (err) {
    next(err);
  }
}

export async function getLayoutById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const layout = await SavedLayout.findOne({ _id: String(req.params.id), userId: req.user.id }).lean();
    if (!layout) {
      throw new AppError('Saved layout not found', 404);
    }
    res.json({ layout });
  } catch (err) {
    next(err);
  }
}

export async function saveLayout(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const body = SaveLayoutSchema.parse(req.body);
    const { validComponents, rejectedComponents } = validateAndSanitizeComponents(body.components);

    if (validComponents.length === 0) {
      throw new AppError('No valid registry components provided in layout', 400, { rejectedComponents });
    }

    if (body.isDefault) {
      await SavedLayout.updateMany({ userId: req.user.id }, { $set: { isDefault: false } });
    }

    const layout = await SavedLayout.create({
      userId: req.user.id,
      name: body.name,
      intent: body.intent,
      mode: body.mode,
      components: validComponents,
      viewportProfile: body.viewportProfile,
      isDefault: body.isDefault,
      explanationSummary: body.explanationSummary,
    });

    res.status(201).json({ layout, rejectedComponents });
  } catch (err) {
    next(err);
  }
}

export async function updateLayout(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const body = UpdateLayoutSchema.parse(req.body);
    const layout = await SavedLayout.findOne({ _id: String(req.params.id), userId: req.user.id });
    if (!layout) {
      throw new AppError('Saved layout not found', 404);
    }

    if (body.name !== undefined) layout.name = body.name;
    if (body.intent !== undefined) layout.intent = body.intent;
    if (body.mode !== undefined) layout.mode = body.mode;
    if (body.viewportProfile !== undefined) layout.viewportProfile = body.viewportProfile;
    if (body.isDefault !== undefined) {
      if (body.isDefault) {
        await SavedLayout.updateMany({ userId: req.user.id }, { $set: { isDefault: false } });
      }
      layout.isDefault = body.isDefault;
    }
    if (body.components) {
      const { validComponents } = validateAndSanitizeComponents(body.components);
      if (validComponents.length === 0) {
        throw new AppError('No valid registry components provided', 400);
      }
      layout.components = validComponents;
    }

    await layout.save();
    res.json({ layout });
  } catch (err) {
    next(err);
  }
}

export async function deleteLayout(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const deleted = await SavedLayout.findOneAndDelete({
      _id: String(req.params.id),
      userId: req.user.id,
    });
    if (!deleted) {
      throw new AppError('Saved layout not found', 404);
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}

export async function undoLayout(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const viewport = (req.body?.viewport as 'desktop' | 'tablet' | 'mobile') || 'desktop';
    const history = await IntentHistory.find({ userId: req.user.id })
      .sort({ timestamp: -1 })
      .limit(2)
      .lean();

    const preferences = await getUserPreferences(req.user.id);

    // If there are at least 2 entries, remove the latest and restore the previous one; otherwise restore default overview
    if (history.length >= 2) {
      await IntentHistory.deleteOne({ _id: history[0]._id });
      const prev = history[1];
      const prevMode = (prev.generatedConfiguration?.mode || 'overview') as
        | 'overview'
        | 'investigation'
        | 'comparison'
        | 'monitoring'
        | 'reporting';
      const planned = planLayoutForIntent(prevMode);
      const adapted = adaptLayoutToContext(planned, {
        viewport,
        preferences,
        detectedObjective: prev.detectedIntent?.objective || prev.prompt,
      });
      res.json({
        restoredFrom: 'previous_history',
        layout: {
          mode: adapted.mode,
          viewport: adapted.viewport,
          components: adapted.components,
          navigationFocus: adapted.navigationFocus,
        },
        explanation: {
          ...adapted.explanation,
          summary: `Undid latest transformation and restored ${adapted.mode} mode.`,
        },
      });
      return;
    }

    if (history.length === 1) {
      await IntentHistory.deleteOne({ _id: history[0]._id });
    }

    const planned = planLayoutForIntent('overview');
    const adapted = adaptLayoutToContext(planned, {
      viewport,
      preferences,
      detectedObjective: 'Default enterprise overview',
    });

    res.json({
      restoredFrom: 'default_overview',
      layout: {
        mode: adapted.mode,
        viewport: adapted.viewport,
        components: adapted.components,
        navigationFocus: adapted.navigationFocus,
      },
      explanation: {
        ...adapted.explanation,
        summary: 'Undid latest transformation and returned to default Overview Mode.',
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getPreferences(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const preferences = await getUserPreferences(req.user.id);
    res.json({ preferences });
  } catch (err) {
    next(err);
  }
}

export async function savePreferences(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const updates = PreferencesSchema.parse(req.body);
    const preferences = await updateUserPreferences(req.user.id, updates);
    res.json({ preferences });
  } catch (err) {
    next(err);
  }
}
