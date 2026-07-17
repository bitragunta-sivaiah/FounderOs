import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Task from "@/models/Task";
import { apiResponse } from "@/lib/utils";

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  status: z.enum(["todo", "in_progress", "completed", "archived"]).optional(),
  deadline: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
  subtasks: z.array(z.object({ title: z.string(), completed: z.boolean() })).optional(),
  recurring: z.enum(["none", "daily", "weekly", "monthly"]).optional(),
  order: z.number().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const task = await Task.findOneAndUpdate({ _id: id, userId: session.user.id }, parsed.data, { new: true });
  if (!task) return NextResponse.json(apiResponse(false, null, "Task not found"), { status: 404 });
  return NextResponse.json(apiResponse(true, task));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  await connectDB();
  const task = await Task.findOneAndDelete({ _id: id, userId: session.user.id });
  if (!task) return NextResponse.json(apiResponse(false, null, "Task not found"), { status: 404 });
  return NextResponse.json(apiResponse(true, { id }));
}
