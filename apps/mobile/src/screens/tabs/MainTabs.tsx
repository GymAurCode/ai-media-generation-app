import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { HomeScreen } from '../views/HomeScreen';
import { CreateScreen } from '../views/CreateScreen';
import { HistoryScreen } from '../views/HistoryScreen';
import { ProfileScreen } from '../views/ProfileScreen';
import { SettingsScreen } from '../views/SettingsScreen';
import { SubscriptionScreen } from '../views/SubscriptionScreen';
import { Colors, Radius, Typography } from '../../theme';

// ─── Stack navigators for screens that need sub-navigation ───────────────────
const ProfileStack = createNativeStackNavigator();
function ProfileStackNav() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen name="ProfileMain" component={ProfileScreen} />
      <ProfileStack.Screen name="Settings" component={SettingsScreen} />
      <ProfileStack.Screen name="Subscription" component={SubscriptionScreen} />
    </ProfileStack.Navigator>
  );
}

const HomeStack = createNativeStackNavigator();
function HomeStackNav() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="HomeMain" component={HomeScreen} />
      <HomeStack.Screen name="Subscription" component={SubscriptionScreen} />
    </HomeStack.Navigator>
  );
}

// ─── Tab bar icon ─────────────────────────────────────────────────────────────
function TabIcon({
  name,
  focused,
  label,
  isCreate,
}: {
  name: string;
  focused: boolean;
  label: string;
  isCreate?: boolean;
}) {
  if (isCreate) {
    return (
      <View style={styles.createTabIcon}>
        <LinearGradient
          colors={Colors.gradientPrimary}
          style={styles.createTabGrad}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Ionicons name={name as any} size={22} color="#fff" />
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.tabIconWrap}>
      {focused && <View style={styles.tabIconGlow} />}
      <Ionicons
        name={name as any}
        size={22}
        color={focused ? Colors.purpleLight : Colors.textMuted}
      />
      <Text
        style={[
          Typography.caption,
          {
            marginTop: 2,
            color: focused ? Colors.purpleLight : Colors.textMuted,
            fontSize: 10,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
type TabsParamList = {
  Home: undefined;
  Create: undefined;
  History: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<TabsParamList>();

export function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: styles.tabBar,
        tabBarBackground: () => (
          <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill}>
            <View style={styles.tabBarOverlay} />
          </BlurView>
        ),
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeStackNav}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon name={focused ? 'home' : 'home-outline'} focused={focused} label="Home" />
          ),
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon name={focused ? 'time' : 'time-outline'} focused={focused} label="History" />
          ),
        }}
      />
      <Tab.Screen
        name="Create"
        component={CreateScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon name="sparkles" focused={focused} label="Create" isCreate />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStackNav}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon name={focused ? 'person' : 'person-outline'} focused={focused} label="Profile" />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: 'transparent',
    height: Platform.OS === 'ios' ? 84 : 64,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    paddingTop: 8,
    elevation: 0,
  },
  tabBarOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11,15,26,0.85)',
  },
  tabIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tabIconGlow: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.purple,
    opacity: 0.15,
  },
  createTabIcon: {
    marginBottom: Platform.OS === 'ios' ? 8 : 4,
  },
  createTabGrad: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.purple,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
});
