import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

// Next.js 16 proxy convention (formerly middleware.ts).
export default createMiddleware(routing);

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};