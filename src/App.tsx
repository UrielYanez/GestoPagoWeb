import { Toast } from '@heroui/react';
import { AuthProvider } from '@/core/auth/AuthContext';
import { CartProvider } from '@/core/cart/CartContext';
import { AppRouter } from '@/core/router/AppRouter';
import { ThemeProvider } from '@/core/theme/ThemeContext';

export default function App() {
  return (
    <ThemeProvider>
      <Toast.Provider placement="top end" />
      <AuthProvider>
        <CartProvider>
          <AppRouter />
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
