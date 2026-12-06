import mongoose, { Schema, Document, Types } from 'mongoose';
import type { AdaptiveMode } from './User.js';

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

export interface IWorkflow extends Document {
  userId: Types.ObjectId;
  intent: string;
  detectedObjective: string;
  workflowType: 'payment_investigation' | 'regional_comparison' | 'churn_analysis' | 'gateway_audit' | 'revenue_reporting' | 'realtime_monitoring';
  currentStage: number;
  stages: WorkflowStage[];
  status: 'active' | 'completed' | 'paused';
  layoutId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const WorkflowStageSchema = new Schema<WorkflowStage>(
  {
    id: { type: String, required: true },
    order: { type: Number, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    status: {
      type: String,
      enum: ['completed', 'current', 'pending', 'blocked'],
      default: 'pending',
    },
    recommendedMode: {
      type: String,
      enum: ['overview', 'investigation', 'comparison', 'monitoring', 'reporting'],
      default: 'overview',
    },
    focusComponents: { type: [String], default: [] },
    notes: { type: String },
  },
  { _id: false }
);

const WorkflowSchema = new Schema<IWorkflow>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    intent: { type: String, required: true },
    detectedObjective: { type: String, required: true },
    workflowType: {
      type: String,
      enum: [
        'payment_investigation',
        'regional_comparison',
        'churn_analysis',
        'gateway_audit',
        'revenue_reporting',
        'realtime_monitoring',
      ],
      default: 'payment_investigation',
    },
    currentStage: { type: Number, default: 0 },
    stages: { type: [WorkflowStageSchema], default: [] },
    status: { type: String, enum: ['active', 'completed', 'paused'], default: 'active' },
    layoutId: { type: Schema.Types.ObjectId, ref: 'SavedLayout' },
  },
  { timestamps: true }
);

WorkflowSchema.index({ userId: 1, updatedAt: -1 });

export const Workflow = mongoose.model<IWorkflow>('Workflow', WorkflowSchema);
