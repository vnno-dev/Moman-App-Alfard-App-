import {
  Baby,
  BookOpen,
  Briefcase,
  Car,
  CircleDollarSign,
  Coffee,
  Ellipsis,
  Gamepad2,
  Gift,
  HeartPulse,
  Home,
  PiggyBank,
  Plane,
  Receipt,
  ShoppingBag,
  Smartphone,
  Store,
  TrendingUp,
  Utensils,
  Wallet,
  Wrench,
} from 'lucide-react';

const ICON_MAP = {
  utensils: Utensils,
  car: Car,
  'shopping-bag': ShoppingBag,
  receipt: Receipt,
  'gamepad-2': Gamepad2,
  'heart-pulse': HeartPulse,
  ellipsis: Ellipsis,
  wallet: Wallet,
  gift: Gift,
  store: Store,
  'trending-up': TrendingUp,
  'circle-dollar-sign': CircleDollarSign,
  coffee: Coffee,
  home: Home,
  smartphone: Smartphone,
  'book-open': BookOpen,
  plane: Plane,
  wrench: Wrench,
  baby: Baby,
  'piggy-bank': PiggyBank,
  briefcase: Briefcase,
};

export function CategoryIcon({ name, className = 'w-5 h-5', color }) {
  const IconComponent = ICON_MAP[name] || Ellipsis;
  return <IconComponent className={className} style={color ? { color } : undefined} />;
}
