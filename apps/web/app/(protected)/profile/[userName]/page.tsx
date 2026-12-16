import { ProfileCard } from '@/app/(protected)/profile/components/profile-card';
import { serverApi } from '@/lib/server-api';
import { notFound } from 'next/navigation';

interface ProfilePageProps {
  params: Promise<{ userName: string }>;
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { userName } = await params;
  const res = await serverApi.get(`/users/profile/${userName}`, {
    cache: 'no-store',
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 404) {
      return notFound();
    }
    throw new Error('Failed to fetch profile data');
  }
  const { data: profileData } = await res.json();

  return <ProfileCard profileData={profileData} />;
}
