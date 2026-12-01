import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';

export async function middleware(req: NextRequest) {
  const token = req.cookies.get('pos_session')?.value;
  const user = token ? await verifyToken(token) : null;
  const path = req.nextUrl.pathname;

  if (!user && path !== '/login') {
    return NextResponse.redirect(new URL('/login', req.url));
  }

  if (user && path === '/login') {
    const dest = user.role === 'ADMIN' ? '/admin/cashiers' : '/pos';
    return NextResponse.redirect(new URL(dest, req.url));
  }

  if (user?.role === 'CASHIER' && path.startsWith('/admin')) {
    return NextResponse.redirect(new URL('/pos', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/admin/:path*', '/pos/:path*'],
};
