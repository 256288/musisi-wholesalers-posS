import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const mySales = await prisma.sale.findMany({
    where: { cashierId: user.id, createdAt: { gte: todayStart } },
  });

  const expectedCash = mySales.filter((s) => s.paymentMethod === 'CASH').reduce((sum, s) => sum + s.totalAmount, 0);
  const momoTotal = mySales
    .filter((s) => s.paymentMethod === 'MTN_MOMO' || s.paymentMethod === 'AIRTEL_MONEY')
    .reduce((sum, s) => sum + s.totalAmount, 0);
  const creditTotal = mySales.filter((s) => s.paymentMethod === 'CREDIT').reduce((sum, s) => sum + s.totalAmount, 0);

  const recentShifts =
    user.role === 'ADMIN'
      ? await prisma.shiftClose.findMany({
          orderBy: { createdAt: 'desc' },
          take: 30,
          include: { cashier: { select: { fullName: true } } },
        })
      : [];

  return NextResponse.json({ expectedCash, momoTotal, creditTotal, recentShifts });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { countedCash, note } = await req.json();
    const counted = Number(countedCash);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const mySales = await prisma.sale.findMany({
      where: { cashierId: user.id, createdAt: { gte: todayStart } },
    });

    const expectedCash = mySales.filter((s) => s.paymentMethod === 'CASH').reduce((sum, s) => sum + s.totalAmount, 0);
    const momoTotal = mySales
      .filter((s) => s.paymentMethod === 'MTN_MOMO' || s.paymentMethod === 'AIRTEL_MONEY')
      .reduce((sum, s) => sum + s.totalAmount, 0);
    const creditTotal = mySales.filter((s) => s.paymentMethod === 'CREDIT').reduce((sum, s) => sum + s.totalAmount, 0);

    const shift = await prisma.shiftClose.create({
      data: {
        cashierId: user.id,
        expectedCash,
        countedCash: counted,
        difference: counted - expectedCash,
        momoTotal,
        creditTotal,
        note: note?.trim() || null,
      },
    });

    return NextResponse.json(shift, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to close shift' }, { status: 500 });
  }
}