import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const products = await prisma.product.findMany({ orderBy: { name: 'asc' } });
  return NextResponse.json(products);
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  }

  const body = await req.json();
  const { name, barcode, buyingPrice, sellingPrice, wholesalePrice, stockQuantity, unitType, bulkUnitName, unitsPerBulk } = body;

  if (!name || buyingPrice == null || sellingPrice == null) {
    return NextResponse.json({ error: 'Name, buying price, and retail price are required' }, { status: 400 });
  }

  const perBulk = Number(unitsPerBulk) > 0 ? Number(unitsPerBulk) : 1;
  const rawQty = Number(stockQuantity) || 0;
  const totalBaseStock = unitType === 'WEIGHT' ? rawQty * perBulk : rawQty;

  const product = await prisma.product.create({
    data: {
      name: name.trim(),
      barcode: barcode?.trim() || null,
      buyingPrice: Number(buyingPrice),
      sellingPrice: Number(sellingPrice),
      wholesalePrice: wholesalePrice ? Number(wholesalePrice) : null,
      unitType: unitType || 'PIECE',
      bulkUnitName: unitType === 'WEIGHT' ? (bulkUnitName?.trim() || 'Sack') : null,
      unitsPerBulk: unitType === 'WEIGHT' ? perBulk : 1,
      stockQuantity: totalBaseStock,
    },
  });

  return NextResponse.json(product, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  }

  const body = await req.json();
  if (body.addStock) {
    const existing = await prisma.product.findUnique({ where: { id: body.id } });
    if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

    const multiplier = body.isBulk && existing.unitType === 'WEIGHT' ? existing.unitsPerBulk : 1;
    const incrementAmount = Number(body.addStock) * multiplier;

    const updated = await prisma.product.update({
      where: { id: body.id },
      data: { stockQuantity: { increment: incrementAmount } },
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
