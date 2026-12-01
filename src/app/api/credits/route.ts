import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const credits = await prisma.creditRecord.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      payments: { orderBy: { createdAt: 'desc' } },
      sale: {
        select: {
          createdAt: true,
          cashier: { select: { fullName: true } },
          items: { include: { product: { select: { name: true } } } },
        },
      },
    },
  });

  return NextResponse.json(credits);
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { creditRecordId, amount, note } = await req.json();
    const payAmount = Number(amount);

    if (!creditRecordId || !payAmount || payAmount <= 0) {
      return NextResponse.json({ error: 'Enter a valid payment amount' }, { status: 400 });
    }

    const record = await prisma.creditRecord.findUnique({ where: { id: creditRecordId } });
    if (!record) return NextResponse.json({ error: 'Credit record not found' }, { status: 404 });

    const remaining = record.totalOwed - record.amountPaid;
    if (payAmount > remaining) {
      return NextResponse.json({ error: `Exceeds remaining balance (UGX ${remaining.toLocaleString()})` }, { status: 400 });
    }

    const newPaid = record.amountPaid + payAmount;
    const newStatus = newPaid >= record.totalOwed ? 'PAID' : 'PARTIAL';

    await prisma.$transaction([
      prisma.creditPayment.create({
        data: { creditRecordId, amount: payAmount, note: note?.trim() || null },
      }),
      prisma.creditRecord.update({
        where: { id: creditRecordId },
        data: { amountPaid: newPaid, status: newStatus },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to record payment' }, { status: 500 });
  }
}