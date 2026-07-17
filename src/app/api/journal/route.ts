import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Journal from "@/models/Journal";
import { apiResponse } from "@/lib/utils";

const journalSchema = z.object({
  title: z.string().max(150).optional(),
  content: z.string().min(1),
  mood: z.enum(["great", "good", "okay", "bad", "terrible"]).default("okay"),
  images: z.array(z.string()).default([]),
  date: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");
  await connectDB();
  const filter: Record<string, unknown> = { userId: session.user.id };
  if (q) filter.content = { $regex: q, $options: "i" };
  const entries = await Journal.find(filter).sort({ date: -1 }).lean();
  return NextResponse.json(apiResponse(true, entries));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const body = await req.json();
  const parsed = journalSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const entry = await Journal.create({
    ...parsed.data,
    date: parsed.data.date ? new Date(parsed.data.date) : new Date(),
    userId: session.user.id,
  });
  return NextResponse.json(apiResponse(true, entry), { status: 201 });
}
