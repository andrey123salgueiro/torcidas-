import { StockItem, Order, AppConfig } from './types';

export const DEFAULT_FLAVORS: StockItem[] = [
  { id: 'queijo', name: 'Torcidas Queijo', quantity: 45, minQuantity: 10, unitCost: 1.50, unitPrice: 3.00, color: 'from-amber-400 to-yellow-500' },
  { id: 'presunto', name: 'Torcidas Presunto', quantity: 30, minQuantity: 10, unitCost: 1.50, unitPrice: 3.00, color: 'from-pink-400 to-rose-500' },
  { id: 'churrasco', name: 'Torcidas Churrasco', quantity: 20, minQuantity: 10, unitCost: 1.50, unitPrice: 3.00, color: 'from-red-500 to-red-700' },
  { id: 'cebola', name: 'Torcidas Cebola', quantity: 15, minQuantity: 10, unitCost: 1.50, unitPrice: 3.00, color: 'from-emerald-400 to-green-600' },
  { id: 'pimenta', name: 'Torcidas Pimenta', quantity: 22, minQuantity: 10, unitCost: 1.50, unitPrice: 3.00, color: 'from-orange-500 to-red-600' },
  { id: 'costelinha', name: 'Torcidas Costelinha com Limão', quantity: 8, minQuantity: 10, unitCost: 1.50, unitPrice: 3.00, color: 'from-lime-400 to-lime-600' },
  { id: 'bacon', name: 'Torcidas Bacon', quantity: 12, minQuantity: 10, unitCost: 1.50, unitPrice: 3.00, color: 'from-amber-600 to-amber-800' },
  { id: 'calabresa', name: 'Torcidas Calabresa', quantity: 18, minQuantity: 10, unitCost: 1.50, unitPrice: 3.00, color: 'from-rose-500 to-purple-700' }
];

export const DEFAULT_CONFIG: AppConfig = {
  pixKey: 'andreysalgueiro95@gmail.com',
  businessName: 'Torcidas do Andrey'
};

export const MOCK_ORDERS: Order[] = [
  {
    id: 'T-1001',
    clientName: 'Carlos Silva',
    clientPhone: '5511999998888',
    items: [
      { flavorId: 'queijo', name: 'Torcidas Queijo', quantity: 5, unitPrice: 3.00, unitCost: 1.50 },
      { flavorId: 'churrasco', name: 'Torcidas Churrasco', quantity: 3, unitPrice: 3.00, unitCost: 1.50 }
    ],
    total: 24.00,
    totalCost: 12.00,
    profit: 12.00,
    date: '2026-06-01',
    status: 'pago',
    notes: 'Entregue no escritório'
  },
  {
    id: 'T-1002',
    clientName: 'Mariana Costa',
    clientPhone: '5511988887777',
    items: [
      { flavorId: 'presunto', name: 'Torcidas Presunto', quantity: 10, unitPrice: 3.00, unitCost: 1.50 }
    ],
    total: 30.00,
    totalCost: 15.00,
    profit: 15.00,
    date: '2026-06-05',
    status: 'pendente',
    notes: 'Pagar na próxima sexta'
  },
  {
    id: 'T-1003',
    clientName: 'Julia Pinheiro',
    clientPhone: '5511977775555',
    items: [
      { flavorId: 'pimenta', name: 'Torcidas Pimenta', quantity: 4, unitPrice: 3.00, unitCost: 1.50 },
      { flavorId: 'costelinha', name: 'Torcidas Costelinha com Limão', quantity: 4, unitPrice: 3.00, unitCost: 1.50 }
    ],
    total: 24.00,
    totalCost: 12.00,
    profit: 12.00,
    date: '2026-06-10',
    status: 'pendente',
    notes: 'Para receber no Pix'
  },
  {
    id: 'T-1004',
    clientName: 'Felipe Santos',
    clientPhone: '5511966664444',
    items: [
      { flavorId: 'queijo', name: 'Torcidas Queijo', quantity: 2, unitPrice: 3.00, unitCost: 1.50 },
      { flavorId: 'cebola', name: 'Torcidas Cebola', quantity: 3, unitPrice: 3.00, unitCost: 1.50 },
      { flavorId: 'bacon', name: 'Torcidas Bacon', quantity: 1, unitPrice: 3.00, unitCost: 1.50 }
    ],
    total: 18.00,
    totalCost: 9.00,
    profit: 9.00,
    date: '2026-06-11',
    status: 'pago'
  }
];

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
}

