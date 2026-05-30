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
    const status = searchParams.get('status');

    let query = db('bookings').select('*').orderBy('created_at', 'desc');

    // Filter by tenant
    query = query.where({ tenant_id: auth.tenantId });

    if (villaId) {
      query = query.where({ villa_id: villaId });
    }
    
    if (status) {
      query = query.where({ status });
    }

    const bookings = await query;
    return NextResponse.json({ bookings });
  } catch (error: any) {
    console.error('Error fetching bookings:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    const newBooking = {
      ...body,
      tenant_id: auth.tenantId,
      created_at: new Date(),
    };

    if (body.additional_services && Array.isArray(body.additional_services)) {
      newBooking.additional_services = JSON.stringify(body.additional_services);
    }

    // Verify villa belongs to same tenant
    const villa = await db('villas').where({ id: body.villa_id }).first();
    if (!villa || villa.tenant_id !== auth.tenantId) {
      return NextResponse.json({ error: 'Invalid villa_id' }, { status: 400 });
    }

    // Insert
    const [id] = await db('bookings').insert(newBooking).returning('id');

    const created = await db('bookings').where({ id: id || newBooking.id }).first();

    if (typeof created.additional_services === 'string') {
      created.additional_services = JSON.parse(created.additional_services);
    }

    return NextResponse.json({ booking: created }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating booking:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
