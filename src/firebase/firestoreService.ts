import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';
import type {
  AdvancePayment,
  AppNotification,
  BuyerProfile,
  BuyerRequirement,
  ContactMessage,
  CropListing,
  CropRecord,
  DigitalAgreement,
  FarmExpense,
  FarmerProfile,
  FarmerReview,
  LandParcel,
  Language,
  OrderTrackingStep,
  PrivateContact,
  SoilReport,
  TradeOffer,
  TradeOrder,
  UserAccount,
  UserRole,
  VideoCallRequest,
} from '../types';

export function normalizePhoneKey(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `ph_${digits.slice(-10)}`;
}

// --- User Account & Registration ---

export async function getUserAccount(uid: string): Promise<UserAccount | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserAccount) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function createOrUpdateUserAccount(params: {
  uid: string;
  role: 'farmer' | 'buyer';
  displayName: string;
  language: Language;
  onboardingComplete?: boolean;
}): Promise<void> {
  const path = `users/${params.uid}`;
  try {
    const ref = doc(db, 'users', params.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: params.uid,
        role: params.role,
        displayName: params.displayName.trim().slice(0, 120),
        language: params.language,
        onboardingComplete: Boolean(params.onboardingComplete),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: params.displayName.trim().slice(0, 120),
        language: params.language,
        onboardingComplete: Boolean(params.onboardingComplete ?? snap.data().onboardingComplete),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserLanguage(uid: string, language: Language): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), { language, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function getPrivateContact(uid: string): Promise<PrivateContact | null> {
  try {
    const snap = await getDoc(doc(db, 'privateContacts', uid));
    return snap.exists() ? (snap.data() as PrivateContact) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `privateContacts/${uid}`);
  }
}

/**
 * Registers unique mobile number inside phoneIndex and saves isolated private contact.
 * Throws a clear error if another account already owns that mobile number.
 */
export async function claimUniquePhoneAndSaveContact(
  uid: string,
  phone: string,
  email?: string,
  fullAddress?: string,
): Promise<void> {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }
  const phoneKey = normalizePhoneKey(digits);
  try {
    await runTransaction(db, async (tx) => {
      const indexRef = doc(db, 'phoneIndex', phoneKey);
      const indexSnap = await tx.get(indexRef);
      if (indexSnap.exists() && indexSnap.data().ownerId !== uid) {
        throw new Error('This mobile number is already registered with another SMART FARMER account.');
      }
      if (!indexSnap.exists()) {
        tx.set(indexRef, { ownerId: uid, createdAt: serverTimestamp() });
      }
      const contactRef = doc(db, 'privateContacts', uid);
      tx.set(
        contactRef,
        {
          ownerId: uid,
          phone: phone.trim().slice(0, 20),
          email: (email || '').trim().slice(0, 160),
          fullAddress: (fullAddress || '').trim().slice(0, 300),
          updatedAt: serverTimestamp(),
        },
        { merge: false },
      );
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already registered')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `privateContacts/${uid}`);
  }
}

// --- Public Profiles ---

export async function saveFarmerProfile(profile: Omit<FarmerProfile, 'updatedAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'farmerProfiles', profile.ownerId), {
      ownerId: profile.ownerId,
      displayName: profile.displayName.trim().slice(0, 120),
      farmName: profile.farmName.trim().slice(0, 140),
      village: (profile.village || '').trim().slice(0, 100),
      district: profile.district.trim().slice(0, 100),
      state: profile.state.trim().slice(0, 100),
      totalAcres: Number(profile.totalAcres) || 0,
      farmingMethod: profile.farmingMethod,
      primaryCrops: (profile.primaryCrops || '').trim().slice(0, 300),
      publicPhone: (profile.publicPhone || '').trim().slice(0, 24),
      publicAddress: (profile.publicAddress || '').trim().slice(0, 300),
      bio: (profile.bio || '').trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `farmerProfiles/${profile.ownerId}`);
  }
}

export async function getFarmerProfile(uid: string): Promise<FarmerProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'farmerProfiles', uid));
    return snap.exists() ? (snap.data() as FarmerProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `farmerProfiles/${uid}`);
  }
}

