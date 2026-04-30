'use client';

import { useMemo, useState } from 'react';
import { Button, Card, Input } from '@acme/ui';
import type { FamilyMemberSummary } from '@acme/types';
import { FamilyMemberDrawer } from '@/components/family/family-member-drawer';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { MoneyValue } from '@/components/ui/money-value';
import { useFinancialAccounts } from '@/hooks/use-financial-accounts';
import { useFamilyMembers } from '@/hooks/use-family-members';
import { apiClient } from '@/lib/api-client';
import { FAMILY_RELATIONSHIP_LABELS, formatCurrency, normalizeText } from '@/lib/financial-ui';
import { getUserFacingErrorMessage } from '@/lib/form-errors';
import { useFeedback } from '@/providers/feedback-provider';

export default function FamilyPage() {
  const { showToast } = useFeedback();
  const { data, error, reload } = useFamilyMembers();
  const { data: accounts } = useFinancialAccounts();
  const [selectedMember, setSelectedMember] = useState<FamilyMemberSummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [relationshipFilter, setRelationshipFilter] = useState<'ALL' | FamilyMemberSummary['relationship']>('ALL');
  const [dependencyFilter, setDependencyFilter] = useState<'ALL' | 'DEPENDENT' | 'INDEPENDENT'>('ALL');
  const [memberToDelete, setMemberToDelete] = useState<FamilyMemberSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const allMembers = data?.data ?? [];

  const members = useMemo(() => {
    const query = normalizeText(search);
    return allMembers.filter((item) => {
      const matchesSearch = !query || normalizeText(item.name).includes(query);
      const matchesRelationship = relationshipFilter === 'ALL' || item.relationship === relationshipFilter;
      const matchesDependency =
        dependencyFilter === 'ALL' ||
        (dependencyFilter === 'DEPENDENT' && item.isDependent) ||
        (dependencyFilter === 'INDEPENDENT' && !item.isDependent);
      return matchesSearch && matchesRelationship && matchesDependency;
    });
  }, [allMembers, dependencyFilter, relationshipFilter, search]);

  const familyMetrics = useMemo(
    () => ({
      dependents: allMembers.filter((item) => item.isDependent).length,
      livesTogether: allMembers.filter((item) => item.livesWithUser).length,
      monthlySupport: allMembers.reduce(
        (sum, item) => sum + (item.pensionAmount ?? 0) + (item.estimatedMonthlyCost ?? 0),
        0,
      ),
    }),
    [allMembers],
  );

  async function handleDelete() {
    if (!memberToDelete) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/family-members/${memberToDelete.id}`);
      showToast({
        tone: 'success',
        title: 'Cadastro removido',
        description: 'O vínculo familiar foi removido com sucesso.',
      });
      setMemberToDelete(null);
      await reload();
    } catch (caughtError) {
      showToast({
        tone: 'error',
        title: 'Não foi possível remover',
        description: getUserFacingErrorMessage(caughtError, 'Tente novamente em instantes.'),
      });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-2">
          <span className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-rose-700">
            Vida em família
          </span>
          <div>
            <h1 className="text-2xl font-bold text-ink">Família</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-500">
              Inclua filhos, dependentes e pessoas importantes para que o nucon acompanhe sua vida financeira de forma mais completa e conectada à sua realidade.
            </p>
          </div>
        </div>
        <Button
          className="rounded-2xl"
          onClick={() => {
            setSelectedMember(null);
            setIsOpen(true);
          }}
        >
          Nova pessoa
        </Button>
      </div>

      {error ? (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-medium text-rose-700">{error}</p>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="border-white/80 bg-white/92">
          <p className="text-sm text-slate-500">Dependentes</p>
          <p className="mt-2 text-3xl font-black text-ink">{familyMetrics.dependents}</p>
        </Card>
        <Card className="border-rose-100 bg-rose-50/85">
          <p className="text-sm text-rose-700">Morando com você</p>
          <p className="mt-2 text-3xl font-black text-rose-700">{familyMetrics.livesTogether}</p>
        </Card>
        <Card className="border-amber-100 bg-amber-50/85">
          <p className="text-sm text-amber-700">Impacto mensal estimado</p>
          <MoneyValue className="mt-2 block text-3xl font-black text-amber-700" value={formatCurrency(familyMetrics.monthlySupport)} />
        </Card>
      </section>

      <Card className="bg-white/92">
        <div className="grid gap-3 md:grid-cols-[1fr_220px_220px]">
          <Input
            label="Buscar pessoa"
            placeholder="Procure pelo nome"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Vínculo
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={relationshipFilter}
              onChange={(event) => setRelationshipFilter(event.target.value as 'ALL' | FamilyMemberSummary['relationship'])}
            >
              <option value="ALL">Todos</option>
              {Object.entries(FAMILY_RELATIONSHIP_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            Dependência
            <select
              className="rounded-xl border border-slate-300 px-3 py-2.5"
              value={dependencyFilter}
              onChange={(event) => setDependencyFilter(event.target.value as 'ALL' | 'DEPENDENT' | 'INDEPENDENT')}
            >
              <option value="ALL">Todos</option>
              <option value="DEPENDENT">Dependentes</option>
              <option value="INDEPENDENT">Sem dependência</option>
            </select>
          </label>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {members.map((member) => (
          <Card key={member.id} className="border-white/80 bg-white/92">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-ink">{member.name}</h2>
                <p className="text-sm text-slate-500">{FAMILY_RELATIONSHIP_LABELS[member.relationship]}</p>
                <p className="text-sm text-slate-500">
                  {member.isDependent ? 'Dependente financeiro' : 'Sem dependência financeira direta'}
                </p>
                <p className="text-sm text-slate-500">
                  {member.livesWithUser ? 'Mora com você' : 'Não mora com você'}
                </p>
                <p className="text-sm text-slate-500">
                  {member.paysPension
                    ? <>
                        Pensão mensal:{' '}
                        {member.pensionAmount !== null ? (
                          <MoneyValue value={formatCurrency(member.pensionAmount)} />
                        ) : (
                          'Valor não informado'
                        )}
                      </>
                    : 'Sem pensão mensal registrada'}
                </p>
                <p className="text-sm text-slate-500">
                  Custo estimado:{' '}
                  {member.estimatedMonthlyCost !== null ? (
                    <MoneyValue value={formatCurrency(member.estimatedMonthlyCost)} />
                  ) : (
                    'Não informado'
                  )}
                </p>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setSelectedMember(member);
                  setIsOpen(true);
                }}
              >
                Editar
              </Button>
              <Button variant="ghost" onClick={() => setMemberToDelete(member)}>
                Excluir
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {!members.length ? (
        <Card className="bg-white/92">
          <p className="text-sm text-slate-500">
            {allMembers.length
              ? 'Nenhuma pessoa combina com os filtros escolhidos.'
              : 'Nenhum vínculo familiar cadastrado ainda.'}
          </p>
        </Card>
      ) : null}

      <FamilyMemberDrawer
        accounts={accounts?.data ?? []}
        member={selectedMember}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSuccess={() => {
          setIsOpen(false);
          void reload();
        }}
      />

      <ConfirmationDialog
        confirmLabel="Excluir cadastro"
        description={memberToDelete ? `Você está prestes a excluir o cadastro de "${memberToDelete.name}".` : ''}
        isLoading={isDeleting}
        isOpen={Boolean(memberToDelete)}
        title="Excluir vínculo"
        tone="danger"
        onCancel={() => setMemberToDelete(null)}
        onConfirm={() => {
          void handleDelete();
        }}
      />
    </div>
  );
}
