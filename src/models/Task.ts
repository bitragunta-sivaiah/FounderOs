import { Schema, models, model } from "mongoose";

export interface ISubtask {
  title: string;
  completed: boolean;
}

export interface ITask {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "todo" | "in_progress" | "completed" | "archived";
  deadline?: Date;
  tags: string[];
  subtasks: ISubtask[];
  recurring: "none" | "daily" | "weekly" | "monthly";
  attachments: { name: string; url: string }[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    description: { type: String },
    priority: { type: String, enum: ["low", "medium", "high", "urgent"], default: "medium" },
    status: { type: String, enum: ["todo", "in_progress", "completed", "archived"], default: "todo" },
    deadline: { type: Date },
    tags: { type: [String], default: [] },
    subtasks: [{ title: String, completed: { type: Boolean, default: false } }],
    recurring: { type: String, enum: ["none", "daily", "weekly", "monthly"], default: "none" },
    attachments: [{ name: String, url: String }],
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default models.Task || model<ITask>("Task", TaskSchema);
