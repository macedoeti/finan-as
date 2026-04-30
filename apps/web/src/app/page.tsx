import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,#ecfdf3,transparent_35%),linear-gradient(180deg,#f8fafc_0%,#eef6f1_100%)] px-4 py-6 text-ink sm:px-6 lg:px-10">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-7xl flex-col rounded-[2rem] border border-white/80 bg-white/80 px-6 py-6 shadow-soft backdrop-blur sm:px-8 lg:px-10">
        <header className="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600">nucon</p>
            <h1 className="mt-2 text-3xl font-extrabold text-ink sm:text-4xl">
              No controle sem controle!
            </h1>
          </div>
          <div className="flex gap-3">
            <Link
              className="inline-flex items-center justify-center rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              href="/login"
              prefetch={false}
            >
              Entrar
            </Link>
            <Link
              className="inline-flex items-center justify-center rounded-2xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-600"
              href="/primeiro-acesso"
              prefetch={false}
            >
              Meu primeiro acesso
            </Link>
          </div>
        </header>

        <section className="grid flex-1 gap-10 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="space-y-8">
            <div className="space-y-4">
              <span className="inline-flex rounded-full bg-brand-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-brand-700">
                nucon.app
              </span>
              <h2 className="max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
                Seu dinheiro mais organizado, sem peso e sem complicação.
              </h2>
              <p className="max-w-2xl text-lg text-slate-600">
                O nucon ajuda você a entender para onde seu dinheiro vai, acompanhar seu mês com
                clareza e construir uma rotina financeira mais segura.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-100 bg-white/90 px-4 py-3 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Jornada simples
                </p>
                <p className="mt-2 text-sm font-semibold text-ink">
                  Solicite acesso, entre e comece com clareza.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-white/90 px-4 py-3 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Visual leve
                </p>
                <p className="mt-2 text-sm font-semibold text-ink">
                  Uma experiência bonita, humana e sem ruído.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-white/90 px-4 py-3 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Decisão melhor
                </p>
                <p className="mt-2 text-sm font-semibold text-ink">
                  Mais visão do mês, menos sensação de descontrole.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-ink">Controle claro</p>
                <p className="mt-2 text-sm text-slate-500">
                  Registre entradas e saídas com uma experiência leve e intuitiva.
                </p>
              </div>
              <div className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-ink">Visão do mês</p>
                <p className="mt-2 text-sm text-slate-500">
                  Veja saldo, despesas, receitas e principais categorias sem complicação.
                </p>
              </div>
              <div className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-ink">Base para crescer</p>
                <p className="mt-2 text-sm text-slate-500">
                  Estrutura pronta para evoluir para relatórios e DRE pessoal.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-brand-100 bg-gradient-to-br from-ink via-[#16325f] to-brand-700 p-6 text-white shadow-[0_30px_80px_rgba(18,33,61,0.25)]">
            <p className="text-xs uppercase tracking-[0.3em] text-white/70">Experiência nucon</p>
            <h3 className="mt-4 text-3xl font-extrabold">Seu dinheiro deixa de ser confuso.</h3>
            <p className="mt-4 text-sm leading-6 text-white/80">
              O foco é simples: fazer você se sentir no controle. Menos planilhas espalhadas, menos
              decisões no escuro e mais confiança para acompanhar sua vida financeira.
            </p>

            <div className="mt-8 grid gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <p className="text-sm font-semibold">Receitas e despesas com contexto</p>
                <p className="mt-1 text-sm text-white/70">
                  Cadastros mais humanos, com menos atrito e mais clareza no dia a dia.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <p className="text-sm font-semibold">Contas, categorias e visão financeira</p>
                <p className="mt-1 text-sm text-white/70">
                  Tudo organizado para você entender o que entra, sai e sobra.
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 p-4">
                <p className="text-sm font-semibold">Primeiro acesso com acolhimento</p>
                <p className="mt-1 text-sm text-white/70">
                  Quem ainda não faz parte pode pedir acesso de forma simples, bonita e guiada.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-100 py-8">
          <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-brand-600">
                Por que nucon?
              </p>
              <h3 className="text-3xl font-extrabold text-ink">
                Uma plataforma que respeita seu ritmo e melhora sua relação com o dinheiro.
              </h3>
              <p className="text-sm leading-7 text-slate-500">
                O nucon junta clareza visual, organização prática e uma jornada de uso mais leve
                para que o controle financeiro deixe de ser um peso.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-ink">Entrada guiada</p>
                <p className="mt-2 text-sm text-slate-500">
                  Do primeiro acesso ao uso do sistema, a experiência conduz o usuário sem atrito.
                </p>
              </div>
              <div className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-ink">Painel mais útil</p>
                <p className="mt-2 text-sm text-slate-500">
                  O foco está em entender o mês, não em navegar por telas frias e confusas.
                </p>
              </div>
              <div className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-ink">Aprovação organizada</p>
                <p className="mt-2 text-sm text-slate-500">
                  A fila de acesso traz segurança e uma operação mais cuidadosa desde o começo.
                </p>
              </div>
              <div className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-ink">Base pronta para crescer</p>
                <p className="mt-2 text-sm text-slate-500">
                  Estrutura pensada para evoluir para relatórios, DRE pessoal e acompanhamento mais profundo.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
