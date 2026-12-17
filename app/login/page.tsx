import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import LoginForm from '@/components/LoginForm';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/session';

export default async function LoginPage() {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);

  if (session) {
    redirect('/');
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-black relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900 via-black to-black" />
      <LoginForm />
    </div>
  );
}
