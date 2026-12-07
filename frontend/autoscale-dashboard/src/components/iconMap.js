import {
  Activity, AlertTriangle, ArrowUpDown, BarChart3, Brain, CheckCircle2, CircleDollarSign, Cpu,
  GitCompare, Inbox, Info, LayoutDashboard, Pause, Search, ScrollText, Server, Settings,
  ShieldAlert, Timer, TrendingDown, TrendingUp,
} from 'lucide-react';

// Data files reference icons by string key so they stay free of UI imports.
export const ICONS = {
  overview: LayoutDashboard,
  performance: BarChart3,
  monitor: Activity,
  infrastructure: Server,
  comparison: GitCompare,
  logs: ScrollText,
  settings: Settings,
  servers: Server,
  cpu: Cpu,
  requests: Inbox,
  responseTime: Timer,
  cost: CircleDollarSign,
  sla: ShieldAlert,
  scale_out: TrendingUp,
  scale_in: TrendingDown,
  hold: Pause,
  scaling: ArrowUpDown,
  alert: AlertTriangle,
  agent: Brain,
  system: Info,
  success: CheckCircle2,
  chart: BarChart3,
  inbox: Inbox,
  search: Search,
};

export const getIcon = (key, fallback = Info) => ICONS[key] ?? fallback;
