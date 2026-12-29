import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { createDispute, listDisputes } from '@/lib/services/disputes';
import { formatZodValidationError } from '@/validations/format';
import { createDisputeSchema } from '@/validations/schemas';

export async function GET() {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  try {
    const disputes = await listDisputes(80);
    return NextResponse.json({ disputes });
  } catch (error) {
    console.error('Failed to list disputes:', error);
    return NextResponse.json(
      { error: 'Unable to load dispute tickets right now.' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(['super_admin']);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = createDisputeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      formatZodValidationError(parsed.error, 'Please review the dispute details.'),
      { status: 400 },
    );
  }

  try {
    const dispute = await createDispute(parsed.data, auth.session);
    return NextResponse.json({ dispute }, { status: 201 });
  } catch (error) {
    console.error('Failed to create dispute ticket:', error);
    return NextResponse.json(
      { error: 'Unable to create dispute ticket right now.' },
      { status: 500 },
    );
  }
}
