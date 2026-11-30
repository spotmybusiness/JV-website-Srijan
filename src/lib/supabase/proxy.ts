import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

function isProtectedPrefix(pathname: string): 'admin' | 'teacher' | 'student' | null {
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    return 'admin';
  }
  if (pathname.startsWith('/teacher') && pathname !== '/teacher/login') {
    return 'teacher';
  }
  if (pathname.startsWith('/student') && pathname !== '/student/login') {
    return 'student';
  }
  return null;
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const pathname = request.nextUrl.pathname;
  const protectedArea = isProtectedPrefix(pathname);

  if (!isSupabaseConfigured()) {
    if (protectedArea) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = `/${protectedArea}/login`;
      loginUrl.searchParams.set('reason', 'unconfigured');
      return NextResponse.redirect(loginUrl);
    }
    return supabaseResponse;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Always verify user identity with getUser() on the server
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (protectedArea && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = `/${protectedArea}/login`;
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}
