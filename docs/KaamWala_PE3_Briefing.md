# KaamWala — Engineer Briefing: PE3
## Role: Mobile Engineer — Customer App + Worker App (React Native)
**Timeline:** 16 Weeks | **Stack:** React Native, Expo SDK 52, TypeScript
**Prepared by:** Founder / CTO | **Date:** June 2026

---

> **Your role in one sentence:**
> You own everything the user touches — both apps, every screen, every interaction — and you are the first person who will tell us whether the API contracts work in the real world.

---

## Documents You Must Read First (in this order)

| Document | Why |
|---|---|
| `KaamWala_FullScope_PRD_v2.md` | Sections 4 (Customer App) and 5 (Worker App) — your product specification |
| `KaamWala_Doc1_MVP_Architecture.md` | Sections 8 (Worker Onboarding), 9 (Customer Booking), 11 (Chat) — your flow reference |
| `KaamWala_Master_Dev_Plan.md` | Understand all dependencies and when you can replace Prism mock with real API |
| Your own briefing document | This document |

---

## Your Ownership Map

```
┌─────────────────────────────────────────────────────────┐
│  WEEKS 1-2: PREPARATION (not idle)                       │
│  ├── Environment + tooling setup                         │
│  ├── ALL screen designs in Figma (founder sign-off)      │
│  ├── Prism mock server running against OpenAPI spec      │
│  ├── Shared UI library scaffold (packages/ui)            │
│  └── Both app projects created with navigation setup     │
├─────────────────────────────────────────────────────────┤
│  WEEKS 3-10: YOUR DOMAIN                                 │
│  ├── Shared UI component library                         │
│  ├── Auth screens (shared between both apps)             │
│  ├── Worker app: all 7 onboarding steps                  │
│  ├── Worker app: job feed, bidding, active jobs          │
│  ├── Worker app: chat, earnings, reviews                 │
│  ├── Customer app: home, browse workers                  │
│  ├── Customer app: job posting, bid selection            │
│  ├── Customer app: payment, job tracking, review         │
│  └── Push notification handling + deep links             │
├─────────────────────────────────────────────────────────┤
│  WEEKS 11-14: INTEGRATION + POLISH                       │
│  ├── Full stack integration (replace Prism with real API)│
│  ├── Edge cases: offline, token expiry, network errors   │
│  ├── App Store + Play Store submission prep              │
│  └── Performance: low-end Android device testing         │
└─────────────────────────────────────────────────────────┘
```

**What you do NOT own:**
- Backend API — PE1 and PE2 own this
- Infra, CI/CD — PE1 and PE2
- Admin panel — PE1

---

## Critical Context: Two Apps, One Engineer

You are building two apps simultaneously. This is a lot — but it is the right decision. Here is why it's manageable:

**Shared code between the apps:**
- Entire `packages/ui` component library (buttons, inputs, cards, modals) — ~40% of UI code
- Auth screens (phone entry + OTP) — identical in both apps
- Chat screens — nearly identical in both apps
- Push notification setup — same configuration
- API client (axios instance, interceptors, React Query setup) — shared
- Review submission screen — nearly identical in both apps

**Different code:**
- Home screens (worker job feed vs. customer home)
- Onboarding flows (worker 7-step vs. customer 2-step)
- Job detail views (worker bidding view vs. customer bid selection view)
- Earnings screen (worker only)
- KYC screen (worker only)

Your strategy: **build shared code first, app-specific code second.** The first 3 days of Week 3 go entirely into `packages/ui`. Everything you build in the apps consumes components from that library.

---

## Weeks 1-2: Preparation

### Day 1-3: Environment Setup

```bash
# Install Expo tooling
npm install -g expo-cli eas-cli

# Verify EAS CLI
eas --version

# Set up Android development
# Install Android Studio + set ANDROID_HOME
# Create AVD: Pixel 6 API 33 (Android 13) for primary testing
# Also create: Redmi-like low-end AVD: 2GB RAM, API 30 for performance testing

# Set up iOS development (Mac only)
# Install Xcode 15+
# Install iOS Simulator: iPhone 15 Pro + iPhone SE (small screen test)

# Create Expo projects (inside kaamwala monorepo)
cd apps/customer-app
npx create-expo-app . --template blank-typescript
cd ../worker-app
npx create-expo-app . --template blank-typescript
```

**Core dependencies for both apps:**

```bash
# Navigation
npx expo install expo-router react-native-safe-area-context react-native-screens

# Storage
npx expo install react-native-mmkv  # Encrypted storage (replaces AsyncStorage)

# Server state
npm install @tanstack/react-query axios

# Client state
npm install zustand

# Animations
npx expo install react-native-reanimated react-native-gesture-handler

# Notifications
npx expo install expo-notifications expo-device

# Location
npx expo install expo-location

# Camera + Images
npx expo install expo-image-picker expo-image

# Payments
npm install react-native-razorpay  # Expo plugin available

# Socket.IO (for chat)
npm install socket.io-client

# Date utilities
npm install date-fns

# Icons
npm install @expo/vector-icons  # Comes with Expo, exposes Ionicons + MaterialIcons
```

