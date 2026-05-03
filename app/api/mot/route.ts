import { NextRequest, NextResponse } from 'next/server'

// Cache the OAuth token in memory (server-side only)
let cachedToken: { token: string; expiresAt: number } | null = null

async function getAccessToken(): Promise<string> {
  // Return cached token if still valid (with 60s buffer)
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60000) {
    return cachedToken.token
  }

  const tokenUrl = process.env.MOT_TOKEN_URL!
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: process.env.MOT_CLIENT_ID!,
    client_secret: process.env.MOT_CLIENT_SECRET!,
    scope: process.env.MOT_SCOPE!,
  })

  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  })

  if (!res.ok) {
    const errText = await res.text()
    console.error('Token fetch failed:', res.status, errText)
    throw new Error(`OAuth token request failed: ${res.status}`)
  }

  const data = await res.json()
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in * 1000),
  }

  return cachedToken.token
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const registration = searchParams.get('registration')

  if (!registration || registration.length < 2) {
    return NextResponse.json(
      { error: 'A valid registration parameter is required' },
      { status: 400 }
    )
  }

  // Strip spaces from registration
  const cleanReg = registration.replace(/\s+/g, '').toUpperCase()

  try {
    const accessToken = await getAccessToken()

    const apiUrl = `${process.env.MOT_API_BASE}/${encodeURIComponent(cleanReg)}`

    const motRes = await fetch(apiUrl, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'x-api-key': process.env.MOT_API_KEY!,
        'Accept': 'application/json',
      },
    })

    if (motRes.status === 404) {
      return NextResponse.json(
        { error: 'Vehicle not found. Check the registration and try again.' },
        { status: 404 }
      )
    }

    if (!motRes.ok) {
      const errText = await motRes.text()
      console.error('MOT API error:', motRes.status, errText)
      return NextResponse.json(
        { error: `MOT API returned ${motRes.status}` },
        { status: motRes.status }
      )
    }

    const data = await motRes.json()
    return NextResponse.json(data)

  } catch (error) {
    console.error('MOT lookup error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch MOT data. Please try again.' },
      { status: 500 }
    )
  }
}
