// ─────────────────────────────────────────────────────────────────
// Cross-Border FX — Main Mobile Application Shell
// Unifies Navigation, Auth Context, Role Gating, Header & Tabs
// ─────────────────────────────────────────────────────────────────
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Platform,
  StatusBar as RNStatusBar,
  Modal,
  Animated,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { Colors, Spacing, Radius, FontSize, FontWeight } from './src/constants/theme';

import RouterScreen from './src/screens/RouterScreen';
import SpreadsScreen from './src/screens/SpreadsScreen';
import SuppliersScreen from './src/screens/SuppliersScreen';
import AnalyticsScreen from './src/screens/AnalyticsScreen';
import AdminScreen from './src/screens/AdminScreen';
import LoginScreen from './src/screens/LoginScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import CfxLogo from './src/components/CfxLogo';
import PricingScreen from './src/screens/PricingScreen';
import BillingScreen from './src/screens/BillingScreen';
import { fetchSubscriptionStatus } from './src/lib/api';

type TabType = 'router' | 'spreads' | 'suppliers' | 'analytics' | 'pricing' | 'billing' | 'admin';

interface TabConfig {
  id: TabType;
  label: string;
  iconActive: keyof typeof Ionicons.glyphMap;
  iconInactive: keyof typeof Ionicons.glyphMap;
  isSpecial?: boolean;
}

const BASE_TABS: TabConfig[] = [
  {
    id: 'router',
    label: 'Router',
    iconActive: 'swap-horizontal',
    iconInactive: 'swap-horizontal-outline',
  },
  {
    id: 'spreads',
    label: 'Spreads',
    iconActive: 'trending-down',
    iconInactive: 'trending-down-outline',
  },
  {
    id: 'suppliers',
    label: 'Suppliers',
    iconActive: 'business',
    iconInactive: 'business-outline',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    iconActive: 'stats-chart',
    iconInactive: 'stats-chart-outline',
  },
  {
    id: 'pricing',
    label: 'Pricing',
    iconActive: 'pricetags',
    iconInactive: 'pricetags-outline',
  },
  {
    id: 'billing',
    label: 'Billing',
    iconActive: 'card',
    iconInactive: 'card-outline',
  },
];

const ADMIN_TAB: TabConfig = {
  id: 'admin',
  label: 'Admin',
  iconActive: 'shield-checkmark',
  iconInactive: 'shield-checkmark-outline',
  isSpecial: true,
};

interface MainAppProps {
  onRequireLogin: () => void;
  initialTab?: TabType;
}

