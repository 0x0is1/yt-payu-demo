import React from 'react';
import { CheckoutFlow } from './components/CheckoutFlow';

export const metadata = {
  title: 'Checkout | PayLink',
};

export default async function CheckoutPayPage({
  params,
}: {
  params: Promise<{ identifierId: string }>;
}) {
  const { identifierId } = await params;

  return <CheckoutFlow identifierId={identifierId} />;
}