### Day 1-5: Figma Design (parallel with environment setup)

Before writing a single production component, all screens must be designed in Figma and approved by the founder. Do not skip this. Building an undesigned screen wastes time when it inevitably needs to be redesigned.

**Screens to design (in priority order):**

Customer App:
1. Phone entry screen
2. OTP screen
3. Home (category grid + recent jobs)
4. Browse workers (list + filters)
5. Worker profile (portfolio, reviews, rate)
6. Post a job (form + photo upload)
7. My Jobs (tabs: active / completed)
8. Job detail — bidding view (list of bids)
9. Job detail — matched view (chat button + complete button)
10. Payment screen (Razorpay integration point)
11. Review submission

Worker App:
1. Onboarding step 1-7 (design all 7 screens)
2. Home / Job feed (card list)
3. Job detail — bid submission modal
4. My Bids tab
5. Active job screen (start + complete buttons)
6. Earnings screen (chart + list)
7. Chat screen
8. Review submission
9. Profile / Settings

**Design token decisions (lock these on Day 3, document in `packages/ui/tokens/theme.ts`):**

```typescript
// packages/ui/tokens/theme.ts
export const theme = {
  colors: {
    // Brand
    primary: '#2563EB',      // Blue — trust, reliability
    primaryLight: '#EFF6FF',
    secondary: '#16A34A',    // Green — success, money
    secondaryLight: '#F0FDF4',

    // Semantic
    error: '#DC2626',
    errorLight: '#FEF2F2',
    warning: '#D97706',
    warningLight: '#FFFBEB',

    // Neutrals
    text: {
      primary: '#111827',
      secondary: '#6B7280',
      disabled: '#D1D5DB',
      inverse: '#FFFFFF',
    },
    background: {
      primary: '#FFFFFF',
      secondary: '#F9FAFB',
      tertiary: '#F3F4F6',
    },
    border: '#E5E7EB',

    // Status badges
    status: {
      posted:      { bg: '#EFF6FF', text: '#2563EB' },
      bidding:     { bg: '#FEF9C3', text: '#854D0E' },
      matched:     { bg: '#F0FDF4', text: '#166534' },
      in_progress: { bg: '#FEF3C7', text: '#92400E' },
      completed:   { bg: '#D1FAE5', text: '#065F46' },
      disputed:    { bg: '#FEE2E2', text: '#991B1B' },
    },
  },
  spacing: {
    xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
  },
  typography: {
    // Use System font stack (San Francisco on iOS, Roboto on Android)
    // Do NOT import a custom font — adds app size + load time
    sizes: { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30 },
    weights: { normal: '400', medium: '500', semibold: '600', bold: '700' },
  },
  radii: { sm: 6, md: 10, lg: 16, full: 9999 },
  shadows: {
    sm: {
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05, shadowRadius: 2, elevation: 2,
    },
    md: {
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1, shadowRadius: 4, elevation: 4,
    },
  },
} as const;
```

**CRITICAL design decision — make this in Week 1:**

Choose ONE styling approach and never deviate:
- **Option A: NativeWind** (Tailwind for React Native) — fast iteration, familiar if you know Tailwind, but adds build complexity
- **Option B: StyleSheet API + theme tokens** — more verbose, but zero build overhead, predictable performance on all Android versions

**Recommendation: Option B for MVP.** NativeWind has occasional issues with certain Expo SDK versions. StyleSheet + theme is bulletproof and every React Native developer understands it. You can always migrate later.

### Day 5-10: Prism Mock Server + App Skeleton

After PE1 publishes the OpenAPI spec (end of Week 2):

```bash
# Install Prism globally
npm install -g @stoplight/prism-cli

# Start mock server
prism mock ./openapi.yaml --port 4010 --dynamic

# The --dynamic flag generates realistic mock data
# Test it works:
curl -X POST http://localhost:4010/v1/auth/otp/send \
  -H "Content-Type: application/json" \
  -d '{"phone": "+919876543210"}'
```

**Set up the API client to switch between Prism and real API:**

```typescript
// packages/api-client/src/client.ts
import axios from 'axios';
import { getMMKVStorage } from '../storage';

const storage = getMMKVStorage();

export const apiClient = axios.create({
  // Use Prism in development, real API in staging/production
  baseURL: __DEV__
    ? 'http://localhost:4010/v1'     // Prism mock
    : process.env.EXPO_PUBLIC_API_URL, // Real API
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: attach JWT
apiClient.interceptors.request.use((config) => {
  const token = storage.getString('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor: handle 401 + token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;

      const refreshToken = storage.getString('refresh_token');
      if (!refreshToken) {
        // No refresh token — force logout
        storage.delete('access_token');
        storage.delete('refresh_token');
        // Navigate to login (via global navigation ref)
        navigationRef.current?.reset({ routes: [{ name: '(auth)' }] });
        return Promise.reject(error);
      }

      try {
        const { data } = await axios.post(`${original.baseURL}/auth/refresh`, {
          refresh_token: refreshToken,
        });
        storage.set('access_token', data.data.access_token);
        original.headers.Authorization = `Bearer ${data.data.access_token}`;
        return apiClient(original);
      } catch {
        // Refresh failed — force logout
        storage.delete('access_token');
        storage.delete('refresh_token');
        navigationRef.current?.reset({ routes: [{ name: '(auth)' }] });
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  },
);
```

