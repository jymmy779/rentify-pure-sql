import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const booking = await db('bookings').where({ id }).first();

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    if (booking.tenant_id !== auth.tenantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (typeof booking.additional_services === 'string') {
      booking.additional_services = JSON.parse(booking.additional_services);
    }

    return NextResponse.json({ booking });
  } catch (error: any) {
    console.error('Error fetching booking:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await db('bookings').where({ id }).first();

    if (!existing) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }
    
    if (existing.tenant_id !== auth.tenantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();

    const updateData = { ...body };
    delete updateData.id;
    delete updateData.tenant_id;
    delete updateData.created_at;

    if (updateData.additional_services && Array.isArray(updateData.additional_services)) {
      updateData.additional_services = JSON.stringify(updateData.additional_services);
    }

    await db('bookings').where({ id }).update(updateData);

    const updated = await db('bookings').where({ id }).first();
    if (typeof updated.additional_services === 'string') {
      updated.additional_services = JSON.parse(updated.additional_services);
    }

    return NextResponse.json({ booking: updated });
  } catch (error: any) {
    console.error('Error updating booking:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await db('bookings').where({ id }).first();

    if (!existing) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }
    
    if (existing.tenant_id !== auth.tenantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await db('bookings').where({ id }).delete();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting booking:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
