import { handle, logout } from '../../../../lib/backend.js';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const POST = handle(logout);