**Transition from Prism to real API (endpoint by endpoint):**

When PE1 or PE2 ships an endpoint to staging, you switch that endpoint's calls to the real API. You do this by replacing the Prism base URL with the staging URL for that module, not all at once. This is how you progressively integrate without big-bang risk.

---

## Phase 2: Building Both Apps (Weeks 3–10)

### Week 3: Shared UI Library + Auth Screens

**Build the shared UI component library FIRST. Every app component consumes from here.**

```typescript
// packages/ui/components/Button.tsx
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { theme } from '../tokens/theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
}

export function Button({
  label, onPress, variant = 'primary', size = 'md',
  loading = false, disabled = false, fullWidth = false,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <TouchableOpacity
      style={[
        styles.base,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
    >
      {loading
        ? <ActivityIndicator color={variant === 'primary' ? '#fff' : theme.colors.primary} />
        : <Text style={[styles.label, styles[`label_${variant}`]]}>{label}</Text>
      }
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  primary:   { backgroundColor: theme.colors.primary },
  secondary: { backgroundColor: theme.colors.secondary },
  ghost:     { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: theme.colors.primary },
  danger:    { backgroundColor: theme.colors.error },
  sm:        { paddingVertical: theme.spacing.sm,  paddingHorizontal: theme.spacing.md,  height: 36 },
  md:        { paddingVertical: theme.spacing.md,  paddingHorizontal: theme.spacing.lg,  height: 48 },
  lg:        { paddingVertical: theme.spacing.lg,  paddingHorizontal: theme.spacing.xl,  height: 56 },
  fullWidth: { width: '100%' },
  disabled:  { opacity: 0.5 },
  label:     { fontSize: theme.typography.sizes.base, fontWeight: theme.typography.weights.semibold },
  label_primary:   { color: '#fff' },
  label_secondary: { color: '#fff' },
  label_ghost:     { color: theme.colors.primary },
  label_danger:    { color: '#fff' },
});
```

**Components to build in Week 3 (complete before any screen work):**

```
packages/ui/components/
├── Button.tsx          ← primary / secondary / ghost / danger + loading state
├── Input.tsx           ← text input with label, error state, helper text
├── OTPInput.tsx        ← 6-box OTP input, auto-advance, paste handling
├── Card.tsx            ← elevated card with optional press handler
├── Avatar.tsx          ← circular image with fallback initials
├── Badge.tsx           ← status badge (uses status color map from theme)
├── StarRating.tsx      ← 1-5 star display + optional interactive mode
├── BottomSheet.tsx     ← modal bottom sheet (uses @gorhom/bottom-sheet)
├── Skeleton.tsx        ← loading skeleton for cards + list items
├── EmptyState.tsx      ← icon + title + subtitle + optional CTA button
├── ErrorState.tsx      ← error display with retry button
├── Toast.tsx           ← success/error/info toast (uses react-native-toast-message)
└── Divider.tsx         ← horizontal rule
```

**Auth screens (shared between both apps — build once in `packages/ui/screens/`):**

```typescript
// packages/ui/screens/PhoneEntryScreen.tsx
// Used by both customer-app and worker-app — identical

import { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { Button } from '../components/Button';
import { theme } from '../tokens/theme';
import { useSendOtp } from '../hooks/useAuth';

export function PhoneEntryScreen({ onOtpSent }: { onOtpSent: (phone: string) => void }) {
  const [phone, setPhone] = useState('');
  const { mutate: sendOtp, isPending, error } = useSendOtp();

  const formattedPhone = `+91${phone}`;
  const isValid = /^\d{10}$/.test(phone);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enter your phone number</Text>
      <Text style={styles.subtitle}>We'll send you a verification code</Text>

      <View style={styles.phoneRow}>
        <View style={styles.prefix}>
          <Text style={styles.prefixText}>🇮🇳 +91</Text>
        </View>
        <TextInput
          style={styles.phoneInput}
          value={phone}
          onChangeText={text => setPhone(text.replace(/\D/g, '').slice(0, 10))}
          placeholder="9876543210"
          keyboardType="phone-pad"
          maxLength={10}
          autoFocus
        />
      </View>

      {error && <Text style={styles.error}>{error.message}</Text>}

      <Button
        label="Send OTP"
        onPress={() => sendOtp(formattedPhone, { onSuccess: () => onOtpSent(formattedPhone) })}
        loading={isPending}
        disabled={!isValid}
        fullWidth
      />

      <Text style={styles.legal}>
        By continuing, you agree to our Terms of Service and Privacy Policy
      </Text>
    </View>
  );
}
```

