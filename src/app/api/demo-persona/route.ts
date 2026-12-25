import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import { NextResponse } from "next/server";

const PERSONA_EMAILS: Record<string, string> = {
  curator: "curator@salonpact.org",
  juror: "juror2@salonpact.org",
  artist: "artist.maya@salonpact.org",
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { persona?: string };
    const persona = String(body.persona ?? "").trim();
    const email = PERSONA_EMAILS[persona];

    if (!email) {
      return NextResponse.json(
        { error: "Unknown demo persona requested." },
        { status: 400 }
      );
    }

    const backendUrl = process.env.AMPLIFY_BACKEND_URL ?? "";
    const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "";
    const demoPassword = process.env.DEMO_PERSONA_PASSWORD ?? "";

    // Graceful local snapshot fallback when running offline before cloud deploy
    if (!backendUrl || !publishableKey || !demoPassword) {
      return NextResponse.json({
        mode: "local-preview",
        persona,
        email,
      });
    }

    // Isolated in-memory Better Auth client per server sign-in exchange
    const client = createClientFromEnv({
      auth: {
        authMode: "token",
        sessionStore: "memory",
        crossTabSync: false,
      },
    });

    const { data, error } = await client.auth.signIn.email({
      email,
      password: demoPassword,
    });

    if (error || !data?.session?.access_token) {
      return NextResponse.json(
        {
          error:
            error?.message ??
            "Managed Better Auth rejected demo persona credentials.",
          code: error?.code ?? "AUTH_FAILED",
        },
        { status: 401 }
      );
    }

    return NextResponse.json({
      mode: "live",
      persona,
      accessToken: data.session.access_token,
      expiresAt: data.session.expires_at ?? null,
      user: {
        id: data.session.user.id,
        email: data.session.user.email ?? email,
        name: data.session.user.name ?? persona,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected persona exchange error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
