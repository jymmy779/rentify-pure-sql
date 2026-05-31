import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { tenant_id, villa_id, customer_name, customer_phone, check_in, check_out, adults, children, notes, total_amount, additional_services } = body;

        if (!tenant_id || !villa_id || !customer_name || !check_in || !check_out) {
            return NextResponse.json({ error: 'Missing required fields: tenant_id, villa_id, customer_name, check_in, check_out' }, { status: 400 });
        }

        // Verify villa exists
        const villa = await db('villas').where({ id: villa_id, tenant_id }).first();
        if (!villa) {
            return NextResponse.json({ error: 'Villa not found or invalid tenant' }, { status: 404 });
        }

        // Check for conflicting bookings
        const conflicting = await db('bookings')
            .where({ villa_id, tenant_id })
            .whereIn('status', ['pending', 'deposited', 'confirmed'])
            .where(function () {
                this.where(function () {
                    this.where('check_in', '<', check_out)
                        .andWhere('check_out', '>', check_in);
                });
            })
            .first();

        if (conflicting) {
            return NextResponse.json({ error: 'Villa is not available for the selected dates' }, { status: 409 });
        }

        const bookingId = crypto.randomUUID();

        const newBooking = {
            id: bookingId,
            villa_id,
            tenant_id,
            customer_name,
            customer_phone: customer_phone || '',
            check_in,
            check_out,
            adults: adults || 1,
            children: children || 0,
            total_amount: total_amount || 0,
            deposit_amount: 0,
            status: 'pending',
            notes: notes || '',
            additional_services: additional_services ? JSON.stringify(additional_services) : '[]',
            created_at: new Date(),
        };

        await db('bookings').insert(newBooking);

        const created = await db('bookings').where({ id: bookingId }).first();

        if (created) {
            if (created.total_amount != null) created.total_amount = Number(created.total_amount);
            if (created.deposit_amount != null) created.deposit_amount = Number(created.deposit_amount);
            if (typeof created.additional_services === 'string') {
                created.additional_services = JSON.parse(created.additional_services);
            }
        }

        return NextResponse.json({ booking: created, message: 'Booking created successfully!' }, { status: 201 });
    } catch (error: any) {
        console.error('Error creating public booking:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');
        const tenantId = searchParams.get('tenant_id');

        if (!id || !tenantId) {
            return NextResponse.json({ error: 'Missing id or tenant_id' }, { status: 400 });
        }

        const booking = await db('bookings').where({ id, tenant_id: tenantId }).first();
        if (!booking) {
            return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
        }

        const b = { ...booking };
        if (b.total_amount != null) b.total_amount = Number(b.total_amount);
        if (b.deposit_amount != null) b.deposit_amount = Number(b.deposit_amount);
        if (typeof b.additional_services === 'string') {
            b.additional_services = JSON.parse(b.additional_services);
        }

        return NextResponse.json({ booking: b });
    } catch (error: any) {
        console.error('Error fetching public booking:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}