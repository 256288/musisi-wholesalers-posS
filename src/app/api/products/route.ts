import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const products = await prisma.product.findMany({ orderBy: { name: 'asc' } });
  return NextResponse.json(products);
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admins only' }, { status: 403 });
    }

    const { name, barcode, buyingPrice, sellingPrice, wholesalePrice, stockQuantity } = await req.json();
    if (!name || !buyingPrice || !sellingPrice) {
      return NextResponse.json({ error: 'Name, buying price, and selling price are required' }, { status: 400 });
    }

    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        barcode: barcode?.trim() || null,
        buyingPrice: Number(buyingPrice),
        sellingPrice: Number(sellingPrice),
        wholesalePrice: wholesalePrice ? Number(wholesalePrice) : null,
        stockQuantity: Number(stockQuantity) || 0,
      },
    });
    return NextResponse.json(product, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to add product' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  }

  const body = await req.json();
  if (body.addStock) {
    const updated = await prisma.product.update({
      where: { id: body.id },
      data: { stockQuantity: { increment: Number(body.addStock) } },
    });
    return NextResponse.json(updated);
  }

  const updated = await prisma.product.update({
    where: { id: body.id },
    data: {
      buyingPrice: Number(body.buyingPrice),
      sellingPrice: Number(body.sellingPrice),
      wholesalePrice: body.wholesalePrice ? Number(body.wholesalePrice) : null,
    },
  });
  return NextResponse.json(updated);
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Product ID required' }, { status: 400 });

  try {
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Cannot delete product with existing sales history' }, { status: 400 });
  }
}