```typescript
// OTP screen — 6-digit auto-advancing input
// packages/ui/screens/OTPScreen.tsx

export function OTPScreen({ phone, onVerified }: Props) {
  const [otp, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(60);
  const { mutate: verifyOtp, isPending } = useVerifyOtp();

  // Auto-submit when 6 digits entered
  useEffect(() => {
    if (otp.length === 6) {
      verifyOtp(
        { phone, otp },
        {
          onSuccess: (data) => {
            // Store tokens in MMKV
            storage.set('access_token', data.access_token);
            storage.set('refresh_token', data.refresh_token);
            onVerified(data.user);
          },
        }
      );
    }
  }, [otp]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enter verification code</Text>
      <Text style={styles.subtitle}>Sent to {phone}</Text>
      <OTPInput value={otp} onChange={setOtp} length={6} />
      {/* Resend timer countdown */}
      {resendTimer > 0
        ? <Text style={styles.timer}>Resend in {resendTimer}s</Text>
        : <Button label="Resend OTP" variant="ghost" onPress={handleResend} />
      }
    </View>
  );
}
```

---

### Week 4: Worker App — Onboarding (All 7 Steps)

The worker onboarding is the most complex screen sequence in the entire app. It is a multi-step form that must:
- Be resumable (worker can close app mid-way and continue)
- Auto-save each step server-side
- Handle KYC SDK integration
- Handle S3 photo upload with progress

**Navigation structure (expo-router):**

```
apps/worker-app/app/
├── (auth)/
│   ├── index.tsx          ← Phone entry
│   └── otp.tsx            ← OTP verify
├── (onboarding)/
│   ├── _layout.tsx        ← Progress stepper header
│   ├── step1-profile.tsx  ← Name, city, experience
│   ├── step2-category.tsx ← Category + rate selection
│   ├── step3-area.tsx     ← Service area (GPS + radius)
│   ├── step4-kyc.tsx      ← HyperVerge KYC
│   ├── step5-portfolio.tsx← Photo upload
│   ├── step6-availability.tsx ← Hours + days
│   └── step7-payout.tsx   ← UPI/bank account
└── (tabs)/
    ├── _layout.tsx        ← Bottom tab navigator
    ├── index.tsx          ← Job feed (home)
    ├── bids.tsx           ← My bids
    ├── jobs.tsx           ← Active/past jobs
    └── profile.tsx        ← Worker profile + settings
```

**Progress stepper that persists across steps:**

```typescript
// (onboarding)/_layout.tsx
const STEPS = ['Profile', 'Skills', 'Area', 'KYC', 'Portfolio', 'Availability', 'Payout'];

export default function OnboardingLayout() {
  const pathname = usePathname();
  const currentStep = getStepFromPath(pathname); // 1-7

  return (
    <View style={{ flex: 1 }}>
      {/* Progress bar */}
      <View style={styles.progressContainer}>
        {STEPS.map((step, index) => (
          <View key={step} style={styles.stepWrapper}>
            <View style={[
              styles.stepDot,
              index + 1 < currentStep && styles.stepCompleted,
              index + 1 === currentStep && styles.stepActive,
            ]} />
            {index < STEPS.length - 1 && (
              <View style={[styles.stepLine, index + 1 < currentStep && styles.stepLineCompleted]} />
            )}
          </View>
        ))}
      </View>
      <Stack />
    </View>
  );
}
```

**KYC Step — integrating HyperVerge SDK:**

```typescript
// (onboarding)/step4-kyc.tsx
import HyperSnapSDK from 'hyper-snap-sdk-react-native';

export default function KYCStep() {
  const [status, setStatus] = useState<'idle' | 'running' | 'polling' | 'approved' | 'rejected'>('idle');
  const { mutateAsync: initiateKyc } = useInitiateKyc();

  const startKyc = async () => {
    setStatus('running');
    try {
      // Get SDK token from our API
      const { sdk_token } = await initiateKyc();

      // Initialise HyperVerge SDK with token
      HyperSnapSDK.init(sdk_token, HyperSnapSDK.ENV.SANDBOX); // PRODUCTION in release build

      // Launch SDK — it handles camera capture internally
      const result = await new Promise((resolve, reject) => {
        HyperSnapSDK.startUserOnboarding(
          { transactionId: sdk_token },
          (success) => resolve(success),
          (error) => reject(error),
        );
      });

      // SDK completed — start polling for result
      setStatus('polling');
      pollKycStatus();

    } catch (err) {
      setStatus('idle');
      Alert.alert('KYC Failed', 'Please try again');
    }
  };

  const pollKycStatus = () => {
    const interval = setInterval(async () => {
      const { kyc_status } = await getKycStatus();
      if (kyc_status === 'approved' || kyc_status === 'in_review') {
        clearInterval(interval);
        setStatus('approved');
        // Navigate to next step after 2s
        setTimeout(() => router.push('/(onboarding)/step5-portfolio'), 2000);
      } else if (kyc_status === 'rejected') {
        clearInterval(interval);
        setStatus('rejected');
      }
    }, 5000); // Poll every 5 seconds

    // Stop polling after 3 minutes
    setTimeout(() => clearInterval(interval), 3 * 60 * 1000);
  };

  // Render state-based UI
  if (status === 'idle') return <KYCStartScreen onStart={startKyc} />;
  if (status === 'polling') return <KYCPendingScreen />;
  if (status === 'approved') return <KYCApprovedScreen />;
  if (status === 'rejected') return <KYCRejectedScreen onRetry={() => setStatus('idle')} />;
  return null;
}
```

