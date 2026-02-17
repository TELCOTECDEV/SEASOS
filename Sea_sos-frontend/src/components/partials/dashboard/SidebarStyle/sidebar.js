import React, { memo, Fragment, useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import VerticalNav from "./vertical-nav";
import Scrollbar from "smooth-scrollbar";
import Logo from "../../components/logo";
import "./sidebar.css";

const SIDEBAR_PREF_KEY = "seasos_sidebar_mini";

const readDesktopSidebarPreference = () => {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_PREF_KEY) === "1";
  } catch (error) {
    return false;
  }
};

const getInitialMiniState = () => {
  if (typeof window === "undefined") return false;
  if (window.innerWidth < 768) return true;
  return readDesktopSidebarPreference();
};

const Sidebar = memo(() => {
  const [isMiniSidebar, setIsMiniSidebar] = useState(() => getInitialMiniState());
  const scrollbarRef = useRef(null);

  const syncLayoutState = (isMini) => {
    const layout = document.querySelector(".dashboard-layout");
    if (!layout) return;
    layout.classList.toggle("sidebar-collapsed", isMini);
  };

  const persistDesktopPreference = (isMini) => {
    if (typeof window === "undefined" || window.innerWidth < 768) return;
    try {
      window.localStorage.setItem(SIDEBAR_PREF_KEY, isMini ? "1" : "0");
    } catch (error) {
      // Ignore storage errors.
    }
  };

  // ============================================
  // 🔄 TOGGLE SIDEBAR
  // ============================================
  const minisidebar = () => {
    if (window.innerWidth < 768) return;
    const isNowMini = !isMiniSidebar;

    // ✅ Toggle class
    setIsMiniSidebar(isNowMini);
    persistDesktopPreference(isNowMini);

    // ✅ Logo animation
    document.querySelectorAll(".logo-title").forEach((el) => {
      el.style.opacity = isNowMini ? "0" : "1";
      el.style.transform = isNowMini ? "translateX(-20px)" : "translateX(0)";
    });

    // ✅ Rebuild scrollbar
    if (scrollbarRef.current) {
      scrollbarRef.current.destroy();
      const scrollElement = document.querySelector("#my-scrollbar");
      if (scrollElement) {
        setTimeout(() => {
          try {
            const newInstance = Scrollbar.init(scrollElement);
            scrollbarRef.current = newInstance;
          } catch (error) {
            console.warn("⚠️ Scrollbar init error:", error);
          }
        }, 100);
      }
    }
  };

  // ============================================
  // 🎯 INITIALISER SCROLLBAR
  // ============================================
  useEffect(() => {
    try {
      const scrollElement = document.querySelector("#my-scrollbar");
      if (scrollElement) {
        const instance = Scrollbar.init(scrollElement, {
          damping: 0.1,
          renderByPixels: true,
          alwaysShowTracks: false,
        });
        scrollbarRef.current = instance;
      }
    } catch (error) {
      console.warn("⚠️ Scrollbar initialization error:", error);
    }

    return () => {
      if (scrollbarRef.current) {
        try {
          scrollbarRef.current.destroy();
          scrollbarRef.current = null;
        } catch (error) {
          console.warn("⚠️ Scrollbar cleanup error:", error);
        }
      }
    };
  }, []);

  // ============================================
  // 📱 RESPONSIVE SIDEBAR
  // ============================================
  useEffect(() => {
    syncLayoutState(isMiniSidebar);
  }, [isMiniSidebar]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setIsMiniSidebar(true);
        return;
      }

      setIsMiniSidebar(readDesktopSidebarPreference());
    };

    window.addEventListener("resize", handleResize);
    handleResize(); // Call on mount

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <Fragment>
      <aside className={`sidebar-base sidebar ${isMiniSidebar ? "sidebar-mini" : ""}`}>
        {/* ============================================
            🔝 HEADER
            ============================================ */}
        <div className="sidebar-header d-flex align-items-center justify-content-between">
          <Link to="/" className="navbar-brand d-flex align-items-center gap-2">
            <div className="logo-wrapper">
              <Logo />
            </div>
            <h4 className="logo-title text-white">SeaSOS</h4>
          </Link>

          {/* ✅ Toggle Button */}
          <div
            className="sidebar-toggle cursor-pointer"
            onClick={minisidebar}
            title={isMiniSidebar ? "Expand sidebar" : "Collapse sidebar"}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              className={`toggle-icon ${isMiniSidebar ? "rotate-180" : ""}`}
            >
              <path
                d="M4.25 12.2744L19.25 12.2744"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M10.2998 18.2988L4.2498 12.2748L10.2998 6.24976"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* ============================================
            📋 BODY (Navigation)
            ============================================ */}
        <div className="sidebar-body relative overflow-hidden" id="my-scrollbar">
          <div className="wave-bg"></div>
          <div className="sidebar-list navbar-collapse p-3 space-y-3">
            <VerticalNav isMini={isMiniSidebar} />
          </div>
        </div>

        {/* ============================================
            🔚 FOOTER SIDEBAR (Optionnel)
            ============================================ */}
        <div className="sidebar-footer p-3 border-top">
          <div className="flex items-center justify-center gap-2 text-xs text-gray-300">
            <span className="inline-block w-2 h-2 bg-green-500 rounded-full"></span>
            <span>SeaSOS v1.0</span>
          </div>
        </div>
      </aside>
    </Fragment>
  );
});

Sidebar.displayName = "Sidebar";

export default Sidebar;
