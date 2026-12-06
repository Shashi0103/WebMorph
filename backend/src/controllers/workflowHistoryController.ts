import { Response, NextFunction } from 'express';
import type { AuthRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { Workflow } from '../models/Workflow.js';
import { IntentHistory } from '../models/IntentHistory.js';
import { Feedback } from '../models/Feedback.js';
import {
  CreateWorkflowSchema,
  FeedbackSchema,
  UpdateWorkflowStageSchema,
} from '../validators/schemas.js';
import {
  createWorkflowForUser,
  transitionWorkflowStage,
} from '../services/workflowService.js';
import { analyzeUserIntent } from '../services/intentService.js';
import { planLayoutForIntent } from '../services/layoutPlannerService.js';
import { adaptLayoutToContext } from '../services/adaptationService.js';
import { getUserPreferences } from '../services/preferenceService.js';
import { emitWorkspaceUpdate } from '../utils/socket.js';

export async function listWorkflows(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const workflows = await Workflow.find({ userId: req.user.id })
      .sort({ updatedAt: -1 })
      .limit(25)
      .lean();
    res.json({ workflows });
  } catch (err) {
    next(err);
  }
}

export async function createWorkflow(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const body = CreateWorkflowSchema.parse(req.body);
    const detected = await analyzeUserIntent(body.intent);

    const workflow = await createWorkflowForUser({
      userId: req.user.id,
      intent: body.intent,
      detectedObjective: body.detectedObjective || detected.objective,
      workflowType: body.workflowType || detected.workflowType,
    });

    res.status(201).json({ workflow });
  } catch (err) {
    next(err);
  }
}

export async function updateWorkflowStage(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const body = UpdateWorkflowStageSchema.parse(req.body);

    const workflow = await transitionWorkflowStage({
      workflowId: String(req.params.id),
      userId: req.user.id,
      stageIndex: body.stageIndex,
      explicitStatus: body.status,
      notes: body.notes,
    });

    const activeStage = workflow.stages[workflow.currentStage] ?? null;
    const preferences = await getUserPreferences(req.user.id);
    const mode = activeStage?.recommendedMode || 'investigation';
    const planned = planLayoutForIntent(mode);
    const adapted = adaptLayoutToContext(planned, {
      viewport: body.viewport,
      preferences,
      activeStage,
      detectedObjective: workflow.detectedObjective,
    });

    emitWorkspaceUpdate(req.user.id, 'workflow:stageChanged', {
      workflowId: String(workflow._id),
      currentStage: workflow.currentStage,
      stageTitle: activeStage?.title,
    });

    res.json({
      workflow,
      layout: {
        mode: adapted.mode,
        viewport: adapted.viewport,
        components: adapted.components,
        navigationFocus: adapted.navigationFocus,
      },
      explanation: adapted.explanation,
    });
  } catch (err) {
    next(err);
  }
}

export async function getHistory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const history = await IntentHistory.find({ userId: req.user.id })
      .sort({ timestamp: -1 })
      .limit(50)
      .lean();
    res.json({ history });
  } catch (err) {
    next(err);
  }
}

export async function submitFeedback(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401);
    const body = FeedbackSchema.parse(req.body);
    const feedback = await Feedback.create({
      userId: req.user.id,
      workflowId: body.workflowId || undefined,
      rating: body.rating,
      comments: body.comments,
    });
    res.status(201).json({ feedback });
  } catch (err) {
    next(err);
  }
}
