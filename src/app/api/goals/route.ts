import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Goal from "@/models/Goal";
import { apiResponse } from "@/lib/utils";

const goalSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().max(1000).optional(),
  category: z.string().default("Personal"),
  targetDate: z.string().optional(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  status: z.enum(["not_started", "in_progress", "completed", "on_hold"]).default("not_started"),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  await connectDB();
  const goals = await Goal.find({ userId: session.user.id }).sort({ createdAt: -1 }).lean();
  return NextResponse.json(apiResponse(true, goals));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const body = await req.json();
  const parsed = goalSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const goal = await Goal.create({ ...parsed.data, userId: session.user.id });
  return NextResponse.json(apiResponse(true, goal), { status: 201 });
}
