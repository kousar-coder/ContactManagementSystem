import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FiUsers, FiUser, FiLogOut } from "react-icons/fi";

export default function Navbar() {
  const navigate = useNavigate();
  const userJson = localStorage.getItem("user");
  const user = userJson ? JSON.parse(userJson) : null;

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    toast.info("Logged out successfully.");
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <NavLink to="/contacts" className="navbar-brand">
          <span className="brand-logo">CMS</span>
          <span className="brand-text">Contact Manager</span>
        </NavLink>

        <div className="navbar-menu">
          <NavLink
            to="/contacts"
            className={({ isActive }) => `navbar-link ${isActive ? "active" : ""}`}
            end
          >
            <FiUsers /> <span>Contacts</span>
          </NavLink>
          <NavLink
            to="/profile"
            className={({ isActive }) => `navbar-link ${isActive ? "active" : ""}`}
          >
            <FiUser /> <span>Profile</span>
          </NavLink>
        </div>

        {user && (
          <div className="navbar-user">
            <span className="user-name">
              {user.firstName} {user.lastName}
            </span>
            <button onClick={handleLogout} className="btn-logout" title="Log Out">
              <FiLogOut /> <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
