import { useState, useEffect, useMemo } from 'react';
import { StockItem, Order, AppConfig } from './types';
import { DEFAULT_FLAVORS, DEFAULT_CONFIG, MOCK_ORDERS } from './utils';

// Import modular panels
import Dashboard from './components/Dashboard';
import Sales from './components/Sales';
import Stock from './components/Stock';
import Debtors from './components/Debtors';
import Settings from './components/Settings';

// Icons
import { 
  TrendingUp, 
  Layers, 
  ShoppingBag, 
  Users, 
  Settings as SettingsIcon, 
  Sparkles,
  Inbox
} from 'lucide-react';

export default function App() {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Base state managers loaded with custom local storage fallbacks
  const [config, setConfig] = useState<AppConfig>(() => {
    const saved = localStorage.getItem('torcidas_config');
    return saved ? JSON.parse(saved) : DEFAULT_CONFIG;
  });

  const [stock, setStock] = useState<StockItem[]>(() => {
    const saved = localStorage.getItem('torcidas_stock');
    return saved ? JSON.parse(saved) : DEFAULT_FLAVORS;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('torcidas_orders');
    return saved ? JSON.parse(saved) : MOCK_ORDERS;
  });

  // Watchers to trigger persistent updates
  useEffect(() => {
    localStorage.setItem('torcidas_config', JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem('torcidas_stock', JSON.stringify(stock));
  }, [stock]);

  useEffect(() => {
    localStorage.setItem('torcidas_orders', JSON.stringify(orders));
  }, [orders]);

  // Handle adding new custom order (decreases stock levels accordingly)
  const handleAddOrder = (newOrder: Order) => {
    // 1. Add order to history
    setOrders(prev => [newOrder, ...prev]);

    // 2. Decrease Stock levels for each item in the order
    setStock(prevStock => {
      return prevStock.map(stockItem => {
        const orderItem = newOrder.items.find(item => item.flavorId === stockItem.id);
        if (orderItem) {
          return {
            ...stockItem,
            quantity: Math.max(0, stockItem.quantity - orderItem.quantity)
          };
        }
        return stockItem;
      });
    });
  };

  // Safe deletion helper (optionally restores subtracted stock values back to layout)
  const handleDeleteOrder = (orderId: string, restoreStock: boolean) => {
    const targetOrder = orders.find(o => o.id === orderId);
    if (!targetOrder) return;

    // 1. Filter out order
    setOrders(prev => prev.filter(o => o.id !== orderId));

    // 2. Restore physical quantities in inventory stock if requested
    if (restoreStock) {
      setStock(prevStock => {
        return prevStock.map(stockItem => {
          const orderItem = targetOrder.items.find(item => item.flavorId === stockItem.id);
          if (orderItem) {
            return {
              ...stockItem,
              quantity: stockItem.quantity + orderItem.quantity
            };
          }
          return stockItem;
        });
      });
    }
  };

  // Settle / mark order as PAID right from the client profile page
  const handleMarkAsPaid = (orderId: string) => {
    setOrders(prev => {
      return prev.map(order => {
        if (order.id === orderId) {
          return {
            ...order,
            status: 'pago'
          };
        }
        return order;
      });
    });
  };

  // Direct complete database import replacement
  const handleImportData = (imported: { orders: Order[]; stock: StockItem[]; config: AppConfig }) => {
    setConfig(imported.config);
    setStock(imported.stock);
    setOrders(imported.orders);
  };

  // Reset database completely
  const handleResetData = () => {
    setConfig(DEFAULT_CONFIG);
    setStock(DEFAULT_FLAVORS);
    setOrders([]);
  };

  // Outstanding counter helper for badges
  const summaryBadges = useMemo(() => {
    const lowStockCount = stock.filter(item => item.quantity <= item.minQuantity).length;
    
    // Unique customers currently owing money
    const debtorsSet = new Set<string>();
    orders.forEach(order => {
      if (order.status === 'pendente') {
        debtorsSet.add(order.clientName.trim().toLowerCase());
      }
    });

    return {
      lowStockCount,
      debtorsCount: debtorsSet.size
    };
  }, [stock, orders]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      
      {/* Upper Navigation Navbar Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-6 py-4 print:hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🍿</span>
            <div>
              <h1 className="font-bold text-slate-900 tracking-tight leading-none text-base md:text-lg">
                {config.businessName}
              </h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase mt-0.5 tracking-wider">
                Torcidas Sales Management App
              </p>
            </div>
          </div>

          <div className="bg-emerald-50 rounded-lg px-3 py-1.5 hidden md:flex items-center gap-1.5 text-xs text-emerald-800 font-bold border border-emerald-100">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Controle Offline Ativo</span>
          </div>
        </div>
      </header>

      {/* Main layout container with responsive Sidebar for desktop / Bottom layout */}
      <div className="max-w-7xl w-full mx-auto flex-1 flex flex-col md:flex-row px-0 md:px-4 py-0 md:py-6 gap-6">
        
        {/* Desktop Sidebar Navigation Menu Drawer */}
        <aside className="w-64 shrink-0 hidden md:flex flex-col gap-1.5 print:hidden bg-slate-900 text-white rounded-2xl p-5 h-[calc(100vh-140px)] sticky top-24">
          <div className="flex items-center gap-3 pb-5 mb-4 border-b border-slate-800">
            <div className="w-8 h-8 bg-orange-500 rounded flex items-center justify-center font-bold text-xl text-white">T</div>
            <span className="text-xl font-bold tracking-tight uppercase italic text-white">Torcidas Admin</span>
          </div>
          
          <button
            id="nav-btn-dash"
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-bold text-sm transition cursor-pointer ${activeTab === 'dashboard' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <TrendingUp className="w-4 h-4" /> Painel Geral
          </button>

          <button
            id="nav-btn-sales"
            onClick={() => setActiveTab('vendas')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-bold text-sm transition cursor-pointer ${activeTab === 'vendas' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <ShoppingBag className="w-4 h-4" /> Vendas & Pedidos
          </button>

          <button
            id="nav-btn-stock"
            onClick={() => setActiveTab('estoque')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-lg font-bold text-sm transition cursor-pointer ${activeTab === 'estoque' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <span className="flex items-center gap-3">
              <Layers className="w-4 h-4" /> Estoque
            </span>
            {summaryBadges.lowStockCount > 0 && (
              <span className={`text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center animate-pulse ${activeTab === 'estoque' ? 'bg-white text-orange-600' : 'bg-red-500 text-white'}`}>
                {summaryBadges.lowStockCount}
              </span>
            )}
          </button>

          <button
            id="nav-btn-debtors"
            onClick={() => setActiveTab('devedores')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-lg font-bold text-sm transition cursor-pointer ${activeTab === 'devedores' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <span className="flex items-center gap-3">
              <Users className="w-4 h-4" /> Clientes / Dívidas
            </span>
            {summaryBadges.debtorsCount > 0 && (
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${activeTab === 'devedores' ? 'bg-white text-orange-600' : 'bg-red-500 text-white'}`}>
                {summaryBadges.debtorsCount}
              </span>
            )}
          </button>

          <button
            id="nav-btn-settings"
            onClick={() => setActiveTab('ajustes')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-bold text-sm transition cursor-pointer ${activeTab === 'ajustes' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <SettingsIcon className="w-4 h-4" /> Ajustes
          </button>

          {/* Sincronizado via Expo telemetry banner */}
          <div className="mt-auto pt-4 border-t border-slate-800">
            <div className="bg-slate-850 p-3 rounded text-xs text-slate-400 border border-slate-800/50">
              <p className="mb-0.5 font-medium">Sincronizado via Expo</p>
              <p className="font-mono text-[10px] text-slate-500">v1.4.2-stable</p>
            </div>
          </div>
        </aside>

        {/* Content Area Rendering with inner viewport animation */}
        <main className="flex-1 bg-white md:bg-transparent rounded-t-3xl md:rounded-none p-4 md:p-0 pb-24 md:pb-0 min-h-0 relative">
          
          {activeTab === 'dashboard' && (
            <Dashboard 
              orders={orders} 
              stock={stock} 
              onNavigate={setActiveTab} 
            />
          )}

          {activeTab === 'vendas' && (
            <Sales 
              orders={orders} 
              stock={stock} 
              config={config} 
              onAddOrder={handleAddOrder}
              onDeleteOrder={handleDeleteOrder}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'estoque' && (
            <Stock 
              stock={stock} 
              onUpdateStock={setStock} 
            />
          )}

          {activeTab === 'devedores' && (
            <Debtors 
              orders={orders} 
              config={config} 
              onMarkAsPaid={handleMarkAsPaid} 
            />
          )}

          {activeTab === 'ajustes' && (
            <Settings 
              config={config} 
              onUpdateConfig={setConfig} 
              orders={orders}
              stock={stock}
              onImportData={handleImportData}
              onResetData={handleResetData}
            />
          )}

        </main>
      </div>

      {/* Mobile Sticky Bottom Tab Bar (Designed to imitate modern native smartphone navigation look) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 py-2.5 px-3 flex justify-around items-center md:hidden z-40 print:hidden shadow-lg select-none">
        
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition ${activeTab === 'dashboard' ? 'text-orange-500' : 'text-gray-400'}`}
        >
          <TrendingUp className="w-5 h-5" />
          <span className="text-[10px] font-bold">Painel</span>
        </button>

        <button
          onClick={() => setActiveTab('vendas')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition ${activeTab === 'vendas' ? 'text-orange-500' : 'text-gray-400'}`}
        >
          <ShoppingBag className="w-5 h-5" />
          <span className="text-[10px] font-bold">Vendas</span>
        </button>

        <button
          onClick={() => setActiveTab('estoque')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition relative ${activeTab === 'estoque' ? 'text-orange-500' : 'text-gray-400'}`}
        >
          <Layers className="w-5 h-5" />
          {summaryBadges.lowStockCount > 0 && (
            <span className="absolute top-[-2px] right-[-4px] w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
          )}
          <span className="text-[10px] font-bold">Estoque</span>
        </button>

        <button
          onClick={() => setActiveTab('devedores')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition relative ${activeTab === 'devedores' ? 'text-orange-500' : 'text-gray-400'}`}
        >
          <Users className="w-5 h-5" />
          {summaryBadges.debtorsCount > 0 && (
            <span className="absolute top-[-3px] right-[-6px] bg-red-500 text-white text-[8px] font-bold px-1 rounded-full scale-90">
              {summaryBadges.debtorsCount}
            </span>
          )}
          <span className="text-[10px] font-bold">Cobrar</span>
        </button>

        <button
          onClick={() => setActiveTab('ajustes')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition ${activeTab === 'ajustes' ? 'text-orange-500' : 'text-gray-400'}`}
        >
          <SettingsIcon className="w-5 h-5" />
          <span className="text-[10px] font-bold">Ajustes</span>
        </button>

      </nav>

    </div>
  );
}
