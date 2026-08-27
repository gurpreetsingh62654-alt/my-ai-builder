import { NextResponse } from 'next/server';
import { z } from 'zod';

// Schema validation for incoming integration requests
const OrderSchema = z.object({
  garmentId: z.string(),
  size: z.enum(['S', 'M', 'L', 'XL', 'XXL']),
  quantity: z.number().min(1),
  shippingAddress: z.string(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = OrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid payload structure', details: parsed.error.format() },
        { status: 400 }
      );
    }

    // Server-side execution to external fulfillment API
    const response = await fetch('https://api.tapstitch.com/v1/orders', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.SUPPLY_CHAIN_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(parsed.data),
    });

    const data = await response.json();
    return NextResponse.json({ status: 'success', data });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Webhook execution failed' },
      { status: 500 }
    );
  }
}