import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

function getMonthFromDate(dateStr: string): number {
    return new Date(dateStr).getMonth() + 1; // JavaScript months are 0-indexed
}

function getDayOfWeek(dateStr: string): number {
    return new Date(dateStr).getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
}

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

        const villa = await db('villas').where({ id: villaId, tenant_id: tenantId }).first();
        if (!villa) {
            return NextResponse.json({ error: 'Villa not found' }, { status: 404 });
        }

        let monthlyPrices: any[] = [];
        if (typeof villa.monthly_prices === 'string') {
            monthlyPrices = JSON.parse(villa.monthly_prices);
        } else if (Array.isArray(villa.monthly_prices)) {
            monthlyPrices = villa.monthly_prices;
        }

        // Get base price
        const basePrice = Number(villa.price) || 0;

        // If no dates provided, return the monthly price table
        if (!checkIn || !checkOut) {
            return NextResponse.json({
                base_price: basePrice,
                monthly_prices: monthlyPrices.map((p: any) => ({
                    ...p,
                    weekday_price: Number(p.weekday_price),
                    friday_price: p.friday_price != null ? Number(p.friday_price) : null,
                    weekend_price: Number(p.weekend_price),
                    sunday_price: p.sunday_price != null ? Number(p.sunday_price) : null,
                })),
            });
        }

        // Calculate total price for the stay
        const startDate = new Date(checkIn);
        const endDate = new Date(checkOut);
        let totalPrice = 0;
        const breakdown: any[] = [];

        const currentDate = new Date(startDate);
        while (currentDate < endDate) {
            const month = currentDate.getMonth() + 1;
            const dayOfWeek = currentDate.getDay();
            const dateStr = currentDate.toISOString().split('T')[0];

            // Find matching monthly price
            const monthPrice = monthlyPrices.find((p: any) => p.month === month);
            let dayPrice = basePrice;

            if (monthPrice) {
                const wd = Number(monthPrice.weekday_price);
                const fri = monthPrice.friday_price != null ? Number(monthPrice.friday_price) : null;
                const we = Number(monthPrice.weekend_price);
                const sun = monthPrice.sunday_price != null ? Number(monthPrice.sunday_price) : null;

                // Friday = 5, Saturday = 6, Sunday = 0
                if (dayOfWeek === 5 && fri !== null) {
                    dayPrice = fri;
                } else if (dayOfWeek === 6 && we !== null) {
                    dayPrice = we;
                } else if (dayOfWeek === 0 && sun !== null) {
                    dayPrice = sun;
                } else {
                    dayPrice = wd || basePrice;
                }
            }

            totalPrice += dayPrice;
            breakdown.push({ date: dateStr, day_of_week: dayOfWeek, price: dayPrice });
            currentDate.setDate(currentDate.getDate() + 1);
        }

        return NextResponse.json({
            total_price: totalPrice,
            nights: breakdown.length,
            breakdown,
            base_price: basePrice,
            monthly_prices: monthlyPrices.map((p: any) => ({
                ...p,
                weekday_price: Number(p.weekday_price),
                friday_price: p.friday_price != null ? Number(p.friday_price) : null,
                weekend_price: Number(p.weekend_price),
                sunday_price: p.sunday_price != null ? Number(p.sunday_price) : null,
            })),
        });
    } catch (error: any) {
        console.error('Error calculating pricing:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}