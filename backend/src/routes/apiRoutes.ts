import { Router } from 'express';
import * as authCtrl from '../controllers/authController.js';
import * as intentLayoutCtrl from '../controllers/intentLayoutController.js';
import * as analyticsCtrl from '../controllers/analyticsController.js';
import * as workflowCtrl from '../controllers/workflowHistoryController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getDbMode } from '../config/db.js';
import { env } from '../config/env.js';
import { seedDatabase } from '../seed/seedData.js';

export const apiRouter = Router();

// Health & capabilities
apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'morphui-backend',
    dbMode: getDbMode(),
    aiMode: env.GEMINI_API_KEY?.trim() ? 'gemini' : 'deterministic_demo',
    timestamp: new Date().toISOString(),
  });
});

// Auth routes
apiRouter.post('/auth/register', authCtrl.register);
apiRouter.post('/auth/login', authCtrl.login);
apiRouter.get('/auth/me', requireAuth, authCtrl.getMe);

// Intent & Layout routes
apiRouter.post('/intent/analyze', requireAuth, intentLayoutCtrl.analyzeIntent);
apiRouter.post('/layout/generate', requireAuth, intentLayoutCtrl.generateLayout);
apiRouter.get('/layout/default', requireAuth, intentLayoutCtrl.getDefaultLayout);
apiRouter.get('/layout/saved', requireAuth, intentLayoutCtrl.listSavedLayouts);
apiRouter.post('/layout/save', requireAuth, requireRole('admin', 'analyst'), intentLayoutCtrl.saveLayout);
apiRouter.post('/layout/undo', requireAuth, intentLayoutCtrl.undoLayout);
apiRouter.get('/layout/:id', requireAuth, intentLayoutCtrl.getLayoutById);
apiRouter.put('/layout/:id', requireAuth, requireRole('admin', 'analyst'), intentLayoutCtrl.updateLayout);
apiRouter.delete('/layout/:id', requireAuth, requireRole('admin', 'analyst'), intentLayoutCtrl.deleteLayout);

// Preferences
apiRouter.get('/preferences', requireAuth, intentLayoutCtrl.getPreferences);
apiRouter.put('/preferences', requireAuth, intentLayoutCtrl.savePreferences);

// Simulated Fintech Dashboard & Analytics
apiRouter.get('/dashboard/overview', requireAuth, analyticsCtrl.overview);
apiRouter.get('/transactions', requireAuth, analyticsCtrl.transactions);
apiRouter.get('/transactions/:id', requireAuth, analyticsCtrl.transactionDetail);
apiRouter.get('/analytics/failures', requireAuth, analyticsCtrl.failures);
apiRouter.get('/analytics/revenue', requireAuth, analyticsCtrl.revenue);
apiRouter.get('/analytics/gateways', requireAuth, analyticsCtrl.gateways);
apiRouter.get('/analytics/customers', requireAuth, analyticsCtrl.customers);
apiRouter.get('/analytics/activity', requireAuth, analyticsCtrl.activity);

// Workflows, History, Feedback
apiRouter.get('/workflows', requireAuth, workflowCtrl.listWorkflows);
apiRouter.post('/workflows', requireAuth, requireRole('admin', 'analyst'), workflowCtrl.createWorkflow);
apiRouter.put('/workflows/:id/stage', requireAuth, workflowCtrl.updateWorkflowStage);
apiRouter.get('/history', requireAuth, workflowCtrl.getHistory);
apiRouter.post('/feedback', requireAuth, workflowCtrl.submitFeedback);

// Admin-only demo reset endpoint
apiRouter.post('/admin/reseed', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const result = await seedDatabase(true);
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});
