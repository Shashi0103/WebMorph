import { z } from 'zod';

export const AdaptiveModeSchema = z.enum([
  'overview',
  'investigation',
  'comparison',
  'monitoring',
  'reporting',
]);

export const ViewportProfileSchema = z.enum(['desktop', 'tablet', 'mobile']);

export const RegisterSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  role: z.enum(['admin', 'analyst', 'viewer']).optional().default('analyst'),
});

export const LoginSchema = z.object({
  email: z.string().trim().email('Valid email required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const AnalyzeIntentSchema = z.object({
  prompt: z.string().trim().min(2, 'Please enter an intent or objective').max(600),
  viewport: ViewportProfileSchema.optional().default('desktop'),
  viewportWidth: z.number().int().min(280).max(4096).optional(),
  activeWorkflowId: z.string().optional(),
  currentMode: AdaptiveModeSchema.optional(),
});

export const GenerateLayoutSchema = z.object({
  intent: z.string().trim().min(2).max(600),
  mode: AdaptiveModeSchema.optional(),
  viewport: ViewportProfileSchema.optional().default('desktop'),
  workflowStageIndex: z.number().int().min(0).max(10).optional(),
  detectedIntent: z.record(z.unknown()).optional(),
});

export const SaveLayoutSchema = z.object({
  name: z.string().trim().min(1, 'Layout name is required').max(120),
  intent: z.string().trim().max(600).optional().default('Custom layout'),
  mode: AdaptiveModeSchema,
  components: z.array(z.record(z.unknown())).min(1),
  viewportProfile: ViewportProfileSchema.optional().default('desktop'),
  isDefault: z.boolean().optional().default(false),
  explanationSummary: z.string().max(500).optional(),
});

export const UpdateLayoutSchema = SaveLayoutSchema.partial();

export const PreferencesSchema = z.object({
  theme: z.enum(['dark', 'light']).optional(),
  reducedMotion: z.boolean().optional(),
  highContrast: z.boolean().optional(),
  largerText: z.boolean().optional(),
  adaptiveMode: z.boolean().optional(),
  defaultLayoutMode: AdaptiveModeSchema.optional(),
  pinnedWidgets: z.array(z.string()).optional(),
  hiddenWidgets: z.array(z.string()).optional(),
  widgetOrder: z.array(z.string()).optional(),
  widgetSizes: z.record(z.enum(['compact', 'standard', 'expanded'])).optional(),
});

export const CreateWorkflowSchema = z.object({
  intent: z.string().trim().min(2).max(600),
  workflowType: z
    .enum([
      'payment_investigation',
      'regional_comparison',
      'churn_analysis',
      'gateway_audit',
      'revenue_reporting',
      'realtime_monitoring',
    ])
    .optional(),
  detectedObjective: z.string().trim().max(300).optional(),
});

export const UpdateWorkflowStageSchema = z.object({
  stageIndex: z.number().int().min(0).max(10),
  status: z.enum(['completed', 'current', 'pending', 'blocked']).optional(),
  notes: z.string().max(500).optional(),
  viewport: ViewportProfileSchema.optional().default('desktop'),
});

export const FeedbackSchema = z.object({
  workflowId: z.string().optional(),
  rating: z.number().int().min(1).max(5),
  comments: z.string().trim().max(1000).optional().default(''),
});
