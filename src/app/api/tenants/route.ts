import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenant = await db('tenants').where({ id: auth.tenantId }).first();
    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    return NextResponse.json({ tenant });
  } catch (error: any) {
    console.error('Error fetching tenant:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (auth.role !== 'owner') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    
    await db('tenants')
      .where({ id: auth.tenantId })
      .update({
        name: body.name,
        phone: body.phone,
        business_type: body.business_type,
        updated_at: new Date()
      });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error updating tenant:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
