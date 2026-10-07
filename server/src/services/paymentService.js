// MOCK — replace with a real payment gateway (see incomplete.md)

// Pretends the buyer has paid. It always succeeds.
// With a real gateway (Stripe Checkout), the buyer is redirected to a hosted payment page,
// and the gateway confirms the payment later by calling our webhook, which calls fulfillOrder.
export async function confirmPayment(order) {
  return { success: true, paymentId: `mock_${order._id}` };
}
