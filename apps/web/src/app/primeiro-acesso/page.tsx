import Link from 'next/link';
import { FirstAccessRequestForm } from '@/components/access-requests/first-access-request-form';

export default function FirstAccessPage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,#effcf4,transparent_32%),linear-gradient(180deg,#f7fbff_0%,#eef6f1_100%)] px-4 py-8 sm:px-6">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl flex-col gap-10 rounded-[2rem] border border-white/80 bg-white/70 px-6 py-8 shadow-soft backdrop-blur lg:grid lg:grid-cols-[1fr_0.95fr] lg:items-center lg:px-10">
        <section className="space-y-6">
          <Link
            className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-ink transition hover:bg-white"
            href="/"
            prefetch={false}
          >
            ← Voltar para a página principal
          </Link>
          <span className="inline-flex rounded-full bg-brand-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-brand-700">
            nucon.app
          </span>
          <div className="space-y-4">
            <h1 className="max-w-2xl text-4xl font-extrabold leading-tight text-ink sm:text-5xl">
              No controle sem controle!
            </h1>
            <p className="max-w-xl text-lg text-slate-600">
              O nucon foi pensado para deixar sua vida financeira mais simples, visual e leve.
              Solicite seu primeiro acesso e venha construir o futuro com a gente.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold text-ink">Cadastro acolhedor</p>
              <p className="mt-2 text-sm text-slate-500">
                Você pede acesso sem complicação, com poucos dados e uma experiência elegante.
              </p>
            </div>
            <div className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold text-ink">Análise organizada</p>
              <p className="mt-2 text-sm text-slate-500">
                Sua solicitação entra em fila para análise e aprovação do time responsável.
              </p>
            </div>
          </div>
        </section>

        <section className="flex justify-center">
          <FirstAccessRequestForm />
        </section>
      </div>
    </main>
  );
}
