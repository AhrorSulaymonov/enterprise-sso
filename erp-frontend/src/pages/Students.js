import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { studentsApi } from "../services/api";
import "./Students.css";

const Students = () => {
  const { hasPermission } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    userId: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    enrollmentDate: "",
    status: "active",
  });

  useEffect(() => {
    fetchStudents();
  }, [currentPage]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const response = await studentsApi.getAll({
        page: currentPage,
        limit: 10,
        search: searchTerm,
      });
      setStudents(response.data.data);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error("Error fetching students:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchStudents();
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this student?")) {
      try {
        await studentsApi.delete(id);
        fetchStudents();
      } catch (error) {
        alert("Error deleting student");
      }
    }
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    try {
      await studentsApi.create(formData);
      setShowCreateModal(false);
      fetchStudents();
      // Reset form
      setFormData({
        userId: "",
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        dateOfBirth: "",
        enrollmentDate: "",
        status: "active",
      });
    } catch (error) {
      alert("Error creating student");
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  if (!hasPermission("student", "get")) {
    return (
      <div className="no-permission">
        <h2>Access Denied</h2>
        <p>You don't have permission to view students.</p>
      </div>
    );
  }

  return (
    <div className="students-page">
      <div className="page-header">
        <div className="header-left">
          <h1>Students</h1>
          <p>Manage student information and enrollment</p>
        </div>
        <div className="header-right">
          {hasPermission("student", "create") && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn-primary"
            >
              Add Student
            </button>
          )}
        </div>
      </div>

      <div className="page-content">
        <div className="filters">
          <form onSubmit={handleSearch} className="search-form">
            <input
              type="text"
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <button type="submit" className="btn-secondary">
              Search
            </button>
          </form>
        </div>

        {loading ? (
          <div className="loading-state">Loading students...</div>
        ) : (
          <>
            {students.length === 0 ? (
              <div className="empty-state">
                <h3>No students found</h3>
                <p>Try adjusting your search criteria or add a new student</p>
              </div>
            ) : (
              <div className="students-grid">
                {students.map((student) => (
                  <div key={student.id} className="student-card">
                    <div className="student-header">
                      <div className="student-avatar">
                        {student.firstName?.charAt(0)}
                        {student.lastName?.charAt(0)}
                      </div>
                      <div className="student-info">
                        <h3>
                          {student.fullName ||
                            `${student.firstName} ${student.lastName}`}
                        </h3>
                        <p className="student-id">{student.studentId}</p>
                      </div>
                    </div>

                    <div className="student-details">
                      <div className="detail-item">
                        <label>Email:</label>
                        <span>{student.email}</span>
                      </div>
                      {student.phone && (
                        <div className="detail-item">
                          <label>Phone:</label>
                          <span>{student.phone}</span>
                        </div>
                      )}
                      <div className="detail-item">
                        <label>Status:</label>
                        <span className={`status ${student.status}`}>
                          {student.status}
                        </span>
                      </div>
                      {student.gpa !== undefined && (
                        <div className="detail-item">
                          <label>GPA:</label>
                          <span>{student.gpa}</span>
                        </div>
                      )}
                    </div>

                    <div className="student-actions">
                      <button className="btn-link">View Details</button>
                      {hasPermission("student", "delete") && (
                        <button
                          onClick={() => handleDelete(student.id)}
                          className="btn-danger-small"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {pagination.pages > 1 && (
              <div className="pagination">
                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={currentPage === 1}
                  className="btn-secondary"
                >
                  Previous
                </button>
                <span className="page-info">
                  Page {currentPage} of {pagination.pages}
                </span>
                <button
                  onClick={() =>
                    setCurrentPage((prev) =>
                      Math.min(prev + 1, pagination.pages)
                    )
                  }
                  disabled={currentPage === pagination.pages}
                  className="btn-secondary"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Student Modal */}
      {showCreateModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowCreateModal(false)}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add New Student</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateStudent} className="student-form">
              <div className="form-grid">
                <div className="form-group">
                  <label>User ID (from Auth System)</label>
                  <input
                    type="text"
                    name="userId"
                    value={formData.userId}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>First Name</label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Last Name</label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Phone</label>
                  <input
                    type="text"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="form-group">
                  <label>Date of Birth</label>
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={formData.dateOfBirth}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Enrollment Date</label>
                  <input
                    type="date"
                    name="enrollmentDate"
                    value={formData.enrollmentDate}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="graduated">Graduated</option>
                    <option value="dropped">Dropped</option>
                  </select>
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Students;
