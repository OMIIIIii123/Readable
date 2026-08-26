import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from './lib/auth';

export const config = {
  matcher: ['/admin/:path*']
};

export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith('/admin/login')) {
    return NextResponse.next();
  }

  const token = req.cookies.get('admin_session')?.value;
  const valid = await verifySessionToken(token);

  if (!valid) {
    const url = req.nextUrl.clone();
    url.pathname = '/admin/login';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}
