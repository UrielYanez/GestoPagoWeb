import { Chip } from '@heroui/react';

export function StatusBadge({ status }: { status?: string | boolean | null }) {
  if (typeof status === 'boolean') {
    return (
      <Chip color={status ? 'success' : 'danger'} variant="soft" size="sm">
        <Chip.Label>{status ? 'Activo' : 'Inactivo'}</Chip.Label>
      </Chip>
    );
  }

  const val = (status || '').toUpperCase();
  switch (val) {
    case 'EXITOSA':
    case 'ACTIVA':
    case 'ACTIVE':
    case 'APROBADO':
    case 'CONCILIADO_APROBADO':
      return (
        <Chip color="success" variant="soft" size="sm">
          <Chip.Label>{val}</Chip.Label>
        </Chip>
      );
    case 'PENDIENTE_CONCILIACION':
    case 'EN_PROCESO':
      return (
        <Chip color="warning" variant="soft" size="sm">
          <Chip.Label>{val.replaceAll('_', ' ')}</Chip.Label>
        </Chip>
      );
    case 'RECHAZADA':
    case 'RECHAZADO':
    case 'INACTIVA':
    case 'INACTIVE':
    case 'BLOQUEADA':
      return (
        <Chip color="danger" variant="soft" size="sm">
          <Chip.Label>{val}</Chip.Label>
        </Chip>
      );
    case 'ADMIN':
      return (
        <Chip color="accent" variant="soft" size="sm">
          <Chip.Label>ADMIN</Chip.Label>
        </Chip>
      );
    case 'CLIENTE':
      return (
        <Chip color="default" variant="soft" size="sm">
          <Chip.Label>CLIENTE</Chip.Label>
        </Chip>
      );
    default:
      return (
        <Chip color="default" variant="soft" size="sm">
          <Chip.Label>{val || '—'}</Chip.Label>
        </Chip>
      );
  }
}
