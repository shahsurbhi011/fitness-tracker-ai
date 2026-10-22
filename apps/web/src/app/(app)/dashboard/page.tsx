'use client';

import { useAuth } from '@/context/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function DashboardPage() {
  const { profile, emailVerified } = useAuth();

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Welcome{profile?.displayName ? `, ${profile.displayName}` : ''}</CardTitle>
          <CardDescription>You are signed in as {profile?.email}.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {emailVerified
            ? 'Your email is verified.'
            : 'Your email is not yet verified — check your inbox to finish setup.'}
        </CardContent>
      </Card>
    </div>
  );
}
