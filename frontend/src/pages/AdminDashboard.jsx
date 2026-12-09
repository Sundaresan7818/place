
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [requests, setRequests] = useState([]);
  const [users, setUsers] = useState([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [activePage, setActivePage] = useState("overview");

  const [selectedUser, setSelectedUser] = useState(null);
  const [newPassword, setNewPassword] = useState("");

  let admin = {};
  try {
    admin = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    admin = {};
  }

  const fetchDocuments = async () => {
    try {
      const response = await api.get("/documents");
      setDocuments(response.data.documents || response.data);
    } catch {
      setMessage("Unable to load documents.");
    }
  };

  const fetchRequests = async () => {
    try {
      const response = await api.get("/requests");
      setRequests(response.data);
    } catch {
      setMessage("Unable to load access requests.");
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get("/auth/admin/users");
      setUsers(response.data);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Unable to load users."
      );
    }
  };

  useEffect(() => {
    fetchDocuments();
    fetchRequests();
    fetchUsers();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!file) {
      setMessage("Please select a file.");
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("document", file);

    try {
      setLoading(true);
      setMessage("");

      await api.post("/documents/upload", formData);

      setMessage("Document uploaded successfully!");
      setTitle("");
      setDescription("");
      setFile(null);
      e.target.reset();

      await fetchDocuments();
    } catch (error) {
      setMessage(error.response?.data?.message || "Upload failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestStatus = async (id, status) => {
    try {
      await api.patch(`/requests/${id}`, { status });
      setMessage(`Request ${status} successfully!`);
      await fetchRequests();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Unable to update request."
      );
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this document?")) {
      return;
    }

    try {
      await api.delete(`/documents/${id}`);
      setMessage("Document deleted successfully.");
      await fetchDocuments();
      await fetchRequests();
    } catch {
      setMessage("Delete failed.");
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (newPassword.length < 6) {
      setMessage("Password must contain at least 6 characters.");
      return;
    }

    try {
      await api.put(
        `/auth/admin/reset-password/${selectedUser._id}`,
        { newPassword }
      );

      setMessage(`Password reset successfully for ${selectedUser.name}.`);
      setSelectedUser(null);
      setNewPassword("");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Password reset failed."
      );
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const pendingCount = requests.filter(
    (request) => request.status === "pending"
  ).length;

  const approvedCount = requests.filter(
    (request) => request.status === "approved"
  ).length;

  const rejectedCount = requests.filter(
    (request) => request.status === "rejected"
  ).length;

  return (
    <div className="admin-layout">

      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="brand-icon">D</div>
          <div>
            <h2>DocuSecure</h2>
            <span>Management Portal</span>
          </div>
        </div>

        <p className="sidebar-heading">MAIN MENU</p>

        {[
          ["overview", "▦", "Dashboard"],
          ["documents", "▤", "Documents"],
          ["upload", "＋", "Upload Document"],
          ["requests", "☷", "Access Requests"],
          ["users", "♙", "User Management"],
          ["profile", "◎", "My Profile"],
        ].map(([page, icon, label]) => (
          <button
            key={page}
            className={`sidebar-link ${activePage === page ? "active" : ""}`}
            onClick={() => setActivePage(page)}
          >
            <span>{icon}</span>
            {label}
            {page === "requests" && pendingCount > 0 && (
              <span className="menu-count">{pendingCount}</span>
            )}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="sidebar-admin">
            <div className="profile-avatar">
              {(admin.name || "A").charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{admin.name || "Administrator"}</strong>
              <span>Administrator</span>
            </div>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">

        <header className="admin-topbar">
          <div>
            <h1>
              {activePage === "overview" ? "Dashboard" :
               activePage === "documents" ? "Manage Documents" :
               activePage === "upload" ? "Upload Document" :
               activePage === "requests" ? "Access Requests" :
               activePage === "users" ? "User Management" : "Admin Profile"}
            </h1>
            <p>Welcome back, {admin.name || "Administrator"}!</p>
          </div>

          <div className="topbar-profile">
            <div className="profile-avatar">
              {(admin.name || "A").charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{admin.name || "Admin"}</strong>
              <span>Admin Account</span>
            </div>
          </div>
        </header>

        {message && (
          <div className="admin-message">
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        {activePage === "overview" && (
          <>
            <section className="welcome-banner">
              <div>
                <span>ADMIN CONTROL CENTER</span>
                <h2>Manage your documents securely.</h2>
                <p>Monitor users, documents and access permissions in one place.</p>
              </div>
              <div className="banner-symbol">▤</div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <span>Total Documents</span>
                <h2>{documents.length}</h2>
                <small>Uploaded documents</small>
              </div>
              <div className="stat-card">
                <span>Registered Users</span>
                <h2>{users.length}</h2>
                <small>Normal user accounts</small>
              </div>
              <div className="stat-card">
                <span>Pending Requests</span>
                <h2>{pendingCount}</h2>
                <small>Awaiting approval</small>
              </div>
              <div className="stat-card">
                <span>Approved Requests</span>
                <h2>{approvedCount}</h2>
                <small>Access granted</small>
              </div>
            </section>

            <section className="content-card">
              <div className="section-title">
                <div>
                  <h2>Recent Access Requests</h2>
                  <p>Latest document permission activity</p>
                </div>
                <button className="secondary-button" onClick={() => setActivePage("requests")}>
                  View All
                </button>
              </div>

              {requests.slice(0, 5).map((request) => (
                <div className="request-row" key={request._id}>
                  <div className="file-icon">▤</div>
                  <div className="row-details">
                    <strong>{request.user?.name || "Unknown User"}</strong>
                    <span>{request.document?.title || "Deleted Document"}</span>
                  </div>
                  <span className={`status-badge ${request.status}`}>
                    {request.status}
                  </span>
                </div>
              ))}

              {requests.length === 0 && <p>No requests available.</p>}
            </section>
          </>
        )}

        {activePage === "upload" && (
          <section className="content-card">
            <h2>Upload New Document</h2>
            <p>Add academic documents for registered students.</p>

            <form className="admin-form" onSubmit={handleUpload}>
              <label>Document Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter document title"
                required
              />

              <label>Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter document description"
              />

              <label>Select Document</label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx"
                onChange={(e) => setFile(e.target.files[0] || null)}
                required
              />

              <button className="primary-button" disabled={loading}>
                {loading ? "Uploading..." : "Upload Document"}
              </button>
            </form>
          </section>
        )}

        {activePage === "documents" && (
          <section className="content-card">
            <h2>Document Library</h2>
            <p>Manage all uploaded documents.</p>

            <div className="document-grid">
              {documents.map((document) => (
                <div className="document-card" key={document._id}>
                  <div className="document-icon">PDF</div>
                  <h3>{document.title}</h3>
                  <p>{document.description}</p>
                  <button
                    className="danger-button"
                    onClick={() => handleDelete(document._id)}
                  >
                    Delete Document
                  </button>
                </div>
              ))}
            </div>

            {documents.length === 0 && <p>No documents available.</p>}
          </section>
        )}

        {activePage === "requests" && (
          <section className="content-card">
            <h2>Document Access Requests</h2>
            <p>Review and manage student document permissions.</p>

            {requests.map((request) => (
              <div className="request-card" key={request._id}>
                <div>
                  <h3>{request.user?.name || "Unknown User"}</h3>
                  <p>{request.user?.email || "No email"}</p>
                  <p>Document: {request.document?.title || "Deleted"}</p>
                  <span className={`status-badge ${request.status}`}>
                    {request.status}
                  </span>
                </div>

                {request.status === "pending" && (
                  <div className="action-buttons">
                    <button
                      className="approve-button"
                      onClick={() => handleRequestStatus(request._id, "approved")}
                    >
                      Approve
                    </button>
                    <button
                      className="danger-button"
                      onClick={() => handleRequestStatus(request._id, "rejected")}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}

            {requests.length === 0 && <p>No access requests available.</p>}
            <p className="muted-text">
              {rejectedCount} rejected requests
            </p>
          </section>
        )}

        {activePage === "users" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Registered Users</h2>
                <p>View accounts and reset user passwords.</p>
              </div>
              <span className="user-total">{users.length} Users</span>
            </div>

            <div className="table-wrapper">
              <table className="user-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email Address</th>
                    <th>Account Role</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user._id}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td><span className="user-role">Student</span></td>
                      <td>
                        <button
                          className="secondary-button"
                          onClick={() => {
                            setSelectedUser(user);
                            setNewPassword("");
                          }}
                        >
                          Reset Password
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {users.length === 0 && <p>No registered users found.</p>}
          </section>
        )}

        {activePage === "profile" && (
          <section className="content-card profile-page">
            <div className="large-avatar">
              {(admin.name || "A").charAt(0).toUpperCase()}
            </div>
            <h2>{admin.name || "Administrator"}</h2>
            <p>{admin.email || "Admin email unavailable"}</p>
            <span className="user-role">Administrator</span>

            <div className="profile-info">
              <p><strong>Name:</strong> {admin.name || "Administrator"}</p>
              <p><strong>Email:</strong> {admin.email || "Not available"}</p>
              <p><strong>Account type:</strong> Admin</p>
            </div>
          </section>
        )}

      </main>

      {selectedUser && (
        <div className="modal-overlay">
          <form className="password-modal" onSubmit={handleResetPassword}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setSelectedUser(null)}
            >
              ×
            </button>

            <div className="modal-icon">🔐</div>
            <h2>Reset User Password</h2>
            <p>Set a temporary password for {selectedUser.name}.</p>

            <label>New Temporary Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              placeholder="Enter at least 6 characters"
              required
            />

            <button className="primary-button" type="submit">
              Confirm Password Reset
            </button>

            <button
              className="cancel-button"
              type="button"
              onClick={() => setSelectedUser(null)}
            >
              Cancel
            </button>
          </form>
        </div>
      )}

    </div>
  );
}

export default AdminDashboard;
