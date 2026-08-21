import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const categoryName = String(body?.categoryName ?? "").trim();

  if (!categoryName) {
    return NextResponse.json({ error: "categoryName is required" }, { status: 400 });
  }

  const category = await prisma.category.upsert({
    where: { name: categoryName },
    update: {},
    create: { name: categoryName },
  });

  const transaction = await prisma.transaction.update({
    where: { id },
    data: { categoryId: category.id, categoryIsManual: true },
    include: { category: true },
  });

  return NextResponse.json({ transaction });
}
