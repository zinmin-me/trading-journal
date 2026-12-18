import Link from 'next/link';
import {ShieldCheck} from 'lucide-react';
import {signUp} from '@/app/actions';
import {Brand} from '@/components/brand';

export default async function Signup({searchParams}: {searchParams: Promise<{error?: string}>}) {
  const params = await searchParams;
  return (
    <div className="auth-layout">
      <div className="auth-art">
        <Brand href="/signup" />
        <div>
          <div className="eyebrow">Build your edge</div>
          <h1>A clearer picture of your trading starts here.</h1>
          <p>Capture the process behind every position, then use real evidence to improve.</p>
        </div>
        <small>Private by design. Your data stays yours.</small>
      </div>
      <div className="auth-form">
        <div className="eyebrow">Get started</div>
        <h1>Create your account</h1>
        <p>Your trading workspace is ready when you are.</p>
        {params.error && <div className="error">{params.error}</div>}
        <form action={signUp}>
          <div className="field"><label htmlFor="display_name">Name</label><input className="input" id="display_name" name="display_name" autoComplete="name" required /></div>
          <div className="field"><label htmlFor="email">Email</label><input className="input" id="email" type="email" name="email" autoComplete="email" required /></div>
          <div className="field"><label htmlFor="password">Password</label><input className="input" id="password" type="password" minLength={10} name="password" autoComplete="new-password" required /><small>At least 10 characters</small></div>
          <button className="button primary" style={{width: '100%', marginTop: 8}}>Create account</button>
        </form>
        <p style={{marginTop: 20}}>Already have an account? <Link href="/login">Sign in</Link></p>
        <div className="auth-meta"><ShieldCheck aria-hidden="true" /> Built for private review, with no broker connection required.</div>
      </div>
    </div>
  );
}
