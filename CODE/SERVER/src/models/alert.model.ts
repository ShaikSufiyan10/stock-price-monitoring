import { Schema, model, Document, Types } from "mongoose";

export interface IAlert extends Document {
  user: Types.ObjectId;
  stockSymbol: string;
  targetPrice: number;
  condition: 'above' | 'below';
  isActive: boolean;
  emailSent: boolean;
  triggeredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const alertSchema = new Schema(
  {
    user: { 
      type: Schema.Types.ObjectId, 
      ref: 'user', 
      required: true 
    },
    stockSymbol: { 
      type: String, 
      required: true,
      uppercase: true 
    },
    targetPrice: { 
      type: Number, 
      required: true 
    },
    condition: { 
      type: String, 
      enum: ['above', 'below'], 
      required: true,
      default: 'above'
    },
    isActive: { 
      type: Boolean, 
      default: true 
    },
    emailSent: { 
      type: Boolean, 
      default: false 
    },
    triggeredAt: { 
      type: Date 
    },
  },
  { timestamps: true }
);

// Compound index for efficient queries
alertSchema.index({ user: 1, stockSymbol: 1, targetPrice: 1 });
alertSchema.index({ isActive: 1, emailSent: 1 });

export const Alert = model<IAlert>("alert", alertSchema);