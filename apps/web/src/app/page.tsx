import { APP_NAME, API_BASE_PATH } from '@fitness/config';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-2 p-6">
      <h1 className="text-2xl font-semibold">{APP_NAME}</h1>
      <p className="text-muted">
        Foundation is ready. Health endpoint: <code>{API_BASE_PATH}/health</code>
      </p>
    </main>
  );
}
