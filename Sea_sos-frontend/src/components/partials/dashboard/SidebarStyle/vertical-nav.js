import React, { memo, Fragment } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FaChartLine,
  FaMap,
  FaUsers,
  FaShip,
  FaLifeRing,
  FaCheckCircle,
  FaUserCheck,
  FaFilePdf,
  FaCog,
} from "react-icons/fa";

const VerticalNav = memo(({ isMini = false }) => {
  const location = useLocation();

  // ============================================
  // 🧭 NAV ITEMS
  // ============================================
  const navItems = [
    {
      path: "/dashboard",
      label: "Dashboard",
      icon: FaChartLine,
      description: "Vue d'ensemble",
    },
    {
      path: "/map",
      label: "Map",
      icon: FaMap,
      description: "Carte en temps réel",
    },
    {
      path: "/user-list",
      label: "Operations center",
      icon: FaUsers,
      description: "Centre opérationnel",
    },
    {
      path: "/boat-list",
      label: "Boats",
      icon: FaShip,
      description: "Gestion des bateaux",
    },
    {
      path: "/emergencies-history",
      label: "Emergencies",
      icon: FaLifeRing,
      description: "Historique urgences",
    },
    {
      path: "/completed-review",
      label: "Completed Review",
      icon: FaCheckCircle,
      description: "Validation et archivage",
    },
    {
      path: "/owners-review",
      label: "Owners KYC",
      icon: FaUserCheck,
      description: "Validation proprietaires",
    },
    {
      path: "/sea-access-review",
      label: "Acces Mer",
      icon: FaFilePdf,
      description: "Demandes et autorisations",
    },
    {
      path: "/owner-boats-audit",
      label: "Audit Owners",
      icon: FaCog,
      description: "Audit flotte proprietaire",
    },
  ];
  // ============================================
  // 🎨 RENDER NAV ITEM
  // ============================================
  const renderNavItem = (item, index) => {
    const Icon = item.icon;
    const isActive = location.pathname === item.path;

    return (
      <li
        key={index}
        className={`nav-item ${isActive ? "active" : ""} ${
          item.isDanger ? "danger" : ""
        }`}
        title={isMini ? item.label : ""}
      >
        <Link className="nav-link" to={item.path} aria-label={item.label}>
          {/* ✅ Icon - CORRECT STRUCTURE */}
          <span className="icon">
            <Icon className="nav-icon-symbol" size={isMini ? 22 : 19} />
          </span>

          {/* Label */}
          {!isMini && (
            <span className="nav-label">{item.label}</span>
          )}

          {/* Tooltip for mini sidebar */}
          {isMini && (
            <div className="tooltip-label">
              <span>{item.label}</span>
              <small>{item.description}</small>
            </div>
          )}
        </Link>

        {/* Active indicator */}
        {isActive && <div className="active-indicator"></div>}
      </li>
    );
  };

  return (
    <Fragment>
      {/* ✅ MAIN NAVIGATION */}
      <ul className="navbar-nav iq-main-menu position-relative">
        {navItems.map((item, index) => renderNavItem(item, index))}
      </ul>

      {/* ✅ DIVIDER */}
      <div className="nav-divider"></div>

    </Fragment>
  );
});

VerticalNav.displayName = "VerticalNav";

export default VerticalNav;
