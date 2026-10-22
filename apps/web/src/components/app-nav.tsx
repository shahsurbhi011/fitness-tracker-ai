'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { APP_NAME } from '@fitness/config';
import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';

/** Authenticated navigation with logout (Navigation Guards / session-aware nav). */
export function AppNav() {
  const { profile, logout } = useAuth();
  const router = useRouter();

  const onLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <header className="flex items-center justify-between border-b px-6 py-3">
      <Link href="/dashboard" className="font-semibold">
        {APP_NAME}
      </Link>
      <nav className="flex items-center gap-4 text-sm">
        <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
          Dashboard
        </Link>
        <Link href="/workouts" className="text-muted-foreground hover:text-foreground">
          Workouts
        </Link>
        <Link href="/profile" className="text-muted-foreground hover:text-foreground">
          Profile
        </Link>
        {profile ? (
          <span className="hidden text-muted-foreground sm:inline">{profile.email}</span>
        ) : null}
        <Button variant="outline" size="sm" onClick={onLogout}>
          Log out
        </Button>
      </nav>
    </header>
  );
}
