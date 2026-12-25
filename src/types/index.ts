export type UserRole= 'user' |'member'| 'admin';

export interface User{
    _id:string;
    email:string;
    name:string;
    displayName?:string;
    photoURL?:string;
    role:UserRole;
}

export interface Apartment{
    amenities?: string[];
    address?: string;
    buildingName?: string;
    bedrooms?: number;
    bathrooms?: number;
    area?: number;
    name?: string;
    lease?: string;
    photos?: string[];
    viewingsEnabled?: boolean;
    sampleSet?:string;
    _id:string;
    apartmentNo:string;
    blockName?:string;
    block?:string;
    floorNo?:string;
    floor?:string | number;
    rent:number;
    apartmentImage?:string;
    description?:string;
}

export interface Agreement {
  _id?: string;
  email: string;
  name: string;
  apartmentNo: string;
  floorNo?: string;
  floor?: string | number;
  blockName?: string;
  block?: string;
  rent:number;
  status: 'pending' | 'checked' | 'ended';
  accepted?: boolean;
  processedAt?:string;
  acceptDate?: string;
  createdAt?:string;
}

export interface Payment {
  _id?: string;
  email: string;
  amount: number;
  invoiceId: string;
  date: string;
}

export interface Announcement {
  _id?: string;
  title: string;
  description: string;
  date: string;
}

export interface Coupon {
  _id?: string;
  code: string;
  discount: number;
  description?: string;
}

export interface ApartmentResponse {
    apartments:Apartment[];
    total:number;
}
