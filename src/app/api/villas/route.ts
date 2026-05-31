import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { authenticateRequest } from '@/lib/auth';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  try {
    const auth = authenticateRequest(req);
    // If not authenticated, still allow GET for public villas (if needed), 
    // but in this dashboard they might only see their own tenant's villas.
    // Wait, the page.tsx in /villas requires authentication. Let's filter by tenant if logged in.

    // We'll extract query params
    const { searchParams } = new URL(req.url);
    const tenantId = searchParams.get('tenant_id');

    let query = db('villas').select('*').orderBy('created_at', 'desc');

    if (tenantId) {
      query = query.where({ tenant_id: tenantId });
    } else if (auth?.tenantId) {
      query = query.where({ tenant_id: auth.tenantId });
    }

    let villas = await query;

    // Parse numeric fields and JSON
    villas = villas.map(villa => {
      const v = { ...villa };
      if (v.price != null) v.price = Number(v.price);
      if (typeof v.images === 'string') v.images = JSON.parse(v.images);
      if (typeof v.amenities === 'string') v.amenities = JSON.parse(v.amenities);
      if (typeof v.villa_details === 'string') v.villa_details = JSON.parse(v.villa_details);
      if (typeof v.capacity === 'string') v.capacity = JSON.parse(v.capacity);
      if (typeof v.monthly_prices === 'string') {
        v.monthly_prices = JSON.parse(v.monthly_prices).map((p: any) => ({
          ...p,
          weekday_price: Number(p.weekday_price),
          friday_price: p.friday_price != null ? Number(p.friday_price) : null,
          weekend_price: Number(p.weekend_price),
          sunday_price: p.sunday_price != null ? Number(p.sunday_price) : null,
        }));
      }
      return v;
    });

    return NextResponse.json({ villas });
  } catch (error: any) {
    console.error('Error fetching villas:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only admin or owner can create villas
    if (auth.role !== 'admin' && auth.role !== 'owner' && auth.role !== 'pending_owner') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();

    // Prepare data
    const newVilla = {
      ...body,
      tenant_id: auth.tenantId, // Force tenant isolation
      created_at: new Date(),
    };

    // Arrays/JSON need to be stringified for MySQL if Knex doesn't do it automatically
    // Actually Knex automatically handles JSON inserts for MySQL JSON columns, 
    // but it's safer to stringify if the column is text. Let's assume Knex handles it.
    if (body.images && Array.isArray(body.images)) {
      newVilla.images = JSON.stringify(body.images);
    }
    if (body.amenities && Array.isArray(body.amenities)) {
      newVilla.amenities = JSON.stringify(body.amenities);
    }
    if (body.villa_details && Array.isArray(body.villa_details)) {
      newVilla.villa_details = JSON.stringify(body.villa_details);
    }
    if (body.monthly_prices != null) {
      newVilla.monthly_prices = JSON.stringify(body.monthly_prices);
    }
    if (body.capacity != null && typeof body.capacity === 'object') {
      newVilla.capacity = JSON.stringify(body.capacity);
    }

    const villaId = crypto.randomUUID();
    newVilla.id = villaId;

    await db('villas').insert(newVilla);

    // Fetch the created villa
    const created = await db('villas').where({ id: villaId }).first();

    // Parse JSON back for response and ensure numbers
    if (typeof created.images === 'string') created.images = JSON.parse(created.images);
    if (typeof created.amenities === 'string') created.amenities = JSON.parse(created.amenities);
    if (typeof created.villa_details === 'string') created.villa_details = JSON.parse(created.villa_details);
    if (typeof created.capacity === 'string') created.capacity = JSON.parse(created.capacity);
    if (created.price != null) created.price = Number(created.price);
    if (typeof created.monthly_prices === 'string') {
      created.monthly_prices = JSON.parse(created.monthly_prices).map((p: any) => ({
        ...p,
        weekday_price: Number(p.weekday_price),
        friday_price: p.friday_price != null ? Number(p.friday_price) : null,
        weekend_price: Number(p.weekend_price),
        sunday_price: p.sunday_price != null ? Number(p.sunday_price) : null,
      }));
    }

    return NextResponse.json({ villa: created }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating villa:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
