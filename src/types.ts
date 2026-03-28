export interface Category {
  id: string;
  title: string;
  order: number;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  image: string; // Base64
  categoryId?: string;
}

export interface Order {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  birthday: string;
  observation: string;
  email: string;
  items: {
    title: string;
    quantity: number;
    price: number;
  }[];
  total: number;
  createdAt: any;
}

export interface Settings {
  logo: string;
  primaryColor: string;
  whatsappNumber: string;
  slug: string;
  brandName: string;
  adminPassword?: string;
}
