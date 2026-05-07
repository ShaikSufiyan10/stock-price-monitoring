import { Schema, model, Document } from "mongoose";

export interface IStockHistory extends Document {
  symbol: string;
  price: number;
  change: number;
  percentChange: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
  timestamp: Date;
}

const stockHistorySchema = new Schema(
  {
    symbol: { 
      type: String, 
      required: true,
      uppercase: true 
    },
    price: { 
      type: Number, 
      required: true 
    },
    change: { 
      type: Number, 
      required: true 
    },
    percentChange: { 
      type: Number, 
      required: true 
    },
    high: { 
      type: Number, 
      required: true 
    },
    low: { 
      type: Number, 
      required: true 
    },
    open: { 
      type: Number, 
      required: true 
    },
    previousClose: { 
      type: Number, 
      required: true 
    },
    timestamp: { 
      type: Date, 
      default: Date.now 
    },
  },
  { timestamps: true }
);

// Index for efficient time-based queries
stockHistorySchema.index({ symbol: 1, timestamp: -1 });
stockHistorySchema.index({ timestamp: 1 });

export const StockHistory = model<IStockHistory>("stockhistory", stockHistorySchema);