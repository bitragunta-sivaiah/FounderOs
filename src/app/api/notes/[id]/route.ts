import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Note from "@/models/Note";
import { apiResponse } from "@/lib/utils";

const updateSchema = z.object({
  title: z.string().min(1).max(150).optional(),
  content: z.string().optional(),
  folder: z.string().optional(),
  tags: z.array(z.string()).optional(),
  pinned: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const note = await Note.findOneAndUpdate({ _id: id, userId: session.user.id }, parsed.data, { new: true });
  if (!note) return NextResponse.json(apiResponse(false, null, "Note not found"), { status: 404 });
  return NextResponse.json(apiResponse(true, note));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  await connectDB();
  const note = await Note.findOneAndDelete({ _id: id, userId: session.user.id });
  if (!note) return NextResponse.json(apiResponse(false, null, "Note not found"), { status: 404 });
  return NextResponse.json(apiResponse(true, { id }));
}
