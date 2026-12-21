import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Alert, BusyLabel } from '../../components/ui';
import { Icon } from '../../components/icons';
import { prefersReducedMotion } from '../../components/motion';
import { useCreatorData, useRefreshCreator } from './useCreatorData';
import EditProfile from './EditProfile';
import Portfolio from './Portfolio';
import Packages from './Packages';
import Payout from './Payout';

const STEPS = [
  { key: 'about', short: 'Profile', icon: 'user', title: 'Tell brands who you are', text: 'Your name, a short bio and the categories you create in.', done: ({ profile: p }) => Boolean(p.displayName && p.bio && p.niches?.length) },
  { key: 'socials', short: 'Socials', icon: 'users', title: 'Connect your social accounts', text: 'Connect your accounts so brands see verified followers and engagement, and you get the verified badge.', done: ({ profile: p }) => p.socials?.length > 0 },
  { key: 'portfolio', short: 'Portfolio', icon: 'grid', title: 'Show your best work', text: 'Upload at least one sample. Brands watch these before they hire you.', done: ({ portfolio }) => portfolio.length > 0 },
  { key: 'packages', short: 'Package', icon: 'tag', title: 'Set your price', text: 'Create at least one fixed-price package brands can order.', done: ({ packages }) => packages.some((x) => x.active) },
  { key: 'payout', short: 'Payout', icon: 'bank', title: 'Get paid', text: 'Where we send your earnings. Only you and our team can see this.', done: ({ profile: p }) => Boolean(p.payout?.method) },
  { key: 'review', short: 'Submit', icon: 'checkCircle', title: 'Ready for review', text: 'Check your steps, then send your profile to our team.' },
];
const REVIEW = STEPS.length - 1;

