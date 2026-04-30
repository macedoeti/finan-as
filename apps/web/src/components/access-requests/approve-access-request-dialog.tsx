'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@acme/ui';
import type { AccessRequestSummary } from '@acme/types';
import { applyServerFieldErrors, getUserFacingErrorMessage } from '@/lib/form-errors';
import { formatCpf, formatPhone, getAgeFromDate, INCOME_RANGE_LABELS } from '@/lib/financial-ui';
import { useAssignableRoles } from '@/hooks/use-assignable-roles';

interface ApproveAccessRequestDialogProps {
  request: AccessRequestSummary | null;
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: { email: string; roleIds: string[] }) => Promise<void>;
}

interface ApproveAccessRequestValues {
  email: string;
  roleIds: string[];
}

export function ApproveAccessRequestDialog({
  request,
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: ApproveAccessRequestDialogProps) {
  const { data: roles } = useAssignableRoles();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ApproveAccessRequestValues>({
    defaultValues: {
      email: '',
      roleIds: [],
    },
  });

  const roleIds = watch('roleIds');

  useEffect(() => {
    if (!request) {
      return;
    }

    const defaultRole = roles?.find((role) => role.name === 'Visualizador')?.id;

    reset({
      email: '',
      roleIds: defaultRole ? [defaultRole] : [],
    });
  }, [request, reset, roles]);

  if (!isOpen || !request) {
    return null;
  }

  const submitForm = handleSubmit(async (values) => {
    try {
      await onSubmit({
        email: values.email,
        roleIds,
      });
    } catch (error) {
      applyServerFieldErrors(error, setError);
      setError('root', {
        type: 'server',
        message: getUserFacingErrorMessage(
          error,
          'Não foi possível aprovar esta solicitação agora.',
        ),
      });
    }
  });

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/35 px-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-[2rem] border border-white/70 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.18)]">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[1.75rem] bg-slate-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-600">
              Aprovação
            </p>
            <h2 className="mt-3 text-2xl font-extrabold text-ink">{request.name}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Revise os dados do pedido e crie o acesso do cliente com um perfil adequado.
            </p>

              <div className="mt-6 space-y-3 text-sm text-slate-600">
                <p>Telefone: {formatPhone(request.phone)}</p>
                <p>CPF: {formatCpf(request.cpf)}</p>
                <p>
                  Idade:{' '}
                  {getAgeFromDate(request.birthDate) !== null
                    ? `${getAgeFromDate(request.birthDate)} anos`
                    : 'Não informada'}
                </p>
                <p>Faixa de renda: {request.incomeRange ? INCOME_RANGE_LABELS[request.incomeRange] : 'Não informada'}</p>
                <p>Como nos conheceu: {request.howDidKnow}</p>
              </div>
          </div>

          <form
            className="space-y-4"
            onSubmit={(event) => {
              void submitForm(event);
            }}
          >
            <div>
              <h3 className="text-lg font-bold text-ink">Criar acesso do cliente</h3>
              <p className="mt-1 text-sm text-slate-500">
                Defina o e-mail e o perfil. O nucon gera uma senha provisória segura e envia tudo por e-mail para o cliente.
              </p>
            </div>

            {errors.root?.message ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {errors.root.message}
              </div>
            ) : null}

            <Input
              label="E-mail de acesso"
              placeholder="cliente@exemplo.com"
              error={errors.email?.message}
              {...register('email', {
                required: 'Informe o e-mail que o cliente usará para entrar.',
                pattern: {
                  value: /\S+@\S+\.\S+/,
                  message: 'Digite um e-mail válido para concluir a aprovação.',
                },
              })}
            />

            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 px-4 py-3 text-sm leading-6 text-emerald-800">
              Assim que você aprovar, o sistema cria uma senha provisória, envia o acesso por e-mail e orienta o cliente a trocar a senha no primeiro uso.
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Perfil de acesso</p>
              <div className="grid gap-2">
                {roles?.map((role) => {
                  const checked = roleIds.includes(role.id);

                  return (
                    <label
                      key={role.id}
                      className={`flex items-start gap-3 rounded-2xl border p-3 transition ${
                        checked ? 'border-brand-200 bg-brand-50/60' : 'border-slate-200'
                      }`}
                    >
                      <input
                        checked={checked}
                        type="checkbox"
                        onChange={(event) => {
                          const nextRoles = event.target.checked
                            ? [...roleIds, role.id]
                            : roleIds.filter((item) => item !== role.id);

                          setValue('roleIds', nextRoles, { shouldValidate: true });
                        }}
                      />
                      <div>
                        <p className="font-semibold text-ink">{role.name}</p>
                        <p className="text-sm text-slate-500">{role.description}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
              {!roleIds.length ? (
                <p className="text-xs text-red-600">
                  Escolha pelo menos um perfil para liberar o acesso.
                </p>
              ) : null}
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button disabled={isSubmitting} variant="ghost" onClick={onClose}>
                Cancelar
              </Button>
              <Button className="bg-emerald-600 text-white hover:bg-emerald-700" disabled={isSubmitting} type="submit">
                {isSubmitting ? 'Criando acesso...' : 'Aprovar e enviar por e-mail'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
