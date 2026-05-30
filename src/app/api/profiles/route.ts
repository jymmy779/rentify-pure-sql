import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const getAdmins = url.searchParams.get('admins');

    if (getAdmins) {
      const admins = await db('profiles')
        .select('id', 'full_name', 'email', 'role', 'phone', 'created_at')
        .where({ tenant_id: auth.tenantId })
        .whereIn('role', ['admin', 'owner'])
        .whereNot({ id: auth.userId });
      
      return NextResponse.json({ profiles: admins });
    }

    const profiles = await db('profiles')
      .select('*')
      .where({ tenant_id: auth.tenantId })
      .orderBy('created_at', 'desc');

    return NextResponse.json({ profiles });
  } catch (error: any) {
    console.error('Error fetching profiles:', error);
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

    const { targetAdminId } = await req.json();

    if (!targetAdminId) {
      return NextResponse.json({ error: 'targetAdminId is required' }, { status: 400 });
    }

    // Transaction for ownership transfer
    await db.transaction(async trx => {
      // 1. Promote target
      await trx('profiles')
        .where({ id: targetAdminId, tenant_id: auth.tenantId })
        .update({ role: 'owner', updated_at: new Date() });
      
      // 2. Demote self
      await trx('profiles')
        .where({ id: auth.userId })
        .update({ role: 'admin', updated_at: new Date() });
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error transferring owner:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
