import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const staff = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      fullName: true,
      username: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json(staff);
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admins only' }, { status: 403 });
    }

    const { fullName, username, password } = await req.json();

    if (!fullName || !username || !password) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    const cleanUsername = username.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { username: cleanUsername } });

    if (existing) {
      return NextResponse.json({ error: 'Username already exists' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newCashier = await prisma.user.create({
      data: {
        fullName: fullName.trim(),
        username: cleanUsername,
        password: hashedPassword,
        role: 'CASHIER',
      },
      select: {
        id: true,
        fullName: true,
        username: true,
        role: true,
        isActive: true,
      },
    });

    return NextResponse.json(newCashier, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to register cashier' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  }

  const { id, isActive } = await req.json();
  const updated = await prisma.user.update({
    where: { id },
    data: { isActive },
  });

  return NextResponse.json({ id: updated.id, isActive: updated.isActive });
}
