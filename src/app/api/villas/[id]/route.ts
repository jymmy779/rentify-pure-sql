import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const villa = await db('villas').where({ id }).first();

    if (!villa) {
      return NextResponse.json({ error: 'Villa not found' }, { status: 404 });
    }

    // Parse JSON fields and numbers
    if (typeof villa.images === 'string') villa.images = JSON.parse(villa.images);
    if (typeof villa.amenities === 'string') villa.amenities = JSON.parse(villa.amenities);
    if (typeof villa.villa_details === 'string') villa.villa_details = JSON.parse(villa.villa_details);
    if (typeof villa.capacity === 'string') villa.capacity = JSON.parse(villa.capacity);
    if (villa.price != null) villa.price = Number(villa.price);
    if (typeof villa.monthly_prices === 'string') {
      villa.monthly_prices = JSON.parse(villa.monthly_prices).map((p: any) => ({
        ...p,
        weekday_price: Number(p.weekday_price),
        friday_price: p.friday_price != null ? Number(p.friday_price) : null,
        weekend_price: Number(p.weekend_price),
        sunday_price: p.sunday_price != null ? Number(p.sunday_price) : null,
      }));
    }

    return NextResponse.json({ villa });
  } catch (error: any) {
    console.error('Error fetching villa:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (auth.role !== 'admin' && auth.role !== 'owner' && auth.role !== 'pending_owner') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;

    // Ensure villa belongs to tenant
    const existing = await db('villas').where({ id }).first();
    if (!existing) {
      return NextResponse.json({ error: 'Villa not found' }, { status: 404 });
    }

    if (existing.tenant_id !== auth.tenantId) {
      return NextResponse.json({ error: 'Forbidden: Wrong tenant' }, { status: 403 });
    }

    const body = await req.json();

    const updateData = { ...body, updated_at: new Date() };

    // Exclude id and tenant_id from update
    delete updateData.id;
    delete updateData.tenant_id;

    if (updateData.images && Array.isArray(updateData.images)) {
      updateData.images = JSON.stringify(updateData.images);
    }
    if (updateData.amenities && Array.isArray(updateData.amenities)) {
      updateData.amenities = JSON.stringify(updateData.amenities);
    }
    if (updateData.villa_details && Array.isArray(updateData.villa_details)) {
      updateData.villa_details = JSON.stringify(updateData.villa_details);
    }
    if (updateData.monthly_prices != null) {
      updateData.monthly_prices = JSON.stringify(updateData.monthly_prices);
    }
    if (updateData.capacity != null && typeof updateData.capacity === 'object') {
      updateData.capacity = JSON.stringify(updateData.capacity);
    }

    await db('villas').where({ id }).update(updateData);

    const updated = await db('villas').where({ id }).first();

    if (typeof updated.images === 'string') updated.images = JSON.parse(updated.images);
    if (typeof updated.amenities === 'string') updated.amenities = JSON.parse(updated.amenities);
    if (typeof updated.villa_details === 'string') updated.villa_details = JSON.parse(updated.villa_details);
    if (typeof updated.capacity === 'string') updated.capacity = JSON.parse(updated.capacity);
    if (updated.price != null) updated.price = Number(updated.price);
    if (typeof updated.monthly_prices === 'string') {
      updated.monthly_prices = JSON.parse(updated.monthly_prices).map((p: any) => ({
        ...p,
        weekday_price: Number(p.weekday_price),
        friday_price: p.friday_price != null ? Number(p.friday_price) : null,
        weekend_price: Number(p.weekend_price),
        sunday_price: p.sunday_price != null ? Number(p.sunday_price) : null,
      }));
    }

    return NextResponse.json({ villa: updated });
  } catch (error: any) {
    console.error('Error updating villa:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (auth.role !== 'admin' && auth.role !== 'owner' && auth.role !== 'pending_owner') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;

    const existing = await db('villas').where({ id }).first();
    if (!existing) {
      return NextResponse.json({ error: 'Villa not found' }, { status: 404 });
    }

    if (existing.tenant_id !== auth.tenantId) {
      return NextResponse.json({ error: 'Forbidden: Wrong tenant' }, { status: 403 });
    }

    await db('villas').where({ id }).delete();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting villa:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
