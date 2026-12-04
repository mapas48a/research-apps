import { handle, catalog } from '../../../lib/backend.js';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const GET = handle(catalog);
