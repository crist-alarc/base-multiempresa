import { apiRoute, readJson } from '@/lib/server/api';
import { getMeService, updateMyLocaleService } from '@/lib/services/profile';

export const GET = apiRoute(({ db, user }) => getMeService(db, user));

export const PATCH = apiRoute(async ({ db, user, request }) => updateMyLocaleService(db, user, await readJson(request)));
