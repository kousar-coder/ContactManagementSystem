import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FiUser, FiMail, FiPhone, FiLock, FiLogOut } from "react-icons/fi";
import Navbar from "../components/Navbar";
import ChangePasswordModal from "../components/ChangePasswordModal";

export default function ProfilePage() {
  const navigate = useNavigate();
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);
  
  const userJson = localStorage.getItem("user");
  const user = userJson ? JSON.parse(userJson) : null;

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    toast.info("Logged out successfully.");
    navigate("/login");
  };

  if (!user) return null;

  return (
    <>
      <Navbar />
      <div className="page-container">
        <div className="page-header">
          <div>
            <h1>User Profile</h1>
            <p className="subtitle">Manage your account credentials and details</p>
          </div>
        </div>

        <div className="profile-card">
          <div className="profile-header">
            <div className="avatar-placeholder avatar-large">
              {user.firstName[0]}
              {user.lastName[0]}
            </div>
            <h2>
              {user.firstName} {user.lastName}
            </h2>
            <p className="profile-subtext">Registered Member</p>
          </div>

          <div className="profile-details">
            <div className="profile-detail-row">
              <div className="detail-label">
                <FiUser /> First Name
              </div>
              <div className="detail-value">{user.firstName}</div>
            </div>

            <div className="profile-detail-row">
              <div className="detail-label">
                <FiUser /> Last Name
              </div>
              <div className="detail-value">{user.lastName}</div>
            </div>

            <div className="profile-detail-row">
              <div className="detail-label">
                <FiMail /> Email Address
              </div>
              <div className="detail-value">{user.email}</div>
            </div>

            <div className="profile-detail-row">
              <div className="detail-label">
                <FiPhone /> Phone Number
              </div>
              <div className="detail-value">{user.phone || <span className="empty-text">—</span>}</div>
            </div>
          </div>

          <div className="profile-actions">
            <button className="btn btn-secondary" onClick={() => setIsPasswordOpen(true)}>
              <FiLock /> Change Password
            </button>
            <button className="btn btn-danger-outline" onClick={handleLogout}>
              <FiLogOut /> Log Out
            </button>
          </div>
        </div>
      </div>

      <ChangePasswordModal
        isOpen={isPasswordOpen}
        onClose={() => setIsPasswordOpen(false)}
      />
    </>
  );
}
