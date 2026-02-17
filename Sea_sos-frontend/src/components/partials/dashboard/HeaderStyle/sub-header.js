import React, { memo, useMemo } from "react";
import { useLocation, Link } from "react-router-dom";
import {
  FaHome,
  FaChevronRight,
  FaChartLine,
  FaMap,
  FaUsers,
  FaShip,
  FaLifeRing,
  FaCheckCircle,
  FaUserCheck,
  FaFilePdf,
  FaClipboardCheck,
  FaRegCompass,
} from "react-icons/fa";
import "./sub-header.css";

const SubHeader = memo(() => {
  const location = useLocation();

  // ============================================
  // 🧭 BREADCRUMB LOGIC
  // ============================================
  const pathnames = useMemo(() => {
    return location.pathname.split("/").filter((x) => x);
  }, [location.pathname]);

  // ============================================
  // 🎯 GET LAST PATHNAME (SAFE)
  // ============================================
  const lastPathname = useMemo(() => {
    return pathnames.length > 0 ? pathnames[pathnames.length - 1] : null;
  }, [pathnames]);

  // ============================================
  // 📝 PAGE TITLE (FORMATTED)
  // ============================================
  const pageTitle = useMemo(() => {
    if (!lastPathname) return "Dashboard";

    return lastPathname
      .replace(/-/g, " ")
      .replace(/([A-Z])/g, " $1")
      .trim()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }, [lastPathname]);

  const pageIcon = useMemo(() => {
    const iconMap = {
      dashboard: FaChartLine,
      map: FaMap,
      "user-list": FaUsers,
      "boat-list": FaShip,
      "emergencies-history": FaLifeRing,
      "completed-review": FaCheckCircle,
      "owners-review": FaUserCheck,
      "sea-access-review": FaFilePdf,
      "owner-boats-audit": FaClipboardCheck,
    };

    return iconMap[(lastPathname || "").toLowerCase()] || FaRegCompass;
  }, [lastPathname]);

  const PageIcon = pageIcon;

  return (
    <div className="sub-header sub-header-maritime">
      <div className="sub-header-container">
        {/* ============================================
            📌 LEFT - PAGE TITLE & ICON
            ============================================ */}
        <div className="sub-header-left">
          <div className="page-title-section">
            <span className="page-icon">
              <PageIcon className="page-icon-symbol" />
            </span>
            <div className="page-title-stack">
              <h4 className="page-title">{pageTitle}</h4>
              <p className="page-subtitle">Tableau de pilotage</p>
            </div>
          </div>
        </div>

        {/* ============================================
            🧭 RIGHT - BREADCRUMB
            ============================================ */}
        <div className="sub-header-right">
          <nav className="breadcrumb-nav" aria-label="breadcrumb">
            <ol className="breadcrumb">
              {/* Home Link */}
              <li className="breadcrumb-item">
                <Link to="/" className="breadcrumb-link home-link">
                  <FaHome className="breadcrumb-icon" />
                  <span>Accueil</span>
                </Link>
              </li>

              {/* Dynamic Breadcrumbs */}
              {pathnames.map((name, index) => {
                const routeTo = `/${pathnames.slice(0, index + 1).join("/")}`;
                const isLast = index === pathnames.length - 1;
                const displayName = name.replace(/-/g, " ");

                return (
                  <li key={index} className="breadcrumb-item">
                    <FaChevronRight className="breadcrumb-separator" />
                    {isLast ? (
                      <span className="breadcrumb-current">{displayName}</span>
                    ) : (
                      <Link to={routeTo} className="breadcrumb-link">
                        {displayName}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </div>

      {/* ============================================
          🌊 DECORATIVE LINE
          ============================================ */}
      <div className="sub-header-divider"></div>
    </div>
  );
});

SubHeader.displayName = "SubHeader";

export default SubHeader;
