import mongoose, { Schema, Document, Types } from 'mongoose';
import type { AdaptiveMode } from './User.js';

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

export interface ISavedLayout extends Document {
  userId: Types.ObjectId;
  name: string;
  intent: string;
  mode: AdaptiveMode;
  components: LayoutComponentConfig[];
  viewportProfile: 'desktop' | 'tablet' | 'mobile';
  isDefault: boolean;
  explanationSummary?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LayoutComponentSchema = new Schema<LayoutComponentConfig>(
  {
    id: { type: String, required: true },
    component: { type: String, required: true },
    order: { type: Number, required: true },
    priority: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      default: 'medium',
    },
    visible: { type: Boolean, default: true },
    colSpan: { type: Number, default: 6, min: 1, max: 12 },
    rowSpan: { type: Number, default: 1 },
    pinned: { type: Boolean, default: false },
    size: { type: String, enum: ['compact', 'standard', 'expanded'], default: 'standard' },
    props: { type: Schema.Types.Mixed, default: {} },
    reason: { type: String },
  },
  { _id: false }
);

const SavedLayoutSchema = new Schema<ISavedLayout>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    intent: { type: String, default: 'Default workspace layout' },
    mode: {
      type: String,
      enum: ['overview', 'investigation', 'comparison', 'monitoring', 'reporting'],
      default: 'overview',
    },
    components: { type: [LayoutComponentSchema], default: [] },
    viewportProfile: {
      type: String,
      enum: ['desktop', 'tablet', 'mobile'],
      default: 'desktop',
    },
    isDefault: { type: Boolean, default: false },
    explanationSummary: { type: String },
  },
  { timestamps: true }
);

SavedLayoutSchema.index({ userId: 1, createdAt: -1 });

export const SavedLayout = mongoose.model<ISavedLayout>('SavedLayout', SavedLayoutSchema);