export async function listFarmerProfiles(max = 50): Promise<FarmerProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'farmerProfiles'), limit(max)));
    return snap.docs.map((d) => d.data() as FarmerProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'farmerProfiles');
  }
}

export async function saveBuyerProfile(profile: Omit<BuyerProfile, 'updatedAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'buyerProfiles', profile.ownerId), {
      ownerId: profile.ownerId,
      displayName: profile.displayName.trim().slice(0, 120),
      businessName: profile.businessName.trim().slice(0, 140),
      buyerType: profile.buyerType,
      district: profile.district.trim().slice(0, 100),
      state: profile.state.trim().slice(0, 100),
      purchasePurpose: (profile.purchasePurpose || '').trim().slice(0, 300),
      preferredCrops: (profile.preferredCrops || '').trim().slice(0, 300),
      publicPhone: (profile.publicPhone || '').trim().slice(0, 24),
      publicAddress: (profile.publicAddress || '').trim().slice(0, 300),
      bio: (profile.bio || '').trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `buyerProfiles/${profile.ownerId}`);
  }
}

export async function getBuyerProfile(uid: string): Promise<BuyerProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'buyerProfiles', uid));
    return snap.exists() ? (snap.data() as BuyerProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `buyerProfiles/${uid}`);
  }
}

export async function listBuyerProfiles(max = 50): Promise<BuyerProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'buyerProfiles'), limit(max)));
    return snap.docs.map((d) => d.data() as BuyerProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'buyerProfiles');
  }
}

// --- Lands ---

export async function listLands(uid: string): Promise<LandParcel[]> {
  try {
    const q = query(collection(db, 'lands'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as LandParcel) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'lands');
  }
}

export async function addLand(
  uid: string,
  land: Omit<LandParcel, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'lands'), {
      ownerId: uid,
      name: land.name.trim().slice(0, 120),
      acres: Number(land.acres),
      soilType: land.soilType.trim().slice(0, 80),
      waterSource: land.waterSource.trim().slice(0, 80),
      irrigationType: land.irrigationType.trim().slice(0, 80),
      district: (land.district || '').trim().slice(0, 100),
      village: (land.village || '').trim().slice(0, 100),
      soilPh: land.soilPh !== undefined ? Number(land.soilPh) : 6.8,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'lands');
  }
}

export async function removeLand(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'lands', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `lands/${id}`);
  }
}

// --- Crops ---

export async function listCrops(uid: string): Promise<CropRecord[]> {
  try {
    const q = query(collection(db, 'crops'), where('ownerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as CropRecord) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'crops');
  }
}

export async function addCrop(
  uid: string,
  crop: Omit<CropRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'crops'), {
      ownerId: uid,
      landId: crop.landId || '',
      cropName: crop.cropName.trim().slice(0, 100),
      variety: (crop.variety || '').trim().slice(0, 100),
      stage: crop.stage,
      sowingDate: crop.sowingDate.slice(0, 30),
      expectedHarvestDate: crop.expectedHarvestDate.slice(0, 30),
      areaAcres: Number(crop.areaAcres),
      expectedYieldKg: Number(crop.expectedYieldKg || 0),
      healthStatus: crop.healthStatus,
      notes: (crop.notes || '').trim().slice(0, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'crops');
  }
}

export async function updateCropStage(
  id: string,
  updates: Partial<Pick<CropRecord, 'stage' | 'healthStatus' | 'notes' | 'expectedYieldKg'>>,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'crops', id), { ...updates, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `crops/${id}`);
  }
}

export async function removeCrop(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'crops', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `crops/${id}`);
  }
}

// --- Soil Reports ---

export async function listSoilReports(uid: string): Promise<SoilReport[]> {
  try {
    const q = query(collection(db, 'soilReports'), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as SoilReport) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'soilReports');
  }
}

export async function addSoilReport(
  uid: string,
  report: Omit<SoilReport, 'id' | 'ownerId' | 'createdAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'soilReports'), {
      ownerId: uid,
      landName: (report.landName || '').trim().slice(0, 120),
      soilType: report.soilType.trim().slice(0, 80),
      ph: Number(report.ph),
      nitrogen: Number(report.nitrogen),
      phosphorus: Number(report.phosphorus),
      potassium: Number(report.potassium),
      organicCarbon: Number(report.organicCarbon || 0),
      aiSummary: (report.aiSummary || '').slice(0, 4000),
      testedDate: report.testedDate.slice(0, 30),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'soilReports');
  }
}

