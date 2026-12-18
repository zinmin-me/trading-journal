import { NextResponse } from 'next/server';
import { ApiError,apiFetch } from '@/lib/api';
export async function POST(request:Request){try{return NextResponse.json(await apiFetch('/imports',{method:'POST',body:JSON.stringify(await request.json())}))}catch(error){if(error instanceof ApiError)return NextResponse.json(error.details??{error:error.message},{status:error.status});return NextResponse.json({error:'Import failed'},{status:500})}}
