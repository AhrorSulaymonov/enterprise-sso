import React, { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { studentsApi } from "../../services/api.service";
import { Student } from "../../types";
import "./Students.scss";

const Students: React.FC = () => {
  const { hasPermission } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const response = await studentsApi.getAll({ page: 1, limit: 20 });
      setStudents(response.data.data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  if (!hasPermission("student", "get")) {
    return (
      <div className="no-permission">
        <h2>Access Denied</h2>
        <p>You don't have permission to view students.</p>
      </div>
    );
  }

  if (loading) {
    return <div className="loading-state">Loading students...</div>;
  }

  return (
    <div className="students-page">
      <div className="page-header">
        <h1>Students</h1>
        <p>Manage student information</p>
      </div>

      <div className="students-grid">
        {students.map((student) => (
          <div key={student.id} className="student-card">
            <h3>
              {student.firstName} {student.lastName}
            </h3>
            <p>{student.studentId}</p>
            <p>{student.email}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Students;
