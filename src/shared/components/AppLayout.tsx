import { Button } from '@heroui/react';
import {
  ArrowDownCircle,
  History,
  LayoutDashboard,
  Package,
  ReceiptText,
  Shield,
  ShoppingBag,
  ShoppingCart,
  UserCircle,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { useCart } from '@/core/cart/CartContext';
import { Navbar } from '@/shared/components/Navbar';

const CLIENT_LINKS = [
  { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
  { to: '/cuentas', label: 'Mis cuentas', icon: Wallet },
  { to: '/depositos', label: 'Historial de depósitos', icon: ArrowDownCircle },
  { to: '/catalogo', label: 'Catálogo de productos', icon: ShoppingBag },
  { to: '/pagar', label: 'Carrito y pagos', icon: ShoppingCart },
  { to: '/historial', label: 'Historial y conciliación', icon: History },
  { to: '/perfil', label: 'Mi perfil', icon: UserCircle },
];

const ADMIN_LINKS = [
  { to: '/admin', label: 'Resumen global', icon: Shield, end: true },
  { to: '/admin/productos', label: 'Productos y sincronización', icon: Package },
  { to: '/admin/usuarios', label: 'Usuarios y administradores', icon: Users },
  { to: '/admin/clientes', label: 'Clientes', icon: UserCircle },
  { to: '/admin/cuentas', label: 'Cuentas y saldos', icon: Wallet },
  { to: '/admin/transacciones', label: 'Auditoría transacciones', icon: ReceiptText },
  { to: '/perfil', label: 'Mi perfil', icon: LayoutDashboard },
];

export function AppLayout() {
  const { isAdmin } = useAuth();
  const { totalItemsCount } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = isAdmin ? ADMIN_LINKS : CLIENT_LINKS;

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
      {links.map((item) => {
        const Icon = item.icon;
        const showCartBadge = !isAdmin && item.to === '/pagar' && totalItemsCount > 0;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={'end' in item ? Boolean(item.end) : false}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#FFC93C] text-[#2B2D31] shadow-sm font-semibold'
                  : 'text-[#D9DADC] hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {showCartBadge && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFC93C] px-1.5 text-[11px] font-bold text-[#2B2D31]">
                {totalItemsCount}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#3E4148] bg-[#2B2D31] text-white lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFC93C] text-base font-black text-[#2B2D31]">
            GP
          </span>
          <div>
            <p className="text-base font-bold leading-none text-white">GestoPago</p>
            <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-[#FFC93C]">
              {isAdmin ? 'Consola Admin' : 'Banca y Servicios'}
            </p>
          </div>
        </div>
        {renderLinks()}
        <div className="border-t border-white/10 p-4 text-xs text-[#D9DADC]/70">
          GestoPago · Plataforma de pagos y servicios con 2FA TOTP y OTP.
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#2B2D31] text-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFC93C] text-sm font-black text-[#2B2D31]">
                  GP
                </span>
                <span className="font-bold">GestoPago</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                isIconOnly
                onPress={() => setMobileOpen(false)}
                className="text-white"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            {renderLinks(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