**Portfolio upload — S3 presigned URL flow:**

```typescript
// (onboarding)/step5-portfolio.tsx

async function uploadPhoto(imageUri: string) {
  // 1. Get presigned URL from API
  const { upload_url, s3_key } = await api.post('/media/presigned-url', {
    file_type: 'portfolio_photo',
    content_type: 'image/jpeg',
  }).then(r => r.data.data);

  // 2. Fetch the image as blob
  const blob = await fetch(imageUri).then(r => r.blob());

  // 3. Upload directly to S3 (bypasses our API server — no bandwidth cost)
  await fetch(upload_url, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/jpeg' },
    body: blob,
  });

  // 4. Confirm upload with our API (triggers thumbnail generation)
  await api.post('/media/confirm', { s3_key });

  return s3_key;
}
```

---

### Week 5: Customer App — Core Screens

**Home screen (category grid):**

```typescript
// apps/customer-app/app/(tabs)/index.tsx

const CATEGORIES = [
  { slug: 'plumbing',   icon: 'water', label: 'Plumbing' },
  { slug: 'electrical', icon: 'flash', label: 'Electrical' },
  { slug: 'carpentry',  icon: 'construct', label: 'Carpentry' },
  // More added as platform grows
];

export default function HomeScreen() {
  const { data: myJobs } = useMyJobs({ status: 'active', limit: 3 });

  return (
    <ScrollView style={styles.screen}>
      {/* Active job banner if customer has active job */}
      {myJobs?.data?.[0] && <ActiveJobBanner job={myJobs.data[0]} />}

      {/* Category grid */}
      <Text style={styles.sectionTitle}>What do you need help with?</Text>
      <View style={styles.categoryGrid}>
        {CATEGORIES.map(cat => (
          <CategoryCard
            key={cat.slug}
            icon={cat.icon}
            label={cat.label}
            onPress={() => router.push({
              pathname: '/post-job',
              params: { category_slug: cat.slug },
            })}
          />
        ))}
        {/* "Post any job" card for unlisted categories */}
        <CategoryCard icon="add-circle" label="Other" onPress={() => router.push('/post-job')} />
      </View>

      {/* Browse workers CTA */}
      <Text style={styles.sectionTitle}>Or find a worker directly</Text>
      <Button label="Browse Workers" variant="ghost" onPress={() => router.push('/browse')} fullWidth />
    </ScrollView>
  );
}
```

**Post a Job screen — the most important customer screen:**

```typescript
// apps/customer-app/app/post-job.tsx

export default function PostJobScreen() {
  const { category_slug } = useLocalSearchParams();
  const [form, setForm] = useState<PostJobForm>({
    category_id: '',
    description: '',
    urgency: 'flexible',
    photos: [],
    address_text: '',
    locality: '',
    pincode: '',
    lat: null,
    lng: null,
    budget_min: null,
    budget_max: null,
  });

  const location = useLocation(); // Custom hook using expo-location
  const { mutate: postJob, isPending } = usePostJob();

  // Auto-fill location when screen opens
  useEffect(() => {
    if (location) {
      setForm(f => ({
        ...f,
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      }));
      // Reverse geocode to get locality and pincode
      reverseGeocode(location.coords).then(({ locality, pincode, address }) => {
        setForm(f => ({ ...f, locality, pincode, address_text: address }));
      });
    }
  }, [location]);

  const handleSubmit = () => {
    // Validation
    if (form.description.length < 20) {
      Alert.alert('Too short', 'Please describe your problem in at least 20 characters');
      return;
    }
    if (!form.lat || !form.lng) {
      Alert.alert('Location required', 'Please allow location access to post a job');
      return;
    }

    postJob(form, {
      onSuccess: (data) => {
        router.replace(`/jobs/${data.data.id}`);
      },
    });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Category (pre-selected or picker) */}
        <CategoryPicker value={form.category_id} onChange={(id) => setForm(f => ({...f, category_id: id}))} />

        {/* Problem description */}
        <Input
          label="Describe the problem"
          value={form.description}
          onChangeText={(text) => setForm(f => ({...f, description: text}))}
          multiline
          numberOfLines={4}
          placeholder="e.g. Kitchen tap is leaking at the base, water dripping continuously"
          maxLength={1000}
          helper={`${form.description.length}/1000 — be specific, workers bid more accurately`}
        />

        {/* Photo attachments */}
        <PhotoAttachRow
          photos={form.photos}
          onAdd={handleAddPhoto}
          onRemove={(index) => setForm(f => ({
            ...f,
            photos: f.photos.filter((_, i) => i !== index),
          }))}
          maxPhotos={3}
        />

        {/* Urgency */}
        <UrgencySelector value={form.urgency} onChange={(u) => setForm(f => ({...f, urgency: u}))} />

        {/* Location */}
        <LocationField
          address={form.address_text}
          onAddressChange={(text) => setForm(f => ({...f, address_text: text}))}
          onRefreshLocation={() => refreshLocation()}
        />

        {/* Budget (optional) */}
        <BudgetRangeInput
          min={form.budget_min}
          max={form.budget_max}
          onChange={(min, max) => setForm(f => ({...f, budget_min: min, budget_max: max}))}
          optional
        />

        <Button label="Post Job" onPress={handleSubmit} loading={isPending} fullWidth />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
```

