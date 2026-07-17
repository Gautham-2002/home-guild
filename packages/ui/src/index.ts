/**
 * @package @kaamwala/ui
 *
 * Shared React Native UI component library for KaamWala apps.
 * All components use StyleSheet API + theme tokens (no NativeWind).
 *
 * Usage: import { Button, theme, PhoneEntryScreen } from '@kaamwala/ui'
 */

// Design tokens
export { theme } from './tokens/theme';
export type { Theme, ThemeColors, StatusKey } from './tokens/theme';

// Components
export { Button } from './components/Button';
export { Input } from './components/Input';
export { OTPInput } from './components/OTPInput';
export { Card } from './components/Card';
export { Avatar } from './components/Avatar';
export { Badge, JobStatusBadge, KycBadge } from './components/Badge';
export { StarRating } from './components/StarRating';
export { BottomSheet } from './components/BottomSheet';
export {
  Skeleton,
  CardSkeleton,
  ListItemSkeleton,
} from './components/Skeleton';
export { EmptyState } from './components/EmptyState';
export { ErrorState } from './components/ErrorState';
export { Divider } from './components/Divider';

// Shared screens (used in both customer-app and worker-app)
export { PhoneEntryScreen } from './screens/PhoneEntryScreen';
export { OTPScreen } from './screens/OTPScreen';
