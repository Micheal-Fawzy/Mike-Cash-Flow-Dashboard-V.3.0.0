
export interface Transaction {
  id: string;
  date: string; // Format: YYYY-MM-DD
  category: string;
  amount: number;
  description?: string;
}

export interface Budgets {
  [category: string]: number;
}

export type AssetType = 'gold' | 'foreign_currency' | 'stock' | 'local_currency';
export type InterestFrequency = 'daily' | 'monthly' | 'yearly';
export type InterestType = 'simple' | 'compound';

export interface Asset {
  id: string;
  type: AssetType;
  name: string; // e.g., "Gold 24k", "USD", "EGX30 Stock"
  ticker?: string; // e.g. AAPL, TSLA, ^EGX30
  amount: number; // Weight in grams, amount in currency, or number of stocks
  purchasePriceUnit: number; // Price per unit at purchase
  purchaseDate: string;
  details?: string; // Extra details (e.g., 21k vs 24k)
  annualInterestRate?: number; // For local currency (Annual Percentage)
  interestFrequency?: InterestFrequency; // New field for interest calculation
  interestType?: InterestType; // 'simple' or 'compound'
  lastInterestCalculationDate?: string; // Kept for backward compatibility or potential future use
}

export interface AssetTransaction {
  id: string;
  assetId: string;
  assetName: string;
  type: 'buy' | 'sell' | 'interest'; // Added 'interest' type
  amount: number; // Quantity
  priceUnit: number; // Price per unit
  totalValue: number;
  date: string;
  notes?: string;
}
