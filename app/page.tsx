import { Suspense } from 'react';
import { Landing } from '@/components/Landing';

export default function Home() {
  return (
    <Suspense fallback={null}>
      <Landing />
    </Suspense>
  );
}