function MainApp({ onRequireLogin, initialTab = 'router' }: MainAppProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Tabs list: Admin tab is STRICTLY CONDITIONAL based on user role
  const availableTabs: TabConfig[] = [
    ...BASE_TABS,
    ...(user?.role === 'admin' ? [ADMIN_TAB] : []),
  ];

  const handleLogout = async () => {
    await logout();
    setIsProfileOpen(false);
    if (activeTab === 'admin') {
      setActiveTab('router');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      {/* Top Application Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <CfxLogo size={36} borderRadius={0} />
          <View style={styles.headerBrand}>
            <View style={styles.brandRow}>
              <Text style={styles.brandName} numberOfLines={1}>Cross-Border FX</Text>
              <View style={styles.versionBadge}>
                <Text style={styles.versionText}>v2.4</Text>
              </View>
              {user?.role === 'admin' && (
                <View style={styles.adminBadge}>
                  <Text style={styles.adminBadgeText}>ADMIN</Text>
                </View>
              )}
            </View>
            <Text style={styles.headerTagline} numberOfLines={1}>Spread Tracking & Remittance Engine</Text>
          </View>
        </View>

        {/* Auth / Profile Actions */}
        <View style={styles.headerRight}>
          {isAuthenticated ? (
            <Pressable
              onPress={() => setIsProfileOpen(true)}
              style={({ pressed }) => [styles.profileButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Open profile"
            >
              <View style={[styles.userAvatar, user?.role === 'admin' && styles.adminAvatar]}>
                <Ionicons
                  name={user?.role === 'admin' ? 'shield-checkmark' : 'person'}
                  size={16}
                  color={user?.role === 'admin' ? Colors.purpleLight : Colors.emeraldLight}
                />
              </View>
              <Ionicons name="chevron-down" size={14} color={Colors.textMuted} />
            </Pressable>
          ) : (
            <Pressable
              onPress={onRequireLogin}
              style={({ pressed }) => [styles.signInBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
            >
              <Ionicons name="log-in-outline" size={14} color={Colors.bg} />
              <Text style={styles.signInBtnText}>Sign In</Text>
            </Pressable>
          )}
        </View>
      </View>

      <Modal
        visible={isProfileOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsProfileOpen(false)}
      >
        <View style={styles.profileModalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setIsProfileOpen(false)}
            accessibilityLabel="Close profile"
          />
          <View style={styles.profileCard}>
            <View style={styles.profileHeading}>
              <Text style={styles.profileTitle}>Your profile</Text>
              <Pressable
                onPress={() => setIsProfileOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close profile"
              >
                <Ionicons name="close" size={20} color={Colors.textMuted} />
              </Pressable>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name}</Text>
              <Text style={styles.profileDetail}>{user?.email}</Text>
              {!!user?.companyName?.trim() && (
                <View style={styles.organizationRow}>
                  <Ionicons name="business-outline" size={15} color={Colors.textDim} />
                  <Text style={styles.profileDetail}>{user.companyName}</Text>
                </View>
              )}
            </View>
            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [styles.profileLogout, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Sign out"
            >
              <Ionicons name="log-out-outline" size={17} color={Colors.rose} />
              <Text style={styles.profileLogoutText}>Sign out</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Screen Body */}
      <View style={styles.body}>
        {activeTab === 'router' && <RouterScreen />}
        {activeTab === 'spreads' && <SpreadsScreen />}
        {activeTab === 'suppliers' && <SuppliersScreen />}
        {activeTab === 'analytics' && <AnalyticsScreen />}
        {activeTab === 'pricing' && (
          <PricingScreen
            onPlanSelected={() => setActiveTab('billing')}
            onRequireLogin={() => onRequireLogin()}
          />
        )}
        {activeTab === 'billing' && <BillingScreen />}
        {activeTab === 'admin' && <AdminScreen />}
      </View>

      {/* Bottom Tab Navigation Bar */}
      <View style={styles.tabBar}>
        {availableTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const activeColor = tab.isSpecial ? Colors.purpleLight : Colors.emerald;
          const inactiveColor = Colors.textDim;
          const iconName = isActive ? tab.iconActive : tab.iconInactive;

          return (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={({ pressed }) => [
                styles.tabItem,
                isActive && styles.tabItemActive,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name={iconName} size={20} color={isActive ? activeColor : inactiveColor} />
              <Text
                style={[
                  styles.tabLabel,
                  { color: isActive ? activeColor : inactiveColor },
                  isActive && styles.tabLabelActive,
                ]}
              >
                {tab.label}
              </Text>
              {tab.isSpecial && (
                <View style={styles.specialDot} />
              )}
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

function RootNavigator() {
  const { isAuthenticated, isLoading, sessionError } = useAuth();
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [hasStartedOnboarding, setHasStartedOnboarding] = useState(false);
  const [showPricingAfterLogin, setShowPricingAfterLogin] = useState(false);

  // 1. Session restoration loader
  if (isLoading) {
    return (
      <SafeAreaView style={styles.splashContainer}>
        <StatusBar style="light" />
        <View style={styles.splashLogo}>
          <Ionicons name="swap-horizontal" size={36} color={Colors.emerald} />
        </View>
        <ActivityIndicator size="large" color={Colors.emerald} style={{ marginTop: 24 }} />
        <Text style={styles.splashTitle}>Cross-Border FX</Text>
        <Text style={styles.splashSub}>Verifying Encrypted Session...</Text>
      </SafeAreaView>
    );
  }

  // 2. Unauthenticated users see the welcome screen before login.
  if (!isAuthenticated && !isGuestMode) {
    if (!hasStartedOnboarding) {
      return (
        <SafeAreaView style={styles.authSafeArea}>
          <StatusBar style="light" />
          <WelcomeScreen onContinue={() => setHasStartedOnboarding(true)} />
        </SafeAreaView>
      );
    }

    return (
      <SafeAreaView style={styles.authSafeArea}>
        <StatusBar style="light" />
        <LoginScreen
          sessionError={sessionError}
          onSuccess={() => {
            void fetchSubscriptionStatus()
              .then((status) => {
                const paidAccess = status?.entitlements?.paidAccess === true;
                setShowPricingAfterLogin(status?.onboarding?.completed === false && !paidAccess);
              })
              .catch(() => setShowPricingAfterLogin(false));
            setIsGuestMode(false);
          }}
          onClose={() => setHasStartedOnboarding(false)}
          onContinueAsGuest={() => setIsGuestMode(true)}
        />
      </SafeAreaView>
    );
  }

  // 3. User is signed in (or previewing as guest) -> Render Main Dashboard
  return (
    <MainApp
      initialTab={showPricingAfterLogin ? 'pricing' : 'router'}
      onRequireLogin={() => setIsGuestMode(false)}
    />
  );
}

function LaunchSplash({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(true);
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 650,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }).start(() => setVisible(false));
    }, 1500);

    return () => clearTimeout(timer);
  }, [opacity]);

  if (!visible) return <>{children}</>;

  return (
    <View style={styles.launchRoot}>
      {children}
      <Animated.View style={[styles.launchOverlay, { opacity }]}>
        <StatusBar style="light" />
        <View style={styles.launchGlow} />
        <View style={styles.launchCenter}>
          <CfxLogo size={96} borderRadius={0} />
          <Text style={styles.launchWordmark}>CFX</Text>
          <Text style={styles.launchBrand}>Cross-Border FX</Text>
          <Text style={styles.launchTagline}>Smarter Decisions. Better Cross-Border Payments.</Text>
        </View>
        <Text style={styles.launchWebsite}>www.crossborderfx.cv</Text>
      </Animated.View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <LaunchSplash>
          <RootNavigator />
        </LaunchSplash>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  launchRoot: {
    flex: 1,
  },
  launchOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#020907',
  },
  launchGlow: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: '#00D8C0',
    opacity: 0.08,
  },
  launchCenter: {
    alignItems: 'center',
  },
  launchWordmark: {
    marginTop: 18,
    fontSize: 58,
    lineHeight: 62,
    fontWeight: '800',
    letterSpacing: 8,
    color: '#FFFFFF',
  },
  launchBrand: {
    marginTop: 2,
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  launchTagline: {
    marginTop: 14,
    maxWidth: 300,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    color: '#82EFD9',
  },
  launchWebsite: {
    position: 'absolute',
    bottom: 34,
    fontSize: 12,
    color: '#83AFA8',
  },
  splashContainer: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  splashLogo: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    backgroundColor: Colors.emeraldBg,
    borderWidth: 1,
    borderColor: Colors.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginTop: Spacing.md,
  },
  splashSub: {
    fontSize: FontSize.xs,
    color: Colors.textDim,
    marginTop: 4,
  },
  authSafeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight ?? 0 : 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  headerBrand: {
    flex: 1,
    minWidth: 0,
  },
  headerLogo: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.emeraldBg,
    borderWidth: 1,
    borderColor: Colors.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  brandName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    flexShrink: 1,
  },
  versionBadge: {
    backgroundColor: Colors.emeraldBg,
    borderRadius: Radius.full,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: Colors.emeraldBorder,
  },
  versionText: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
    color: Colors.emerald,
  },
  adminBadge: {
    backgroundColor: Colors.purpleBg,
    borderRadius: Radius.full,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: Colors.purpleBorder,
  },
  adminBadgeText: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
    color: Colors.purpleLight,
  },
  headerTagline: {
    fontSize: FontSize.xs - 1,
    color: Colors.textDim,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  userAvatar: {
    width: 28,
    height: 28,
    borderRadius: Radius.full,
    backgroundColor: Colors.emeraldBg,
    borderWidth: 1,
    borderColor: Colors.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminAvatar: {
    backgroundColor: Colors.purpleBg,
    borderColor: Colors.purpleBorder,
  },
  profileButton: {
    minWidth: 48,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.xs,
    borderRadius: Radius.md,
  },
  profileModalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
  },
  profileCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
  },
  profileHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileTitle: {
    color: Colors.text,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  profileInfo: {
    paddingVertical: Spacing.lg,
    gap: Spacing.xs,
  },
  profileName: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  profileDetail: {
    color: Colors.textMuted,
    fontSize: FontSize.sm,
  },
  organizationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  profileLogout: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    backgroundColor: Colors.roseBg,
  },
  profileLogoutText: {
    color: Colors.rose,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  signInBtn: {
    minWidth: 92,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.emerald,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm + 2,
  },
  signInBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.bg,
  },
  body: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.xs + 2,
    paddingBottom: Platform.OS === 'ios' ? Spacing.sm : Spacing.xs + 2,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xs,
    position: 'relative',
  },
  tabItemActive: {
    // optional indicator
  },
  tabLabel: {
    fontSize: 10,
    marginTop: 2,
    fontWeight: FontWeight.medium,
  },
  tabLabelActive: {
    fontWeight: FontWeight.bold,
  },
  specialDot: {
    position: 'absolute',
    top: 4,
    right: '25%',
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.purpleLight,
  },
  pressed: {
    opacity: 0.7,
  },
});
