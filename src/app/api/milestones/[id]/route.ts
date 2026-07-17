import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Milestone from "@/models/Milestone";
import Goal from "@/models/Goal";
import { apiResponse } from "@/lib/utils";

const schema = z.object({ title: z.string().min(1).max(200).optional(), completed: z.boolean().optional() });

async function recomputeProgress(goalId: string) {
  const milestones = await Milestone.find({ goalId });
  if (milestones.length === 0) return;
  const completed = milestones.filter((m) => m.completed).length;
  const progress = Math.round((completed / milestones.length) * 100);
  const status = progress === 100 ? "completed" : progress > 0 ? "in_progress" : "not_started";
  await Goal.findByIdAndUpdate(goalId, { progress, status });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const milestone = await Milestone.findOneAndUpdate({ _id: id, userId: session.user.id }, parsed.data, { new: true });
  if (!milestone) return NextResponse.json(apiResponse(false, null, "Milestone not found"), { status: 404 });
  await recomputeProgress(milestone.goalId);
  return NextResponse.json(apiResponse(true, milestone));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  await connectDB();
  const milestone = await Milestone.findOneAndDelete({ _id: id, userId: session.user.id });
  if (!milestone) return NextResponse.json(apiResponse(false, null, "Milestone not found"), { status: 404 });
  await recomputeProgress(milestone.goalId);
  return NextResponse.json(apiResponse(true, { id }));
}
