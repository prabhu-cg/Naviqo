import {
  BookOpen, Building2, ChartNoAxesColumn, CircleHelp, Clock, Code, CreditCard, FileText, Globe, Heart, House, Layers,
  Mail, Phone, Plug, Rocket, Search, Settings, Shield, ShoppingCart, Star, Tag, User, Users, Zap, type LucideIcon,
} from 'lucide-react';

/** The icons a navigation item can use. Items store the key, so unknown keys simply render nothing. */
export const ICONS: Record<string, LucideIcon> = {
  home: House, book: BookOpen, building: Building2, chart: ChartNoAxesColumn, help: CircleHelp, clock: Clock, code: Code,
  card: CreditCard, file: FileText, globe: Globe, heart: Heart, layers: Layers, mail: Mail, phone: Phone, plug: Plug,
  rocket: Rocket, search: Search, settings: Settings, shield: Shield, cart: ShoppingCart, star: Star, tag: Tag,
  user: User, users: Users, zap: Zap,
};
