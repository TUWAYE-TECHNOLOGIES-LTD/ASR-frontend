export type AuthUser = {
  id: string;
  email: string;
  fullName?: string;
  phone?: string;
};

export type SignUpPayload = {
  fullName: string;
  email: string;
  password?: string;
  phone?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianRelationship?: string;
  therapistCode?: string; // used during signup
  role?: string; // used for therapist signup
  momoName?: string; // Mobile money registered name for payouts
};
