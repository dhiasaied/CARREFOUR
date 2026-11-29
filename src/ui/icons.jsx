// Single icon registry for the whole interface (Lucide). Data files refer to
// icons by name (e.g. services.icon = 'ConciergeBell'); <Icon name=…/> renders them.
import {
  Accessibility, AlertTriangle, ArrowRight, Baby, BadgePercent, Ban, BarChart3, Bell, BellRing, Bike, Bot, Boxes, Briefcase, Building2, Calendar,
  CalendarClock, Camera, Car, CarFront, Cctv, ChartColumn, Check, CheckCircle2, ChefHat, ChevronLeft, ChevronRight, CircleAlert, ClipboardList, Clock,
  Cloud, CloudLightning, CloudRain, CloudSun, Coins, Compass, ConciergeBell, Contact, CreditCard, Download, Drumstick, Eye, FileSpreadsheet, FileText,
  Filter, Fuel, Gamepad2, Gift, Hammer, Heart, History, Home, Info, KeyRound, Landmark, LayoutDashboard, LifeBuoy, ListChecks, Lock, LogOut, Mail, Map,
  MapPin, Megaphone, Menu, MessageCircle, Mic, Minus, Moon, Music, Navigation, Package, PackageX, Pause, Pencil, Percent, Pill, Plane, Play, Plus, PlugZap,
  Printer, QrCode, Receipt, RefreshCcw, RotateCcw, ScanBarcode, ScanLine, Search, Settings, Shield, ShieldAlert, ShieldCheck, ShoppingBag, ShoppingCart,
  Smartphone, Snowflake, Sparkles, Sprout, Star, Store, Sun, Sunset, Tag, Ticket, Timer, Toilet, Trash2, TrendingDown, TrendingUp, Truck, Tv, Undo2, User,
  UserCheck, Users, UtensilsCrossed, Sandwich, Volume2, VolumeX, Wallet, Warehouse, Wind, Wrench, X, Zap, Flame, DoorOpen, Siren, FerrisWheel,
  ArrowUpDown, Banknote, Nfc, Scale, ArrowUpRight, ArrowDownRight, Building, Layers, PackageCheck, Factory, HandCoins, Gauge, Thermometer, Droplets,
} from 'lucide-react'

export const ICON = {
  Accessibility, AlertTriangle, ArrowRight, Baby, BadgePercent, Ban, BarChart3, Bell, BellRing, Bike, Bot, Boxes, Briefcase, Building2, Calendar,
  CalendarClock, Camera, Car, CarFront, Cctv, ChartColumn, Check, CheckCircle2, ChefHat, ChevronLeft, ChevronRight, CircleAlert, ClipboardList, Clock,
  Cloud, CloudLightning, CloudRain, CloudSun, Coins, Compass, ConciergeBell, Contact, CreditCard, Download, Drumstick, Eye, FileSpreadsheet, FileText,
  Filter, Fuel, Gamepad2, Gift, Hammer, Heart, History, Home, Info, KeyRound, Landmark, LayoutDashboard, LifeBuoy, ListChecks, Lock, LogOut, Mail, Map,
  MapPin, Megaphone, Menu, MessageCircle, Mic, Minus, Moon, Music, Navigation, Package, PackageX, Pause, Pencil, Percent, Pill, Plane, Play, Plus, PlugZap,
  Printer, QrCode, Receipt, RefreshCcw, RotateCcw, ScanBarcode, ScanLine, Search, Settings, Shield, ShieldAlert, ShieldCheck, ShoppingBag, ShoppingCart,
  Smartphone, Snowflake, Sparkles, Sprout, Star, Store, Sun, Sunset, Tag, Ticket, Timer, Toilet, Trash2, TrendingDown, TrendingUp, Truck, Tv, Undo2, User,
  UserCheck, Users, UtensilsCrossed, Sandwich, Volume2, VolumeX, Wallet, Warehouse, Wind, Wrench, X, Zap, Flame, DoorOpen, Siren, FerrisWheel,
  ArrowUpDown, Banknote, Nfc, Scale, ArrowUpRight, ArrowDownRight, Building, Layers, PackageCheck, Factory, HandCoins, Gauge, Thermometer, Droplets,
}

/** <Icon name="ShoppingCart" className="h-5 w-5" /> — decorative unless a label is given. */
export function Icon({ name, label, className = 'h-5 w-5', strokeWidth = 2, ...rest }) {
  const C = ICON[name] || Info
  return <C className={className} strokeWidth={strokeWidth} aria-hidden={label ? undefined : true} aria-label={label} role={label ? 'img' : undefined} {...rest} />
}
