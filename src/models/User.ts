import { Schema, models, model } from "mongoose";

export interface IUser {
  _id: string;
  name: string;
  email: string;
  password?: string;
  image?: string;
  provider: "google" | "credentials";
  theme: "light" | "dark" | "system";
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, select: false },
    image: { type: String },
    provider: { type: String, enum: ["google", "credentials"], default: "credentials" },
    theme: { type: String, enum: ["light", "dark", "system"], default: "system" },
  },
  { timestamps: true }
);

export default models.User || model<IUser>("User", UserSchema);
