export interface StockItem {
  id: string;          // e.g. "queijo", "presunto", "churrasco"
  name: string;        // Sabor name e.g., "Torcidas Queijo"
  quantity: number;    // Stock count
  minQuantity: number; // For low stock alerts
  unitCost: number;    // Cost price e.g., 1.50
  unitPrice: number;   // Sale price e.g., 3.00
  color: string;       // Accent color for UI representation (Tailwind text/bg)
}

export interface OrderItem {
  flavorId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
}

export interface Order {
  id: string;
  clientName: string;
  clientPhone: string; // WhatsApp number
  items: OrderItem[];
  total: number;
  totalCost: number;
  profit: number;
  date: string;       // YYYY-MM-DD
  status: 'pago' | 'pendente';
  notes?: string;
}

export interface AppConfig {
  pixKey: string;
  businessName: string;
}
