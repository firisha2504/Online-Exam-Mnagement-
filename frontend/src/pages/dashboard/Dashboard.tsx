import { useAuth } from '../../context/AuthContext';
import { StudentDashboard } from './StudentDashboard';
import { InstructorDashboard } from './InstructorDashboard';
import { AdminDashboard } from './AdminDashboard';

export const Dashboard = () => {
  const { user } = useAuth();

  // Route to appropriate dashboard based on user role
  switch (user?.role) {
    case 'STUDENT':
      return <StudentDashboard />;
    case 'INSTRUCTOR':
      return <InstructorDashboard />;
    case 'ADMINISTRATOR':
      return <AdminDashboard />;
    default:
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      );
  }
};
