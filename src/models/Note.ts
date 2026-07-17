import { Schema, models, model } from "mongoose";

export interface INote {
  _id: string;
  userId: string;
  title: string;
  content: string;
  folder: string;
  tags: string[];
  pinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NoteSchema = new Schema<INote>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    content: { type: String, default: "" },
    folder: { type: String, default: "General" },
    tags: { type: [String], default: [] },
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default models.Note || model<INote>("Note", NoteSchema);
