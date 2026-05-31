import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const tenantId = searchParams.get('tenant_id');

        if (!tenantId) {
            return NextResponse.json({ error: 'Missing tenant_id' }, { status: 400 });
        }

        let query = db('villas')
            .select('*')
            .where({ tenant_id: tenantId, status: 'active' })
            .orderBy('created_at', 'desc');

        let villas = await query;

        // Parse JSON fields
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
        console.error('Error fetching public villas:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}