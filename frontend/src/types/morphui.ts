export type AdaptiveMode = 'overview' | 'investigation' | 'comparison' | 'monitoring' | 'reporting';
export type ViewportProfile = 'desktop' | 'tablet' | 'mobile';
export type UserRole = 'admin' | 'analyst' | 'viewer';

export interface UserPreferences {
  theme: 'dark' | 'light';
  reducedMotion: boolean;
  highContrast: boolean;
  largerText: boolean;
  adaptiveMode: boolean;
  defaultLayoutMode: AdaptiveMode;
  pinnedWidgets: string[];
  hiddenWidgets: string[];
  widgetOrder: string[];
  widgetSizes: Record<string, 'compact' | 'standard' | 'expanded'>;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  preferences: UserPreferences;
}

export interface LayoutComponentConfig {
  id: string;
  component: string;
  order: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
  visible: boolean;
  colSpan: number;
  rowSpan?: number;
  pinned?: boolean;
  size?: 'compact' | 'standard' | 'expanded';
  props: Record<string, unknown>;
  reason?: string;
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
  overrideDetails?: string[];
}

export type WorkflowStageStatus = 'completed' | 'current' | 'pending' | 'blocked';

export interface WorkflowStage {
  id: string;
  order: number;
  title: string;
  description: string;
  status: WorkflowStageStatus;
  recommendedMode: AdaptiveMode;
  focusComponents: string[];
  notes?: string;
}

export interface Workflow {
  _id: string;
  userId: string;
  intent: string;
  detectedObjective: string;
  workflowType: string;
  currentStage: number;
  stages: WorkflowStage[];
  status: 'active' | 'completed' | 'paused';
  createdAt: string;
  updatedAt: string;
}

export interface SavedLayout {
  _id: string;
  name: string;
  intent: string;
  mode: AdaptiveMode;
  components: LayoutComponentConfig[];
  viewportProfile: ViewportProfile;
  isDefault: boolean;
  explanationSummary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IntentHistoryItem {
  _id: string;
  prompt: string;
  detectedIntent: {
    objective: string;
    taskType: string;
    mode: AdaptiveMode;
    urgency: string;
    aiSource: 'gemini' | 'deterministic_demo';
    confidence: number;
  };
  generatedConfiguration: {
    mode: AdaptiveMode;
    components: LayoutComponentConfig[] | string[];
    navigationFocus: string;
  };
  explanation: UIExplanation;
  outcome?: string;
  timestamp: string;
}

export interface DashboardFilters {
  search: string;
  status: 'all' | 'succeeded' | 'pending' | 'failed';
  gateway: string;
  region: string;
  timeframe: 'today' | '7d' | '30d' | '90d' | 'month';
}

export interface TransactionItem {
  _id: string;
  transactionId: string;
  customerCode: string;
  customerName: string;
  customerEmail: string;
  amount: number;
  currency: string;
  status: 'succeeded' | 'pending' | 'failed';
  gateway: string;
  region: string;
  failureReason: string | null;
  paymentMethod: string;
  latencyMs: number;
  createdAt: string;
}

export interface CustomerItem {
  _id: string;
  customerCode: string;
  name: string;
  email: string;
  company: string;
  region: string;
  tier: 'Enterprise' | 'Growth' | 'Starter';
  totalOrders: number;
  totalSpent: number;
  lastPurchaseDate: string;
  daysSinceLastPurchase: number;
  churnRisk: 'low' | 'medium' | 'high';
}
