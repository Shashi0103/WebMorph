import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.js';
import type { AdaptiveMode } from '../models/User.js';
import { ALLOWED_COMPONENTS } from './componentRegistryService.js';

export type WorkflowType =
  | 'payment_investigation'
  | 'regional_comparison'
  | 'churn_analysis'
  | 'gateway_audit'
  | 'revenue_reporting'
  | 'realtime_monitoring';

export const DetectedIntentSchema = z.object({
  objective: z.string().min(3).max(300),
  taskType: z.string().min(2).max(80),
  mode: z.enum(['overview', 'investigation', 'comparison', 'monitoring', 'reporting']),
  workflowType: z.enum([
    'payment_investigation',
    'regional_comparison',
    'churn_analysis',
    'gateway_audit',
    'revenue_reporting',
    'realtime_monitoring',
  ]),
  urgency: z.enum(['low', 'medium', 'high', 'critical']),
  entities: z.object({
    regions: z.array(z.string()).optional(),
    gateways: z.array(z.string()).optional(),
    statuses: z.array(z.string()).optional(),
    timeframe: z.string().optional(),
    inactiveDays: z.number().int().min(1).max(365).optional(),
    topN: z.number().int().min(1).max(20).optional(),
    customerSegment: z.string().optional(),
  }),
  dataSources: z.array(z.string()).min(1),
  requiredComponents: z.array(z.string()).min(1),
  aiSource: z.enum(['gemini', 'deterministic_demo']),
  confidence: z.number().min(0).max(1),
});

export type DetectedIntent = z.infer<typeof DetectedIntentSchema>;

function extractEntities(prompt: string) {
  const lower = prompt.toLowerCase();
  const regions: string[] = [];
  if (lower.includes('north america') || lower.includes('na')) regions.push('North America');
  if (lower.includes('europe') || lower.includes('eu')) regions.push('Europe');
  if (lower.includes('apac') || lower.includes('asia')) regions.push('APAC');
  if (lower.includes('latam') || lower.includes('latin')) regions.push('LATAM');

  const gateways: string[] = [];
  for (const gw of ['Stripe', 'Adyen', 'Braintree', 'PayPal', 'Checkout.com']) {
    if (lower.includes(gw.toLowerCase())) gateways.push(gw);
  }

  const statuses: string[] = [];
  if (lower.includes('fail') || lower.includes('declin') || lower.includes('error')) statuses.push('failed');
  if (lower.includes('pend')) statuses.push('pending');
  if (lower.includes('succe')) statuses.push('succeeded');

  let timeframe: string | undefined;
  if (lower.includes('today')) timeframe = 'today';
  else if (lower.includes('7 day') || lower.includes('week')) timeframe = '7d';
  else if (lower.includes('month') || lower.includes('30 day')) timeframe = '30d';
  else if (lower.includes('90 day') || lower.includes('quarter')) timeframe = '90d';

  const daysMatch = lower.match(/(\d+)\s*days?/);
  const inactiveDays = daysMatch ? Number(daysMatch[1]) : lower.includes('not purchased') ? 30 : undefined;

  let topN: number | undefined;
  if (lower.includes('top three') || lower.includes('top 3')) topN = 3;
  else if (lower.includes('top 5') || lower.includes('top five')) topN = 5;

  return {
    regions: regions.length ? regions : undefined,
    gateways: gateways.length ? gateways : undefined,
    statuses: statuses.length ? statuses : undefined,
    timeframe,
    inactiveDays,
    topN,
  };
}