---

### Week 6: Worker App — Job Feed + Bidding

**Job feed — the most important worker screen:**

```typescript
// apps/worker-app/app/(tabs)/index.tsx

export default function JobFeedScreen() {
  const [isAvailable, setIsAvailable] = useState(true);
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } = useInfiniteJobFeed();

  const jobs = data?.pages.flatMap(p => p.data) ?? [];

  const toggleAvailability = async (value: boolean) => {
    setIsAvailable(value); // Optimistic update
    await api.patch('/workers/availability', { is_available: value });
  };

  return (
    <View style={styles.screen}>
      {/* Availability toggle — prominent at top */}
      <View style={styles.availabilityBar}>
        <Text style={styles.availabilityLabel}>
          {isAvailable ? '🟢 Available for work' : '🔴 Not available'}
        </Text>
        <Switch value={isAvailable} onValueChange={toggleAvailability} />
      </View>

      {!isAvailable && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>
            You won't receive new job requests while unavailable
          </Text>
        </View>
      )}

      <FlatList
        data={jobs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <JobFeedCard
            job={item}
            onPress={() => router.push(`/jobs/${item.id}`)}
          />
        )}
        onEndReached={() => hasNextPage && fetchNextPage()}
        onEndReachedThreshold={0.3}
        ListFooterComponent={isFetchingNextPage ? <ActivityIndicator /> : null}
        ListEmptyComponent={<EmptyState
          icon="briefcase-outline"
          title="No jobs near you right now"
          subtitle="Check back soon or expand your service radius in settings"
        />}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refetch} />}
      />
    </View>
  );
}
```

**Bid submission modal:**

```typescript
// apps/worker-app/components/BidModal.tsx

export function BidModal({ job, visible, onClose }: Props) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [eta, setEta] = useState<EtaOption>('30_min');
  const { mutate: submitBid, isPending } = useSubmitBid();

  const ETA_OPTIONS = [
    { label: '15 min', value: '15_min' },
    { label: '30 min', value: '30_min' },
    { label: '1 hour', value: '1_hour' },
    { label: '2 hours', value: '2_hours' },
    { label: 'Tomorrow', value: 'tomorrow' },
  ];

  const amountNum = parseFloat(amount);
  const isValid = amountNum > 0 && amountNum < 100000;

  return (
    <BottomSheet visible={visible} onClose={onClose} snapPoints={['75%']}>
      <Text style={styles.title}>Submit Your Bid</Text>

      {/* Budget range context */}
      {(job.budget_min || job.budget_max) && (
        <Text style={styles.budgetHint}>
          Customer budget: ₹{job.budget_min ?? 0} — ₹{job.budget_max ?? '—'}
        </Text>
      )}

      {/* Amount input */}
      <View style={styles.amountRow}>
        <Text style={styles.rupeeSign}>₹</Text>
        <TextInput
          style={styles.amountInput}
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          placeholder="800"
          autoFocus
        />
      </View>

      {/* Note */}
      <Input
        label="Why should they pick you? (optional)"
        value={note}
        onChangeText={setNote}
        multiline
        numberOfLines={2}
        maxLength={200}
        placeholder="I have 8 years of plumbing experience and carry all tools"
        helper={`${note.length}/200`}
      />

      {/* ETA */}
      <Text style={styles.label}>Estimated arrival time</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.etaRow}>
          {ETA_OPTIONS.map(opt => (
            <EtaChip
              key={opt.value}
              label={opt.label}
              selected={eta === opt.value}
              onPress={() => setEta(opt.value)}
            />
          ))}
        </View>
      </ScrollView>

      <Button
        label={isPending ? 'Submitting...' : `Submit Bid — ₹${amount || '—'}`}
        onPress={() => submitBid(
          { job_id: job.id, amount: amountNum, note, eta_minutes: etaToMinutes(eta) },
          { onSuccess: () => { onClose(); showToast('Bid submitted!', 'success'); } },
        )}
        loading={isPending}
        disabled={!isValid}
        fullWidth
      />
    </BottomSheet>
  );
}
```

---

### Week 7: Customer App — Job Detail + Bid Selection + Razorpay

**The payment integration — read this carefully:**

