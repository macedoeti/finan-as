import Link from 'next/link';
import { Button, Card } from '@acme/ui';

export default function UnauthorizedPage() {
  return (
    <Card className="mx-auto max-w-xl text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">
        Acesso restrito
      </p>
      <h1 className="mt-3 text-3xl font-extrabold text-ink">Voce nao tem permissao para esta area</h1>
      <p className="mt-3 text-sm text-slate-500">
        Seu perfil nao possui autorizacao para acessar esta rota no momento.
      </p>
      <div className="mt-6">
        <Link href="/app/dashboard">
          <Button>Voltar ao dashboard</Button>
        </Link>
      </div>
    </Card>
  );
}
