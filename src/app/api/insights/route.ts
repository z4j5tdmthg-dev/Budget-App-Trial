import { NextResponse } from "next/server";
import { getCategorySpendForMonth, monthKey } from "@/lib/insights";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month") ?? monthKey(new Date());

  const categories = await getCategorySpendForMonth(month);
  const totalSpentCents = categories.reduce((sum, c) => sum + c.spentCents, 0);

  return NextResponse.json({ month, totalSpentCents, categories });
}
