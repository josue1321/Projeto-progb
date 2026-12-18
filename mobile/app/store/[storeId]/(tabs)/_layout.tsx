import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../../../src/lib/store';
import { colors } from '../../../../src/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (name: IconName, outline: IconName) =>
  ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) =>
    <Ionicons name={focused ? name : outline} size={size} color={color as string} />;

export default function TabsLayout() {
  const { can, isAdmin } = useStore();
  const products = can('products.view') || can('sales.create');
  const sales = can('sales.create') || can('sales.view_all');
  const team = can('members.view');
  // expo-router hides a tab when its href is null.
  const show = (visible: boolean) => ({ href: visible ? undefined : null });

  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.brand,
      tabBarInactiveTintColor: colors.muted,
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
      tabBarLabelStyle: { fontWeight: '600' },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Painel', tabBarIcon: icon('stats-chart', 'stats-chart-outline') }} />
      <Tabs.Screen name="products" options={{ title: 'Produtos', tabBarIcon: icon('cube', 'cube-outline'), ...show(products) }} />
      <Tabs.Screen name="sales" options={{ title: 'Vendas', tabBarIcon: icon('receipt', 'receipt-outline'), ...show(sales) }} />
      <Tabs.Screen name="team" options={{ title: 'Equipe', tabBarIcon: icon('people', 'people-outline'), ...show(team) }} />
      <Tabs.Screen name="settings" options={{ title: 'Configurações', tabBarIcon: icon('settings', 'settings-outline'), ...show(isAdmin) }} />
    </Tabs>
  );
}
