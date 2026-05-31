import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';
import crypto from 'crypto';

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

    let bookings = await query;

    // Parse decimal fields and JSON
    bookings = bookings.map(booking => {
      const b = { ...booking };
      if (b.total_amount != null) b.total_amount = Number(b.total_amount);
      if (b.deposit_amount != null) b.deposit_amount = Number(b.deposit_amount);
      if (typeof b.additional_services === 'string') {
        b.additional_services = JSON.parse(b.additional_services);
      }
      return b;
    });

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

    const bookingId = crypto.randomUUID();
    newBooking.id = bookingId;

    // Insert
    await db('bookings').insert(newBooking);

    const created = await db('bookings').where({ id: bookingId }).first();

    if (created) {
      if (created.total_amount != null) created.total_amount = Number(created.total_amount);
      if (created.deposit_amount != null) created.deposit_amount = Number(created.deposit_amount);
      if (typeof created.additional_services === 'string') {
        created.additional_services = JSON.parse(created.additional_services);
      }
    }

    return NextResponse.json({ booking: created }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating booking:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
