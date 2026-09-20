// ═══════════════════════════════════════════════════════
// FILE: src/models/user.ts
// Users with role-based access: user / supervisor / administrator
// ═══════════════════════════════════════════════════════

import mongoose, { Schema, Document, Model } from "mongoose";

export enum Role {
  USER = "user",
  SUPERVISOR = "supervisor",
  ADMINISTRATOR = "administrator",
}

export const ROLES = Object.values(Role);

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  toSafeJSON(): Pick<IUser, "name" | "email" | "role" | "isActive"> & {
    _id: unknown;
    createdAt: Date;
  };
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 255,
      index: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: Role.USER, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

// Never leak the password hash when spreading / JSON-serializing
UserSchema.methods.toSafeJSON = function () {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    isActive: this.isActive,
    createdAt: this.createdAt,
  };
};

export const User = (mongoose.models.User as Model<IUser>) ||
  mongoose.model<IUser>("User", UserSchema);
