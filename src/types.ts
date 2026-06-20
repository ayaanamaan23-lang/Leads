export interface User {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  credits: number;
  isLifetime: boolean;
  personalApiKey?: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  instagram: string | null;
  facebook: string | null;
  address: string;
  website: string | null;
  category: string | null;
  searchQuery: string;
  createdAt: string;
  source?: "grounded" | "standard" | "procedural" | string;
}

export interface Transaction {
  id: string;
  userId: string;
  userEmail: string;
  amount: number;
  planType: "50_credits" | "lifetime";
  upiTxnId: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  approvedAt?: string;
}

export interface SystemMetric {
  leadsRemaining: number;
  lastResetDate: string;
}
