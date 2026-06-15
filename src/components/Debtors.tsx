import { useMemo, useState } from 'react';
import { Order, AppConfig } from '../types';
import { formatCurrency, createWhatsAppBillingLink, formatDateBR } from '../utils';
import { 
  DollarSign, 
  Search, 
  MessageCircle, 
  CheckCircle, 
  AlertCircle, 
  User, 
  Phone,
  Calendar,
  ChevronDown,
  ChevronUp,
  Inbox
} from 'lucide-react';

interface DebtorsProps {
  orders: Order[];
  config: AppConfig;
  onMarkAsPaid: (orderId: string) => void;
}

interface GroupedDebt {
  clientName: string;
  clientPhone: string;
  totalDebt: number;
  orders: Order[];
}

export default function Debtors({ orders, config, onMarkAsPaid }: DebtorsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedClient, setExpandedClient] = useState<string | null>(null);

  // Group pending orders by Client
  const groupedDebts = useMemo(() => {
    const clients: Record<string, GroupedDebt> = {};

    orders.forEach(order => {
      if (order.status !== 'pendente') return;
      
      const key = order.clientName.trim().toLowerCase();
      if (!clients[key]) {
        clients[key] = {
          clientName: order.clientName,
          clientPhone: order.clientPhone,
          totalDebt: 0,
          orders: []
        };
      }
      clients[key].totalDebt += order.total;
      clients[key].orders.push(order);
    });

    // Convert to array and filter by search term
    return Object.values(clients)
      .filter(debtor => debtor.clientName.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => b.totalDebt - a.totalDebt);
  }, [orders, searchTerm]);

  // Aggregate outstanding stats
  const aggregateStats = useMemo(() => {
    let totalOutstanding = 0;
    let totalDebtorsCount = 0;

    groupedDebts.forEach(item => {
      totalOutstanding += item.totalDebt;
      totalDebtorsCount++;
    });

    return {
      totalOutstanding,
      totalDebtorsCount
    };
  }, [groupedDebts]);

  const toggleExpandClient = (name: string) => {
    setExpandedClient(prev => prev === name ? null : name);
  };

  // Helper to send cumulative billing message for customers with multiple orders
  const triggerCumulativeWhatsAppBilling = (debtor: GroupedDebt) => {
    const totalRaw = debtor.totalDebt;
    
    // Build robust summary text for cumulative orders
    let orderDescriptions = '';
    debtor.orders.forEach((ord) => {
      const itemsText = ord.items.map(it => `${it.quantity}x Torcidas ${it.name.replace('Torcidas ', '')}`).join(', ');
      orderDescriptions += `👉 *Pedido #${ord.id}* (${formatDateBR(ord.date)}): ${itemsText} - *${formatCurrency(ord.total)}*\n`;
    });

    const text = `Olá, *${debtor.clientName}*! Tudo bem?\n\nPassando para enviar o resumo das suas pendências de *Torcidas* 🍿:\n\n` +
      `${orderDescriptions}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `💰 *Total Pendente:* *${formatCurrency(totalRaw)}*\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n\n` +
      `Caso queira liquidar no Pix para facilitar, segue a chave:\n` +
      `🗝️ *Chave Pix:* \`${config.pixKey}\`\n\n` +
      `Se já pagou, favor enviar o comprovante por aqui. Muito obrigado pela preferência! 😊🍿🔥`;

    const cleanPhone = debtor.clientPhone.replace(/\D/g, '');
    const phoneWithCountry = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    const url = `https://api.whatsapp.com/send?phone=${phoneWithCountry}&text=${encodeURIComponent(text)}`;
    
    window.open(url, '_blank');
  };

  // Single order quick payment settle trigger
  const handleSettleOrder = (orderId: string, clientName: string) => {
    if (confirm(`Confirmar que o pedido #${orderId} de ${clientName} foi totalmente pago?`)) {
      onMarkAsPaid(orderId);
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      {/* Header section */}
      <div>
        <h1 className="text-2xl font-bold text-slate-850 tracking-tight">Controle de Devedores (Fiado)</h1>
        <p className="text-sm text-slate-450 mt-0.5">Veja cobranças pendentes, liquide débitos e automatize os envios via WhatsApp.</p>
      </div>

      {/* Aggregate metrics bento row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Outstanding Debt total */}
        <div className="bg-red-50 border border-red-150 rounded-xl p-5 flex items-center justify-between">
          <div>
            <span className="text-red-800 text-xs font-bold uppercase tracking-wider block">Total Fiado Pendente</span>
            <span className="text-3xl font-bold text-rose-650 mt-0.5 block">
              {formatCurrency(aggregateStats.totalOutstanding)}
            </span>
            <span className="text-xs text-red-700/80 mt-1 inline-block font-medium">
              Acompanhe de perto para acelerar a liquidação.
            </span>
          </div>
          <div className="w-11 h-11 bg-red-100 text-red-700 rounded-lg flex items-center justify-center shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Total debtors profiles count */}
        <div className="bg-orange-50 border border-orange-100 rounded-xl p-5 flex items-center justify-between">
          <div>
            <span className="text-orange-800 text-xs font-bold uppercase tracking-wider block">Clientes Devedores</span>
            <span className="text-3xl font-bold text-orange-950 mt-0.5 block">
              {aggregateStats.totalDebtorsCount} <span className="text-sm font-medium">pessoas</span>
            </span>
            <span className="text-xs text-orange-700 font-medium mt-1 inline-block">
              Média de {formatCurrency(aggregateStats.totalOutstanding / (aggregateStats.totalDebtorsCount || 1))} por cliente devendo.
            </span>
          </div>
          <div className="w-11 h-11 bg-orange-100 text-orange-850 rounded-lg flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search Input filter bar */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-slate-400" />
        </div>
        <input
          id="debtors-search-input"
          type="text"
          placeholder="Filtrar por nome do devedor..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9 pr-4 py-1.5 w-full bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-orange-500 focus:outline-none focus:border-transparent"
        />
      </div>

      {/* Debtors List Accordion style */}
      <div className="space-y-3">
        {groupedDebts.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border border-slate-200 text-slate-400 flex flex-col items-center justify-center">
            <Inbox className="w-10 h-10 text-slate-350 stroke-1 mb-2" />
            <p className="font-bold text-slate-700 text-sm">Nenhum devedor pendente! 🎉</p>
            <p className="text-xs mt-1">Todas as faturas estão 100% liquidadas e em dia.</p>
          </div>
        ) : (
          groupedDebts.map((debtor) => {
            const isExpanded = expandedClient === debtor.clientName;
            
            return (
              <div 
                key={debtor.clientName}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden transition shadow-xs hover:border-slate-300"
              >
                {/* Accordion Trigger Header card */}
                <div 
                  onClick={() => toggleExpandClient(debtor.clientName)}
                  className="p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4 cursor-pointer hover:bg-slate-50/50 transition"
                >
                  <div className="flex items-center gap-3.5">
                    {/* Visual profile initials */}
                    <div className="w-10 h-10 bg-red-100 text-red-700 font-bold rounded-lg flex items-center justify-center text-xs uppercase shrink-0">
                      {debtor.clientName.trim().substring(0, 2)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">{debtor.clientName}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 font-medium">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> 
                        <span>{debtor.clientPhone || 'Sem telefone'}</span>
                        <span className="text-slate-300">•</span>
                        <span className="font-bold text-rose-500">{debtor.orders.length} {debtor.orders.length === 1 ? 'pedido fiado' : 'pedidos fiados'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 justify-between sm:justify-end">
                    {/* Sum Outstanding text */}
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Devido</span>
                      <strong className="text-rose-600 font-bold text-base block">
                        {formatCurrency(debtor.totalDebt)}
                      </strong>
                    </div>

                    {/* Expand Chevron */}
                    <div className="p-1 bg-slate-50 rounded text-slate-400">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </div>

                {/* Extended Details panel */}
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/50 p-4 space-y-4">
                    {/* Quick cumulative Whatsapp billing trigger standard */}
                    {debtor.clientPhone && (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                        <div>
                          <h4 className="text-xs font-bold text-slate-800">Cobrança Consolidada</h4>
                          <p className="text-[11px] text-slate-500 font-medium">Enviar um texto resumido de todos os {debtor.orders.length} pedidos e chave Pix.</p>
                        </div>
                        <button
                          onClick={() => triggerCumulativeWhatsAppBilling(debtor)}
                          className="flex items-center justify-center gap-1.5 bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs font-bold px-3.5 py-2 rounded-lg shadow-xs transition cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4 fill-white" /> Cobrar via WhatsApp
                        </button>
                      </div>
                    )}

                    {/* Pending list tickets detail items */}
                    <div className="space-y-3">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Detalhes das Pendências</span>
                      {debtor.orders.map((order) => {
                        return (
                          <div 
                            key={order.id}
                            className="bg-white rounded-lg p-3.5 border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                          >
                            <div className="space-y-1">
                              {/* Title order + date */}
                              <div className="flex items-center gap-2">
                                <span className="bg-slate-100 text-slate-700 font-bold px-1.5 py-0.5 rounded text-[10px]">
                                  #{order.id}
                                </span>
                                <span className="text-[10px] text-slate-400 flex items-center gap-1 font-semibold">
                                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                  {formatDateBR(order.date)}
                                </span>
                              </div>
                              
                              {/* Flavors summary */}
                              <div className="text-xs font-bold text-slate-700">
                                {order.items.map(it => `${it.quantity}x ${it.name}`).join(' + ')}
                              </div>

                              {/* Custom client notes */}
                              {order.notes && (
                                <p className="text-[11px] text-orange-650 bg-orange-50 px-2 py-0.5 rounded inline-block font-medium">
                                  <strong>Obs:</strong> {order.notes}
                                </p>
                              )}
                            </div>

                            {/* Ticket Price & Action tools */}
                            <div className="flex items-center gap-4 justify-between w-full md:w-auto border-t md:border-t-0 pt-2 md:pt-0 border-slate-100">
                              <span className="font-bold text-slate-900 text-sm">
                                {formatCurrency(order.total)}
                              </span>

                              <div className="flex items-center gap-1.5 w-full md:w-auto justify-end">
                                {/* Single item cobranca whatsapp helper */}
                                {order.clientPhone && (
                                  <a
                                    href={createWhatsAppBillingLink(order, config.pixKey)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1.5 hover:bg-emerald-50 text-emerald-600 rounded border border-slate-200 transition bg-white"
                                    title="Enviar cobrança individual deste pedido"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5 fill-current text-[#25D366]" />
                                  </a>
                                )}

                                {/* Complete payment check trigger */}
                                <button
                                  onClick={() => handleSettleOrder(order.id, debtor.clientName)}
                                  className="flex items-center gap-1 bg-slate-100 hover:bg-emerald-600 text-slate-700 hover:text-white border border-slate-200 hover:border-emerald-600 text-xs font-bold px-2.5 py-1.5 rounded cursor-pointer transition"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" /> Pago
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer guideline instructions */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex gap-2 w-full text-xs text-slate-500 leading-relaxed">
        <AlertCircle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
        <p className="font-medium">
          <strong>Como funcionam as cobranças no WhatsApp?</strong> O sistema gera mensagens formatadas prontas especificando as faturas, sabores comprados, preço, data e anexa de forma inteligente a chave Pix cadastrada em Ajustes, permitindo agilizar o contato com o cliente rapidamente.
        </p>
      </div>
    </div>
  );
}
