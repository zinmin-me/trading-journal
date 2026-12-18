import Link from 'next/link';
import {ShieldCheck} from 'lucide-react';
import {signIn} from '@/app/actions';
import {Brand} from '@/components/brand';

export default async function Login({searchParams}: {searchParams: Promise<{error?: string; message?: string}>}) {
  const params = await searchParams;
  return (
    <div className="auth-layout">
      <div className="auth-art">
        <Brand href="/login" />
        <div>
          <div className="eyebrow">Trade with intention</div>
          <h1>Every trade tells you something.</h1>
          <p>Bring executions, context, and outcomes into one focused workspace. See the patterns that shape your performance.</p>
        </div>
        <small>© Tradeon</small>
      </div>
      <div className="auth-form">
        <div className="eyebrow">Welcome back</div>
        <h1>Sign in to your workspace</h1>
        <p>Review the work. Refine the process.</p>
        {params.error && <div className="error">{params.error}</div>}
        {params.message && <div className="success">{params.message}</div>}
        <form action={signIn}>
          <div className="field"><label htmlFor="email">Email</label><input className="input" id="email" type="email" name="email" autoComplete="email" required /></div>
          <div className="field"><label htmlFor="password">Password</label><input className="input" id="password" type="password" name="password" autoComplete="current-password" required /></div>
          <button className="button primary" style={{width: '100%', marginTop: 8}}>Sign in</button>
        </form>
        <p style={{marginTop: 20}}>New here? <Link href="/signup">Create an account</Link></p>
        <div className="auth-meta"><ShieldCheck aria-hidden="true" /> Your journal is private and securely scoped to your account.</div>
      </div>
    </div>
  );
}
