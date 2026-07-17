import { Schema, models, model } from "mongoose";

export interface IMilestone {
  _id: string;
  goalId: string;
  userId: string;
  title: string;
  completed: boolean;
  order: number;
  createdAt: Date;
}

const MilestoneSchema = new Schema<IMilestone>(
  {
    goalId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    completed: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default models.Milestone || model<IMilestone>("Milestone", MilestoneSchema);
