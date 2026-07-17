import { Schema, models, model } from "mongoose";

export interface ICategory {
  _id: string;
  userId: string;
  name: string;
  color: string;
  type: "habit" | "goal" | "task" | "note";
  createdAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    color: { type: String, default: "#6366f1" },
    type: { type: String, enum: ["habit", "goal", "task", "note"], required: true },
  },
  { timestamps: true }
);

export default models.Category || model<ICategory>("Category", CategorySchema);
