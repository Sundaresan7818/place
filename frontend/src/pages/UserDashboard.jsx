
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./UserDashboard.css";

function UserDashboard() {
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [requests, setRequests] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [activePage, setActivePage] = useState("Dashboard");

  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );

  const [editName, setEditName] = useState(user?.name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [documentResponse, requestResponse] = await Promise.all([
        api.get("/documents"),
        api.get("/requests/my"),
      ]);

      const documentList =
        documentResponse.data.documents || documentResponse.data;

      setDocuments(documentList);

      const requestStatus = {};

      requestResponse.data.forEach((request) => {
        const documentId = request.document?._id || request.document;

        if (documentId) {
          requestStatus[documentId] = request.status;
        }
      });

      setRequests(requestStatus);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load documents and requests."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRequestAccess = async (documentId) => {
    try {
      setMessage("");

      await api.post(`/requests/${documentId}`);

      setRequests((previous) => ({
        ...previous,
        [documentId]: "pending",
      }));

      setMessage("Access request submitted successfully!");
    } catch (err) {
      setMessage(err.response?.data?.message || "Request failed.");
    }
  };

  const handleDownload = async (document) => {
    try {
      setMessage("Downloading document...");

      const response = await api.get(
        `/documents/${document._id}/download`,
        { responseType: "blob" }
      );

      const blobUrl = window.URL.createObjectURL(response.data);
      const link = window.document.createElement("a");

      link.href = blobUrl;
      link.download =
        document.fileName || document.title || "document";

      window.document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(blobUrl);

      setMessage("Document downloaded successfully!");
    } catch (err) {
      setMessage("Download failed. Please try again.");
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    try {
      const response = await api.put("/auth/profile", {
        name: editName,
      });

      const updatedUser = response.data.user;

      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));

      setMessage("Profile updated successfully!");
    } catch (err) {
      setMessage(
        err.response?.data?.message || "Profile update failed."
      );
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    try {
      await api.put("/auth/change-password", {
        currentPassword,
        newPassword,
      });

      setCurrentPassword("");
      setNewPassword("");
      setMessage("Password changed successfully!");
    } catch (err) {
      setMessage(
        err.response?.data?.message || "Password change failed."
      );
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const filteredDocuments = documents.filter((document) =>
    document.title.toLowerCase().includes(search.toLowerCase())
  );

  const approvedCount = Object.values(requests).filter(
    (status) => status === "approved"
  ).length;

  const pendingCount = Object.values(requests).filter(
    (status) => status === "pending"
  ).length;

  const rejectedCount = Object.values(requests).filter(
    (status) => status === "rejected"
  ).length;

  return (
    <div className="user-layout">
      <aside className="user-sidebar">
        <h2>DocuSecure</h2>
        <p className="sidebar-subtitle">User Portal</p>

        <p className="menu-heading">MAIN MENU</p>

        {["Dashboard", "Documents", "My Profile"].map((page) => (
          <button
            key={page}
            className={activePage === page ? "nav-item active" : "nav-item"}
            onClick={() => {
              setActivePage(page);
              setMessage("");
            }}
          >
            {page === "Dashboard" && "▦"}
            {page === "Documents" && "▤"}
            {page === "My Profile" && "♙"}
            {" "}{page}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="user-sidebar-profile">
            <div className="user-avatar">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <div>
              <strong>{user?.name || "User"}</strong>
              <small>Student Account</small>
            </div>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="user-main">
        <header className="user-topbar">
          <div>
            <h2>{activePage}</h2>
            <p>DocuSecure Management Portal</p>
          </div>

          <div className="topbar-user">
            <div className="user-avatar">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <span>{user?.name || "User"}</span>
          </div>
        </header>

        {message && <div className="user-message">{message}</div>}
        {error && <div className="user-error">{error}</div>}

        {activePage === "Dashboard" && (
          <>
            <section className="user-welcome">
              <p className="welcome-label">USER CONTROL CENTER</p>
              <h1>Welcome back, {user?.name || "User"}!</h1>
              <p>
                Access your study materials and manage your document
                permissions securely.
              </p>
            </section>

            <section className="user-stats">
              <div className="user-stat-card">
                <span>Total Documents</span>
                <h2>{documents.length}</h2>
              </div>

              <div className="user-stat-card">
                <span>Approved Requests</span>
                <h2>{approvedCount}</h2>
              </div>

              <div className="user-stat-card">
                <span>Pending Requests</span>
                <h2>{pendingCount}</h2>
              </div>

              <div className="user-stat-card">
                <span>Rejected Requests</span>
                <h2>{rejectedCount}</h2>
              </div>
            </section>

            <section className="user-content-card">
              <div className="section-heading">
                <div>
                  <h2>Recent Documents</h2>
                  <p>Explore your available study materials.</p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("Documents")}
                >
                  View All Documents
                </button>
              </div>

              {loading ? (
                <p>Loading documents...</p>
              ) : documents.length === 0 ? (
                <p>No documents available.</p>
              ) : (
                documents.slice(0, 3).map((document) => (
                  <div className="document-row" key={document._id}>
                    <div>
                      <h3>{document.title}</h3>
                      <p>{document.description}</p>
                    </div>
                    <span className="document-status">
                      {requests[document._id] || "Not Requested"}
                    </span>
                  </div>
                ))
              )}
            </section>
          </>
        )}

        {activePage === "Documents" && (
          <section className="user-content-card">
            <div className="section-heading">
              <div>
                <h2>Available Documents</h2>
                <p>Request access to documents or download approved files.</p>
              </div>

              <button
                className="secondary-button"
                onClick={fetchData}
                disabled={loading}
              >
                {loading ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            <input
              className="document-search"
              type="text"
              placeholder="Search documents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {loading && <p>Loading documents...</p>}

            {!loading && filteredDocuments.length === 0 && (
              <p>
                {search
                  ? "No matching documents found."
                  : "No documents available."}
              </p>
            )}

            <div className="user-document-grid">
              {filteredDocuments.map((document) => {
                const status = requests[document._id];

                return (
                  <div className="user-document-card" key={document._id}>
                    <div className="document-icon">▤</div>
                    <h3>{document.title}</h3>
                    <p>{document.description}</p>

                    {status === "approved" && (
                      <>
                        <span className="status-approved">
                          Access Approved
                        </span>
                        <button
                          className="primary-button full-button"
                          onClick={() => handleDownload(document)}
                        >
                          Download Document
                        </button>
                      </>
                    )}

                    {status === "pending" && (
                      <span className="status-pending">
                        Request Pending
                      </span>
                    )}

                    {status === "rejected" && (
                      <span className="status-rejected">
                        Access Request Rejected
                      </span>
                    )}

                    {!status && (
                      <button
                        className="primary-button full-button"
                        onClick={() => handleRequestAccess(document._id)}
                      >
                        Request Access
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {activePage === "My Profile" && (
          <section className="profile-grid">
            <div className="user-content-card profile-card">
              <div className="large-avatar">
                {user?.name?.charAt(0).toUpperCase() || "U"}
              </div>

              <h2>{user?.name || "User"}</h2>
              <p>{user?.email}</p>
              <span className="role-label">Student Account</span>

              <hr />

              <p><strong>Account Role:</strong> {user?.role || "user"}</p>
              <p><strong>Email:</strong> {user?.email}</p>
            </div>

            <div className="profile-forms">
              <div className="user-content-card">
                <h2>Edit Profile</h2>
                <p>Update your account information.</p>

                <form onSubmit={handleUpdateProfile}>
                  <label>Full Name</label>
                  <input
                    className="profile-input"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                  />

                  <label>Email Address</label>
                  <input
                    className="profile-input"
                    value={user?.email || ""}
                    disabled
                  />

                  <button className="primary-button" type="submit">
                    Save Changes
                  </button>
                </form>
              </div>

              <div className="user-content-card">
                <h2>Change Password</h2>
                <p>Keep your account secure with a new password.</p>

                <form onSubmit={handleChangePassword}>
                  <label>Current Password</label>
                  <input
                    className="profile-input"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />

                  <label>New Password</label>
                  <input
                    className="profile-input"
                    type="password"
                    minLength="6"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />

                  <button className="primary-button" type="submit">
                    Change Password
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default UserDashboard;
