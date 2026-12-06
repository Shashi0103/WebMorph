import mongoose, { Schema, Document } from 'mongoose';

export type UserRole = 'admin' | 'analyst' | 'viewer';
export type AdaptiveMode = 'overview' | 'investigation' | 'comparison' | 'monitoring' | 'reporting';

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

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

const UserPreferencesSchema = new Schema<UserPreferences>(
  {
    theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
    reducedMotion: { type: Boolean, default: false },
    highContrast: { type: Boolean, default: false },
    largerText: { type: Boolean, default: false },
    adaptiveMode: { type: Boolean, default: true },
    defaultLayoutMode: {
      type: String,
      enum: ['overview', 'investigation', 'comparison', 'monitoring', 'reporting'],
      default: 'overview',
    },
    pinnedWidgets: { type: [String], default: [] },
    hiddenWidgets: { type: [String], default: [] },
    widgetOrder: { type: [String], default: [] },
    widgetSizes: { type: Map, of: String, default: {} },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'analyst', 'viewer'], default: 'analyst' },
    preferences: { type: UserPreferencesSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', UserSchema);
