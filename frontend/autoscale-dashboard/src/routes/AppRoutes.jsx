import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import ActivityLogs from '../pages/ActivityLogs';
import AutoScalingMonitor from '../pages/AutoScalingMonitor';
import NotFound from '../pages/NotFound';
import Overview from '../pages/Overview';
import PerformanceAnalytics from '../pages/PerformanceAnalytics';
import PolicyComparison from '../pages/PolicyComparison';
import ServerInfrastructure from '../pages/ServerInfrastructure';
import Settings from '../pages/Settings';
import { PPOPerformance } from '../analytics';
import SimulationRun from '../pages/SimulationRun';
import TrainingPerformance from '../pages/TrainingPerformance';
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<Overview />} />
        <Route path="overview" element={<Navigate to="/" replace />} />
        <Route path="performance" element={<PerformanceAnalytics />} />
        <Route path="auto-scaling" element={<AutoScalingMonitor />} />
        <Route path="infrastructure" element={<ServerInfrastructure />} />
        <Route path="comparison" element={<PolicyComparison />} />
        <Route path="activity-logs" element={<ActivityLogs />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
        <Route path="ppo-performance" element={<PPOPerformance />} />
      <Route path="simulation" element={<SimulationRun />} />
      <Route
  path="/training-performance"
  element={<TrainingPerformance />}
/>
      </Route>
    </Routes>
  );
}
