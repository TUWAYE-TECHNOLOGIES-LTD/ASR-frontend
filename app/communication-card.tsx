import React from 'react';
import { AuthGuard } from '../components/auth/AuthGuard';
import CommunicationCard from '../src/features/communication/screens/PublicCommunicationCard';

export default function CommunicationCardRoute() {
  return <AuthGuard><CommunicationCard /></AuthGuard>;
}
