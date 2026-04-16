import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SignJWT } from 'jose';
import bcrypt from 'bcryptjs';

// Hardcoded credentials for testing (will be replaced with env vars in production)
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'admin123';
const JWT_SECRET = process.env.AUTH_JWT_SECRET || process.env.JWT_SECRET || 'CHANGE_ME_IN_ENV';

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    // Debug environment variables
    console.log('Environment check:', {
      ADMIN_USERNAME: process.env.ADMIN_USERNAME,
      JWT_SECRET: process.env.JWT_SECRET ? 'Set' : 'Not set',
      PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH ? 'Set' : 'Not set'
    });

    // Validate input
    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }

    // Sanitize input to prevent injection attacks
    const sanitizedUsername = username.toString().trim();
    const sanitizedPassword = password.toString();

    console.log('Login attempt:', { username: sanitizedUsername, expectedUsername: ADMIN_USERNAME });

    // Check credentials
    if (sanitizedUsername !== ADMIN_USERNAME) {
      console.log('Username mismatch:', { received: sanitizedUsername, expected: ADMIN_USERNAME });
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Simple password check for testing
    if (sanitizedPassword !== ADMIN_PASSWORD) {
      console.log('Password mismatch');
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Create JWT token
    const secret = new TextEncoder().encode(JWT_SECRET);
    const token = await new SignJWT({ 
      userId: 'admin',
      username: sanitizedUsername,
      role: 'admin'
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('24h')
      .sign(secret);

    // Set secure HTTP-only cookie
    const cookieStore = cookies();
    cookieStore.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
      maxAge: 24 * 60 * 60, // 24 hours
      path: '/',
    });

    // Return user data (without sensitive info)
    const userData = {
      id: 'admin',
      username: sanitizedUsername,
      avatar: 'https://cdn.discordapp.com/embed/avatars/0.png',
      role: 'admin' as const,
    };

    return NextResponse.json(userData);
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
