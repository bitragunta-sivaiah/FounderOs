import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Milestone from "@/models/Milestone";
import Goal from "@/models/Goal";
import { apiResponse } from "@/lib/utils";

const schema = z.object({ title: z.string().min(1).max(200) });

async function recomputeProgress(goalId: string) {
  const milestones = await Milestone.find({ goalId });
  if (milestones.length === 0) return;
  const completed = milestones.filter((m) => m.completed).length;
  const progress = Math.round((completed / milestones.length) * 100);
  const status = progress === 100 ? "completed" : progress > 0 ? "in_progress" : "not_started";
  await Goal.findByIdAndUpdate(goalId, { progress, status });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  await connectDB();
  const milestones = await Milestone.find({ goalId: id, userId: session.user.id }).sort({ order: 1 }).lean();
  return NextResponse.json(apiResponse(true, milestones));
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const goal = await Goal.findOne({ _id: id, userId: session.user.id });
  if (!goal) return NextResponse.json(apiResponse(false, null, "Goal not found"), { status: 404 });
  const count = await Milestone.countDocuments({ goalId: id });
  const milestone = await Milestone.create({ goalId: id, userId: session.user.id, title: parsed.data.title, order: count });
  await recomputeProgress(id);
  return NextResponse.json(apiResponse(true, milestone), { status: 201 });
}
