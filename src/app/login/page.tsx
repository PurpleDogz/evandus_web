import { LoginForm } from "@/components/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(140deg,rgba(7,15,27,0.98),rgba(6,10,18,0.95))] shadow-2xl shadow-slate-950/60 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-6 p-8 sm:p-12">
          <p className="text-xs uppercase tracking-[0.4em] text-cyan-300/80">Evandus access</p>
          <h1 className="text-4xl font-semibold tracking-tight">Sign in to the modern workspace.</h1>
          <p className="max-w-xl text-white/60">
            This login uses the existing Evandus backend session flow and stores the backend access cookie inside the
            Next.js app session.
          </p>
          <LoginForm next={next} />
        </section>
        <section className="flex flex-col justify-between border-l border-white/10 bg-cyan-400/8 p-8 sm:p-12">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-white/55">What changes in this rebuild</p>
            <ul className="mt-6 space-y-4 text-sm text-white/70">
              <li>One responsive shell for desktop and mobile instead of duplicated template sets.</li>
              <li>Backend-aligned route model with typed API modules and a consistent session boundary.</li>
              <li>Dashboard, activities, calendar, analytics, workouts, and planning centered around daily decisions.</li>
            </ul>
          </div>
          <p className="text-sm text-white/55">Use the credentials from the local `.env` file to test against the running server.</p>
        </section>
      </div>
    </main>
  );
}
