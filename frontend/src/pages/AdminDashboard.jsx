
import {
  LayoutDashboard,
  FileText,
  Upload,
  ClipboardList,
  Users,
  UserCircle,
  LogOut,
  ShieldCheck,
  Trash2,
  CheckCircle,
  XCircle,
  Lock,
  RefreshCw
} from "lucide-react";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./AdminDashboard.css";

// Format file size
const formatFileSize = (bytes) => {
  if (!bytes) return "0 KB";

  if (bytes < 1024 * 1024) {
    return (bytes / 1024).toFixed(2) + " KB";
  }

  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
};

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

  const [profileName, setProfileName] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}").name || "";
    } catch {
      return "";
    }
  });

  const [profileEmail, setProfileEmail] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}").email || "";
    } catch {
      return "";
    }
  });

  const [admin, setAdmin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  });

  // Fetch Documents
  const fetchDocuments = async () => {
    try {
      const response = await api.get("/documents");
      setDocuments(response.data.documents || response.data);
    } catch {
      setMessage("Unable to load documents.");
    }
  };

  // Fetch Access Requests
  const fetchRequests = async () => {
    try {
      const response = await api.get("/requests");
      setRequests(response.data);
    } catch {
      setMessage("Unable to load access requests.");
    }
  };

  // Fetch Users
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

  // Upload Document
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

  // Update Access Request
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

  // Delete Document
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

  // Reset User Password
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

  // Update Admin Profile
  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    if (!profileName.trim() || !profileEmail.trim()) {
      setMessage("Please enter both name and email.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await api.put("/auth/profile", {
        name: profileName.trim(),
        email: profileEmail.trim()
      });

      const updatedUser = response.data.user;

      localStorage.setItem("user", JSON.stringify(updatedUser));

      setAdmin(updatedUser);
      setProfileName(updatedUser.name);
      setProfileEmail(updatedUser.email);

      setMessage("Profile updated successfully!");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Profile update failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // Logout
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

  const menuItems = [
    { page: "overview", label: "Dashboard", Icon: LayoutDashboard },
    { page: "documents", label: "Documents", Icon: FileText },
    { page: "upload", label: "Upload Document", Icon: Upload },
    { page: "requests", label: "Access Requests", Icon: ClipboardList },
    { page: "users", label: "User Management", Icon: Users },
    { page: "profile", label: "My Profile", Icon: UserCircle }
  ];

  const pageTitles = {
    overview: "Dashboard",
    documents: "Manage Documents",
    upload: "Upload Document",
    requests: "Access Requests",
    users: "User Management",
    profile: "Admin Profile"
  };

  return (
    <div className="admin-layout">

      {/* Sidebar */}
      <aside className="admin-sidebar">

        <div className="admin-brand">
          <div className="brand-icon">
            <ShieldCheck size={25} />
          </div>

          <div>
            <h2>DocuSecure</h2>
            <span>Management Portal</span>
          </div>
        </div>

        <p className="sidebar-heading">MAIN MENU</p>

        {menuItems.map(({ page, label, Icon }) => (
          <button
            key={page}
            className={`sidebar-link ${activePage === page ? "active" : ""}`}
            onClick={() => setActivePage(page)}
          >
            <Icon size={18} strokeWidth={1.9} />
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
            <LogOut size={17} />
            Logout
          </button>

        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">

        <header className="admin-topbar">

          <div>
            <h1>{pageTitles[activePage]}</h1>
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

        {/* Dashboard Overview */}
        {activePage === "overview" && (
          <>

            <section className="welcome-banner">
              <div>
                <span>ADMIN CONTROL CENTER</span>
                <h2>Manage your documents securely.</h2>
                <p>
                  Monitor users, documents and access permissions in one place.
                </p>
              </div>

              <div className="banner-symbol">
                <ShieldCheck size={76} strokeWidth={1.3} />
              </div>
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

                <button
                  className="secondary-button"
                  onClick={() => setActivePage("requests")}
                >
                  View All
                </button>
              </div>

              {requests.slice(0, 5).map((request) => (
                <div className="request-row" key={request._id}>

                  <div className="file-icon">
                    <FileText size={20} />
                  </div>

                  <div className="row-details">
                    <strong>{request.user?.name || "Unknown User"}</strong>
                    <span>
                      {request.document?.title || "Deleted Document"}
                    </span>
                  </div>

                  <span className={`status-badge ${request.status}`}>
                    {request.status}
                  </span>

                </div>
              ))}

              {requests.length === 0 && (
                <p>No requests available.</p>
              )}

            </section>
          </>
        )}

        {/* Upload Document */}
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
                {loading ? (
                  <>
                    <RefreshCw size={16} className="spin-icon" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload size={16} />
                    Upload Document
                  </>
                )}
              </button>

            </form>
          </section>
        )}

        {/* Documents */}
        {activePage === "documents" && (
          <section className="content-card">

            <h2>Document Library</h2>
            <p>Manage all uploaded documents.</p>

            <div className="document-grid">

              {documents.map((document) => (
                <div className="document-card" key={document._id}>

                  <div className="document-icon">
                    <FileText size={25} />
                  </div>

                  <h3>{document.title}</h3>
                  <p>{document.description}</p>

                  <div className="file-information">
                    <p>
                      <strong>File Name:</strong> {document.fileName}
                    </p>

                    <p>
                      <strong>File Type:</strong>{" "}
                      {document.fileType || "Not available"}
                    </p>

                    <p>
                      <strong>File Size:</strong>{" "}
                      {document.fileSize != null
                        ? formatFileSize(document.fileSize)
                        : "Not available"}
                    </p>
                  </div>

                  <button
                    className="danger-button"
                    onClick={() => handleDelete(document._id)}
                  >
                    <Trash2 size={16} />
                    Delete Document
                  </button>

                </div>
              ))}

            </div>

            {documents.length === 0 && (
              <p>No documents available.</p>
            )}

          </section>
        )}

        {/* Access Requests */}
        {activePage === "requests" && (
          <section className="content-card">

            <h2>Document Access Requests</h2>
            <p>Review and manage student document permissions.</p>

            {requests.map((request) => (
              <div className="request-card" key={request._id}>

                <div>
                  <h3>{request.user?.name || "Unknown User"}</h3>
                  <p>{request.user?.email || "No email"}</p>

                  <p>
                    Document: {request.document?.title || "Deleted"}
                  </p>

                  <span className={`status-badge ${request.status}`}>
                    {request.status}
                  </span>
                </div>

                {request.status === "pending" && (
                  <div className="action-buttons">

                    <button
                      className="approve-button"
                      onClick={() =>
                        handleRequestStatus(request._id, "approved")
                      }
                    >
                      <CheckCircle size={16} />
                      Approve
                    </button>

                    <button
                      className="danger-button"
                      onClick={() =>
                        handleRequestStatus(request._id, "rejected")
                      }
                    >
                      <XCircle size={16} />
                      Reject
                    </button>

                  </div>
                )}

              </div>
            ))}

            {requests.length === 0 && (
              <p>No access requests available.</p>
            )}

            <p className="muted-text">
              {rejectedCount} rejected requests
            </p>

          </section>
        )}

        {/* User Management */}
        {activePage === "users" && (
          <section className="content-card">

            <div className="section-title">
              <div>
                <h2>Registered Users</h2>
                <p>View accounts and reset user passwords.</p>
              </div>

              <span className="user-total">
                {users.length} Users
              </span>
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

                      <td>
                        <span className="user-role">Student</span>
                      </td>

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

            {users.length === 0 && (
              <p>No registered users found.</p>
            )}

          </section>
        )}

        {/* Admin Profile Editing */}
        {activePage === "profile" && (
          <section className="content-card profile-page">

            <div className="large-avatar">
              {(profileName || "A").charAt(0).toUpperCase()}
            </div>

            <h2>{profileName || "Administrator"}</h2>
            <p>{profileEmail || "Admin email unavailable"}</p>

            <span className="user-role">Administrator</span>

            <form
              className="admin-form"
              onSubmit={handleProfileUpdate}
            >

              <h2>Edit Profile</h2>
              <p>Update your administrator account information.</p>

              <label>Full Name</label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Enter your name"
                required
              />

              <label>Email Address</label>
              <input
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />

              <button
                className="primary-button"
                type="submit"
                disabled={loading}
              >
                {loading ? "Saving..." : "Save Profile"}
              </button>

            </form>

            <div className="profile-info">
              <p>
                <strong>Account type:</strong> Administrator
              </p>
            </div>

          </section>
        )}

      </main>

      {/* Reset Password Modal */}
      {selectedUser && (
        <div className="modal-overlay">

          <form
            className="password-modal"
            onSubmit={handleResetPassword}
          >

            <button
              type="button"
              className="modal-close"
              onClick={() => setSelectedUser(null)}
            >
              ×
            </button>

            <div className="modal-icon">
              <Lock size={30} />
            </div>

            <h2>Reset User Password</h2>
            <p>
              Set a temporary password for {selectedUser.name}.
            </p>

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