export function classifyIntentDeterministic(prompt: string): DetectedIntent {
  const lower = prompt.toLowerCase();
  const entities = extractEntities(prompt);

  // 1. Monitoring / Anomaly spike
  if (
    (lower.includes('monitor') || lower.includes('real-time') || lower.includes('realtime') || lower.includes('unusually high') || lower.includes('spike') || lower.includes('alert')) &&
    !lower.includes('report')
  ) {
    return {
      objective: 'Monitor live transaction failure spikes and gateway health anomalies',
      taskType: 'anomaly_monitoring',
      mode: 'monitoring',
      workflowType: 'realtime_monitoring',
      urgency: 'critical',
      entities: { ...entities, timeframe: entities.timeframe || 'today', statuses: ['failed', 'pending'] },
      dataSources: ['transactions', 'gateways', 'activity_stream'],
      requiredComponents: [
        'FailedTransactionsCard',
        'GatewayPerformanceCard',
        'FailureAnalyticsChart',
        'RevenueTrendChart',
        'ActivityTimeline',
        'TransactionTable',
        'FilterPanel',
      ],
      aiSource: 'deterministic_demo',
      confidence: 0.93,
    };
  }

  // 2. Gateway reliability audit
  if (
    lower.includes('gateway') ||
    lower.includes('least reliable') ||
    lower.includes('stripe') ||
    lower.includes('braintree') ||
    lower.includes('adyen')
  ) {
    const isInvestigation = lower.includes('fail') || lower.includes('investigat');
    return {
      objective: 'Evaluate payment gateway reliability, latency, and failure rates to identify weakest provider',
      taskType: 'gateway_reliability_audit',
      mode: isInvestigation ? 'investigation' : 'monitoring',
      workflowType: 'gateway_audit',
      urgency: 'high',
      entities: { ...entities, timeframe: entities.timeframe || '30d' },
      dataSources: ['gateways', 'transactions', 'failure_analytics'],
      requiredComponents: [
        'GatewayPerformanceCard',
        'FailedTransactionsCard',
        'FailureAnalyticsChart',
        'RootCausePanel',
        'ResolutionPanel',
        'TransactionTable',
        'FilterPanel',
      ],
      aiSource: 'deterministic_demo',
      confidence: 0.95,
    };
  }

  // 3. Payment failure investigation
  if (
    lower.includes('fail') ||
    lower.includes('investigat') ||
    lower.includes('decline') ||
    lower.includes('reason') ||
    lower.includes('root cause') ||
    lower.includes('error')
  ) {
    return {
      objective: 'Investigate failed transactions, rank top failure reasons, and recommend resolutions',
      taskType: 'payment_failure_investigation',
      mode: 'investigation',
      workflowType: 'payment_investigation',
      urgency: lower.includes('today') ? 'high' : 'medium',
      entities: {
        ...entities,
        statuses: ['failed'],
        timeframe: entities.timeframe || 'today',
        topN: entities.topN || 3,
      },
      dataSources: ['transactions', 'failure_analytics', 'gateways', 'customers'],
      requiredComponents: [
        'WorkflowProgress',
        'FailedTransactionsCard',
        'FailureAnalyticsChart',
        'RootCausePanel',
        'ResolutionPanel',
        'GatewayPerformanceCard',
        'TransactionTable',
        'FilterPanel',
      ],
      aiSource: 'deterministic_demo',
      confidence: 0.96,
    };
  }

  // 4. Customer inactivity / retention / churn
  if (
    lower.includes('customer') ||
    lower.includes('not purchased') ||
    lower.includes('inactive') ||
    lower.includes('churn') ||
    lower.includes('retention')
  ) {
    return {
      objective: `Identify customers inactive for ${entities.inactiveDays ?? 30}+ days and assess retention risk`,
      taskType: 'customer_inactivity_analysis',
      mode: 'comparison',
      workflowType: 'churn_analysis',
      urgency: 'medium',
      entities: { ...entities, inactiveDays: entities.inactiveDays ?? 30, timeframe: '90d' },
      dataSources: ['customers', 'transactions', 'regional_metrics'],
      requiredComponents: [
        'CustomerInsightsCard',
        'CustomerList',
        'RegionalSalesChart',
        'FilterPanel',
        'RevenueOverviewCard',
      ],
      aiSource: 'deterministic_demo',
      confidence: 0.94,
    };
  }

  // 5. Regional / side-by-side comparison
  if (
    lower.includes('compare') ||
    lower.includes('region') ||
    lower.includes('across') ||
    lower.includes('side-by-side') ||
    lower.includes('side by side') ||
    lower.includes('geography')
  ) {
    return {
      objective: 'Compare revenue, transaction volume, and failure rates across global regions',
      taskType: 'regional_revenue_comparison',
      mode: 'comparison',
      workflowType: 'regional_comparison',
      urgency: 'medium',
      entities: { ...entities, timeframe: entities.timeframe || '30d' },
      dataSources: ['revenue', 'regions', 'transactions', 'customers'],
      requiredComponents: [
        'FilterPanel',
        'RegionalSalesChart',
        'RevenueTrendChart',
        'RevenueOverviewCard',
        'GatewayPerformanceCard',
        'CustomerList',
      ],
      aiSource: 'deterministic_demo',
      confidence: 0.95,
    };
  }

  // 6. Executive / monthly revenue reporting
  if (
    lower.includes('report') ||
    lower.includes('export') ||
    lower.includes('monthly') ||
    lower.includes('summary') ||
    lower.includes('board') ||
    lower.includes('prepare')
  ) {
    return {
      objective: 'Prepare monthly revenue report with executive KPIs, trends, and exportable summary',
      taskType: 'monthly_revenue_reporting',
      mode: 'reporting',
      workflowType: 'revenue_reporting',
      urgency: 'low',
      entities: { ...entities, timeframe: entities.timeframe || '30d' },
      dataSources: ['revenue', 'transactions', 'regions', 'gateways'],
      requiredComponents: [
        'RevenueOverviewCard',
        'ReportPreview',
        'RevenueTrendChart',
        'RegionalSalesChart',
        'TransactionTable',
      ],
      aiSource: 'deterministic_demo',
      confidence: 0.94,
    };
  }

  // 7. Default Overview Mode
  return {
    objective: 'General fintech workspace overview across revenue, payments, and customer metrics',
    taskType: 'general_overview',
    mode: 'overview',
    workflowType: 'revenue_reporting',
    urgency: 'low',
    entities: { ...entities, timeframe: entities.timeframe || '30d' },
    dataSources: ['revenue', 'transactions', 'customers', 'conversion'],
    requiredComponents: [
      'RevenueOverviewCard',
      'FailedTransactionsCard',
      'CustomerInsightsCard',
      'FilterPanel',
      'RevenueTrendChart',
      'ConversionFunnel',
      'TransactionTable',
      'ActivityTimeline',
    ],
    aiSource: 'deterministic_demo',
    confidence: 0.85,
  };
}

