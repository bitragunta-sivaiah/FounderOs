import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { apiResponse } from "@/lib/utils";

const registerSchema = z.object({
  name: z.string().min(2).max(60),
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
    }
    await connectDB();
    const existing = await User.findOne({ email: parsed.data.email });
    if (existing) {
      return NextResponse.json(apiResponse(false, null, "Email already registered"), { status: 409 });
    }
    const hashed = await bcrypt.hash(parsed.data.password, 12);
    const user = await User.create({
      name: parsed.data.name,
      email: parsed.data.email,
      password: hashed,
      provider: "credentials",
    });
    return NextResponse.json(
      apiResponse(true, { id: user._id, name: user.name, email: user.email }),
      { status: 201 }
    );
  } catch {
    return NextResponse.json(apiResponse(false, null, "Something went wrong"), { status: 500 });
  }
}
