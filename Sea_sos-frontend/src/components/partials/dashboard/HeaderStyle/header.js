import { useState, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import NotificationBell from "../../../notification/notificationBell";
import avatars6 from "../../../../assets/images/avatars/avtar_5.webp";
import { clearAuthState } from "../../../../store/authSlice";
import {
  FaSignOutAlt
} from "react-icons/fa";
import "./header.css";
import axios from "axios";
import globalConfig from "../../../../services/config";
const Header = ({ notificationRef }) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const userBoxRef = useRef(null);

  const { fullname, role } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const now = new Date().toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  // ============================================
  // 🔐 LOGOUT
  // ============================================
 const logout = async () => {
    try {
        // 1. Appeler le backend pour détruire le cookie (Set-Cookie: token=; Max-Age=0)
        await axios.post(`${globalConfig.BACKEND_URL}/api/auth/logout`, {}, { withCredentials: true }); 
    } catch (error) {
        console.error("Erreur lors du logout serveur", error);
    } finally {
        // 2. Nettoyage côté client quoi qu'il arrive
        dispatch(clearAuthState());
        navigate("/auth/sign-in");
        setOpen(false);
    }
};

  // ============================================
  // 📌 CLOSE MENU ON OUTSIDE CLICK
  // ============================================
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuRef.current &&
        userBoxRef.current &&
        !menuRef.current.contains(event.target) &&
        !userBoxRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [open]);

  return (
    <header className="header-maritime">
      <div className="header-inner">
        <div className="header-center">
          <p className="welcome-message">
            Centre operationnel maritime
          </p>
          <p className="welcome-subline">
            Bienvenue <span className="highlight">{fullname}</span> • {now}
          </p>
        </div>

        {/* ============================================
            ➡️ RIGHT ZONE - ACTIONS
            ============================================ */}
        <div className="header-actions">
          {/* 🔔 Notification Bell */}
          <div className="notification-wrapper">
            <NotificationBell ref={notificationRef} />
          </div>

          {/* 👤 User Box */}
          <div
            className="user-box"
            ref={userBoxRef}
            onClick={() => setOpen((v) => !v)}
          >
            {/* Avatar */}
            <div className="avatar-container">
              <img src={avatars6} alt={fullname} className="user-avatar" />
              <span className="avatar-status online"></span>
            </div>

            {/* User Info */}
            <div className="user-info">
              <span className="user-name">{fullname}</span>
              <small className="user-role">{role}</small>
            </div>

            {/* Dropdown Arrow */}
            <svg
              className={`dropdown-arrow ${open ? "open" : ""}`}
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="currentColor"
            >
              <path d="M8 11L3 6h10l-5 5z" />
            </svg>

            {/* ============================================
                📋 USER MENU
                ============================================ */}
            {open && (
              <div className="user-menu" ref={menuRef}>
                {/* User Card */}
                <div className="menu-header">
                  <div className="menu-user-avatar">
                    <img src={avatars6} alt={fullname} />
                  </div>
                  <div className="menu-user-info">
                    <p className="menu-user-name">{fullname}</p>
                    <p className="menu-user-role">{role}</p>
                  </div>
                </div>

                {/* Divider */}
                <div className="menu-divider"></div>

                {/* Logout Button */}
                <button className="menu-item logout-btn" onClick={logout}>
                  <FaSignOutAlt className="menu-icon" />
                  <span>Se déconnecter</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================
          🌊 DECORATIVE BOTTOM BORDER
          ============================================ */}
      <div className="header-wave"></div>
    </header>
  );
};

export default Header;
