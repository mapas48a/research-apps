import { handle, setup } from '../../../../lib/backend.js';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const POST = handle(setup);
