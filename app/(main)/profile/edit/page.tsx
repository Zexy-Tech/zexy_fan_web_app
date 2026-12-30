'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { isAxiosError } from 'axios';
import { AlertCircle, CheckCircle2, Loader2, Pencil, XCircle } from '@/components/ui/icons';
import { commonProfileService } from '@/services/commonProfile';
import { useUsernameAvailability, type UsernameStatus } from '@/hooks/useUsernameAvailability';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  useFanCommonProfile,
  useUpdateFanCommonProfile,
} from '@/hooks/useFanCommonProfile';
import { normalizeToIndianMobileTen } from '@/lib/indianMobile';
import { cn, getMediaUrl } from '@/lib/utils';
import { toast } from '@/lib/toast';
import { FieldError } from '@/components/ui/field-error';
import { check, clean, dobBounds } from '@/lib/validation/fields';

const MAX_AVATAR_BYTES = 3 * 1024 * 1024;
const COUNTRIES = [
  { value: 'india', label: 'India' },
  { value: 'nepal', label: 'Nepal' },
  { value: 'bangladesh', label: 'Bangladesh' },
  { value: 'srilanka', label: 'Sri Lanka' },
  { value: 'bhutan', label: 'Bhutan' },
] as const;

const nativeControlClass = cn(
  'flex h-10 w-full rounded-full border border-input bg-background px-3 py-2 text-sm ring-offset-background',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  'disabled:cursor-not-allowed disabled:opacity-50'
);

