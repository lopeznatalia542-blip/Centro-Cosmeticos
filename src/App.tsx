import { AppShell } from './components/AppShell';
import { LuminaProvider, useLumina } from './store/LuminaContext';
import { AdminView } from './views/AdminView';
import { CartCheckoutView } from './views/CartCheckoutView';
import { CatalogView } from './views/CatalogView';
import { HomeView } from './views/HomeView';
import { ProductDetailView } from './views/ProductDetailView';

function LuminaRouter() {
  const { route } = useLumina();

  return (
    <AppShell>
      {route === 'inicio' && <HomeView />}
      {route === 'catalogo' && <CatalogView />}
      {route === 'producto' && <ProductDetailView />}
      {route === 'carrito' && <CartCheckoutView />}
      {route === 'panel-admin' && <AdminView />}
    </AppShell>
  );
}

export default function App() {
  return (
    <LuminaProvider>
      <LuminaRouter />
    </LuminaProvider>
  );
}
