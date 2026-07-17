import { Schema, models, model } from "mongoose";

export interface IGoal {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  category: string;
  targetDate?: Date;
  priority: "low" | "medium" | "high";
  progress: number;
  status: "not_started" | "in_progress" | "completed" | "on_hold";
  createdAt: Date;
  updatedAt: Date;
}

const GoalSchema = new Schema<IGoal>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    description: { type: String },
    category: { type: String, default: "Personal" },
    targetDate: { type: Date },
    priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    status: {
      type: String,
      enum: ["not_started", "in_progress", "completed", "on_hold"],
      default: "not_started",
    },
  },
  { timestamps: true }
);

export default models.Goal || model<IGoal>("Goal", GoalSchema);
