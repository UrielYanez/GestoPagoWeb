import { Alert, FieldError, Input, Label, ListBox, Select, Spinner, TextField } from '@heroui/react';
import { useEffect, useRef, useState } from 'react';
import { apiClient, extractApiError } from '@/core/http/apiClient';
import { REGEX_CP_5 } from '@/core/validation/validators';
import type { ApiResponse, CodigoPostalResponseDto } from '@/shared/types/api';

interface CpAddressSelectorProps {
  codigoPostal: string;
  colonia: string;
  municipio: string;
  estado: string;
  errors?: {
    codigoPostal?: string;
    colonia?: string;
    municipio?: string;
    estado?: string;
  };
  onChange: (patch: {
    codigoPostal?: string;
    colonia?: string;
    municipio?: string;
    estado?: string;
  }) => void;
}

export function CpAddressSelector({
  codigoPostal,
  colonia,
  municipio,
  estado,
  errors,
  onChange,
}: CpAddressSelectorProps) {
  const [cpData, setCpData] = useState<CodigoPostalResponseDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);
  const lastFetchedCp = useRef<string>('');
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const cleanCp = codigoPostal.trim();
    if (!REGEX_CP_5.test(cleanCp)) {
      setCpData(null);
      setLookupMessage(null);
      lastFetchedCp.current = '';
      return;
    }
    if (lastFetchedCp.current === cleanCp) {
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLookupMessage(null);

    apiClient
      .post<ApiResponse<CodigoPostalResponseDto>>('/catalogos/codigo-postal', {
        codigoPostal: cleanCp,
      })
      .then((res) => {
        if (cancelled) return;
        const datos = res.data.datos;
        lastFetchedCp.current = cleanCp;
        setCpData(datos);

        const coloniasDisponibles = datos.colonias.map((c) => c.nombre);
        const coloniaValida = coloniasDisponibles.includes(colonia)
          ? colonia
          : coloniasDisponibles[0] || '';

        onChangeRef.current({
          estado: datos.estado,
          municipio: datos.municipio,
          colonia: coloniaValida,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        lastFetchedCp.current = cleanCp;
        setCpData(null);
        const info = extractApiError(err);
        setLookupMessage(
          info.status === 404
            ? 'Código postal no encontrado. Puedes capturar colonia, municipio y estado manualmente.'
            : info.message,
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [codigoPostal, colonia]);

  const coloniaOptions = cpData?.colonias ?? [];
  const hasCpOptions = coloniaOptions.length > 0 && cpData !== null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField isRequired isInvalid={Boolean(errors?.codigoPostal)} variant="secondary">
          <Label>Código Postal (5 dígitos)</Label>
          <div className="relative">
            <Input
              value={codigoPostal}
              maxLength={5}
              inputMode="numeric"
              placeholder="Ej. 01000"
              onChange={(e) => {
                const onlyDigits = e.target.value.replace(/\D/g, '').slice(0, 5);
                onChange({ codigoPostal: onlyDigits });
              }}
            />
            {loading && (
              <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                <Spinner size="sm" color="accent" />
              </div>
            )}
          </div>
          {errors?.codigoPostal && <FieldError>{errors.codigoPostal}</FieldError>}
        </TextField>

        {hasCpOptions ? (
          <Select
            isRequired
            fullWidth
            placeholder="Selecciona una colonia"
            variant="secondary"
            isInvalid={Boolean(errors?.colonia)}
            selectedKey={colonia || null}
            onSelectionChange={(key) => onChange({ colonia: key ? String(key) : '' })}
          >
            <Label>Colonia</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {coloniaOptions.map((item) => (
                  <ListBox.Item
                    key={`${item.nombre}-${item.tipo}`}
                    id={item.nombre}
                    textValue={item.nombre}
                  >
                    <div className="flex flex-col">
                      <span>{item.nombre}</span>
                      <span className="text-xs text-[var(--muted)]">{item.tipo}</span>
                    </div>
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
            {errors?.colonia && <FieldError>{errors.colonia}</FieldError>}
          </Select>
        ) : (
          <TextField isRequired isInvalid={Boolean(errors?.colonia)} variant="secondary">
            <Label>Colonia / Asentamiento</Label>
            <Input
              value={colonia}
              placeholder="Ingresa el CP para desplegar opciones"
              onChange={(e) => onChange({ colonia: e.target.value })}
            />
            {errors?.colonia && <FieldError>{errors.colonia}</FieldError>}
          </TextField>
        )}
      </div>

      {lookupMessage && (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{lookupMessage}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {hasCpOptions ? (
          <Select
            isRequired
            fullWidth
            variant="secondary"
            isInvalid={Boolean(errors?.municipio)}
            selectedKey={municipio || cpData.municipio}
            onSelectionChange={(key) => onChange({ municipio: key ? String(key) : '' })}
          >
            <Label>Municipio / Alcaldía</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id={cpData.municipio} textValue={cpData.municipio}>
                  {cpData.municipio}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              </ListBox>
            </Select.Popover>
            {errors?.municipio && <FieldError>{errors.municipio}</FieldError>}
          </Select>
        ) : (
          <TextField isRequired isInvalid={Boolean(errors?.municipio)} variant="secondary">
            <Label>Municipio / Alcaldía</Label>
            <Input
              value={municipio}
              placeholder="Ej. Álvaro Obregón"
              onChange={(e) => onChange({ municipio: e.target.value })}
            />
            {errors?.municipio && <FieldError>{errors.municipio}</FieldError>}
          </TextField>
        )}

        {hasCpOptions ? (
          <Select
            isRequired
            fullWidth
            variant="secondary"
            isInvalid={Boolean(errors?.estado)}
            selectedKey={estado || cpData.estado}
            onSelectionChange={(key) => onChange({ estado: key ? String(key) : '' })}
          >
            <Label>Estado</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id={cpData.estado} textValue={cpData.estado}>
                  {cpData.estado}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              </ListBox>
            </Select.Popover>
            {errors?.estado && <FieldError>{errors.estado}</FieldError>}
          </Select>
        ) : (
          <TextField isRequired isInvalid={Boolean(errors?.estado)} variant="secondary">
            <Label>Estado</Label>
            <Input
              value={estado}
              placeholder="Ej. Ciudad de México"
              onChange={(e) => onChange({ estado: e.target.value })}
            />
            {errors?.estado && <FieldError>{errors.estado}</FieldError>}
          </TextField>
        )}
      </div>
    </div>
  );
}