// --- Farm Expenses ---

export async function listExpenses(uid: string): Promise<FarmExpense[]> {
  try {
    const q = query(collection(db, 'expenses'), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as FarmExpense) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'expenses');
  }
}

export async function addExpense(
  uid: string,
  exp: Omit<FarmExpense, 'id' | 'ownerId' | 'createdAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'expenses'), {
      ownerId: uid,
      cropName: exp.cropName.trim().slice(0, 100),
      category: exp.category,
      description: (exp.description || '').trim().slice(0, 240),
      amount: Number(exp.amount),
      date: exp.date.slice(0, 30),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'expenses');
  }
}

export async function removeExpense(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'expenses', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `expenses/${id}`);
  }
}

// --- Marketplace Listings ---

export async function listCropListings(max = 60): Promise<CropListing[]> {
  try {
    const q = query(collection(db, 'listings'), orderBy('createdAt', 'desc'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as CropListing) }));
  } catch {
    // Fallback without orderBy index if empty/unindexed
    try {
      const snap = await getDocs(query(collection(db, 'listings'), limit(max)));
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as CropListing) }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'listings');
    }
  }
}

export async function getCropListing(id: string): Promise<CropListing | null> {
  try {
    const snap = await getDoc(doc(db, 'listings', id));
    return snap.exists() ? ({ id: snap.id, ...(snap.data() as CropListing) }) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `listings/${id}`);
  }
}

export async function addCropListing(
  farmerId: string,
  listing: Omit<CropListing, 'id' | 'farmerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'listings'), {
      farmerId,
      farmerName: listing.farmerName.trim().slice(0, 120),
      cropName: listing.cropName.trim().slice(0, 100),
      variety: (listing.variety || '').trim().slice(0, 100),
      category: listing.category,
      quantityKg: Number(listing.quantityKg),
      pricePerKg: Number(listing.pricePerKg),
      district: listing.district.trim().slice(0, 100),
      state: listing.state.trim().slice(0, 100),
      expectedHarvestDate: listing.expectedHarvestDate.slice(0, 30),
      qualityGrade: listing.qualityGrade,
      organic: Boolean(listing.organic),
      imageKey: (listing.imageKey || 'paddy').slice(0, 60),
      description: (listing.description || '').trim().slice(0, 800),
      status: listing.status || 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'listings');
  }
}

export async function removeListing(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'listings', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `listings/${id}`);
  }
}

// --- Buyer Requirements ---

export async function listBuyerRequirements(max = 50): Promise<BuyerRequirement[]> {
  try {
    const snap = await getDocs(query(collection(db, 'buyerRequirements'), limit(max)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as BuyerRequirement) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'buyerRequirements');
  }
}

export async function addBuyerRequirement(
  buyerId: string,
  reqData: Omit<BuyerRequirement, 'id' | 'buyerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'buyerRequirements'), {
      buyerId,
      businessName: reqData.businessName.trim().slice(0, 140),
      cropName: reqData.cropName.trim().slice(0, 100),
      quantityKg: Number(reqData.quantityKg),
      maxPricePerKg: Number(reqData.maxPricePerKg),
      deliveryLocation: reqData.deliveryLocation.trim().slice(0, 160),
      neededByDate: reqData.neededByDate.slice(0, 30),
      notes: (reqData.notes || '').trim().slice(0, 600),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'buyerRequirements');
  }
}

// --- Offers ---

export async function listMyOffers(uid: string, role: UserRole): Promise<TradeOffer[]> {
  try {
    const field = role === 'farmer' ? 'farmerId' : 'buyerId';
    const q = query(collection(db, 'offers'), where(field, '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as TradeOffer) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'offers');
  }
}

export async function createOffer(
  buyerId: string,
  offer: Omit<TradeOffer, 'id' | 'buyerId' | 'status' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'offers'), {
      listingId: offer.listingId,
      cropName: offer.cropName.trim().slice(0, 100),
      farmerId: offer.farmerId,
      farmerName: offer.farmerName.trim().slice(0, 120),
      buyerId,
      buyerName: offer.buyerName.trim().slice(0, 140),
      quantityKg: Number(offer.quantityKg),
      pricePerKg: Number(offer.pricePerKg),
      transportEstimate: Number(offer.transportEstimate || 0),
      totalAmount: Number(offer.totalAmount),
      message: (offer.message || '').trim().slice(0, 600),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      recipientId: offer.farmerId,
      title: `New offer for ${offer.cropName}`,
      message: `${offer.buyerName} offered ₹${offer.pricePerKg}/kg for ${offer.quantityKg} kg.`,
      category: 'offer',
      linkPath: '/farmer/dashboard',
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'offers');
  }
}

