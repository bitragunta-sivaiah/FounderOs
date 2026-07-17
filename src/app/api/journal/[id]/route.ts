import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Journal from "@/models/Journal";
import { apiResponse } from "@/lib/utils";

const updateSchema = z.object({
  title: z.string().max(150).optional(),
  content: z.string().min(1).optional(),
  mood: z.enum(["great", "good", "okay", "bad", "terrible"]).optional(),
  images: z.array(z.string()).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const entry = await Journal.findOneAndUpdate({ _id: id, userId: session.user.id }, parsed.data, { new: true });
  if (!entry) return NextResponse.json(apiResponse(false, null, "Entry not found"), { status: 404 });
  return NextResponse.json(apiResponse(true, entry));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  await connectDB();
  const entry = await Journal.findOneAndDelete({ _id: id, userId: session.user.id });
  if (!entry) return NextResponse.json(apiResponse(false, null, "Entry not found"), { status: 404 });
  return NextResponse.json(apiResponse(true, { id }));
}
