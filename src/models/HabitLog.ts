import { Schema, models, model } from "mongoose";

export interface IHabitLog {
  _id: string;
  habitId: string;
  userId: string;
  date: Date;
  completed: boolean;
  value?: number;
  note?: string;
  createdAt: Date;
}

const HabitLogSchema = new Schema<IHabitLog>(
  {
    habitId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    date: { type: Date, required: true },
    completed: { type: Boolean, default: false },
    value: { type: Number },
    note: { type: String },
  },
  { timestamps: true }
);

HabitLogSchema.index({ habitId: 1, date: 1 }, { unique: true });

export default models.HabitLog || model<IHabitLog>("HabitLog", HabitLogSchema);
