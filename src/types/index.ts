export type Role = 'CUSTOMER' | 'MODERATOR' | 'ADMIN';
export type Me = {
  _id: string; fullName: string; email: string; phone?: string; role: Role; profileImage?: string; emailVerified: boolean; referralCode: string; createdAt?: string;
  location?: { state?: string; area?: string };
  deliveryAddress?: { recipientName?: string; phone?: string; line1?: string; city?: string; state?: string; landmark?: string };
  notificationPreferences?: { email?: boolean; push?: boolean; chatEmail?: boolean };
  totpEnabled?: boolean;
};
export type Room = any; export type Order = any; export type Msg = any;
