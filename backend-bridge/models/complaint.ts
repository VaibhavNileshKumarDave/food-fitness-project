// ═══════════════════════════════════════════════════════
// FILE: src/models/complaint.ts
// User-raised tickets (rejected update, wrong data, delete request,
// supervisor issue, ingredient issue, bug, feature, other) → handled by administrators.
// Supports both authenticated users and guests (with email/name).
// ═══════════════════════════════════════════════════════

import mongoose, { Schema, Document, Model } from "mongoose";

export enum ComplaintCategory {
  UPDATE_REJECTED = "update_rejected",
  WRONG_DATA = "wrong_data",
  DELETE_REQUEST = "delete_request",
  SUPERVISOR_ISSUE = "supervisor_issue",
  INGREDIENT_ISSUE = "ingredient_issue",
  BUG = "bug",
  FEATURE_REQUEST = "feature_request",
  OTHER = "other",
}

export enum ComplaintStatus {
  OPEN = "open",
  IN_REVIEW = "in_review",
  RESOLVED = "resolved",
  DISMISSED = "dismissed",
}

export interface IComplaint extends Document {
  subject: string;
  description: string;
  category: ComplaintCategory;
  relatedProduct: mongoose.Types.ObjectId | null;
  relatedIngredient: string | null;        // ingredient name (not ObjectId - ingredients in JSON file)
  relatedRequest: mongoose.Types.ObjectId | null;
  raisedBy: mongoose.Types.ObjectId | null; // null for guest complaints
  guestName: string | null;                 // for guest complaints
  guestEmail: string | null;                // for guest complaints
  status: ComplaintStatus;
  assignedTo: mongoose.Types.ObjectId | null;
  /** What the admin actually did (e.g. "warned supervisor", "fixed product"). */
  actionTaken: string | null;
  resolutionNote: string | null;
  resolvedBy: mongoose.Types.ObjectId | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ComplaintSchema = new Schema<IComplaint>(
  {
    subject: { type: String, required: true, trim: true, minlength: 3, maxlength: 200 },
    description: { type: String, required: true, trim: true, minlength: 5, maxlength: 5000 },
    category: {
      type: String,
      enum: Object.values(ComplaintCategory),
      default: ComplaintCategory.OTHER,
      index: true,
    },
    relatedProduct: { type: Schema.Types.ObjectId, ref: "Product", default: null },
    relatedIngredient: { type: String, trim: true, lowercase: true, default: null, index: true },
    relatedRequest: { type: Schema.Types.ObjectId, ref: "UpdateRequest", default: null },
    raisedBy: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    guestName: { type: String, trim: true, maxlength: 100, default: null },
    guestEmail: { type: String, trim: true, lowercase: true, maxlength: 255, default: null },
    status: {
      type: String,
      enum: Object.values(ComplaintStatus),
      default: ComplaintStatus.OPEN,
      index: true,
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User", default: null },
    actionTaken: { type: String, trim: true, maxlength: 2000, default: null },
    resolutionNote: { type: String, trim: true, maxlength: 2000, default: null },
    resolvedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Indexes
ComplaintSchema.index({ status: 1, createdAt: -1 });
ComplaintSchema.index({ category: 1, status: 1 });
ComplaintSchema.index({ raisedBy: 1, createdAt: -1 });
ComplaintSchema.index({ guestEmail: 1, createdAt: -1 });
ComplaintSchema.index({ relatedIngredient: 1, status: 1 });

export const Complaint =
  (mongoose.models.Complaint as Model<IComplaint>) ||
  mongoose.model<IComplaint>("Complaint", ComplaintSchema);