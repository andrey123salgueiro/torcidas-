import { useMemo } from 'react';
import { StockItem, Order } from '../types';
import { formatCurrency } from '../utils';
import { 
  TrendingUp, 
  DollarSign, 
  AlertTriangle, 
  ShoppingBag, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight,
  Sparkles,
  Layers
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';

interface DashboardProps {
  orders: Order[];
  stock: StockItem[];
  onNavigate: (tab: string) => void;
}

export default function Dashboard({ orders, stock, onNavigate }: DashboardProps) {
  // Calculations
  const stats = useMemo(() => {
    let totalRevenue = 0;
    let totalCost = 0;
    let pendingDebts = 0;
    let totalPaidRevenue = 0;
    let totalOrders = orders.length;

    orders.forEach(order => {
      totalRevenue += order.total;
      totalCost += order.totalCost;
      if (order.status === 'pendente') {
        pendingDebts += order.total;
      } else {
        totalPaidRevenue += order.total;
      }
    });

    const totalProfit = totalRevenue - totalCost;
    const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
    
    // Low stock items
    const lowStockItems = stock.filter(item => item.quantity <= item.minQuantity);

    return {
      totalRevenue,
      totalCost,
      totalProfit,
      pendingDebts,
      totalPaidRevenue,
      totalOrders,
      profitMargin,
      lowStockCount: lowStockItems.length,
      lowStockItems
    };
  }, [orders, stock]);

  // Flavor ranking
  const flavorRanking = useMemo(() => {
    const counts: Record<string, { name: string; quantity: number; revenue: number; color: string }> = {};
    
    // Pre-initialize with all flavors
    stock.forEach(item => {
      counts[item.id] = {
        name: item.name.replace('Torcidas ', ''),
        quantity: 0,
        revenue: 0,
        color: item.color
      };
    });

    orders.forEach(order => {
      order.items.forEach(item => {
        if (!counts[item.flavorId]) {
          counts[item.flavorId] = {
            name: item.name.replace('Torcidas ', ''),
            quantity: 0,
            revenue: 0,
            color: 'from-gray-400 to-gray-500'
          };
        }
        counts[item.flavorId].quantity += item.quantity;
        counts[item.flavorId].revenue += item.quantity * item.unitPrice;
      });
    });

    return Object.values(counts)
      .filter(item => item.quantity > 0)
      .sort((a, b) => b.quantity - a.quantity);
  }, [orders, stock]);

  // Chart data: Sales history over the last several months / days
  const chartData = useMemo(() => {
    // Group orders by month/year
    const monthlyGroups: Record<string, { name: string; total: number; profit: number; paid: number }> = {};
    
    // Last 6 months list generator to make sure chart is populated nicely even if orders are few
    const currentDate = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const key = `${year}-${month}`;
      const formatter = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
      const monthLabel = formatter.format(d);
      
      monthlyGroups[key] = {
        name: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1, 3), // e.g. "Jun", "Mai"
        total: 0,
        profit: 0,
        paid: 0
      };
    }

    orders.forEach(order => {
      if (!order.date) return;
      const key = order.date.substring(0, 7); // YYYY-MM
      if (monthlyGroups[key]) {
        monthlyGroups[key].total += order.total;
        monthlyGroups[key].profit += order.profit;
        if (order.status === 'pago') {
          monthlyGroups[key].paid += order.total;
        }
      }
    });

    return Object.keys(monthlyGroups)
      .sort()
      .map(key => ({
        month: key,
        ...monthlyGroups[key]
      }));
  }, [orders]);

  // Top Sold pie chart data
  const pieData = useMemo(() => {
    return flavorRanking.slice(0, 5).map(item => ({
      name: item.name,
      value: item.quantity,
      revenue: item.revenue
    }));
  }, [flavorRanking]);

  // Colors for charts
  const CHART_COLORS = ['#fbbf24', '#f43f5e', '#ef4444', '#10b981', '#f97316', '#a3e635'];

  return (
    <div className="space-y-6 text-slate-900">
      {/* Upper header action banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-[-20px] top-[-20px] opacity-10">
          <Layers className="w-48 h-48" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="bg-orange-500/20 text-orange-400 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider backdrop-blur-sm inline-flex items-center gap-1.5 mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Torcidas Controller Pro
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Painel de Vendas</h1>
            <p className="text-slate-400 text-sm mt-1 max-w-md">
              Acompanhe suas vendas de Torcidas, controle os níveis de estoque e monitore cobranças em tempo real.
            </p>
          </div>
          <button 
            id="dash-btn-new-order"
            onClick={() => onNavigate('vendas')}
            className="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-5 py-3 rounded-lg shadow-md transition duration-200 flex items-center gap-2 text-sm self-stretch md:self-auto justify-center cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" /> Registrar Pedido
          </button>
        </div>
      </div>

      {/* Mini alerts for low stock */}
      {stats.lowStockCount > 0 && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl flex items-start gap-3 shadow-xs border border-red-200/50">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5 animate-pulse" />
          <div className="flex-1">
            <h3 className="text-red-800 font-bold text-sm">Alerta de Estoque Baixo!</h3>
            <p className="text-red-700 text-xs mt-1">
              Os seguintes sabores precisam de reposição imediata:{' '}
              <span className="font-semibold">
                {stats.lowStockItems.map(item => `${item.name.replace('Torcidas ', '')} (${item.quantity} un)`).join(', ')}
              </span>
            </p>
          </div>
          <button 
            id="dash-alert-stock-btn"
            onClick={() => onNavigate('estoque')}
            className="text-red-700 hover:text-red-900 text-xs font-bold underline shrink-0 cursor-pointer"
          >
            Repor Estoque
          </button>
        </div>
      )}

      {/* Numerical Indicators */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total revenue */}
        <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 flex flex-col justify-between hover:shadow-sm transition">
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Faturamento</span>
            <div className="p-2 bg-orange-50 text-orange-500 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
              {formatCurrency(stats.totalRevenue)}
            </div>
            <div className="flex items-center text-emerald-600 text-xs font-semibold mt-1 gap-1">
              <span className="bg-emerald-100 px-1.5 py-0.5 rounded text-[10px] font-bold">Pago</span>
              <span>{formatCurrency(stats.totalPaidRevenue)}</span>
            </div>
          </div>
        </div>

        {/* Total profit */}
        <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 flex flex-col justify-between hover:shadow-sm transition">
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Lucro Estimado</span>
            <div className="p-2 bg-emerald-50 text-emerald-500 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-xl md:text-2xl font-bold text-orange-600 tracking-tight">
              {formatCurrency(stats.totalProfit)}
            </div>
            <div className="flex items-center text-slate-400 text-xs font-medium mt-1 gap-1">
              <span>Margem aproximada: <span className="font-semibold text-slate-600">{stats.profitMargin.toFixed(0)}%</span></span>
            </div>
          </div>
        </div>

        {/* Pending Debts */}
        <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 flex flex-col justify-between hover:shadow-sm transition">
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">A receber (Fiado)</span>
            <div className="p-2 bg-red-50 text-red-500 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className={`text-xl md:text-2xl font-bold tracking-tight ${stats.pendingDebts > 0 ? 'text-red-500' : 'text-slate-800'}`}>
              {formatCurrency(stats.pendingDebts)}
            </div>
            <div className="flex items-center text-slate-400 text-xs font-medium mt-1 gap-1">
              <button 
                id="dash-debtors-nav-btn"
                onClick={() => onNavigate('devedores')}
                className="text-red-500 hover:underline hover:text-red-600 text-left font-semibold cursor-pointer"
              >
                {stats.pendingDebts > 0 ? 'Ver devedores →' : 'Tudo em dia! 🎉'}
              </button>
            </div>
          </div>
        </div>

        {/* High performance orders counter */}
        <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 flex flex-col justify-between hover:shadow-sm transition">
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Total Pedidos</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
              {stats.totalOrders}
            </div>
            <div className="text-slate-400 text-xs mt-1 font-medium">
              Vendas registradas
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Trend line / bar chart of sales */}
        <div className="bg-white rounded-xl p-6 shadow-xs border border-slate-200 lg:col-span-2 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-slate-800 font-bold text-base">Histórico de Vendas</h3>
              <p className="text-xs text-slate-400">Faturamento mensal vs Lucro nos últimos meses</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold">
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 bg-amber-400 rounded-md inline-block"></span>
                <span className="text-slate-600">Venda</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 bg-emerald-500 rounded-md inline-block"></span>
                <span className="text-slate-600">Lucro</span>
              </div>
            </div>
          </div>

          <div className="h-64 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value: any) => [formatCurrency(Number(value)), '']}
                  contentStyle={{ background: '#1e293b', borderRadius: '8px', border: 'none', color: '#fff' }}
                />
                <Bar dataKey="total" name="Venda" fill="#fbbf24" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" name="Lucro" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Mini stats: Sabor mais vendido */}
        <div className="bg-white rounded-xl p-6 shadow-xs border border-slate-200 flex flex-col justify-between">
          <div>
            <h3 className="text-slate-800 font-bold text-base">Sabores Populares</h3>
            <p className="text-xs text-slate-400 mb-4">Ranking por número de pacotes vendidos</p>
          </div>

          <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
            {flavorRanking.length === 0 ? (
              <div className="text-center py-8 text-slate-400 flex flex-col items-center justify-center">
                <Layers className="w-8 h-8 text-slate-350 stroke-1 mb-2" />
                <p className="text-xs font-semibold">Nenhum sabor vendido ainda.</p>
                <button 
                  id="dash-no-sales-add"
                  onClick={() => onNavigate('vendas')}
                  className="mt-3 text-xs font-bold text-orange-500 underline"
                >
                  Registrar primeira venda
                </button>
              </div>
            ) : (
              flavorRanking.map((flavor, idx) => {
                const totalPackages = flavorRanking.reduce((sum, current) => sum + current.quantity, 0);
                const pct = totalPackages > 0 ? (flavor.quantity / totalPackages) * 100 : 0;
                
                return (
                  <div key={flavor.name} className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 flex items-center justify-center font-bold text-[10px] text-slate-500 bg-slate-50 border border-slate-200 rounded">
                          #{idx + 1}
                        </span>
                        <span className="font-bold text-slate-700">{flavor.name}</span>
                      </div>
                      <div className="text-slate-900 font-bold align-baseline">
                        {flavor.quantity} un <span className="text-slate-400 text-[10px] font-normal">({pct.toFixed(0)}%)</span>
                      </div>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full bg-gradient-to-r ${flavor.color || 'from-amber-400 to-yellow-500'} rounded-full`} 
                        style={{ width: `${pct}%` }}
                      ></div>
                    </div>
                    <div className="text-[10px] text-slate-500 flex justify-between px-0.5">
                      <span>Rentabilidade</span>
                      <span>{formatCurrency(flavor.revenue)} faturados</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          
          {flavorRanking.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100 text-center">
              <button 
                id="dash-view-full-stock"
                onClick={() => onNavigate('estoque')}
                className="text-xs font-bold text-orange-500 hover:text-orange-600 hover:underline"
              >
                Gerenciar Preços e Estoque →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Top customers card block / summary of stats */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-white shadow-md">
        <h3 className="font-bold text-sm mb-1 flex items-center gap-2">
          💡 Dica de Negócio: Maximizando o Lucro
        </h3>
        <p className="text-slate-400 text-xs leading-relaxed">
          Atualmente seu preço médio de custo é de <span className="text-orange-400 font-semibold">{formatCurrency(1.50)}</span> por pacote de Torcidas, sendo vendido por <span className="text-orange-400 font-semibold">{formatCurrency(3.00)}</span>. Você obtém <span className="text-emerald-400 font-bold">100% de lucro bruto</span> em cada venda! 
          Mantenha a tabela de preços atualizada nos <span className="font-semibold text-white underline cursor-pointer" onClick={() => onNavigate('ajustes')}>Ajustes</span> para garantir relatórios fiéis. Use o recurso de enviar mensagem rápida via WhatsApp para manter a taxa de inadimplência próxima a zero!
        </p>
      </div>
    </div>
  );
}
