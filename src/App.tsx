import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthPage } from '@/pages/AuthPage';
import { SchedulePage } from '@/pages/SchedulePage';
import { AdminPage } from '@/pages/AdminPage';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AppShell } from '@/components/AppShell';
import { EditModeProvider } from '@/context/EditModeContext';
import { useAuth } from '@/context/AuthContext';

function AdminOnly() {
  const { profile, loading } = useAuth();
  if (loading) return <div className="page-loader"><div className="spinner" /></div>;
  return profile?.role === 'admin' ? <AdminPage /> : <Navigate to="/schedule" replace />;
}

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            borderRadius: '10px',
            border: '1px solid #e2e9e5',
            background: '#fff',
            color: '#213330',
            fontFamily: 'DM Sans, sans-serif',
            fontSize: '13px',
            fontWeight: '600',
          },
          success: { iconTheme: { primary: '#1f7964', secondary: '#fff' } },
          error: { iconTheme: { primary: '#b1453b', secondary: '#fff' } },
        }}
      />
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<EditModeProvider><AppShell /></EditModeProvider>}>
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/admin" element={<AdminOnly />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/schedule" replace />} />
      </Routes>
    </>
  );
}