export async function respondToOffer(
  id: string,
  status: 'accepted' | 'rejected' | 'countered',
  pricePerKg?: number,
  totalAmount?: number,
  message?: string,
): Promise<void> {
  try {
    const payload: Record<string, unknown> = { status, updatedAt: serverTimestamp() };
    if (pricePerKg !== undefined) payload.pricePerKg = Number(pricePerKg);
    if (totalAmount !== undefined) payload.totalAmount = Number(totalAmount);
    if (message !== undefined) payload.message = message.trim().slice(0, 600);
    await updateDoc(doc(db, 'offers', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `offers/${id}`);
  }
}

// --- Video Call Requests ---

export async function listMyVideoCalls(uid: string, role: UserRole): Promise<VideoCallRequest[]> {
  try {
    const field = role === 'farmer' ? 'farmerId' : 'buyerId';
    const q = query(collection(db, 'videoCalls'), where(field, '==', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as VideoCallRequest) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'videoCalls');
  }
}

export async function requestVideoCall(
  data: Omit<VideoCallRequest, 'id' | 'status' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'videoCalls'), {
      farmerId: data.farmerId,
      buyerId: data.buyerId,
      requesterName: (data.requesterName || '').trim().slice(0, 120),
      cropName: data.cropName.trim().slice(0, 100),
      scheduledFor: data.scheduledFor.slice(0, 40),
      roomCode: data.roomCode.slice(0, 40),
      notes: (data.notes || '').trim().slice(0, 400),
      status: 'requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'videoCalls');
  }
}

