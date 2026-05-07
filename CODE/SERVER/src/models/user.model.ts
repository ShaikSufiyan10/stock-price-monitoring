import { Schema, model } from "mongoose";
import { IBaseUser, IbaseUserSchema } from "./base.model";


export interface IUser extends IBaseUser {
  mobileNumber: string;
  address: string;
  image: string;
  accountStatus: string;
  lastLogin: Date;
  accountCreatedAt: Date;
  statusUpdatedAt: Date;
}

const userSchema = new Schema(
  {
    ...IbaseUserSchema,
    mobileNumber: { type: String, required: true },
    address: { type: String, required: true },
    image: { type: String, required: false },
    isAccepted: { type: Boolean, default: true },
    accountStatus: { type: String, enum: ['Approved', 'Suspended', 'Pending', "Rejected", "Warn"], default: 'Active' },
    lastLogin: { type: Date, default: Date.now },
    accountCreatedAt: { type: Date, default: Date.now },
    statusUpdatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const User = model<IUser>("user", userSchema);
