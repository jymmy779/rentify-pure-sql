import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
    try {
        const { searchParams } = new URL(req.url);
        const tenantId = searchParams.get('tenant_id');
        const checkIn = searchParams.get('check_in');
        const checkOut = searchParams.get('check_out');

        if (!tenantId) {
            return NextResponse.json({ error: 'Missing tenant_id' }, { status: 400 });
        }

        const villaId = params.id;

        // Verify villa exists
        const villa = await db('villas').where({ id: villaId, tenant_id: tenantId }).first();
        if (!villa) {
            return NextResponse.json({ error: 'Villa not found' }, { status: 404 });
        }

        // If specific dates provided, check availability
        if (checkIn && checkOut) {
            const conflictingBookings = await db('bookings')
                .where({ villa_id: villaId, tenant_id: tenantId })
                .whereIn('status', ['pending', 'deposited', 'confirmed'])
                .where(function () {
                    this.where(function () {
                        this.where('check_in', '<', checkOut)
                            .andWhere('check_out', '>', checkIn);
                    });
                })
                .select('id', 'check_in', 'check_out', 'status');

            const isAvailable = conflictingBookings.length === 0;

            return NextResponse.json({
                available: isAvailable,
                conflicting_bookings: conflictingBookings,
                villa_id: villaId,
                check_in: checkIn,
                check_out: checkOut,
            });
        }

        // If no dates, return all bookings for this villa (for calendar view)
        const bookings = await db('bookings')
            .where({ villa_id: villaId, tenant_id: tenantId })
            .whereIn('status', ['pending', 'deposited', 'confirmed', 'completed'])
            .select('id', 'check_in', 'check_out', 'status', 'customer_name')
            .orderBy('check_in', 'asc');

        return NextResponse.json({ bookings });
    } catch (error: any) {
        console.error('Error checking availability:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}