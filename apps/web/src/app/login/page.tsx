import Link from 'next/link';
import { LoginForm } from '@/components/forms/login-form';

export default function LoginPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(18,123,74,0.16),_transparent_32%),linear-gradient(135deg,_#f8fbf8_0%,_#eef4ff_52%,_#fff8f2_100%)] px-4 py-8 sm:px-6 lg:px-10">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute left-[-8rem] top-12 h-56 w-56 rounded-full bg-brand-200/35 blur-3xl" />
        <div className="absolute bottom-10 right-[-6rem] h-64 w-64 rounded-full bg-sky-200/35 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl items-center">
        <div className="grid w-full gap-6 overflow-hidden rounded-[2rem] border border-white/70 bg-white/80 p-3 shadow-[0_30px_100px_rgba(15,23,42,0.12)] backdrop-blur xl:grid-cols-[1.08fr_0.92fr]">
          <section className="relative overflow-hidden rounded-[1.75rem] bg-[#14213d] px-6 py-8 text-white sm:px-8 lg:px-10 lg:py-10">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.12),_transparent_28%),radial-gradient(circle_at_bottom_left,_rgba(18,123,74,0.24),_transparent_30%)]" />
            <div className="relative flex h-full flex-col justify-between gap-8">
              <div className="space-y-5">
                <Link
                  className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/8 px-3 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-white/82 transition hover:bg-white/12"
                  href="/"
                  prefetch={false}
                >
                  ← Voltar para a página principal
                </Link>

                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.34em] text-white/58">
                    nucon
                  </p>
                  <h1 className="max-w-xl text-4xl font-black leading-tight sm:text-5xl">
                    Entrar no seu espaço financeiro pode ser leve, bonito e seguro.
                  </h1>
                  <p className="max-w-lg text-sm leading-7 text-white/74 sm:text-base">
                    O nucon foi pensado para organizar a vida financeira inteira com mais clareza,
                    menos atrito e uma sensação de controle que acolhe, em vez de cansar.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-[1.5rem] border border-white/12 bg-white/7 p-4">
                  <p className="text-sm font-semibold">Mais visão</p>
                  <p className="mt-2 text-sm leading-6 text-white/68">
                    Enxergue receitas, despesas, patrimônio e família no mesmo lugar.
                  </p>
                </div>
                <div className="rounded-[1.5rem] border border-white/12 bg-white/7 p-4">
                  <p className="text-sm font-semibold">Mais calma</p>
                  <p className="mt-2 text-sm leading-6 text-white/68">
                    Menos planilhas espalhadas e mais clareza para decidir o próximo passo.
                  </p>
                </div>
                <div className="rounded-[1.5rem] border border-white/12 bg-white/7 p-4">
                  <p className="text-sm font-semibold">Mais autonomia</p>
                  <p className="mt-2 text-sm leading-6 text-white/68">
                    Um sistema feito para te deixar no controle sem virar peso na rotina.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="flex items-center justify-center px-3 py-6 sm:px-6 lg:px-8">
            <LoginForm />
          </section>
        </div>
      </div>
    </main>
  );
}
