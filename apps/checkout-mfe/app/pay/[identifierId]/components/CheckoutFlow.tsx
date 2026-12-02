'use client';

import React, { useState } from 'react';
import { Alert, Box, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconAlertTriangle, IconClock } from '@tabler/icons-react';
import { CheckoutProvider, useCheckoutSession } from '../../../../context/CheckoutContext';
import { Card, CheckoutSkeleton } from '../../../../components/ui';
import { CheckoutStepper } from './CheckoutStepper';
import { OrderSummarySidebar } from './OrderSummarySidebar';
import { CustomerPrefillForm } from './CustomerPrefillForm';
import { PaymentMethodSelector } from './PaymentMethodSelector';
import { PaymentVerifyingView } from './PaymentVerifyingView';
import { PaymentStatusScreen } from './PaymentStatusScreen';
import { neutral } from '../../../../styles/tokens';

function CheckoutFlowInner() {
  const {
    order,
    pricing,
    step,
    loading,
    error,
    verificationError,
    setStep,
    updatePricing,
    submitCustomer,
    verifyRazorpayPayment,
  } = useCheckoutSession();

  const [prefillName, setPrefillName] = useState('');
  const [prefillEmail, setPrefillEmail] = useState('');

  if (loading && step === 'loading') {
    return <CheckoutSkeleton />;
  }

  if (error || !order) {
    return (
      <Card padding="lg">
        <Alert color="red" variant="light" icon={<IconAlertTriangle size={20} />} title="Payment Link Unavailable">
          {error || 'This payment request could not be located.'}
        </Alert>
      </Card>
    );
  }

  if (step === 'expired') {
    return (
      <Card padding="lg">
        <Stack gap="md" align="center" ta="center" py="lg">
          <ThemeIcon size={56} radius="md" color="red" variant="light">
            <IconClock size={30} />
          </ThemeIcon>
          <Title order={3} c={neutral.textPrimary}>
            Payment Link Expired
          </Title>
          <Text size="sm" c={neutral.textMuted} maw={420}>
            Order {order.id} has passed its scheduled expiry window. Please ask the merchant administrator to extend (+24h) this payment link.
          </Text>
        </Stack>
      </Card>
    );
  }

  if (step === 'success') {
    return <PaymentStatusScreen order={order} />;
  }

  return (
    <Box>
      <CheckoutStepper step={step} />

      <div className="fitos-checkout-grid">
        <Box style={{ minWidth: 0 }}>
          {step === 'customer_details' && (
            <CustomerPrefillForm
              order={order}
              pricing={pricing}
              initialName={prefillName}
              initialEmail={prefillEmail}
              onForeignChange={updatePricing}
              onContinue={async (name, email, isForeign) => {
                setPrefillName(name);
                setPrefillEmail(email);
                return await submitCustomer({
                  customerName: name,
                  customerEmail: email || undefined,
                  isForeign,
                });
              }}
            />
          )}

          {step === 'payment_selection' && (
            <PaymentMethodSelector onBack={() => setStep('customer_details')} />
          )}

          {step === 'verifying_payment' && (
            <PaymentVerifyingView
              verificationError={verificationError}
              onRetryVerification={() => verifyRazorpayPayment()}
              onBackToMethods={() => setStep('payment_selection')}
            />
          )}
        </Box>

        <aside className="fitos-checkout-sidebar">
          <OrderSummarySidebar order={order} pricing={pricing} />
        </aside>
      </div>
    </Box>
  );
}

export function CheckoutFlow({ identifierId }: { identifierId: string }) {
  return (
    <CheckoutProvider identifierId={identifierId}>
      <CheckoutFlowInner />
    </CheckoutProvider>
  );
}
