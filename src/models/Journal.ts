import { Schema, models, model } from "mongoose";

export interface IJournal {
  _id: string;
  userId: string;
  title?: string;
  content: string;
  mood: "great" | "good" | "okay" | "bad" | "terrible";
  images: string[];
  date: Date;
  createdAt: Date;
  updatedAt: Date;
}

const JournalSchema = new Schema<IJournal>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String },
    content: { type: String, required: true },
    mood: { type: String, enum: ["great", "good", "okay", "bad", "terrible"], default: "okay" },
    images: { type: [String], default: [] },
    date: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true }
);

export default models.Journal || model<IJournal>("Journal", JournalSchema);