export async function updateVideoCallStatus(
  id: string,
  status: VideoCallRequest['status'],
): Promise<void> {
  try {
    await updateDoc(doc(db, 'videoCalls', id), { status, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `videoCalls/${id}`);
  }
}

// --- Digital Agreements ---

export async function listMyAgreements(uid: string, role: UserRole): Promise<DigitalAgreement[]> {
  try {
    const field = role === 'farmer' ? 'farmerId' : 'buyerId';
    const q = query(collection(db, 'agreements'), where(field, '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as DigitalAgreement) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'agreements');
  }
}

export async function createAgreement(
  data: Omit<DigitalAgreement, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'agreements'), {
      offerId: data.offerId || '',
      cropName: data.cropName.trim().slice(0, 100),
      farmerId: data.farmerId,
      farmerName: data.farmerName.trim().slice(0, 120),
      buyerId: data.buyerId,
      buyerName: data.buyerName.trim().slice(0, 140),
      quantityKg: Number(data.quantityKg),
      pricePerKg: Number(data.pricePerKg),
      totalAmount: Number(data.totalAmount),
      advanceAmount: Number(data.advanceAmount),
      deliveryDate: data.deliveryDate.slice(0, 30),
      deliveryLocation: data.deliveryLocation.trim().slice(0, 160),
      terms: (data.terms || '').trim().slice(0, 1200),
      farmerAccepted: Boolean(data.farmerAccepted),
      buyerAccepted: Boolean(data.buyerAccepted),
      status: 'awaiting_signatures',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'agreements');
  }
}

export async function acceptAgreement(
  agreement: DigitalAgreement,
  party: 'farmer' | 'buyer',
): Promise<void> {
  if (!agreement.id) return;
  try {
    const willBeBoth =
      (party === 'farmer' && agreement.buyerAccepted) ||
      (party === 'buyer' && agreement.farmerAccepted);
    await updateDoc(doc(db, 'agreements', agreement.id), {
      ...(party === 'farmer' ? { farmerAccepted: true } : { buyerAccepted: true }),
      status: willBeBoth ? 'active' : 'awaiting_signatures',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `agreements/${agreement.id}`);
  }
}

// --- Advance Payment Intents (no fake payment success) ---

export async function listMyPayments(uid: string, role: UserRole): Promise<AdvancePayment[]> {
  try {
    const field = role === 'farmer' ? 'farmerId' : 'buyerId';
    const q = query(collection(db, 'payments'), where(field, '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as AdvancePayment) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

export async function createPaymentIntent(
  buyerId: string,
  data: Omit<AdvancePayment, 'id' | 'buyerId' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'payments'), {
      agreementId: data.agreementId,
      farmerId: data.farmerId,
      buyerId,
      cropName: data.cropName.trim().slice(0, 100),
      amount: Number(data.amount),
      method: data.method,
      referenceNote: (data.referenceNote || '').trim().slice(0, 200),
      status: data.referenceNote ? 'pending_verification' : 'awaiting_gateway',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'payments');
  }
}

// --- Orders ---

export async function listMyOrders(uid: string, role: UserRole): Promise<TradeOrder[]> {
  try {
    const field = role === 'farmer' ? 'farmerId' : 'buyerId';
    const q = query(collection(db, 'orders'), where(field, '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as TradeOrder) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function createOrderFromAgreement(
  agreement: DigitalAgreement,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'orders'), {
      agreementId: agreement.id || '',
      farmerId: agreement.farmerId,
      farmerName: agreement.farmerName,
      buyerId: agreement.buyerId,
      buyerName: agreement.buyerName,
      cropName: agreement.cropName,
      quantityKg: agreement.quantityKg,
      totalAmount: agreement.totalAmount,
      deliveryDate: agreement.deliveryDate,
      deliveryLocation: agreement.deliveryLocation,
      trackingStep: 'confirmed',
      notes: 'Order confirmed from accepted digital agreement.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'orders');
  }
}

export async function updateOrderStep(
  id: string,
  trackingStep: OrderTrackingStep,
  notes?: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', id), {
      trackingStep,
      notes: (notes || '').trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${id}`);
  }
}

// --- Notifications ---

export async function listNotifications(uid: string): Promise<AppNotification[]> {
  try {
    const q = query(collection(db, 'notifications'), where('recipientId', '==', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as AppNotification) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function createNotification(
  data: Omit<AppNotification, 'id' | 'read' | 'createdAt'>,
): Promise<void> {
  try {
    await addDoc(collection(db, 'notifications'), {
      recipientId: data.recipientId,
      title: data.title.trim().slice(0, 120),
      message: data.message.trim().slice(0, 400),
      category: data.category,
      linkPath: (data.linkPath || '/notifications').slice(0, 160),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking secondary alert
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
  }
}

// --- Contact Us ---

export async function submitContactMessage(
  data: Omit<ContactMessage, 'id' | 'status' | 'createdAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'contactMessages'), {
      name: data.name.trim().slice(0, 120),
      email: (data.email || '').trim().slice(0, 160),
      phone: (data.phone || '').trim().slice(0, 20),
      subject: data.subject.trim().slice(0, 160),
      message: data.message.trim().slice(0, 1500),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'contactMessages');
  }
}

// --- Admin Queries ---

export async function adminListCollection<T>(collectionName: string, max = 50): Promise<(T & { id: string })[]> {
  try {
    const snap = await getDocs(query(collection(db, collectionName), limit(max)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function adminUpdateContactStatus(
  id: string,
  status: ContactMessage['status'],
): Promise<void> {
  try {
    await updateDoc(doc(db, 'contactMessages', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contactMessages/${id}`);
  }
}

// --- Buyer-to-Farmer Reviews ---

export async function listReviews(max = 50): Promise<FarmerReview[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reviews'), limit(max)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as FarmerReview) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function addFarmerReview(
  buyerId: string,
  data: Omit<FarmerReview, 'id' | 'buyerId' | 'createdAt'>,
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'reviews'), {
      farmerId: data.farmerId,
      farmerName: data.farmerName.trim().slice(0, 140),
      buyerId,
      buyerName: data.buyerName.trim().slice(0, 140),
      rating: Math.min(5, Math.max(1, Math.round(Number(data.rating) || 5))),
      comment: data.comment.trim().slice(0, 800),
      cropName: (data.cropName || '').trim().slice(0, 100),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reviews');
  }
}
