import {
  Archive, Award, Bell, BookOpen, Book, Bookmark, Box, Boxes, Brush, Bug, Building, Building2, Briefcase, Calendar, Camera,
  ChartLine, ChartNoAxesColumn, ChartPie, CircleCheck, CircleHelp, Clipboard, ClipboardList, Clock, Cloud, Code, Coffee, Cog,
  Compass, Cpu, CreditCard, Database, Download, ExternalLink, Eye, Factory, FileText, Files, Film, Filter, Fingerprint,
  Flag, Folder, FolderOpen, Gift, GitBranch, Globe, GraduationCap, Grid3x3, Hammer, Handshake, Headphones, Headset, Heart,
  HeartPulse, House, Image, Info, Key, Laptop, Landmark, Layers, LayoutDashboard, LayoutGrid, Leaf, Library, Lightbulb,
  LifeBuoy, Link, ListChecks, Lock, Mail, Map, MapPin, Medal, Megaphone, Menu, MessageCircle, MessageSquare, Mic, Monitor,
  Moon, Music, Navigation, Newspaper, Package, Palette, Pen, Pencil, Percent, Phone, Pill, Play, Plug, Plus, Printer, Puzzle,
  Quote, Receipt, Rocket, Rss, Search, Server, Settings, Share2, Shield, ShieldCheck, ShoppingBag, ShoppingCart,
  SlidersHorizontal, Smartphone, Sparkles, Star, Stethoscope, Store, Sun, Tablet, Tag, Tags, Target, Terminal, TrendingUp,
  Trophy, Truck, Upload, User, Users, Utensils, Video, Wallet, Wand, Wifi, Wrench, Zap, type LucideIcon,
} from 'lucide-react';

export interface IconDef {
  key: string;
  label: string;
  keywords: string;
  Icon: LucideIcon;
}

const def = (key: string, Icon: LucideIcon, keywords = '', label = key.replace(/-/g, ' ')): IconDef => ({ key, label, keywords, Icon });

/**
 * The icon library. Items store the key, so unknown keys render nothing. The first 25 keys are the V1.0 set and
 * must never be renamed: saved projects refer to them.
 */
