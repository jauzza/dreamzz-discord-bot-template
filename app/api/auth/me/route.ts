import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';

const JWT_SECRET = process.env.AUTH_JWT_SECRET || process.env.JWT_SECRET || 'CHANGE_ME_IN_ENV';

export async function GET(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json(
        { error: 'No authentication token' },
        { status: 401 }
      );
    }

    // Verify JWT token
    const secret = new TextEncoder().encode(JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);

    // Return user data
    const userData = {
      id: payload.userId as string,
      username: payload.username as string,
      avatar: 'https://cdn.discordapp.com/embed/avatars/0.png',
      role: payload.role as string,
    };

    return NextResponse.json(userData);
  } catch (error) {
    console.error('Token verification error:', error);
    return NextResponse.json(
      { error: 'Invalid token' },
      { status: 401 }
    );
  }
}
