'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import NextTopLoader from 'nextjs-toploader';

export default function QueryProvider({ children }: { children: React.ReactNode }) {
  // Create the client once per browser session (not per render/request).
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <NextTopLoader color="#00d2ff" height={3} showSpinner={false} shadow="0 0 10px #00d2ff,0 0 5px #007bff" />
      {children}
    </QueryClientProvider>
  );
}
