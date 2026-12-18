import { redirect } from 'next/navigation';
import { ApiError,apiFetch } from './api';
export type CurrentUser={id:string;email:string;display_name:string;timezone:string;default_currency:string;default_account_id:string|null;default_risk_percent:string|null;default_session:string|null;appearance:'dark'|'light'|'system'};
export async function requireUser(){try{const user=await apiFetch<CurrentUser>('/users/me');return{user}}catch(error){if(error instanceof ApiError&&error.status===401)redirect('/login');throw error}}
