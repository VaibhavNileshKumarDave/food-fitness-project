// ═══════════════════════════════════════════════════════
// FILE: src/models/updateRequest.ts
// A user's proposed edit to a product they don't own → supervisor review.
// On approve, the stored `changes` are applied to the product.
// ═══════════════════════════════════════════════════════

import mongoose, { Schema, Document, Model } from "mongoose";

export enum UpdateStatus {
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
}

export interface IUpdateRequest extends Document {
  product: mongoose.Types.ObjectId;
  requestedBy: mongoose.Types.ObjectId;
  /** Only whitelisted editable product fields are stored here. */
  changes: Record<string, unknown>;
  reason: string | null;
  status: UpdateStatus;
  reviewedBy: mongoose.Types.ObjectId | null;
  reviewNote: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UpdateRequestSchema = new Schema<IUpdateRequest>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    requestedBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    changes: { type: Schema.Types.Mixed, required: true },
    reason: { type: String, trim: true, maxlength: 1000, default: null },
    status: {
      type: String,
      enum: Object.values(UpdateStatus),
      default: UpdateStatus.PENDING,
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reviewNote: { type: String, trim: true, maxlength: 1000, default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// One pending request per (product, user) — prevents review-queue spam.
UpdateRequestSchema.index(
  { product: 1, requestedBy: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "pending" },
  }
);
UpdateRequestSchema.index({ status: 1, createdAt: -1 });

export const UpdateRequest =
  (mongoose.models.UpdateRequest as Model<IUpdateRequest>) ||
  mongoose.model<IUpdateRequest>("UpdateRequest", UpdateRequestSchema);
