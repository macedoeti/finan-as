import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from '@nestjs/common';

interface FieldValidationError {
  field: string;
  messages: string[];
}

const FIELD_LABELS: Record<string, string> = {
  name: 'nome',
  type: 'tipo',
  institution: 'instituição',
  initialBalance: 'saldo inicial',
  color: 'cor',
  isActive: 'status',
  icon: 'ícone',
  sortOrder: 'ordem de exibição',
  direction: 'tipo de lançamento',
  title: 'nome do lançamento',
  description: 'descrição',
  amount: 'valor',
  transactionDate: 'data da movimentação',
  competencyDate: 'mês de referência',
  status: 'situação',
  accountId: 'conta',
  categoryId: 'categoria',
  notes: 'observações',
  email: 'e-mail',
  password: 'senha',
  refreshToken: 'código de acesso',
  roleIds: 'perfis de acesso',
  phone: 'telefone',
};

function getFieldLabel(propertyPath: string) {
  const property = propertyPath.split('.').at(-1) ?? propertyPath;
  return FIELD_LABELS[property] ?? property;
}

function formatConstraintMessage(propertyPath: string, constraint: string) {
  const label = getFieldLabel(propertyPath);

  switch (constraint) {
    case 'isNotEmpty':
      return `Preencha o campo ${label}.`;
    case 'isString':
      return `Preencha o campo ${label} com um texto válido.`;
    case 'isEnum':
      return `Escolha uma opção válida para ${label}.`;
    case 'isNumber':
      return label === 'valor'
        ? 'Informe um valor válido.'
        : `Informe um número válido para ${label}.`;
    case 'min':
      if (label === 'valor') {
        return 'Informe um valor maior que zero.';
      }

      return `Informe um valor válido para ${label}.`;
    case 'isDateString':
      return `Informe uma data válida para ${label}.`;
    case 'isUUID':
      return `Escolha uma ${label} válida.`;
    case 'isBoolean':
      return `Escolha uma opção válida para ${label}.`;
    case 'isInt':
      return `Informe um número inteiro válido para ${label}.`;
    case 'whitelistValidation':
      return `O campo ${label} não precisa ser enviado agora.`;
    default:
      return `Revise o campo ${label} e tente novamente.`;
  }
}

function collectValidationErrors(
  errors: ValidationError[],
  parentPath?: string,
): FieldValidationError[] {
  return errors.flatMap((error) => {
    const propertyPath = parentPath ? `${parentPath}.${error.property}` : error.property;
    const messages = Object.keys(error.constraints ?? {}).map((constraint) =>
      formatConstraintMessage(propertyPath, constraint),
    );

    const fieldError: FieldValidationError[] =
      messages.length > 0
        ? [
            {
              field: propertyPath,
              messages,
            },
          ]
        : [];

    return [...fieldError, ...collectValidationErrors(error.children ?? [], propertyPath)];
  });
}

export function buildValidationException(errors: ValidationError[]) {
  const fieldErrors = collectValidationErrors(errors);
  const messages: string[] = fieldErrors.flatMap((item: FieldValidationError) => item.messages);

  return new BadRequestException({
    message:
      messages.length > 0
        ? messages
        : ['Não foi possível salvar agora. Revise os dados informados e tente novamente.'],
    fieldErrors,
  });
}
