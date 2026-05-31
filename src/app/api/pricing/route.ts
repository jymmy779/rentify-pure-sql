import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const villaId = searchParams.get('villa_id');
    const month = searchParams.get('month');
    const year = searchParams.get('year');

    let query = db('monthly_prices').select('*').where({ tenant_id: auth.tenantId });

    if (villaId) query = query.where({ villa_id: villaId });
    if (month) query = query.where({ month: parseInt(month, 10) });
    if (year) query = query.where({ year: parseInt(year, 10) });

    const prices = await query;
    return NextResponse.json({ prices });
  } catch (error: any) {
    console.error('Error fetching prices:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (auth.role !== 'admin' && auth.role !== 'owner' && auth.role !== 'pending_owner') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();

    // Verify villa
    const villa = await db('villas').where({ id: body.villa_id }).first();
    if (!villa || villa.tenant_id !== auth.tenantId) {
      return NextResponse.json({ error: 'Invalid villa_id' }, { status: 400 });
    }

    // Check if exists -> UPSERT
    const existing = await db('monthly_prices').where({
      villa_id: body.villa_id,
      month: body.month,
      year: body.year,
      tenant_id: auth.tenantId
    }).first();

    if (existing) {
      // Update
      const updateData = { ...body, updated_at: new Date() };
      delete updateData.id;
      delete updateData.tenant_id;
      await db('monthly_prices').where({ id: existing.id }).update(updateData);

      const updated = await db('monthly_prices').where({ id: existing.id }).first();
      return NextResponse.json({ price: updated });
    } else {
      // Insert
      const newData = { ...body, tenant_id: auth.tenantId, created_at: new Date() };
      const [id] = await db('monthly_prices').insert(newData).returning('id');
      const created = await db('monthly_prices').where({ id: id || newData.id }).first();
      return NextResponse.json({ price: created }, { status: 201 });
    }

  } catch (error: any) {
    console.error('Error saving price:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