export async function analyzeUserIntent(prompt: string): Promise<DetectedIntent> {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return classifyIntentDeterministic(prompt);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const systemInstruction = `You are MorphUI's adaptive interface intent classifier for an enterprise fintech analytics workspace.
Analyze the user's natural-language request and output STRICT JSON describing the objective, layout mode, workflow type, urgency, extracted entities, data sources, and required UI component identifiers.
ONLY choose requiredComponents from this exact allowed list: ${ALLOWED_COMPONENTS.join(', ')}.
Modes:
- overview: general dashboard
- investigation: failed payments, root cause, diagnostics, resolution
- comparison: regional comparison, gateway vs gateway, customer cohort comparison
- monitoring: real-time failure spikes, gateway health, activity timeline
- reporting: monthly revenue reports, executive summaries, exportable data
Never output HTML, JavaScript, or code.`;

    const response = await ai.models.generateContent({
      model: env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents: `User request: "${prompt}"`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.1,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            objective: { type: Type.STRING },
            taskType: { type: Type.STRING },
            mode: {
              type: Type.STRING,
              enum: ['overview', 'investigation', 'comparison', 'monitoring', 'reporting'],
            },
            workflowType: {
              type: Type.STRING,
              enum: [
                'payment_investigation',
                'regional_comparison',
                'churn_analysis',
                'gateway_audit',
                'revenue_reporting',
                'realtime_monitoring',
              ],
            },
            urgency: {
              type: Type.STRING,
              enum: ['low', 'medium', 'high', 'critical'],
            },
            entities: {
              type: Type.OBJECT,
              properties: {
                regions: { type: Type.ARRAY, items: { type: Type.STRING } },
                gateways: { type: Type.ARRAY, items: { type: Type.STRING } },
                statuses: { type: Type.ARRAY, items: { type: Type.STRING } },
                timeframe: { type: Type.STRING },
                inactiveDays: { type: Type.INTEGER },
                topN: { type: Type.INTEGER },
                customerSegment: { type: Type.STRING },
              },
            },
            dataSources: { type: Type.ARRAY, items: { type: Type.STRING } },
            requiredComponents: { type: Type.ARRAY, items: { type: Type.STRING } },
            confidence: { type: Type.NUMBER },
          },
          required: [
            'objective',
            'taskType',
            'mode',
            'workflowType',
            'urgency',
            'dataSources',
            'requiredComponents',
            'confidence',
          ],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return classifyIntentDeterministic(prompt);
    }

    const parsedJson = JSON.parse(rawText);
    const validated = DetectedIntentSchema.safeParse({
      ...parsedJson,
      entities: parsedJson.entities || {},
      aiSource: 'gemini',
    });

    if (!validated.success) {
      console.warn('[MorphUI Intent] Gemini output failed Zod validation, using deterministic fallback');
      return classifyIntentDeterministic(prompt);
    }

    return validated.data;
  } catch (err) {
    console.warn('[MorphUI Intent] Gemini request failed, using deterministic fallback:', (err as Error).message);
    return classifyIntentDeterministic(prompt);
  }
}

export function getModeNavigationFocus(mode: AdaptiveMode, workflowType?: WorkflowType): string {
  if (workflowType === 'churn_analysis') return 'customers';
  switch (mode) {
    case 'investigation':
      return 'transactions';
    case 'comparison':
      return 'analytics';
    case 'monitoring':
      return 'transactions';
    case 'reporting':
      return 'reports';
    default:
      return 'dashboard';
  }
}