/** Profile setup, one card at a time. A step opens only when every step before it is done. */
export default function Onboarding() {
  const { data } = useCreatorData();
  const [params, setParams] = useSearchParams();
  const done = STEPS.slice(0, REVIEW).map((s) => s.done(data));
  const firstOpen = done.indexOf(false);
  const furthest = firstOpen === -1 ? REVIEW : firstOpen;
  const asked = STEPS.findIndex((s) => s.key === params.get('step'));
  const index = asked === -1 ? furthest : Math.min(asked, furthest);
  const step = STEPS[index];
  const doneCount = done.filter(Boolean).length;

  const [back, setBack] = useState(false);
  const card = useRef(null);
  const heading = useRef(null);
  const moving = useRef(false);
  const shown = useRef(step.key);

  // Pin the step in the address, so saving (which completes it) doesn't jump ahead before the card animates out.
  useEffect(() => {
    if (asked === -1) setParams({ step: step.key }, { replace: true });
  }, [asked, step.key, setParams]);

  // A new card starts at the top, and screen readers hear its title.
  useEffect(() => {
    if (shown.current === step.key) return;
    shown.current = step.key;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    heading.current?.focus({ preventScroll: true });
  }, [step.key]);

  // The current card slides out, then the next one slides in.
  async function go(to) {
    if (to === index || moving.current) return;
    moving.current = true;
    const backwards = to < index;
    let out;
    if (card.current && !prefersReducedMotion()) {
      out = card.current.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${backwards ? 2 : -2}rem) scale(0.98)` }],
        { duration: 180, easing: 'ease-in', fill: 'forwards' },
      );
      await out.finished.catch(() => {});
    }
    setBack(backwards);
    setParams({ step: STEPS[to].key });
    // If the step could not change, the card must not stay faded out.
    requestAnimationFrame(() => { out?.cancel(); moving.current = false; });
  }
  const next = () => go(index + 1);

  const name = data.profile.displayName;

  return (
    <div className="flex flex-col gap-5">
      <div className="animate-rise text-center">
        <h1 className="text-h1 font-bold">Welcome{name ? `, ${name}` : ''}</h1>
        <p className="mt-1 text-muted">Let’s get your profile live. {doneCount} of {REVIEW} steps done.</p>
      </div>

      {data.profile.status === 'rejected' && (
        <Alert>Your profile needs changes before it can go live.{data.profile.rejectionReason && <><br /><strong>Reason:</strong> {data.profile.rejectionReason}</>}</Alert>
      )}

      <nav aria-label="Setup steps">
        <ol className="flex items-start">
          {STEPS.map((s, i) => {
            const complete = i < REVIEW && done[i];
            const current = i === index;
            return (
              <li key={s.key} className="relative flex min-w-0 flex-1 flex-col items-center">
                {i > 0 && (
                  <span aria-hidden="true" className="absolute top-[1.3125rem] right-[calc(50%+1.375rem)] left-[calc(-50%+1.375rem)] h-0.5 overflow-hidden rounded-full bg-brand-tint">
                    <span className={`block h-full origin-left bg-brand transition-transform duration-500 ease-out-expo ${done[i - 1] ? 'scale-x-100' : 'scale-x-0'}`} />
                  </span>
                )}
                <button type="button" onClick={() => go(i)} disabled={i > furthest} aria-current={current ? 'step' : undefined}
                  className="group flex flex-col items-center gap-1.5 rounded-xl disabled:cursor-not-allowed">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition duration-300 ease-spring ${complete ? 'border-brand bg-brand text-on-brand' : current ? 'border-brand bg-surface text-brand-fg' : 'border-line bg-surface text-subtle'} ${current ? 'scale-110 ring-4 ring-brand/15' : 'motion-safe:group-enabled:group-hover:scale-105'}`}>
                    <Icon key={complete ? 'done' : 'todo'} name={complete ? 'check' : s.icon} className="h-5 w-5 animate-pop" />
                  </span>
                  <span className={`text-xs max-sm:sr-only ${current ? 'font-bold text-ink' : 'text-muted'}`}>{s.short}</span>
                  {complete && <span className="sr-only">(done)</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <section key={step.key} ref={card} aria-labelledby="step-title" className={`card shadow-raise ${back ? 'animate-step-back' : 'animate-step'}`}>
        <div className="flex items-start gap-4 border-b border-line p-[clamp(1.125rem,3vw,1.75rem)]">
          <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-on-brand"><Icon name={step.icon} className="h-6 w-6" /></span>
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wider text-muted uppercase">{index < REVIEW ? `Step ${index + 1} of ${REVIEW}` : 'Last step'}</p>
            <h2 id="step-title" ref={heading} tabIndex={-1} className="text-h2 font-bold focus:outline-none">{step.title}</h2>
            <p className="mt-1 text-sm text-muted">{step.text}</p>
          </div>
        </div>

        <div className="p-[clamp(1.125rem,3vw,1.75rem)]">
          {step.key === 'about' && <EditProfile section="about" onSaved={next} />}
          {step.key === 'socials' && <EditProfile section="socials" onSaved={next} />}
          {step.key === 'portfolio' && <Portfolio embedded />}
          {step.key === 'packages' && <Packages embedded onSaved={next} />}
          {step.key === 'payout' && <Payout embedded onSaved={next} />}
          {step.key === 'review' && <Review data={data} onEdit={go} />}
        </div>

        {index > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-[clamp(1.125rem,3vw,1.75rem)] py-3">
            <button type="button" className="btn-ghost" onClick={() => go(index - 1)}><Icon name="arrowLeft" className="h-4 w-4" />Back</button>
            {/* The other steps move on when saved; uploads are saved one by one, and saved steps can be skipped past. */}
            {index < REVIEW && (done[index] || step.key === 'portfolio') && (
              <button type="button" className={step.key === 'portfolio' ? 'btn-primary' : 'btn-outline'} disabled={!done[index]} onClick={next}>Continue<Icon name="arrowRight" className="h-4 w-4" /></button>
            )}
          </div>
        )}
        {index === 0 && done[0] && (
          <div className="flex justify-end border-t border-line px-[clamp(1.125rem,3vw,1.75rem)] py-3">
            <button type="button" className="btn-outline" onClick={next}>Continue<Icon name="arrowRight" className="h-4 w-4" /></button>
          </div>
        )}
      </section>
    </div>
  );
}

function Review({ data, onEdit }) {
  const refresh = useRefreshCreator();
  const submit = useMutation({
    mutationFn: () => api('/creator/submit', { method: 'POST' }),
    // The profile is now waiting for review, which opens the dashboard.
    onSuccess: async () => { await refresh(); window.scrollTo({ top: 0 }); },
  });
  return (
    <div className="flex flex-col gap-4">
      <ul className="stagger grid gap-3 sm:grid-cols-2">
        {STEPS.slice(0, REVIEW).map((s, i) => (
          <li key={s.key}>
            <button type="button" onClick={() => onEdit(i)} className="group flex min-h-16 w-full items-center gap-3 rounded-xl border border-line px-4 py-3 text-left transition hover:border-line-strong hover:bg-surface-2">
              <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand"><Icon name={s.done(data) ? 'check' : s.icon} className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1 font-semibold">{s.short}</span>
              <span className="text-sm text-muted underline-offset-4 group-hover:underline">Edit</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">Review usually takes 2 working days.</p>
      {submit.isError && <Alert>{submit.error.message}</Alert>}
      <button type="button" className="btn-primary w-full" disabled={submit.isPending} onClick={() => submit.mutate()}>
        <BusyLabel busy={submit.isPending} busyText="Submitting…">Submit for review</BusyLabel>
      </button>
    </div>
  );
}
