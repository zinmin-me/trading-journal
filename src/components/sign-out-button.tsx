import {ArrowRight, LogOut} from 'lucide-react';
import {signOut} from '@/app/actions';

type Profile = {name: string; email: string; initial: string};

export function SignOutButton({className = '', profile}: {className?: string; profile?: Profile}) {
  return (
    <form action={signOut} className={className}>
      {profile ? (
        <button className="profile-signout-button" type="submit" aria-label={`Sign out of ${profile.name}`} title="Sign out">
          <span className="avatar" aria-hidden="true">{profile.initial}</span>
          <strong className="profile-name">{profile.name}</strong>
          <small className="profile-email">{profile.email}</small>
          <span className="profile-signout-icon"><LogOut aria-hidden="true" /></span>
        </button>
      ) : (
        <button className="signout-button" type="submit">
          <span className="signout-icon"><LogOut aria-hidden="true" /></span>
          <span className="signout-copy">
            <strong>Sign out</strong>
            <small>End your session</small>
          </span>
          <ArrowRight className="signout-arrow" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
