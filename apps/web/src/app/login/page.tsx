import { LoginForm } from '@/components/forms/login-form';

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-white/70 bg-white/80 shadow-soft backdrop-blur lg:grid-cols-[1.1fr_0.9fr]">
        <section className="hidden bg-ink px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="space-y-6">
            <span className="inline-flex w-fit rounded-full bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.3em] text-white/80">
              Gestao Hub
            </span>
            <div className="space-y-4">
              <h1 className="max-w-lg text-4xl font-extrabold leading-tight">
                Operacao, seguranca e escala em uma base pronta para crescer.
              </h1>
              <p className="max-w-md text-sm text-white/75">
                Frontend responsivo, API modular, RBAC, auditoria e ambiente local profissional.
              </p>
            </div>
          </div>
          <div className="grid gap-4 text-sm text-white/70">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              Login seed: `admin@example.com`
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              Senha seed: `Admin@12345`
            </div>
          </div>
        </section>
        <section className="flex items-center justify-center px-6 py-10 sm:px-10">
          <LoginForm />
        </section>
      </div>
    </main>
  );
}
