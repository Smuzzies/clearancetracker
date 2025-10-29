import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  // Try to get IP from various headers (reverse proxy support)
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  
  let ip = forwarded?.split(',')[0] || realIp || 'Unknown';
  
  return NextResponse.json({ ip });
}
