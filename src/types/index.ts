export type Language = 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'ml';

export type UserRole = 'farmer' | 'buyer' | 'admin';

export interface UserAccount {
  uid: string;
  role: UserRole;
  displayName: string;
  language: Language;
  onboardingComplete: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PrivateContact {
  ownerId: string;
  phone: string;
  email?: string;
  fullAddress?: string;
  updatedAt?: unknown;
}

export interface FarmerProfile {
  ownerId: string;
  displayName: string;
  farmName: string;
  village?: string;
  district: string;
  state: string;
  totalAcres: number;
  farmingMethod: 'conventional' | 'organic' | 'natural' | 'integrated';
  primaryCrops?: string;
  publicPhone?: string;
  publicAddress?: string;
  bio?: string;
  updatedAt?: unknown;
}

export interface BuyerProfile {
  ownerId: string;
  displayName: string;
  businessName: string;
  buyerType: 'wholesaler' | 'retailer' | 'processor' | 'exporter' | 'fpo' | 'household';
  district: string;
  state: string;
  purchasePurpose?: string;
  preferredCrops?: string;
  publicPhone?: string;
  publicAddress?: string;
  bio?: string;
  updatedAt?: unknown;
}

export interface LandParcel {
  id?: string;
  ownerId: string;
  name: string;
  acres: number;
  soilType: string;
  waterSource: string;
  irrigationType: string;
  district?: string;
  village?: string;
  soilPh?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CropStage =
  | 'land_prep'
  | 'sowing'
  | 'vegetative'
  | 'flowering'
  | 'fruiting'
  | 'harvesting'
  | 'post_harvest'
  | 'sold';

export interface CropRecord {
  id?: string;
  ownerId: string;
  landId?: string;
  cropName: string;
  variety?: string;
  stage: CropStage;
  sowingDate: string;
  expectedHarvestDate: string;
  areaAcres: number;
  expectedYieldKg?: number;
  healthStatus: 'healthy' | 'watch' | 'needs_attention';
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SoilReport {
  id?: string;
  ownerId: string;
  landName?: string;
  soilType: string;
  ph: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  organicCarbon?: number;
  aiSummary?: string;
  testedDate: string;
  createdAt?: unknown;
}

export type ExpenseCategory =
  | 'seeds'
  | 'fertilizer'
  | 'pesticides'
  | 'labor'
  | 'irrigation'
  | 'machinery'
  | 'transport'
  | 'other';

export interface FarmExpense {
  id?: string;
  ownerId: string;
  cropName: string;
  category: ExpenseCategory;
  description?: string;
  amount: number;
  date: string;
  createdAt?: unknown;
}

export type ListingCategory =
  | 'grains'
  | 'vegetables'
  | 'spices'
  | 'fruits'
  | 'pulses'
  | 'oilseeds'
  | 'commercial';

export interface CropListing {
  id?: string;
  farmerId: string;
  farmerName: string;
  cropName: string;
  variety?: string;
  category: ListingCategory;
  quantityKg: number;
  pricePerKg: number;
  district: string;
  state: string;
  expectedHarvestDate: string;
  qualityGrade: 'A+' | 'A' | 'B';
  organic: boolean;
  imageKey?: string;
  description?: string;
  status: 'active' | 'reserved' | 'sold' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BuyerRequirement {
  id?: string;
  buyerId: string;
  businessName: string;
  cropName: string;
  quantityKg: number;
  maxPricePerKg: number;
  deliveryLocation: string;
  neededByDate: string;
  notes?: string;
  status: 'open' | 'fulfilled' | 'closed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TradeOffer {
  id?: string;
  listingId: string;
  cropName: string;
  farmerId: string;
  farmerName: string;
  buyerId: string;
  buyerName: string;
  quantityKg: number;
  pricePerKg: number;
  transportEstimate?: number;
  totalAmount: number;
  message?: string;
  status: 'pending' | 'countered' | 'accepted' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VideoCallRequest {
  id?: string;
  farmerId: string;
  buyerId: string;
  requesterName?: string;
  cropName: string;
  scheduledFor: string;
  roomCode: string;
  notes?: string;
  status: 'requested' | 'confirmed' | 'completed' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DigitalAgreement {
  id?: string;
  offerId?: string;
  cropName: string;
  farmerId: string;
  farmerName: string;
  buyerId: string;
  buyerName: string;
  quantityKg: number;
  pricePerKg: number;
  totalAmount: number;
  advanceAmount: number;
  deliveryDate: string;
  deliveryLocation: string;
  terms?: string;
  farmerAccepted: boolean;
  buyerAccepted: boolean;
  status: 'draft' | 'awaiting_signatures' | 'active' | 'completed' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdvancePayment {
  id?: string;
  agreementId: string;
  farmerId: string;
  buyerId: string;
  cropName: string;
  amount: number;
  method: 'upi' | 'neft' | 'bank_escrow';
  referenceNote?: string;
  status: 'awaiting_gateway' | 'pending_verification' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type OrderTrackingStep =
  | 'confirmed'
  | 'harvesting'
  | 'packed'
  | 'in_transit'
  | 'delivered';

export interface TradeOrder {
  id?: string;
  agreementId?: string;
  farmerId: string;
  farmerName: string;
  buyerId: string;
  buyerName: string;
  cropName: string;
  quantityKg: number;
  totalAmount: number;
  deliveryDate: string;
  deliveryLocation?: string;
  trackingStep: OrderTrackingStep;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppNotification {
  id?: string;
  recipientId: string;
  title: string;
  message: string;
  category: 'offer' | 'agreement' | 'order' | 'call' | 'advisory' | 'system';
  linkPath?: string;
  read: boolean;
  createdAt?: unknown;
}

export interface ContactMessage {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed' | 'resolved';
  createdAt?: unknown;
}

export interface FarmerReview {
  id?: string;
  farmerId: string;
  farmerName: string;
  buyerId: string;
  buyerName: string;
  rating: number;
  comment: string;
  cropName?: string;
  createdAt?: unknown;
}
