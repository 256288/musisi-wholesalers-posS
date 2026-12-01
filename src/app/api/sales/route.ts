import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  }

  const sales = await prisma.sale.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      cashier: { select: { fullName: true, username: true } },
      creditRecord: true,
      items: { include: { product: { select: { name: true, buyingPrice: true } } } },
    },
  });

  return NextResponse.json(sales);
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { items, paymentMethod, customerName, customerPhone } = await req.json();

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    if (paymentMethod === 'CREDIT' && (!customerName?.trim() || !customerPhone?.trim())) {
      return NextResponse.json({ error: 'Customer name and phone number are required for Credit sales' }, { status: 400 });
    }

    const totalAmount = items.reduce(
      (sum: number, item: { price: number; quantity: number }) => sum + item.price * item.quantity,
      0
    );

    const sale = await prisma.$transaction(async (tx) => {
      for (const item of items) {
        const prod = await tx.product.findUnique({ where: { id: item.productId } });
        if (!prod || prod.stockQuantity < item.quantity) {
          throw new Error(`Insufficient stock for ${prod?.name || 'item'}`);
        }
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { decrement: item.quantity } },
        });
      }

      return await tx.sale.create({
        data: {
          totalAmount,
          paymentMethod: paymentMethod || 'CASH',
          cashierId: user.id,
          items: {
            create: items.map((item: { productId: string; quantity: number; price: number }) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.price,
            })),
          },
          ...(paymentMethod === 'CREDIT'
            ? {
                creditRecord: {
                  create: {
                    customerName: customerName.trim(),
                    customerPhone: customerPhone.trim(),
                    totalOwed: totalAmount,
                  },
                },
              }
            : {}),
        },
        include: {
          items: { include: { product: true } },
          cashier: { select: { fullName: true } },
          creditRecord: true,
        },
      });
    });

    return NextResponse.json(sale, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Checkout failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}