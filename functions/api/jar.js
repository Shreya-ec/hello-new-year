import { jarRequest } from "../../lib/jar-api.mjs";

export function onRequest({ request, env }) {
  return jarRequest(request, env, request.headers.get("cf-connecting-ip"));
}
