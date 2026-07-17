import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Note from "@/models/Note";
import { apiResponse } from "@/lib/utils";

const noteSchema = z.object({
  title: z.string().min(1).max(150),
  content: z.string().default(""),
  folder: z.string().default("General"),
  tags: z.array(z.string()).default([]),
  pinned: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");
  const folder = searchParams.get("folder");
  await connectDB();
  const filter: Record<string, unknown> = { userId: session.user.id };
  if (folder) filter.folder = folder;
  if (q) filter.$or = [{ title: { $regex: q, $options: "i" } }, { content: { $regex: q, $options: "i" } }];
  const notes = await Note.find(filter).sort({ pinned: -1, updatedAt: -1 }).lean();
  return NextResponse.json(apiResponse(true, notes));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const body = await req.json();
  const parsed = noteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const note = await Note.create({ ...parsed.data, userId: session.user.id });
  return NextResponse.json(apiResponse(true, note), { status: 201 });
}
