import mongoose, { Schema, Document, Types } from 'mongoose';

export type TransactionStatus = 'succeeded' | 'pending' | 'failed';
export type GatewayName = 'Stripe' | 'Adyen' | 'Braintree' | 'PayPal' | 'Checkout.com';
export type RegionName = 'North America' | 'Europe' | 'APAC' | 'LATAM';

export interface ITransaction extends Document {
  transactionId: string;
  customerId: Types.ObjectId;
  customerCode: string;
  customerName: string;
  customerEmail: string;
  amount: number;
  currency: string;
  status: TransactionStatus;
  gateway: GatewayName;
  region: RegionName;
  failureReason: string | null;
  paymentMethod: 'Card' | 'ACH' | 'Wire' | 'Wallet';
  latencyMs: number;
  createdAt: Date;
}

const TransactionSchema = new Schema<ITransaction>(
  {
    transactionId: { type: String, required: true, unique: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    customerCode: { type: String, required: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    status: {
      type: String,
      enum: ['succeeded', 'pending', 'failed'],
      required: true,
      index: true,
    },
    gateway: {
      type: String,
      enum: ['Stripe', 'Adyen', 'Braintree', 'PayPal', 'Checkout.com'],
      required: true,
      index: true,
    },
    region: {
      type: String,
      enum: ['North America', 'Europe', 'APAC', 'LATAM'],
      required: true,
      index: true,
    },
    failureReason: { type: String, default: null, index: true },
    paymentMethod: {
      type: String,
      enum: ['Card', 'ACH', 'Wire', 'Wallet'],
      default: 'Card',
    },
    latencyMs: { type: Number, default: 180 },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

TransactionSchema.index({ createdAt: -1, status: 1 });
TransactionSchema.index({ gateway: 1, status: 1 });
TransactionSchema.index({ region: 1, createdAt: -1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', TransactionSchema);
