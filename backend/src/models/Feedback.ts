import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IFeedback extends Document {
  userId: Types.ObjectId;
  workflowId?: Types.ObjectId;
  rating: number;
  comments: string;
  timestamp: Date;
}

const FeedbackSchema = new Schema<IFeedback>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workflowId: { type: Schema.Types.ObjectId, ref: 'Workflow' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comments: { type: String, trim: true, maxlength: 1000, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

export const Feedback = mongoose.model<IFeedback>('Feedback', FeedbackSchema);
