import { Redirect } from 'expo-router';

// This file is hidden from the tab bar (href: null in _layout.tsx)
export default function Explore() {
  return <Redirect href="/(tabs)" />;
}
