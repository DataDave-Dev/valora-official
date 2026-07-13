import { auth } from "@/lib/auth/backend/better-auth";

const handler = (request: Request): Promise<Response> => auth.handler(request);

export const GET = handler;
export const POST = handler;