```typescript
// apps/customer-app/components/BidList.tsx

function AcceptBidButton({ jobId, bidId, amount }: Props) {
  const { mutateAsync: acceptBid, isPending } = useAcceptBid();
  const [paymentState, setPaymentState] = useState<'idle' | 'processing' | 'waiting'>('idle');

  const handleAccept = async () => {
    try {
      setPaymentState('processing');

      // Step 1: Accept bid on server → get Razorpay order
      const { razorpay_order_id, razorpay_key_id, amount: orderAmount } = await acceptBid({ jobId, bidId });

      // Step 2: Open Razorpay checkout
      const options = {
        description: 'Job Payment',
        currency: 'INR',
        key: razorpay_key_id,
        amount: orderAmount * 100,  // Razorpay expects paise
        order_id: razorpay_order_id,
        name: 'KaamWala',
        prefill: { contact: user.phone },
        theme: { color: theme.colors.primary },
      };

      await RazorpayCheckout.open(options);
      // Razorpay opens the payment sheet
      // After payment attempt, RazorpayCheckout resolves (even on failure)

      // Step 3: Show waiting state — DO NOT verify payment here
      // The server will process the webhook and update job status
      // The push notification will arrive confirming payment
      setPaymentState('waiting');

    } catch (err) {
      setPaymentState('idle');
      // err.code === 'PAYMENT_CANCELLED' if user dismissed the sheet
      if (err.code !== 'PAYMENT_CANCELLED') {
        showToast('Payment failed. Please try again.', 'error');
      }
    }
  };

  if (paymentState === 'waiting') {
    return (
      <View style={styles.waitingState}>
        <ActivityIndicator />
        <Text>Payment processing... you'll be notified shortly</Text>
      </View>
    );
  }

  return (
    <Button
      label={`Accept Bid — ₹${amount}`}
      onPress={handleAccept}
      loading={isPending || paymentState === 'processing'}
      variant="primary"
      fullWidth
    />
  );
}
```

**IMPORTANT — never trust the client for payment confirmation.** The Razorpay SDK's `onSuccess` callback is NOT the source of truth. The server webhook is. Show a "processing" state and wait for the push notification.

---

### Week 8: Chat Screens

Chat is nearly identical between both apps. Build it once as a shared screen:

```typescript
// packages/ui/screens/ChatScreen.tsx

export function ChatScreen({ jobId }: { jobId: string }) {
  const { data: history } = useChatHistory(jobId);
  const [message, setMessage] = useState('');
  const { socket, isConnected } = useSocket(); // Custom hook managing Socket.IO connection
  const [messages, setMessages] = useState<Message[]>([]);
  const flatListRef = useRef<FlatList>(null);

  // Initialise messages from REST history (for past messages)
  useEffect(() => {
    if (history?.data) setMessages(history.data.reverse()); // Newest at bottom
  }, [history]);

  // Listen for real-time messages
  useEffect(() => {
    const handleNewMessage = (msg: Message) => {
      setMessages(prev => [...prev, msg]);
      // Scroll to bottom
      flatListRef.current?.scrollToEnd({ animated: true });
    };

    socket?.on('message', handleNewMessage);
    return () => { socket?.off('message', handleNewMessage); };
  }, [socket]);

  const sendMessage = () => {
    if (!message.trim()) return;
    socket?.emit('send_message', { room_id: roomId, body: message });
    setMessage('');
  };

  return (
    <View style={styles.container}>
      {!isConnected && <OfflineBanner message="Reconnecting..." />}

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={m => m.id}
        renderItem={({ item }) => <MessageBubble message={item} currentUserId={currentUser.id} />}
        contentContainerStyle={styles.messageList}
        onLayout={() => flatListRef.current?.scrollToEnd()}
      />

      <View style={styles.inputBar}>
        <TouchableOpacity onPress={handleAttachPhoto} style={styles.attachButton}>
          <Ionicons name="image-outline" size={24} color={theme.colors.primary} />
        </TouchableOpacity>
        <TextInput
          style={styles.textInput}
          value={message}
          onChangeText={setMessage}
          placeholder="Type a message..."
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          onPress={sendMessage}
          disabled={!message.trim()}
          style={[styles.sendButton, !message.trim() && styles.sendButtonDisabled]}
        >
          <Ionicons name="send" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// MessageBubble distinguishes: my messages (right, blue), their messages (left, grey), system (centre)
function MessageBubble({ message, currentUserId }: Props) {
  if (message.msg_type === 'system') {
    return (
      <View style={styles.systemMessage}>
        <Text style={styles.systemText}>{message.body}</Text>
      </View>
    );
  }

  const isMe = message.sender_id === currentUserId;
  return (
    <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
      {message.msg_type === 'photo'
        ? <Image source={{ uri: getS3Url(message.photo_key) }} style={styles.photoMessage} />
        : <Text style={[styles.messageText, isMe && styles.messageTextMe]}>{message.body}</Text>
      }
      <Text style={styles.timestamp}>{format(message.created_at, 'h:mm a')}</Text>
    </View>
  );
}
```

**Socket.IO hook — one connection per app session:**

```typescript
// hooks/useSocket.ts
import { io, Socket } from 'socket.io-client';
import { create } from 'zustand';

interface SocketStore {
  socket: Socket | null;
  isConnected: boolean;
  connect: (token: string) => void;
  disconnect: () => void;
}

export const useSocketStore = create<SocketStore>((set, get) => ({
  socket: null,
  isConnected: false,
  connect: (token: string) => {
    const existing = get().socket;
    if (existing?.connected) return; // Already connected

    const socket = io(`${process.env.EXPO_PUBLIC_API_URL}/chat`, {
      query: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30000,
    });

    socket.on('connect', () => set({ isConnected: true }));
    socket.on('disconnect', () => set({ isConnected: false }));
    set({ socket });
  },
  disconnect: () => {
    get().socket?.disconnect();
    set({ socket: null, isConnected: false });
  },
}));

// Call useSocketStore.getState().connect(token) after login
// Call useSocketStore.getState().disconnect() on logout
```

