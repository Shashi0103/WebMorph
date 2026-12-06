import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IIntentHistory extends Document {
  userId: Types.ObjectId;
  prompt: string;
  detectedIntent: {
    objective: string;
    taskType: string;
    mode: string;
    urgency: 'low' | 'medium' | 'high' | 'critical';
    entities: {
      regions?: string[];
      gateways?: string[];
      statuses?: string[];
      timeframe?: string;
      customerSegment?: string;
    };
    dataSources: string[];
    aiSource: 'gemini' | 'deterministic_demo';
    confidence: number;
  };
  generatedConfiguration: {
    mode: string;
    components: unknown[];
    navigationFocus: string;
  };
  explanation: {
    summary: string;
    detectedIntent: string;
    selectedMode: string;
    selectedComponents: string[];
    deprioritizedComponents: string[];
    workflowStage?: string;
    prioritizationReasons: Array<{ component: string; reason: string }>;
    userOverrideApplied: boolean;
    overrideDetails?: string[];
  };
  outcome?: string;
  timestamp: Date;
}

const IntentHistorySchema = new Schema<IIntentHistory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    prompt: { type: String, required: true },
    detectedIntent: { type: Schema.Types.Mixed, required: true },
    generatedConfiguration: { type: Schema.Types.Mixed, required: true },
    explanation: { type: Schema.Types.Mixed, required: true },
    outcome: { type: String, default: 'Layout adapted' },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

IntentHistorySchema.index({ userId: 1, timestamp: -1 });

export const IntentHistory = mongoose.model<IIntentHistory>('IntentHistory', IntentHistorySchema);
