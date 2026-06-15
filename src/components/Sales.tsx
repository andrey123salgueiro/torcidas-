import React, { useState, useMemo, FormEvent } from 'react';
import { StockItem, Order, OrderItem, AppConfig } from '../types';
import { 
  formatCurrency, 
  formatDateBR, 
  createWhatsAppReceiptLink, 
  exportOrderToText 
} from '../utils';
import { 
  Plus, 
  Minus, 
  ShoppingBag, 
  User, 
  Phone, 
  Search, 
  Trash2, 
  Eye, 
  DollarSign, 
  Printer, 
  Copy, 
  Check, 
  FileText, 
  Calendar,
  AlertCircle,
  TrendingUp,
  MessageSquare,
  ChevronRight,
  Sparkles
} from 'lucide-react';

interface SalesProps {
  orders: Order[];
  stock: StockItem[];
  config: AppConfig;
  onAddOrder: (order: Order) => void;
  onDeleteOrder: (orderId: string, restoreStock: boolean) => void;
  onNavigate: (tab: string) => void;
}

export default function Sales({ 
  orders, 
  stock, 
  config, 
  onAddOrder, 
  onDeleteOrder,
  onNavigate 
}: SalesProps) {
  // Navigation tabs within sales
  const [salesSubTab, setSalesSubTab] = useState<'nova-venda' | 'historico'>('nova-venda');

  // New order form states
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [orderItems, setOrderItems] = useState<Record<string, number>>({}); // flavorId -> qty
  const [status, setStatus] = useState<'pago' | 'pendente'>('pago');
  const [notes, setNotes] = useState('');

  // Search & Filter orders list
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pago' | 'pendente'>('todos');

  // Receipt Modal view state
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);
  const [copiedText, setCopiedText] = useState(false);

  // Form selections and stock updates validation helpers
  const currentAvailableStockMap = useMemo(() => {
    const map: Record<string, number> = {};
    stock.forEach(item => {
      map[item.id] = item.quantity;
    });
    return map;
  }, [stock]);

  // Handle setting/updating items quantity in order creation
  const updateItemQty = (flavorId: string, delta: number) => {
    const currentQty = orderItems[flavorId] || 0;
    const itemStock = currentAvailableStockMap[flavorId] || 0;
    const newQty = Math.max(0, currentQty + delta);

    if (newQty > itemStock) {
      alert(`Quantidade selecionada excede o atual estoque disponível (${itemStock} unidades).`);
      return;
    }

    setOrderItems(prev => ({
      ...prev,
      [flavorId]: newQty
    }));
  };

  // Live preview totals for the order being drafted
  const draftTotals = useMemo(() => {
    let rawTotal = 0;
    let rawCost = 0;
    let totalItems = 0;
    const itemsList: OrderItem[] = [];

    Object.entries(orderItems).forEach(([id, qtyVal]) => {
      const qty = Number(qtyVal);
      if (qty <= 0) return;
      const targetFlavor = stock.find(item => item.id === id);
      if (targetFlavor) {
        const itemCost = targetFlavor.unitCost;
        const itemPrice = targetFlavor.unitPrice;
        
        rawTotal += itemPrice * qty;
        rawCost += itemCost * qty;
        totalItems += qty;
        
        itemsList.push({
          flavorId: id,
          name: targetFlavor.name,
          quantity: qty,
          unitPrice: itemPrice,
          unitCost: itemCost
        });
      }
    });

    return {
      total: rawTotal,
      cost: rawCost,
      profit: rawTotal - rawCost,
      totalItems,
      itemsList
    };
  }, [orderItems, stock]);

  // Submit order handler
  const handleCreateOrderSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!clientName.trim()) {
      alert('Por favor, informe o nome do cliente!');
      return;
    }

    if (draftTotals.itemsList.length === 0) {
      alert('Por favor, adicione pelo menos um item ao pedido de Torcidas!');
      return;
    }

    // Generate unique code ID
    const nextIdNum = orders.length > 0 ? Math.max(...orders.map(o => {
      const match = o.id.match(/\d+/);
      return match ? parseInt(match[0], 10) : 1000;
    })) + 1 : 1001;
    
    const newOrder: Order = {
      id: `T-${nextIdNum}`,
      clientName: clientName.trim(),
      clientPhone: clientPhone.replace(/\D/g, '') || '', // Save only numbers
      items: draftTotals.itemsList,
      total: draftTotals.total,
      totalCost: draftTotals.cost,
      profit: draftTotals.profit,
      date: new Date().toISOString().substring(0, 10), // current date YYYY-MM-DD
      status,
      notes: notes.trim() || undefined
    };

    onAddOrder(newOrder);

    // Reset Form states
    setClientName('');
    setClientPhone('');
    setOrderItems({});
    setStatus('pago');
    setNotes('');

    setSalesSubTab('historico');
    
    // Automatically trigger receipt modal so they can share or print!
    setSelectedReceiptOrder(newOrder);
  };

  // Order item deletion helper with stock recovery choice dropdown
  const handleDeleteOrderClick = (order: Order) => {
    const choice = confirm(`Deseja mesmo DELETAR o pedido #${order.id} de ${order.clientName}?\n\nClique em OK para remover e RESTAURAR os produtos de volta ao estoque.\nClique em CANCELAR caso queira cancelar esta exclusão.`);
    
    if (choice) {
      onDeleteOrder(order.id, true);
    }
  };

  // Filtering orders history list
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSearch = order.clientName.toLowerCase().includes(orderSearch.toLowerCase()) || order.id.toLowerCase().includes(orderSearch.toLowerCase());
      const matchesStatus = statusFilter === 'todos' ? true : order.status === statusFilter;
      return matchesSearch && matchesStatus;
    }).sort((a, b) => b.id.localeCompare(a.id)); // Newest first
  }, [orders, orderSearch, statusFilter]);

  // Copies styled ticket text to clipboard (emojis oriented Brazilian small business style)
  const handleCopyToClipboard = (order: Order) => {
    const formattedText = exportOrderToText(order, config.pixKey);
    navigator.clipboard.writeText(formattedText);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 3000);
  };

  // Thermal trigger browser print dialog
  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="space-y-6 text-slate-900">
      {/* Sales main tabs navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-850 tracking-tight">Vendas de Torcidas</h1>
          <p className="text-sm text-slate-450 mt-0.5">Registre novos pedidos de salgadinho e gerencie as faturas anteriores.</p>
        </div>

        {/* Sub tab select button pill */}
        <div className="bg-slate-100 p-1 rounded-lg flex w-full sm:w-auto">
          <button
            onClick={() => setSalesSubTab('nova-venda')}
            className={`flex-1 sm:flex-initial px-5 py-2 rounded-md font-bold text-xs transition flex items-center justify-center gap-1.5 ${salesSubTab === 'nova-venda' ? 'bg-white text-orange-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <ShoppingBag className="w-3.5 h-3.5" /> Registrar Pedido
          </button>
          <button
            onClick={() => setSalesSubTab('historico')}
            className={`flex-1 sm:flex-initial px-5 py-2 rounded-md font-bold text-xs transition flex items-center justify-center gap-1.5 ${salesSubTab === 'historico' ? 'bg-white text-orange-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <FileText className="w-3.5 h-3.5" /> Histórico ({orders.length})
          </button>
        </div>
      </div>

      {/* Tabs panels render */}
      {salesSubTab === 'nova-venda' ? (
        <form onSubmit={handleCreateOrderSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main order form picker products */}
          <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 lg:col-span-2 space-y-6">
            <h2 className="text-slate-800 font-bold text-base flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-orange-500" /> Selecione os Sabores de Torcidas
            </h2>

            {/* Flavor Cards grid picking listing */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {stock.map((item) => {
                const draftQty = orderItems[item.id] || 0;
                const isAvailable = item.quantity > 0;

                return (
                  <div 
                    key={item.id}
                    className={`p-4 rounded-lg border transition relative flex items-center justify-between gap-3 ${draftQty > 0 ? 'bg-orange-50/20 border-orange-400 ring-1 ring-orange-400' : 'bg-white border-slate-200 hover:bg-slate-50/50'} ${!isAvailable ? 'opacity-60 bg-slate-50' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      {/* Flavor banner color node */}
                      <div className={`w-9 h-9 rounded bg-gradient-to-br ${item.color} shadow-xs flex items-center justify-center text-white text-xs`}>
                        🍿
                      </div>
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-sm">{item.name.replace('Torcidas ', '')}</h3>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span>Estoque: <strong className={item.quantity <= item.minQuantity ? 'text-red-600 font-extrabold' : 'text-slate-700'}>{item.quantity} un</strong></span>
                          <span>•</span>
                          <span className="text-orange-600 font-bold">{formatCurrency(item.unitPrice)}</span>
                        </p>
                      </div>
                    </div>

                    {/* Simple inline picker count */}
                    {isAvailable ? (
                      <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
                        <button
                          type="button"
                          onClick={() => updateItemQty(item.id, -1)}
                          className="w-6 h-6 flex items-center justify-center text-slate-500 hover:text-red-600 bg-white hover:bg-slate-100 font-bold rounded transition"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center font-black text-xs text-slate-900">{draftQty}</span>
                        <button
                          type="button"
                          onClick={() => updateItemQty(item.id, 1)}
                          className="w-6 h-6 flex items-center justify-center text-slate-500 hover:text-emerald-700 bg-white hover:bg-slate-100 font-bold rounded transition"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <span className="bg-red-55 px-2 py-1 text-red-600 font-bold text-[9px] rounded uppercase">
                        Sem Estoque
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Direct stock navigation button if everything is empty */}
            {stock.length === 0 && (
              <div className="text-center py-6">
                <p className="text-xs text-slate-400 font-semibold">Nenhum sabor cadastrado no estoque ainda.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('estoque')}
                  className="mt-2 text-xs font-bold text-orange-500 underline"
                >
                  Configurar estoque de produtos
                </button>
              </div>
            )}
          </div>

          {/* Client customer data form and live totals summary block */}
          <div className="space-y-6">
            
            {/* Customer parameters form */}
            <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 space-y-4">
              <h2 className="text-slate-500 font-bold text-xs uppercase tracking-wider block">Dados do Cliente</h2>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 flex items-center gap-1">
                    <User className="w-3 h-3 text-slate-400" /> Nome do Cliente
                  </label>
                  <input
                    id="sales-client-name"
                    type="text"
                    placeholder="Ex: João Silva"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-orange-500 focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" /> WhatsApp (DDD + Número)
                  </label>
                  <input
                    id="sales-client-phone"
                    type="tel"
                    placeholder="Ex: 11999998888"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-orange-500 focus:bg-white"
                  />
                  <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                    Servirá para o envio facilitado das cobranças de fiado e recibos diretos.
                  </p>
                </div>

                {/* Settle state toggle buttons */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Situação Financeira</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      id="sales-status-btn-paid"
                      onClick={() => setStatus('pago')}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 border ${status === 'pago' ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`}
                    >
                      🟢 Pago à Vista / Pix
                    </button>
                    <button
                      type="button"
                      id="sales-status-btn-debt"
                      onClick={() => setStatus('pendente')}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 border ${status === 'pendente' ? 'bg-red-500 text-white border-red-500 shadow-xs' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`}
                    >
                      🔴 Fiado (Pendente)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Observações do Pedido</label>
                  <textarea
                    id="sales-order-notes"
                    placeholder="Ex: Pegar na sexta, troco para 50, etc."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500 focus:bg-white min-h-[60px]"
                  />
                </div>
              </div>
            </div>

            {/* Calculations and submit action card */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-white shadow-xl space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400">Resumo da Compra</h3>
              
              {/* Draft basket summary list */}
              <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
                {draftTotals.itemsList.length === 0 ? (
                  <p className="text-xs text-slate-450 text-center py-4 font-semibold">Nenhum salgadinho selecionado no menu ao lado.</p>
                ) : (
                  draftTotals.itemsList.map(item => (
                    <div key={item.flavorId} className="flex justify-between items-center text-xs">
                      <span className="text-slate-350">
                        {item.quantity}x <span className="text-white font-semibold">{item.name.replace('Torcidas ', '')}</span>
                      </span>
                      <span className="font-medium font-mono">{formatCurrency(item.quantity * item.unitPrice)}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-2">
                <div className="flex justify-between items-center text-xs text-slate-400">
                  <span>Preço estimado de custo:</span>
                  <span className="font-mono">{formatCurrency(draftTotals.cost)}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-emerald-400 font-semibold">
                  <span className="flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5" /> Lucro estimado nesta venda:</span>
                  <span className="font-bold font-mono">{formatCurrency(draftTotals.profit)}</span>
                </div>
                
                <div className="flex justify-between items-center pt-2 text-sm font-bold border-t border-slate-800">
                  <span>VALOR TOTAL:</span>
                  <span className="text-orange-450 text-lg font-bold font-mono">{formatCurrency(draftTotals.total)}</span>
                </div>
              </div>

              {/* Submit trigger button */}
              <button
                type="submit"
                id="sales-btn-submit-order"
                disabled={draftTotals.itemsList.length === 0}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-lg text-xs tracking-wide shadow-md hover:shadow-lg transition flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" /> Finalizar e Registrar Venda
              </button>
            </div>
          </div>
        </form>
        ) : (
          /* History panel */
          <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 space-y-6">
          {/* Filtering bar row */}
          <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            {/* Search client input */}
            <div className="relative w-full md:w-80">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
              </div>
              <input
                id="sales-history-search"
                type="text"
                placeholder="Pesquisar por cliente..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="pl-9 pr-4 py-1.5 w-full bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-orange-500 focus:outline-none"
              />
            </div>

            {/* Settle filters */}
            <div className="flex gap-2 w-full md:w-auto justify-end">
              <button
                type="button"
                id="sales-filter-all"
                onClick={() => setStatusFilter('todos')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition cursor-pointer ${statusFilter === 'todos' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
              >
                Todos
              </button>
              <button
                type="button"
                id="sales-filter-paid"
                onClick={() => setStatusFilter('pago')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition flex items-center gap-1 cursor-pointer ${statusFilter === 'pago' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
              >
                🟢 Pagos
              </button>
              <button
                type="button"
                id="sales-filter-pending"
                onClick={() => setStatusFilter('pendente')}
                className={`px-3 py-1.5 rounded text-xs font-bold transition flex items-center gap-1 cursor-pointer ${statusFilter === 'pendente' ? 'bg-red-500 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
              >
                🔴 Fiados
              </button>
            </div>
          </div>

          {/* List of Orders in Database */}
          <div className="space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="text-center py-10 text-slate-400 font-semibold text-xs">
                Nenhum pedido correspondente ao critério de busca.
              </div>
            ) : (
              filteredOrders.map((order) => {
                return (
                  <div 
                    key={order.id}
                    className="border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-slate-50/50 transition"
                  >
                    {/* Customer overview detail items list */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="bg-slate-150 font-black text-slate-700 text-[10px] px-2 py-0.5 rounded">
                          #{order.id}
                        </span>
                        <span className="text-slate-400 text-[10px] flex items-center gap-1 font-semibold">
                          <Calendar className="w-3 h-3" /> {formatDateBR(order.date)}
                        </span>
                        {/* Status chip */}
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${order.status === 'pago' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-850'}`}>
                          {order.status === 'pago' ? 'Pago' : 'Fiado'}
                        </span>
                      </div>
                      
                      <h3 className="font-bold text-slate-900 text-sm">{order.clientName}</h3>
                      
                      {/* Items descriptions */}
                      <p className="text-xs text-slate-600 font-medium">
                        {order.items.map(it => `${it.quantity}x ${it.name.replace('Torcidas ', '')}`).join(', ')}
                      </p>
                    </div>

                    {/* Subtotal, profit and Receipt tools row actions */}
                    <div className="flex items-center justify-between md:justify-end gap-6 w-full md:w-auto border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                      <div className="text-left md:text-right">
                        <span className="font-bold text-slate-900 text-sm block">
                          {formatCurrency(order.total)}
                        </span>
                        <span className="text-[10px] text-emerald-650 font-semibold block flex items-center gap-1 justify-start md:justify-end">
                          <TrendingUp className="w-3 h-3" /> Lucro: {formatCurrency(order.profit)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 justify-end">
                        {/* Open Receipt modal trigger button */}
                        <button
                          type="button"
                          onClick={() => setSelectedReceiptOrder(order)}
                          className="p-2 hover:bg-orange-50 text-orange-600 rounded border border-slate-200 hover:border-orange-250 transition bg-white cursor-pointer"
                          title="Visualizar Recibo Completo"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Direct WhatsApp communication thread */}
                        {order.clientPhone && (
                          <a
                            href={order.status === 'pago' ? createWhatsAppReceiptLink(order) : createWhatsAppReceiptLink(order)}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 hover:bg-emerald-50 text-[#25D366] rounded border border-slate-200 hover:border-[#25D366]/20 transition bg-white"
                            title="Compartilhar Comprovante no WhatsApp"
                          >
                            <MessageSquare className="w-4 h-4 fill-current text-[#25D366]" />
                          </a>
                        )}

                        {/* Delete entry trigger */}
                        <button
                          type="button"
                          onClick={() => handleDeleteOrderClick(order)}
                          className="p-2 hover:bg-red-50 text-red-500 rounded border border-slate-200 hover:border-red-200 transition bg-white cursor-pointer"
                          title="Remover Registro de Venda"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* RENDER MODAL: Beautiful Printable Comprovante / Receipt Dialog */}
      {selectedReceiptOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 print:p-0 print:bg-white print:absolute print:inset-0">
          <div className="bg-white rounded-xl w-full max-w-sm max-h-[95vh] overflow-y-auto shadow-2xl flex flex-col justify-between border border-slate-200 print:max-h-full print:shadow-none print:w-full print:max-w-full">
            
            {/* Modal Body: Ticket style rendering */}
            <div className="p-6 space-y-6 flex-1 print:p-0 text-slate-800" id="print-area">
              
              {/* Receipt Header branding strip */}
              <div className="text-center space-y-1.5 pb-4 border-b border-dashed border-slate-250">
                <span className="text-2xl text-orange-500 font-bold block">🍿</span>
                <h3 className="font-bold text-slate-900 text-base uppercase tracking-wider">{config.businessName}</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Resumo de Pedido de Torcidas</p>
              </div>

              {/* Order specifications column info */}
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Pedido ID:</span>
                  <strong className="text-slate-900 font-mono">#{selectedReceiptOrder.id}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Data:</span>
                  <span className="font-mono">{formatDateBR(selectedReceiptOrder.date)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cliente:</span>
                  <strong className="text-slate-900">{selectedReceiptOrder.clientName}</strong>
                </div>
                {selectedReceiptOrder.clientPhone && (
                  <div className="flex justify-between">
                    <span>Telefone:</span>
                    <span className="font-mono">{selectedReceiptOrder.clientPhone}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span>Situação Financeira:</span>
                  <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded ${selectedReceiptOrder.status === 'pago' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                    {selectedReceiptOrder.status === 'pago' ? 'PAGO' : 'PENDENTE DE PAGAMENTO'}
                  </span>
                </div>
              </div>

              {/* Items divider table custom */}
              <div className="space-y-2 border-t border-b border-slate-150 py-4">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-2">Itens Solicitados</span>
                
                {selectedReceiptOrder.items.map(item => (
                  <div key={item.flavorId} className="flex justify-between items-start text-xs text-slate-700">
                    <div>
                      <strong className="text-slate-950">{item.quantity}x</strong> {item.name.replace('Torcidas ', '')}
                      <span className="block text-[10px] text-slate-400 font-semibold">{formatCurrency(item.unitPrice)} cada</span>
                    </div>
                    <span className="font-mono text-slate-900">{formatCurrency(item.quantity * item.unitPrice)}</span>
                  </div>
                ))}
              </div>

              {/* Grand Total output summary */}
              <div className="flex justify-between items-center py-1">
                <span className="font-bold text-slate-800 text-sm">VALOR TOTAL:</span>
                <span className="font-bold text-orange-500 text-xl font-mono">{formatCurrency(selectedReceiptOrder.total)}</span>
              </div>

              {/* Custom notes section inside receipt */}
              {selectedReceiptOrder.notes && (
                <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase mb-0.5">Observação</span>
                  <p className="text-xs text-slate-600 leading-normal font-medium">{selectedReceiptOrder.notes}</p>
                </div>
              )}

              {/* Show Pix instructions key only when payment status is unpaid */}
              {selectedReceiptOrder.status === 'pendente' && (
                <div className="border border-dashed border-red-200 bg-red-50/50 p-3 rounded-lg text-center space-y-1">
                  <span className="text-[9px] text-red-800 font-bold tracking-wider uppercase block">Instruções para Pagamento Pix</span>
                  <span className="font-mono text-xs text-slate-700 font-bold block select-all bg-white py-1 rounded border border-slate-200 border-dashed">
                    {config.pixKey}
                  </span>
                  <span className="text-[9px] text-slate-400 block">Favor transferir o valor e enviar o comprovante.</span>
                </div>
              )}

              {/* Thank you note */}
              <div className="text-center pt-2">
                <p className="text-xs text-slate-400 italic">Muito obrigado pela preferência! 😊🍿</p>
              </div>

            </div>

            {/* Modal Actions Footer: PDF Print tools */}
            <div className="p-4 bg-slate-50 rounded-b-xl border-t border-slate-200 flex flex-col gap-2.5 print:hidden">
              <div className="grid grid-cols-2 gap-2">
                {/* Print button shortcut */}
                <button
                  type="button"
                  id="receipt-modal-print-btn"
                  onClick={handlePrintReceipt}
                  className="bg-slate-900 hover:bg-black text-white font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Imprimir (PDF)
                </button>

                {/* Instant copy code text */}
                <button
                  type="button"
                  id="receipt-modal-copy-btn"
                  onClick={() => handleCopyToClipboard(selectedReceiptOrder)}
                  className="bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-600 font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedText ? (
                     <>
                       <Check className="w-4 h-4 text-emerald-600" /> Copiado!
                     </>
                  ) : (
                     <>
                       <Copy className="w-4 h-4" /> Copiar Texto
                     </>
                  )}
                </button>
              </div>

              {/* Close receipt trigger */}
              <button
                type="button"
                id="receipt-modal-close-btn"
                onClick={() => setSelectedReceiptOrder(null)}
                className="text-xs text-slate-500 hover:text-slate-900 font-bold text-center py-1 underline hover:no-underline cursor-pointer"
              >
                Fechar Comprovante
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Simple style tag injection to override standard print pages to only show target tickets */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #print-area, #print-area * {
            visibility: visible;
          }
          #print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
          }
        }
      `}</style>

    </div>
  );
}