export const ICON_LIBRARY: IconDef[] = [
  def('home', House, 'house start main'), def('book', BookOpen, 'docs read guide learn'), def('building', Building2, 'company office about'),
  def('chart', ChartNoAxesColumn, 'analytics stats bars'), def('help', CircleHelp, 'question support faq'), def('clock', Clock, 'time hours schedule'),
  def('code', Code, 'developer api'), def('card', CreditCard, 'payment billing pricing'), def('file', FileText, 'document page text'),
  def('globe', Globe, 'world language web international'), def('heart', Heart, 'like favourite love'), def('layers', Layers, 'stack product features'),
  def('mail', Mail, 'email contact message'), def('phone', Phone, 'call contact'), def('plug', Plug, 'integrations connect'),
  def('rocket', Rocket, 'launch start fast'), def('search', Search, 'find'), def('settings', Settings, 'preferences gear config'),
  def('shield', Shield, 'security safe privacy'), def('cart', ShoppingCart, 'shop basket checkout'), def('star', Star, 'rating favourite featured'),
  def('tag', Tag, 'label price sale'), def('user', User, 'account profile person'), def('users', Users, 'team people community'), def('zap', Zap, 'fast power energy'),
  // V1.1 additions
  def('menu', Menu, 'hamburger'), def('bell', Bell, 'notifications alerts'), def('calendar', Calendar, 'date events booking'),
  def('map', Map, 'location directions'), def('map-pin', MapPin, 'location store find us'), def('link', Link, 'url chain'),
  def('external-link', ExternalLink, 'open new tab'), def('download', Download, 'save get'), def('upload', Upload, 'send share file'),
  def('share', Share2, 'social send'), def('bookmark', Bookmark, 'save later'), def('tags', Tags, 'categories labels'),
  def('shopping-bag', ShoppingBag, 'shop store retail'), def('store', Store, 'shop retail marketplace'), def('wallet', Wallet, 'money payments'),
  def('receipt', Receipt, 'invoice order'), def('gift', Gift, 'present offer'), def('package', Package, 'delivery product'),
  def('truck', Truck, 'shipping delivery'), def('percent', Percent, 'discount sale offer'), def('shield-check', ShieldCheck, 'trust verified compliance'),
  def('lock', Lock, 'private login secure'), def('key', Key, 'access login'), def('fingerprint', Fingerprint, 'identity biometric'),
  def('eye', Eye, 'view visibility preview'), def('lightbulb', Lightbulb, 'idea tip insight'), def('sparkles', Sparkles, 'new magic highlights'),
  def('wand', Wand, 'magic automate'), def('palette', Palette, 'design colour theme'), def('brush', Brush, 'design paint'),
  def('pen', Pen, 'write edit blog'), def('pencil', Pencil, 'edit write'), def('image', Image, 'photo gallery picture'),
  def('camera', Camera, 'photo'), def('video', Video, 'watch film webinar'), def('film', Film, 'movie video'), def('music', Music, 'audio sound'),
  def('mic', Mic, 'podcast audio record'), def('headphones', Headphones, 'listen support audio'), def('play', Play, 'start watch demo'),
  def('newspaper', Newspaper, 'news press blog articles'), def('library', Library, 'resources collection'), def('book-closed', Book, 'manual handbook'),
  def('graduation', GraduationCap, 'education academy learn course'), def('files', Files, 'documents pages'), def('folder', Folder, 'files group'),
  def('folder-open', FolderOpen, 'files open'), def('archive', Archive, 'old storage'), def('clipboard', Clipboard, 'copy paste form'),
  def('checklist', ClipboardList, 'tasks tickets list'), def('list-checks', ListChecks, 'tasks todo features'), def('grid', LayoutGrid, 'apps overview tiles'),
  def('dashboard', LayoutDashboard, 'overview console'), def('table', Grid3x3, 'matrix'), def('box', Box, 'product package'),
  def('boxes', Boxes, 'inventory catalogue'), def('cpu', Cpu, 'hardware processor technology'), def('server', Server, 'hosting infrastructure'),
  def('database', Database, 'data storage'), def('cloud', Cloud, 'hosting saas'), def('terminal', Terminal, 'command developer cli'),
  def('bug', Bug, 'issue report defect'), def('git-branch', GitBranch, 'developer version source'), def('puzzle', Puzzle, 'extensions addons'),
  def('wrench', Wrench, 'tools fix service'), def('hammer', Hammer, 'build tools'), def('cog', Cog, 'settings machinery'),
  def('sliders', SlidersHorizontal, 'controls filters adjust'), def('filter', Filter, 'refine sort'), def('chart-line', ChartLine, 'growth trend report'),
  def('chart-pie', ChartPie, 'share breakdown'), def('trending-up', TrendingUp, 'growth increase'), def('target', Target, 'goal focus'),
  def('trophy', Trophy, 'win awards'), def('award', Award, 'prize quality'), def('medal', Medal, 'achievement'), def('flag', Flag, 'milestone report'),
  def('compass', Compass, 'explore direction'), def('navigation', Navigation, 'direction maps'), def('office', Building, 'company headquarters'),
  def('factory', Factory, 'industry manufacturing'), def('briefcase', Briefcase, 'careers jobs business'), def('handshake', Handshake, 'partners deal agreement'),
  def('landmark', Landmark, 'bank government institution'), def('health', HeartPulse, 'medical care wellness'), def('stethoscope', Stethoscope, 'doctor medical'),
  def('pill', Pill, 'pharmacy medicine'), def('leaf', Leaf, 'sustainability nature eco'), def('sun', Sun, 'light day'), def('moon', Moon, 'dark night'),
  def('coffee', Coffee, 'cafe break'), def('utensils', Utensils, 'food restaurant menu'), def('wifi', Wifi, 'internet network'),
  def('smartphone', Smartphone, 'mobile app phone'), def('laptop', Laptop, 'computer desktop'), def('monitor', Monitor, 'screen display desktop'),
  def('tablet', Tablet, 'ipad device'), def('printer', Printer, 'print'), def('info', Info, 'about details'), def('lifebuoy', LifeBuoy, 'help support rescue'),
  def('headset', Headset, 'support contact helpdesk'), def('message', MessageSquare, 'chat comment contact'), def('chat', MessageCircle, 'conversation talk'),
  def('quote', Quote, 'testimonial reviews'), def('megaphone', Megaphone, 'announcement marketing'), def('rss', Rss, 'feed subscribe blog'),
  def('check', CircleCheck, 'done success included'), def('plus', Plus, 'add new create'),
];

/** Lookup by key. Kept as a record so V1.0 code and saved projects keep working. */
export const ICONS: Record<string, LucideIcon> = Object.fromEntries(ICON_LIBRARY.map((i) => [i.key, i.Icon]));

export function searchIcons(query: string): IconDef[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return ICON_LIBRARY;
  return ICON_LIBRARY.filter((i) => terms.every((t) => `${i.key} ${i.label} ${i.keywords}`.toLowerCase().includes(t)));
}