export function formatDateBR(dateString: string): string {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
}

export function createWhatsAppBillingLink(order: Order, pixKey: string): string {
  const flavorSummary = order.items.map(item => `${item.quantity}x ${item.name.replace('Torcidas ', '')}`).join(', ');
  
  const text = `Olá, *${order.clientName}*! tudo bem?\n\nPassando para te enviar o resumo do seu pedido de *Torcidas* 🍿:\n\n` +
    `📝 *Pedido:* #${order.id}\n` +
    `🛍️ *Itens:* ${flavorSummary}\n` +
    `💰 *Valor Total:* ${formatCurrency(order.total)}\n` +
    `📅 *Data:* ${formatDateBR(order.date)}\n` +
    `⚠️ *Situação:* 🔴 *Pendente de pagamento*\n\n` +
    `Para facilitar a transferência, você pode realizar um Pix:\n` +
    `🗝️ *Chave Pix:* \`${pixKey}\`\n\n` +
    `Após realizar o pagamento, envie o comprovante por aqui. Muito obrigado pela preferência! 😊🔥`;

  const phone = order.clientPhone.replace(/\D/g, '');
  // standard clean phone template
  const cleanPhone = phone.startsWith('55') ? phone : `55${phone}`;
  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(text)}`;
}

export function createWhatsAppReceiptLink(order: Order): string {
  const flavorSummary = order.items.map(item => `${item.quantity}x ${item.name.replace('Torcidas ', '')}`).join(', ');
  
  const text = `Olá, *${order.clientName}*! Aqui está o seu comprovante 🧾\n\n` +
    `🍿 *Torcidas Manager*\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `📝 *Pedido:* #${order.id}\n` +
    `📅 *Data:* ${formatDateBR(order.date)}\n` +
    `👤 *Cliente:* ${order.clientName}\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `🛍️ *Itens:* \n` +
    order.items.map(item => `  • ${item.quantity}x ${item.name.replace('Torcidas ', '')} (${formatCurrency(item.unitPrice)})`).join('\n') + `\n\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `💵 *Total Pago:* ${formatCurrency(order.total)}\n` +
    `✅ *Situação:* 🟢 *Pago. Obrigado!* 🎉`;

  const phone = order.clientPhone.replace(/\D/g, '');
  const cleanPhone = phone.startsWith('55') ? phone : `55${phone}`;
  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(text)}`;
}

export function exportOrderToText(order: Order, pixKey?: string): string {
  const line = '━━━━━━━━━━━━━━━━━━━━━━';
  let ticket = `🍿 *COMPROVANTE DE VENDA* 🍿\n`;
  ticket += `${line}\n`;
  ticket += `📝 Pedido: #${order.id}\n`;
  ticket += `👤 Cliente: ${order.clientName}\n`;
  ticket += `📅 Data: ${formatDateBR(order.date)}\n`;
  ticket += `${line}\n`;
  ticket += `🛍️ Descrição dos Itens:\n`;
  order.items.forEach(item => {
    ticket += `• ${item.quantity}x ${item.name} (${formatCurrency(item.unitPrice)} un) = ${formatCurrency(item.quantity * item.unitPrice)}\n`;
  });
  ticket += `${line}\n`;
  ticket += `💰 VALOR TOTAL: ${formatCurrency(order.total)}\n`;
  ticket += `⚠️ STATUS: ${order.status === 'pago' ? '🟢 REALIZADO / PAGO' : '🔴 PENDENTE DE PAGAMENTO'}\n`;
  if (order.status === 'pendente' && pixKey) {
    ticket += `🗝️ CHAVE PIX: ${pixKey}\n`;
  }
  ticket += `${line}\n`;
  ticket += `Muito obrigado pela preferência! 😊🍿`;
  return ticket;
}
