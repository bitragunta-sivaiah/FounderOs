import { Schema, models, model } from "mongoose";

export interface IHabit {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  category: string;
  type: "boolean" | "numeric";
  targetValue?: number;
  unit?: string;
  frequency: "daily" | "weekly" | "monthly" | "custom";
  customDays?: number[];
  currentStreak: number;
  longestStreak: number;
  archived: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
  
  // Frontend-only properties attached by the API
  isCompletedToday?: boolean;
  todayLogId?: string;
}

const HabitSchema = new Schema<IHabit>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    description: { type: String },
    category: { type: String, default: "Personal" },
    type: { type: String, enum: ["boolean", "numeric"], default: "boolean" },
    targetValue: { type: Number },
    unit: { type: String },
    frequency: { type: String, enum: ["daily", "weekly", "monthly", "custom"], default: "daily" },
    customDays: { type: [Number], default: [] },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    archived: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default models.Habit || model<IHabit>("Habit", HabitSchema);