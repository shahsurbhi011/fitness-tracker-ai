import { redirect } from 'next/navigation';

// Entry point: route protection (middleware) sends unauthenticated users from
// /dashboard to /login, and authenticated users land on the dashboard.
export default function Home() {
  redirect('/dashboard');
}