---

### Weeks 9-10: Earnings + Reviews + Notifications

**Push notification setup (one-time, Week 10):**

```typescript
// hooks/useNotifications.ts

export async function setupPushNotifications(userId: string) {
  // Request permission
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return;

  // Get FCM token (works for both Android and iOS)
  const token = await Notifications.getExpoPushTokenAsync({
    projectId: process.env.EXPO_PUBLIC_PROJECT_ID, // From app.json
  });

  // Send token to our server
  await api.patch('/notifications/token', { fcm_token: token.data });

  // Handle notification tap (deep link)
  Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data;
    handleNotificationDeepLink(data);
  });
}

function handleNotificationDeepLink(data: NotificationData) {
  switch (data.type) {
    case 'bid_received':
    case 'job_matched':
    case 'job_started':
    case 'job_completed':
      router.push(`/jobs/${data.job_id}`);
      break;
    case 'chat_message':
      router.push(`/chat/${data.job_id}`);
      break;
    case 'payout_completed':
      router.push('/(tabs)/earnings');
      break;
    case 'review_ready':
      router.push(`/review/${data.job_id}`);
      break;
  }
}
```

---

### Weeks 11-14: Integration, Polish, App Store

**Low-end Android performance checklist (test on your low-spec AVD):**

```
[ ] Home screen renders in <1 second after login
[ ] Job feed scrolls at 60fps (no jank — use FlashList instead of FlatList if needed)
[ ] Portfolio photo grid loads without white flash (use expo-image with blurhash placeholder)
[ ] Chat messages render instantly (no layout shift)
[ ] App size: Customer app <30MB, Worker app <30MB (use EAS build analysis to check)
[ ] No memory leaks: run app for 30 minutes, check Android Memory Profiler
```

**Replace FlatList with FlashList if performance is poor:**
```bash
npm install @shopify/flash-list
# FlashList is 10x faster than FlatList for long lists
# Drop-in replacement with minor API differences
```

**Network error handling — every screen:**

```typescript
// Every useQuery call must have error handling
const { data, isLoading, error, refetch } = useJobFeed();

if (isLoading) return <JobFeedSkeleton />;
if (error) return <ErrorState message="Failed to load jobs" onRetry={refetch} />;
if (!data?.data?.length) return <EmptyState ... />;
return <FlatList ... />;

// The ErrorState component has a "Try Again" button that calls refetch()
// Never show a blank screen — always give the user a path forward
```

---

## API Contracts You Depend On

| Endpoint | Owner | Available (real API) |
|---|---|---|
| POST /auth/otp/send | PE1 | Week 2 |
| POST /auth/otp/verify | PE1 | Week 2 |
| POST /workers/profile | PE1 | Week 3 |
| POST /kyc/initiate | PE1 | Week 3 |
| POST /media/presigned-url | PE2 | Week 3 |
| GET /workers/jobs (feed) | PE1 | Week 5 |
| POST /workers/jobs/:id/bids | PE1 | Week 5 |
| POST /jobs | PE1 | Week 4 |
| GET /workers (browse) | PE1 | Week 4 |
| POST /jobs/:id/bids/:id/accept | PE1 | Week 6 |
| POST /jobs/:id/complete | PE1 | Week 6 |
| WS /chat | PE2 | Week 6 |
| POST /reviews | PE1 | Week 7 |

Until an endpoint is available on staging, use the **Prism mock server**. When PE1 or PE2 marks an endpoint as live in Slack, switch that call to staging URL.

---

## Your Weekly Deliverable Summary

| Week | Must Ship |
|---|---|
| 1-2 | All screens designed in Figma (founder-approved), Prism mock running, both app projects set up |
| 3 | Shared UI library (all 12 components), auth screens (both apps), phone + OTP working |
| 4 | Worker onboarding all 7 steps functional against Prism mock |
| 5 | Customer home, browse workers, worker profile, post job screens |
| 6 | Worker job feed, bid modal, my bids, availability toggle |
| 7 | Customer job detail (all states), bid selection, Razorpay integration |
| 8 | Chat screen (both apps), Socket.IO hook, offline message handling |
| 9 | Worker active jobs, mark start/complete, earnings screen |
| 10 | Review screens (both), push notification setup, deep link handling |
| 11 | All screens switched from Prism to real staging API, integration bugs fixed |
| 12-13 | Network error states, offline handling, token expiry, low-end Android testing |
| 14 | App Store + Play Store submissions (internal testing track) |
| 15-16 | QA support, production build, soft launch |

---

*PE3 Briefing — KaamWala MVP — v1.0 — June 2026*
*Primary contacts: CTO (product decisions), PE1 (API contract questions), PE2 (chat/payment integration questions)*
