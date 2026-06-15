import { useState, useMemo } from 'react';
import { StockItem } from '../types';
import { formatCurrency } from '../utils';
import { Plus, Minus, Info, AlertTriangle, RefreshCw, Edit2, TrendingUp } from 'lucide-react';

interface StockProps {
  stock: StockItem[];
  onUpdateStock: (updatedStock: StockItem[]) => void;
}

export default function Stock({ stock, onUpdateStock }: StockProps) {
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editCost, setEditCost] = useState<string>('');
  const [editPrice, setEditPrice] = useState<string>('');
  const [editMin, setEditMin] = useState<string>('');
  const [filterLow, setFilterLow] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Quick quantity updates (+1, +5, -1, -5)
  const handleQtyChange = (id: string, delta: number) => {
    const updated = stock.map(item => {
      if (item.id === id) {
        const newQty = Math.max(0, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    });
    onUpdateStock(updated);
  };

  // Start pricing editing
  const startEditing = (item: StockItem) => {
    setEditingItem(item.id);
    setEditCost(String(item.unitCost));
    setEditPrice(String(item.unitPrice));
    setEditMin(String(item.minQuantity));
  };

  // Save pricing changes
  const savePricing = (id: string) => {
    const parsedCost = parseFloat(editCost);
    const parsedPrice = parseFloat(editPrice);
    const parsedMin = parseInt(editMin, 10);

    if (isNaN(parsedCost) || isNaN(parsedPrice) || isNaN(parsedMin)) {
      alert('Por favor, preencha valores válidos!');
      return;
    }

    const updated = stock.map(item => {
      if (item.id === id) {
        return {
          ...item,
          unitCost: Math.max(0, parsedCost),
          unitPrice: Math.max(0, parsedPrice),
          minQuantity: Math.max(0, parsedMin)
        };
      }
      return item;
    });

    onUpdateStock(updated);
    setEditingItem(null);
  };

  // Stock Summary calculations
  const totals = useMemo(() => {
    let totalItemsCount = 0;
    let totalCostVal = 0;
    let totalSaleVal = 0;
    let minStockAlerts = 0;

    stock.forEach(item => {
      totalItemsCount += item.quantity;
      totalCostVal += item.quantity * item.unitCost;
      totalSaleVal += item.quantity * item.unitPrice;
      if (item.quantity <= item.minQuantity) {
        minStockAlerts++;
      }
    });

    return {
      totalItemsCount,
      totalCostVal,
      totalSaleVal,
      totalProfitVal: totalSaleVal - totalCostVal,
      minStockAlerts
    };
  }, [stock]);

  // Filtering stock list
  const filteredStock = useMemo(() => {
    return stock.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesLow = filterLow ? item.quantity <= item.minQuantity : true;
      return matchesSearch && matchesLow;
    });
  }, [stock, searchTerm, filterLow]);

  // Quick preset refill helper
  const handleRefillAllPreset = () => {
    if (confirm('Deseja abastecer +10 pacotes de cada sabor para repor o estoque rapidamente?')) {
      const updated = stock.map(item => ({
        ...item,
        quantity: item.quantity + 10
      }));
      onUpdateStock(updated);
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      {/* Stock header layout */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-850 tracking-tight">Controle de Estoque</h1>
          <p className="text-sm text-slate-450 mt-0.5 animate-fade-in">Configure quantidades, preços de custo, venda e veja lucros estimados.</p>
        </div>
        <button 
          id="stock-btn-quick-fill"
          onClick={handleRefillAllPreset}
          className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white font-bold px-4 py-2 rounded-lg shadow-xs text-xs cursor-pointer transition"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Abastecer Todos (+10 un)
        </button>
      </div>

      {/* Stock Value Insights Box (Bento-inspired stats cards) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-orange-50 rounded-xl p-5 border border-orange-100">
          <div className="flex justify-between items-center text-orange-850 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Volume em Estoque</span>
            <span className="bg-orange-500/20 text-orange-950 px-2 py-0.5 rounded text-[10px] font-bold">Pacotes</span>
          </div>
          <div className="text-3xl font-bold text-orange-900">{totals.totalItemsCount} <span className="text-base font-medium">unidades</span></div>
          <p className="text-xs text-orange-700/80 mt-1">Total de salgadinhos disponíveis para comercialização imediata.</p>
        </div>

        <div className="bg-emerald-50 rounded-xl p-5 border border-emerald-100">
          <div className="flex justify-between items-center text-emerald-850 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Investimento Ativo</span>
            <span className="bg-emerald-500/10 text-emerald-900 px-2 py-0.5 rounded text-[10px] font-bold">Custo Total</span>
          </div>
          <div className="text-2xl font-bold text-emerald-900">{formatCurrency(totals.totalCostVal)}</div>
          <p className="text-xs text-emerald-700/80 mt-1">Dinheiro investido na mercadoria atual em estoque.</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-white shadow-sm">
          <div className="flex justify-between items-center text-slate-350 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Retorno Estimado</span>
            <span className="bg-orange-500/30 text-orange-400 px-2 py-0.5 rounded text-[10px] font-bold">Lucro Potencial</span>
          </div>
          <div className="text-2xl font-bold text-orange-500">{formatCurrency(totals.totalProfitVal)}</div>
          <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-orange-500" />
            <span>Faturamento bruto previsto: <strong className="text-white">{formatCurrency(totals.totalSaleVal)}</strong>.</span>
          </p>
        </div>
      </div>

      {/* Filter and search bar layout */}
      <div className="bg-white rounded-xl p-4 shadow-xs border border-slate-200 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="w-full md:w-80">
          <input
            id="stock-search-input"
            type="text"
            placeholder="Buscar por sabor de Torcidas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500"
          />
        </div>

        <div className="flex gap-2 w-full md:w-auto justify-end">
          <button
            id="stock-btn-filter-all"
            onClick={() => setFilterLow(false)}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${!filterLow ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Todos ({stock.length})
          </button>
          <button
            id="stock-btn-filter-low"
            onClick={() => setFilterLow(true)}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${filterLow ? 'bg-red-500 text-white' : 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-150'}`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Estoque Crítico ({totals.minStockAlerts})
          </button>
        </div>
      </div>

      {/* Stock Cards / Grid list */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredStock.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center col-span-2 border border-slate-200 text-slate-400 font-semibold text-xs">
            Nenhum sabor de Torcidas encontrado com as restrições atuais.
          </div>
        ) : (
          filteredStock.map(item => {
            const isLow = item.quantity <= item.minQuantity;
            const isEditing = editingItem === item.id;
            
            // Raw profit calculation
            const profitPerUnit = item.unitPrice - item.unitCost;
            const itemProfitPercent = item.unitPrice > 0 ? (profitPerUnit / item.unitPrice) * 100 : 0;

            return (
              <div 
                key={item.id} 
                className={`bg-white rounded-xl p-4 border transition flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs hover:border-slate-300 ${isLow ? 'border-red-300 bg-red-50/10' : 'border-slate-200'}`}
              >
                {/* Visual identity flavor indicator */}
                <div className="flex items-start gap-3.5">
                  <div className={`w-10 h-10 rounded bg-gradient-to-br ${item.color} shadow-xs shrink-0 flex items-center justify-center text-white text-xs font-bold`}>
                    🍿
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                      {item.name}
                      {isLow && (
                        <span className="bg-red-100 text-red-700 text-[9px] font-bold uppercase px-2 py-0.5 rounded tracking-wider animate-pulse">
                          Baixo
                        </span>
                      )}
                    </h3>
                    
                    {/* Compact Pricing summary */}
                    {!isEditing ? (
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                        <span>Custo: <strong className="text-slate-700">{formatCurrency(item.unitCost)}</strong></span>
                        <span className="w-1 h-1 bg-slate-250 rounded-full"></span>
                        <span>Venda: <strong className="text-orange-600">{formatCurrency(item.unitPrice)}</strong></span>
                        <span className="w-1 h-1 bg-slate-250 rounded-full"></span>
                        <span className="text-emerald-650 font-bold" title="Margem de Lucro Unitária">
                          +{formatCurrency(profitPerUnit)} ({itemProfitPercent.toFixed(0)}%)
                        </span>
                      </div>
                    ) : (
                      <div className="mt-2.5 p-3 bg-slate-50 rounded-lg space-y-2.5 border border-slate-200 max-w-sm">
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div>
                            <label className="block text-slate-500 font-bold mb-1">Preço Custo (R$)</label>
                            <input
                              type="number"
                              step="0.01"
                              value={editCost}
                              onChange={(e) => setEditCost(e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-orange-500 text-xs font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-500 font-bold mb-1">Preço Venda (R$)</label>
                            <input
                              type="number"
                              step="0.01"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-orange-500 text-xs font-bold text-orange-650"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-slate-500 text-[10px] font-bold mb-1">Qtd Mínima p/ Alerta</label>
                          <input
                            type="number"
                            value={editMin}
                            onChange={(e) => setEditMin(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-orange-500 text-xs"
                          />
                        </div>
                        <div className="flex gap-1.5 justify-end mt-1">
                          <button
                            onClick={() => setEditingItem(null)}
                            className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-2.5 py-1 rounded text-[10px] cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => savePricing(item.id)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1 rounded text-[10px] cursor-pointer"
                          >
                            Salvar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Interactive Quick counter controls & Editor trigger */}
                <div className="flex items-center gap-4 justify-between border-t md:border-t-0 pt-2.5 md:pt-0 border-slate-100">
                  {/* Stock Quantity adjust tools */}
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Estoque Físico</span>
                    <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200">
                      {/* Qty edit shortcuts */}
                      <button
                        onClick={() => handleQtyChange(item.id, -5)}
                        className="w-6.5 h-6.5 flex items-center justify-center font-bold rounded text-[11px] bg-red-100 hover:bg-red-200 text-red-700 transition"
                        title="Subtrair 5"
                      >
                        -5
                      </button>
                      <button
                        onClick={() => handleQtyChange(item.id, -1)}
                        className="w-6.5 h-6.5 flex items-center justify-center rounded bg-white hover:bg-slate-200 text-slate-755 transition border border-slate-200 shadow-xs"
                        title="Subtrair 1"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      
                      <span className="w-8 text-center font-bold text-slate-900 text-xs">{item.quantity}</span>
                      
                      <button
                        onClick={() => handleQtyChange(item.id, 1)}
                        className="w-6.5 h-6.5 flex items-center justify-center rounded bg-white hover:bg-slate-200 text-slate-755 transition border border-slate-200 shadow-xs"
                        title="Adicionar 1"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleQtyChange(item.id, 5)}
                        className="w-6.5 h-6.5 flex items-center justify-center font-bold rounded text-[11px] bg-emerald-100 hover:bg-emerald-250 text-emerald-800 transition"
                        title="Somar 5"
                      >
                        +5
                      </button>
                    </div>
                  </div>

                  {/* Pricing Edit trigger */}
                  {!isEditing && (
                    <button
                      onClick={() => startEditing(item)}
                      className="p-2 bg-slate-50 text-slate-500 hover:bg-orange-50 hover:text-orange-605 rounded border border-slate-250 transition bg-white cursor-pointer"
                      title="Editar Preços"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Info Warning box */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex gap-2.5 items-start mt-4">
        <Info className="w-4 h-4 text-orange-500 mt-0.5 shrink-0" />
        <p className="text-xs text-slate-500 leading-relaxed font-medium">
          <strong>Como funciona o estoque crítico?</strong> Quando o estoque de algum sabor de Torcidas atinge ou fica abaixo da quantidade mínima configurada, um alerta especial é exibido. Você pode configurar alertas personalizados para cada sabor clicando no ícone do lápis.
        </p>
      </div>
    </div>
  );
}