function dateOfBirthInputValue(raw: string | null | undefined): string {
  if (!raw) return '';
  const head = raw.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(head) ? head : '';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_AVATAR_BYTES) {
      reject(new Error('Image must be 3 MB or smaller.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    const data = err.response?.data as { message?: string; error?: { message?: string } } | undefined;
    return data?.error?.message || data?.message || err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export default function EditProfilePage() {
  const { push } = useRouter();
  const { data: profile, isLoading, isError, error, refetch } = useFanCommonProfile();
  const updateProfile = useUpdateFanCommonProfile();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const usernameCheck = useUsernameAvailability(username, (profile?.username ?? '').replace(/^@+/, ''));
  const [mobile, setMobile] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('');
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const dobLimits = dobBounds();
  /** Value sent on save: server path, `https://…`, or `data:image/…` after gallery pick. */
  const [avatarValue, setAvatarValue] = useState<string | null>(null);
  // New photo picked but not uploaded yet; avatarValue then holds only its data: URL for the preview.
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const avatarMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name ?? '');
    setUsername((profile.username ?? '').replace(/^@+/, ''));
    setMobile(normalizeToIndianMobileTen(profile.mobile) ?? '');
    setDateOfBirth(dateOfBirthInputValue(profile.date_of_birth));
    setGender(profile.gender ?? '');
    setCity(profile.city ?? '');
    setState(profile.state ?? '');
    setCountry(profile.country ?? '');
    setAvatarValue(profile.avatar);
  }, [profile]);

  useEffect(() => {
    if (!avatarMenuOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const node = avatarMenuRef.current;
      if (node && !node.contains(e.target as Node)) {
        setAvatarMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [avatarMenuOpen]);

  const displayAvatarSrc =
    avatarValue?.startsWith('data:') ? avatarValue : avatarValue ? getMediaUrl(avatarValue) || '' : '';

  const initials = (name.trim()[0] || username.trim()[0] || 'F').toUpperCase();

  const handlePickGallery = () => {
    setAvatarMenuOpen(false);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) {
      toast.error('Please choose an image file.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setAvatarValue(dataUrl);
      setAvatarFile(file);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not use that image.');
    }
  };

  const saveProfileDetails = async () => {
    const trimmedName = name.trim();
    const trimmedUser = username.trim().replace(/^@/, '');
    try {
      // Upload a newly picked photo first; the profile only ever stores its server path, never a data: URL.
      let avatar = avatarValue?.trim() || null;
      if (avatarFile) {
        avatar = await commonProfileService.uploadAvatar(avatarFile);
        setAvatarFile(null);
        setAvatarValue(avatar);
      } else if (avatar?.startsWith('data:')) {
        avatar = profile?.avatar ?? null;
      }
      await updateProfile.mutateAsync({
        name: trimmedName,
        username: trimmedUser,
        mobile,
        avatar,
        date_of_birth: dateOfBirth.trim() || null,
        gender: gender.trim() || null,
        country: country.trim() || null,
        state: state.trim() || null,
        city: city.trim() || null,
      });
      toast.success('Profile updated.');
      push('/profile');
    } catch (err) {
      const msg = getErrorMessage(err, 'Update failed.');
      toast.error(msg);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedUser = username.trim().replace(/^@/, '');

    const found = {
      name: check.name(trimmedName),
      username: check.username(trimmedUser),
      mobile: check.mobile(mobile),
      dob: dateOfBirth ? check.dob(dateOfBirth) : null,
      state: check.place(state, 'State', false),
      city: check.place(city, 'City', false),
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      toast.error('Please fix the highlighted fields.');
      return;
    }
    if (!usernameCheck.canSave) {
      toast.error(usernameCheck.message || 'Please choose an available username.');
      return;
    }
    await saveProfileDetails();
  };

  return (
    <div className="-mt-2 space-y-6">
      {isLoading ? (
        <div className="flex items-center justify-center gap-3 py-16">
          <Loader2 className="size-8 animate-spin text-muted-foreground" aria-hidden />
          <span className="text-sm text-muted-foreground">Loading…</span>
        </div>
      ) : isError ? (
        <div className="py-8 text-center">
          <p className="text-sm text-destructive">
            {error instanceof Error ? error.message : 'Could not load profile.'}
          </p>
          <Button type="button" variant="outline" className="mt-4" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : profile ? (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
          <div className="space-y-6">
            <div className="flex flex-col items-center">
              <div className="relative" ref={avatarMenuRef}>
                <button
                  type="button"
                  onClick={() => setAvatarMenuOpen((v) => !v)}
                  className="relative size-28 shrink-0 rounded-full bg-muted ring-offset-background hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-haspopup="menu"
                  aria-expanded={avatarMenuOpen}
                  aria-label="Change profile photo"
                >
                  <span className="absolute inset-0 overflow-hidden rounded-full">
                    {displayAvatarSrc ? (
                      <Image
                        src={displayAvatarSrc}
                        alt="Profile photo"
                        fill
                        sizes="112px"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="grid h-full w-full place-items-center text-lg font-semibold text-muted-foreground">
                        {initials}
                      </span>
                    )}
                  </span>
                  <span
                    className="pointer-events-none absolute bottom-0 right-0 z-10 flex size-9 items-center justify-center rounded-full border-2 border-background bg-background action-gradient-edit shadow-md"
                    aria-hidden
                  >
                    <Pencil className="size-4" />
                  </span>
                </button>
                {avatarMenuOpen ? (
                  <div
                    role="menu"
                    className="absolute left-1/2 top-[calc(100%+0.5rem)] z-20 min-w-[12rem] -translate-x-1/2 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className="flex w-full rounded-full px-3 py-2 text-left text-sm hover:bg-accent"
                      onClick={handlePickGallery}
                    >
                      Choose from gallery
                    </button>
                  </div>
                ) : null}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden
                  onChange={(e) => void handleFileChange(e)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-name" className="text-sm font-medium">
                Name
              </label>
              <Input
                id="edit-name"
                value={name}
                onChange={(e) => setName(clean.name(e.target.value))}
                onBlur={() => setErrors((x) => ({ ...x, name: check.name(name) }))}
                autoComplete="name"
                maxLength={50}
                aria-invalid={!!errors.name}
                aria-describedby="edit-name-error"
                required
              />
              <FieldError id="edit-name-error" message={errors.name} />
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-username" className="text-sm font-medium">
                Username
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 select-none text-sm text-muted-foreground"
                  aria-hidden
                >
                  @
                </span>
                <Input
                  id="edit-username"
                  className="pl-8"
                  value={username}
                  onChange={(e) => setUsername(clean.username(e.target.value))}
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={30}
                  placeholder="username"
                  aria-invalid={usernameCheck.status === 'taken' || usernameCheck.status === 'invalid'}
                  aria-describedby="edit-username-status"
                  required
                />
              </div>
              <UsernameStatusLine id="edit-username-status" status={usernameCheck.status} message={usernameCheck.message} />
              <p className="text-xs text-muted-foreground">3–30 characters: lowercase letters, numbers, dot, underscore and dash.</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-mobile" className="text-sm font-medium">
                Mobile Number
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground select-none"
                  aria-hidden
                >
                  +91
                </span>
                <Input
                  id="edit-mobile"
                  type="tel"
                  inputMode="numeric"
                  className="pl-12"
                  value={mobile}
                  onChange={(e) => setMobile(clean.mobile(e.target.value))}
                  autoComplete="tel-national"
                  placeholder="10-digit mobile"
                  maxLength={10}
                  required
                  aria-invalid={!!errors.mobile}
                  aria-describedby="edit-mobile-error"
                />
              </div>
              <FieldError id="edit-mobile-error" message={errors.mobile} />
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-dob" className="text-sm font-medium">
                Date of birth
              </label>
              <Input
                id="edit-dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => {
                  setDateOfBirth(e.target.value);
                  setErrors((x) => ({ ...x, dob: e.target.value ? check.dob(e.target.value) : null }));
                }}
                min={dobLimits.min}
                max={dobLimits.max}
                autoComplete="bday"
                aria-invalid={!!errors.dob}
                aria-describedby="edit-dob-error"
              />
              <FieldError id="edit-dob-error" message={errors.dob} />
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-gender" className="text-sm font-medium">
                Gender
              </label>
              <select
                id="edit-gender"
                className={nativeControlClass}
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-country" className="text-sm font-medium">
                Country
              </label>
              <select
                id="edit-country"
                className={nativeControlClass}
                value={country.toLowerCase().replace(/\s+/g, '')}
                onChange={(e) => setCountry(e.target.value)}
                autoComplete="country-name"
              >
                <option value="">Select country</option>
                {COUNTRIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-state" className="text-sm font-medium">
                State
              </label>
              <Input
                id="edit-state"
                value={state}
                onChange={(e) => setState(clean.place(e.target.value))}
                onBlur={() => setErrors((x) => ({ ...x, state: check.place(state, 'State', false) }))}
                autoComplete="address-level1"
                maxLength={50}
                placeholder="e.g. Maharashtra"
                aria-invalid={!!errors.state}
                aria-describedby="edit-state-error"
              />
              <FieldError id="edit-state-error" message={errors.state} />
            </div>

            <div className="space-y-2">
              <label htmlFor="edit-city" className="text-sm font-medium">
                City
              </label>
              <Input
                id="edit-city"
                value={city}
                onChange={(e) => setCity(clean.place(e.target.value))}
                onBlur={() => setErrors((x) => ({ ...x, city: check.place(city, 'City', false) }))}
                autoComplete="address-level2"
                maxLength={50}
                placeholder="e.g. Pune"
                aria-invalid={!!errors.city}
                aria-describedby="edit-city-error"
              />
              <FieldError id="edit-city-error" message={errors.city} />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                disabled={updateProfile.isPending || !usernameCheck.canSave}
                className="inline-flex w-full items-center justify-center gap-2"
              >
                {updateProfile.isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                    Saving…
                  </>
                ) : (
                  'Save changes'
                )}
              </Button>
            </div>
          </div>
        </form>
      ) : null}
    </div>
  );
}

/** Live availability line under the username field (announced to screen readers as it changes). */
function UsernameStatusLine({ id, status, message }: { id: string; status: UsernameStatus; message: string }) {
  if (status === 'unchanged') return <p id={id} className="sr-only" aria-live="polite" />;
  const look = {
    checking: { Icon: Loader2, cls: 'text-muted-foreground', spin: true },
    available: { Icon: CheckCircle2, cls: 'text-emerald-600 dark:text-emerald-400', spin: false },
    taken: { Icon: XCircle, cls: 'text-destructive', spin: false },
    invalid: { Icon: XCircle, cls: 'text-destructive', spin: false },
    error: { Icon: AlertCircle, cls: 'text-amber-600 dark:text-amber-400', spin: false },
  }[status];
  return (
    <p id={id} aria-live="polite" className={cn('flex items-center gap-1.5 text-xs font-medium', look.cls)}>
      <look.Icon className={cn('size-3.5 shrink-0', look.spin && 'animate-spin')} aria-hidden />
      {message}
    </p>
  );
}
