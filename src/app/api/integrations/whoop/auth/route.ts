import { NextResponse } from "next/server";

export async function POST() {
  const clientId = process.env.WHOOP_CLIENT_ID;
  const redirectUri = process.env.WHOOP_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return NextResponse.json({ error: "WHOOP not configured" }, { status: 503 });
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "read:recovery read:sleep read:workout read:body_measurement read:profile",
  });

  const authUrl = `https://api.prod.whoop.com/oauth/oauth2/auth?${params}`;
  return NextResponse.json({ url: authUrl });
}
