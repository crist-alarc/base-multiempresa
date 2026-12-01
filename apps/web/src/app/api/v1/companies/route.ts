import { apiRoute, readJson } from '@/lib/server/api';
import { createCompanyService, listCompaniesService } from '@/lib/services/companies';

export const GET = apiRoute(({ db, user }) => listCompaniesService(db, user));

export const POST = apiRoute(async ({ db, request }) => createCompanyService(db, await readJson(request)));
