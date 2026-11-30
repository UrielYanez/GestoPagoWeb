import { Avatar, Button, Dropdown, Label } from '@heroui/react';
import { LogOut, Menu, Shield, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { ThemeToggleButton } from '@/shared/components/ThemeToggleButton';

interface NavbarProps {
  onOpenMobileMenu: () => void;
}

export function Navbar({ onOpenMobileMenu }: NavbarProps) {
  const { session, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const initials = (session?.nombreCliente || session?.correo || 'GP')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          isIconOnly
          onPress={onOpenMobileMenu}
          className="lg:hidden"
          aria-label="Abrir menú de navegación"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2 lg:hidden">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFC93C] text-sm font-black text-[#2B2D31]">
            GP
          </span>
          <span className="font-bold tracking-tight text-[var(--foreground)]">GestoPago</span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <ThemeToggleButton />

        <Dropdown>
          <Dropdown.Trigger className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-2.5 py-1.5 text-left transition hover:opacity-90">
            <Avatar size="sm" className="bg-[#FFC93C] text-[#2B2D31] font-bold">
              <Avatar.Fallback>{initials}</Avatar.Fallback>
            </Avatar>
            <div className="hidden flex-col sm:flex">
              <span className="max-w-[150px] truncate text-xs font-semibold text-[var(--foreground)]">
                {session?.nombreCliente || session?.correo}
              </span>
              <span className="text-[11px] text-[var(--muted)]">
                {isAdmin ? 'Cuenta administrativa' : 'Cuenta personal'}
              </span>
            </div>
          </Dropdown.Trigger>
          <Dropdown.Popover placement="bottom end">
            <Dropdown.Menu
              aria-label="Opciones de perfil"
              onAction={(key) => {
                const action = String(key);
                if (action === 'profile') navigate('/perfil');
                if (action === 'admin') navigate('/admin');
                if (action === 'dashboard') navigate('/dashboard');
                if (action === 'logout') void handleLogout();
              }}
            >
              <Dropdown.Section>
                <Dropdown.Item id="info" textValue={session?.correo || 'Usuario'} isDisabled>
                  <div className="flex flex-col gap-1 py-0.5">
                    <span className="text-xs font-semibold">{session?.correo}</span>
                    <span className="text-[11px] text-[var(--muted)]">
                      {isAdmin ? 'Cuenta administrativa' : 'Cuenta personal'}
                    </span>
                  </div>
                </Dropdown.Item>
              </Dropdown.Section>
              <Dropdown.Section>
                {!isAdmin && (
                  <Dropdown.Item id="profile" textValue="Mi perfil">
                    <User className="h-4 w-4" />
                    <Label>Mi perfil completo</Label>
                  </Dropdown.Item>
                )}
                {isAdmin && (
                  <Dropdown.Item id="admin" textValue="Panel Admin">
                    <Shield className="h-4 w-4" />
                    <Label>Panel Administrador</Label>
                  </Dropdown.Item>
                )}
                {isAdmin && (
                  <Dropdown.Item id="profile" textValue="Mi perfil">
                    <User className="h-4 w-4" />
                    <Label>Mi perfil</Label>
                  </Dropdown.Item>
                )}
              </Dropdown.Section>
              <Dropdown.Section>
                <Dropdown.Item id="logout" textValue="Cerrar sesión" variant="danger">
                  <LogOut className="h-4 w-4" />
                  <Label>Cerrar sesión</Label>
                </Dropdown.Item>
              </Dropdown.Section>
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
      </div>
    </header>
  );
}
