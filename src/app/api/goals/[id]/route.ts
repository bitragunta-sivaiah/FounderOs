import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Goal from "@/models/Goal";
import Milestone from "@/models/Milestone";
import { apiResponse } from "@/lib/utils";

const updateSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  description: z.string().max(1000).optional(),
  category: z.string().optional(),
  targetDate: z.string().optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  status: z.enum(["not_started", "in_progress", "completed", "on_hold"]).optional(),
  progress: z.number().min(0).max(100).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const goal = await Goal.findOneAndUpdate({ _id: id, userId: session.user.id }, parsed.data, { new: true });
  if (!goal) return NextResponse.json(apiResponse(false, null, "Goal not found"), { status: 404 });
  return NextResponse.json(apiResponse(true, goal));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  await connectDB();
  const goal = await Goal.findOneAndDelete({ _id: id, userId: session.user.id });
  if (!goal) return NextResponse.json(apiResponse(false, null, "Goal not found"), { status: 404 });
  await Milestone.deleteMany({ goalId: id });
  return NextResponse.json(apiResponse(true, { id }));
}
