export interface UserProfile {
  supabaseUserId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  paymentStatus: 'paid' | 'unpaid' | string;
  isVerified: boolean;
}
