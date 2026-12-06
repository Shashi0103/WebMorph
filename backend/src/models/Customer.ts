import mongoose, { Schema, Document } from 'mongoose';

export type CustomerTier = 'Enterprise' | 'Growth' | 'Starter';
export type ChurnRisk = 'low' | 'medium' | 'high';

export interface ICustomer extends Document {
  customerCode: string;
  name: string;
  email: string;
  company: string;
  region: 'North America' | 'Europe' | 'APAC' | 'LATAM';
  tier: CustomerTier;
  totalOrders: number;
  totalSpent: number;
  lastPurchaseDate: Date;
  churnRisk: ChurnRisk;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    customerCode: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    company: { type: String, required: true, trim: true },
    region: {
      type: String,
      enum: ['North America', 'Europe', 'APAC', 'LATAM'],
      required: true,
      index: true,
    },
    tier: { type: String, enum: ['Enterprise', 'Growth', 'Starter'], default: 'Growth' },
    totalOrders: { type: Number, default: 0, min: 0 },
    totalSpent: { type: Number, default: 0, min: 0 },
    lastPurchaseDate: { type: Date, required: true, index: true },
    churnRisk: { type: String, enum: ['low', 'medium', 'high'], default: 'low' },
  },
  { timestamps: true }
);

export const Customer = mongoose.model<ICustomer>('Customer', CustomerSchema);
