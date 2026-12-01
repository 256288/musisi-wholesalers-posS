import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const expenses = await prisma.expense.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { recordedBy: { select: { fullName: true } } },
  });

  return NextResponse.json(expenses);
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { title, amount, category } = await req.json();
    if (!title || !amount || Number(amount) <= 0) {
      return NextResponse.json({ error: 'Expense description and valid amount required' }, { status: 400 });
    }

    const expense = await prisma.expense.create({
      data: {
        title: title.trim(),
        amount: Number(amount),
        category: category || 'GENERAL',
        recordedById: user.id,
      },
    });

    return NextResponse.json(expense, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to save expense' }, { status: 500 });
  }
}