import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useRouter } from 'expo-router';
import { setNavigateToAuth } from '@kaamwala/api-client';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30_000,
    },
  },
});

export default function RootLayout() {
  const router = useRouter();

  // Wire up the global "navigate to auth" callback for token expiry handling
  useEffect(() => {
    setNavigateToAuth(() => router.replace('/(auth)'));
  }, [router]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="post-job"
            options={{
              headerShown: true,
              title: 'Post a Job',
              presentation: 'modal',
            }}
          />
          <Stack.Screen
            name="jobs/[id]"
            options={{ headerShown: true, title: 'Job Detail' }}
          />
          <Stack.Screen
            name="workers/[id]"
            options={{ headerShown: true, title: 'Worker Profile' }}
          />
          <Stack.Screen
            name="browse"
            options={{ headerShown: true, title: 'Browse Workers' }}
          />
          <Stack.Screen
            name="chat/[jobId]"
            options={{ headerShown: true, title: 'Chat' }}
          />
          <Stack.Screen
            name="review/[jobId]"
            options={{
              headerShown: true,
              title: 'Leave a Review',
              presentation: 'modal',
            }}
          />
        </Stack>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
