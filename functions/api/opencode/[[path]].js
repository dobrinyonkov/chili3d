// Cloudflare Pages Function: same-origin proxy for OpenCode Go's OpenAI-compatible gateway.
//
// The browser cannot call https://opencode.ai directly: the gateway sends no CORS headers and
// requires an x-opencode-session header. This forwards /api/opencode/* to
// https://opencode.ai/inference/go/openai/v1/* and streams the response back unchanged.
//
// Request headers forwarded: authorization, content-type, accept, x-opencode-session,
// x-opencode-client. If the caller did not name a session, one is minted per request so the
// gateway's routing requirement is always met.

const UPSTREAM = "https://opencode.ai/inference/go/openai/v1";

const CORS_HEADERS = {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers":
        "authorization, content-type, accept, x-opencode-session, x-opencode-client",
    "access-control-max-age": "86400",
};

export async function onRequest(context) {
    const { request } = context;
    if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);
    const rest = url.pathname.replace(/^\/api\/opencode/, "") || "/";
    const target = `${UPSTREAM}${rest}${url.search}`;

    const headers = new Headers();
    for (const name of [
        "authorization",
        "content-type",
        "accept",
        "x-opencode-session",
        "x-opencode-client",
    ]) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
    }
    if (!headers.has("x-opencode-session")) headers.set("x-opencode-session", crypto.randomUUID());
    if (!headers.has("x-opencode-client")) headers.set("x-opencode-client", "chili3d");

    const init = { method: request.method, headers };
    if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;

    const response = await fetch(target, init);
    const out = new Headers(response.headers);
    for (const [k, v] of Object.entries(CORS_HEADERS)) out.set(k, v);
    // fetch() already decoded the body; keeping these would make the browser decode it twice.
    out.delete("content-encoding");
    out.delete("content-length");
    return new Response(response.body, { status: response.status, headers: out });
}
