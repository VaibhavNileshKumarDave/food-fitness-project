// ═══════════════════════════════════════════════════════
// FILE: src/models/supervisorRequest.ts
// Public applications for the supervisor role.
// An administrator reviews each one: approve → supervisor account
// is created; reject → nothing happens (applicant can re-apply).
// ═══════════════════════════════════════════════════════

import mongoose, { Schema, Document, Model } from "mongoose";

export enum SupervisorRequestStatus {
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
}

export interface ISupervisorRequest extends Document {
  name: string;
  email: string;
  passwordHash: string;
  organization: string | null;
  experience: string | null;
  message: string;
  status: SupervisorRequestStatus;
  reviewedBy: mongoose.Types.ObjectId | null;
  reviewNote: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const SupervisorRequestSchema = new Schema<ISupervisorRequest>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 255,
      index: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true, select: false },
    organization: { type: String, trim: true, maxlength: 200, default: null },
    experience: { type: String, trim: true, maxlength: 2000, default: null },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    status: {
      type: String,
      enum: Object.values(SupervisorRequestStatus),
      default: SupervisorRequestStatus.PENDING,
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reviewNote: { type: String, trim: true, maxlength: 1000, default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// One pending application per email — re-apply only after a decision.
SupervisorRequestSchema.index(
  { email: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } }
);
SupervisorRequestSchema.index({ status: 1, createdAt: -1 });

export const SupervisorRequest =
  (mongoose.models.SupervisorRequest as Model<ISupervisorRequest>) ||
  mongoose.model<ISupervisorRequest>("SupervisorRequest", SupervisorRequestSchema);
