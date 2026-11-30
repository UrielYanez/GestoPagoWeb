import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { RoleRoute } from '@/core/router/RoleRoute';
import { NotFoundPage } from '@/shared/components/NotFoundPage';

const mockUseAuth = vi.fn();

vi.mock('@/core/auth/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('RoleRoute protecciones de rol', () => {
  it('bloquea a CLIENTE intentando acceder a ruta ADMIN', () => {
    mockUseAuth.mockReturnValue({
      session: { correo: 'aguayomar77@gmail.com', rol: 'CLIENTE' },
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<div>Zona Admin</div>} />
          </Route>
          <Route path="/dashboard" element={<div>Panel Cliente</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByText('Zona Admin')).toBeNull();
    expect(screen.getByText('Panel Cliente')).toBeTruthy();
  });

  it('permite a ADMIN acceder a ruta ADMIN', () => {
    mockUseAuth.mockReturnValue({
      session: { correo: 'aguayomar77@outlook.com', rol: 'ADMIN' },
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<div>Zona Admin</div>} />
          </Route>
          <Route path="/dashboard" element={<div>Panel Cliente</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Zona Admin')).toBeTruthy();
  });

  it('muestra la página 404 para rutas inexistentes', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isAdmin: false,
      session: { correo: 'aguayomar77@gmail.com', rol: 'CLIENTE' },
    });

    render(
      <MemoryRouter initialEntries={['/ruta-inventada-404']}>
        <Routes>
          <Route path="/dashboard" element={<div>Panel Cliente</div>} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('ERROR 404')).toBeTruthy();
    expect(screen.getByText('Página no encontrada')).toBeTruthy();
    expect(screen.getByText('/ruta-inventada-404')).toBeTruthy();
  });
});
