export type Severity = 'BAIXA' | 'MÉDIA' | 'ALTA' | 'CRÍTICA';
export type UrgencyLevel = 'BAIXA' | 'MÉDIA' | 'ALTA' | 'IMEDIATA';

export interface AIAnalysis {
  technicalTitle: string;
  category: string;
  severity: Severity;
  recommendedAction: string;
}

// Estrutura Simples (Legado/Finalizado)
export interface Part {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

// --- AUTENTICAÇÃO ---
export interface User {
  id: string;
  username: string;
  password: string;
  name: string;
  role: UserRole;
}
// --------------------

// --- NOVAS ESTRUTURAS DE COTAÇÃO ---
export interface QuoteItem {
  id: string;
  name: string;
  partNumber?: string;
  quantity: number;
}

export interface Supplier {
  id: string;
  name: string;
  contact?: string;
  rating?: number; // 1-5
}

export interface PriceEntry {
  itemId: string;
  supplierId: string;
  price: number;
  availability?: string; // ex: "2 dias", "Imediato"
  selected: boolean; // Se este preço foi o escolhido para a compra
}

export interface QuoteData {
  items: QuoteItem[];
  suppliers: Supplier[];
  prices: PriceEntry[]; // Matriz de preços
  buyerNotes: string;
  freightCost: number;
}
// ------------------------------------

export interface Driver {
  id: string;
  name: string;
  licenseNumber: string; // CNH
  phone: string;
}

export interface Mechanic {
  id: string;
  name: string;
  specialty: string; // Ex: Elétrica, Motor, Geral
}

export interface Vehicle {
  id: string;
  model: string;
  plate: string;
  type: string;
}

export interface Report {
  id: string;
  driverName: string;
  driverId: string;
  vehicleId: string; // ID of the vehicle
  vehicleInfo: string; // Snapshot of vehicle model/plate
  description: string;
  userUrgency: UrgencyLevel; // Urgência definida pelo motorista
  timestamp: number; // Data de abertura
  completedAt?: number; // Data de fechamento
  status: 'ABERTO' | 'ORCAMENTO' | 'EM_MANUTENCAO' | 'CONCLUIDO';
  aiAnalysis?: AIAnalysis;
  
  // Dados Financeiros e Operacionais
  quoteData?: QuoteData; // Dados detalhados da cotação
  parts?: Part[]; // Lista final de peças aprovadas (simplificada)
  laborCost?: number;
  totalCost?: number;
  assignedMechanicId?: string; // ID do mecânico responsável
}

export enum UserRole {
  DRIVER = 'DRIVER',
  MANAGER = 'MANAGER',
  MAINTENANCE = 'MAINTENANCE'
}