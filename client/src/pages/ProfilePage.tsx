import { z } from 'zod';
import { useGetProfileQuery, useUpdateProfileMutation } from '@/api/authApi';
import type { UserProfile } from '@/api/types';
import { userChanged } from '@/app/authSlice';
import { useAppDispatch } from '@/app/store';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/ui/Button';
import { ErrorNote, QueryView } from '@/components/ui/Feedback';
import { CheckboxField, TextField } from '@/components/ui/Fields';
import { FileUpload } from '@/components/ui/FileUpload';
import { PageHeader, Panel } from '@/components/ui/Panel';
import { useAction, useToast } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { phoneText, requiredText } from '@/lib/schemas';

const profileSchema = z.object({
  name: requiredText('Enter your name', 100),
  phone: z.union([z.literal(''), phoneText]),
  emailNotifications: z.boolean(),
});

/** The picture is saved as soon as it is chosen, so it does not wait for the form below. */
const ProfilePicture = ({ profile }: { profile: UserProfile }) => {
  const [updateProfile] = useUpdateProfileMutation();
  const dispatch = useAppDispatch();
  const { run } = useAction();
  const savePicture = async (avatarUrl: string) => {
    if (await run(() => updateProfile({ avatarUrl }).unwrap(), 'Picture saved.')) dispatch(userChanged({ avatarUrl }));
  };
  return (
    <div className="mb-5 flex items-center gap-4">
      <Avatar name={profile.name} url={profile.avatarUrl} className="size-16 text-xl" />
      <FileUpload label={profile.avatarUrl ? 'Change picture' : 'Upload a picture'} accept="image/*" onUploaded={({ url }) => void savePicture(url)} />
    </div>
  );
};

const ProfileForm = ({ profile }: { profile: UserProfile }) => {
  const [updateProfile] = useUpdateProfileMutation();
  const dispatch = useAppDispatch();
  const showToast = useToast();
  const { form, field, submit, submitError, isBusy } = useFormSubmit({
    schema: profileSchema,
    defaultValues: { name: profile.name, phone: profile.phone ?? '', emailNotifications: profile.emailNotifications },
    onSubmit: async (values) => {
      const { name } = await updateProfile(values).unwrap();
      dispatch(userChanged({ name }));
      showToast('Profile saved.');
    },
  });
  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      {submitError && <ErrorNote>{submitError}</ErrorNote>}
      <TextField label="Name" autoComplete="name" {...field('name')} />
      <TextField label="Email" value={profile.email} disabled readOnly hint="Used to log in. It cannot be changed." />
      <TextField label="Phone (optional)" type="tel" autoComplete="tel" {...field('phone')} />
      <CheckboxField label="Email me important updates" hint="Notifications inside the app always stay on." {...form.register('emailNotifications')} />
      <Button type="submit" isBusy={isBusy}>Save profile</Button>
    </form>
  );
};

const ProfilePage = () => (
  <>
    <PageHeader title="Your profile" />
    <Panel className="max-w-xl">
      <QueryView query={useGetProfileQuery()}>{(profile) => <><ProfilePicture profile={profile} /><ProfileForm profile={profile} /></>}</QueryView>
    </Panel>
  </>
);

export default ProfilePage;
