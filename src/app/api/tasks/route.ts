import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Task from "@/models/Task";
import { apiResponse } from "@/lib/utils";

const taskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  status: z.enum(["todo", "in_progress", "completed", "archived"]).default("todo"),
  deadline: z.string().optional(),
  tags: z.array(z.string()).default([]),
  subtasks: z.array(z.object({ title: z.string(), completed: z.boolean().default(false) })).default([]),
  recurring: z.enum(["none", "daily", "weekly", "monthly"]).default("none"),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q");
  await connectDB();
  const filter: Record<string, unknown> = { userId: session.user.id };
  if (status) filter.status = status;
  if (q) filter.title = { $regex: q, $options: "i" };
  const tasks = await Task.find(filter).sort({ order: 1, createdAt: -1 }).lean();
  return NextResponse.json(apiResponse(true, tasks));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const body = await req.json();
  const parsed = taskSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const count = await Task.countDocuments({ userId: session.user.id, status: parsed.data.status });
  const task = await Task.create({ ...parsed.data, userId: session.user.id, order: count });
  return NextResponse.json(apiResponse(true, task), { status: 201 });
}
