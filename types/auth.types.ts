export type AuthUser = {
  id: string;
  email: string;
  fullName?: string;
  phone?: string;
};

export type SignUpPayload = {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianRelationship?: string;
};
