import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
    try {
        const tenantId = params.id;

        const tenant = await db('tenants').where({ id: tenantId }).first();
        if (!tenant) {
            return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
        }

        return NextResponse.json({
            name: tenant.name,
            address: tenant.address,
            phone: tenant.phone,
            business_type: tenant.business_type,
        });
    } catch (error: any) {
        console.error('Error fetching public tenant:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}