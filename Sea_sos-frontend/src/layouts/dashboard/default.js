import { memo, Fragment, lazy, Suspense } from "react";
import { Outlet } from "react-router-dom";
import "./default.css";
import SocketListener from "services/socketListener";
import useDashboardData from "hooks/useDashboardData";

// ============================================
// 🔄 LAZY LOADED COMPONENTS
// ============================================

const Header = lazy(() => 
  import("../../components/partials/dashboard/HeaderStyle/header")
);

const SubHeader = lazy(() => 
  import("../../components/partials/dashboard/HeaderStyle/sub-header")
);

const Sidebar = lazy(() => 
  import("../../components/partials/dashboard/SidebarStyle/sidebar")
);

const Footer = lazy(() => 
  import("../../components/partials/dashboard/FooterStyle/footer")
);

// ============================================
// 📌 FALLBACK COMPONENTS
// ============================================

const SidebarFallback = () => (
  <div className="sidebar-base" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div className="spinner-border" role="status">
      <span className="visually-hidden">Chargement sidebar...</span>
    </div>
  </div>
);

const HeaderFallback = () => (
  <div className="header-maritime" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div className="spinner-border" role="status">
      <span className="visually-hidden">Chargement header...</span>
    </div>
  </div>
);

const ContentFallback = () => (
  <div className="content-wrapper" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div className="spinner-border" role="status">
      <span className="visually-hidden">Chargement contenu...</span>
    </div>
  </div>
);

const FooterFallback = () => (
  <div className="footer" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div className="spinner-border" role="status">
      <span className="visually-hidden">Chargement footer...</span>
    </div>
  </div>
);

// ============================================
// 🎯 DEFAULT LAYOUT COMPONENT
// ============================================

const Default = memo(() => {
  const dashboard = useDashboardData();

  return (
    <Fragment>
      {/* ============================================
          🔌 SOCKET LISTENER
          ============================================ */}
      <SocketListener
        onNewUrgence={dashboard.addUrgence}
        onUpdateUrgence={dashboard.updateUrgence}
        onCloseUrgence={dashboard.completeUrgence}
      />

      {/* ============================================
          🏗️ DASHBOARD LAYOUT
          ============================================ */}
      <div className="dashboard-layout">
        {/* 🚤 SIDEBAR */}
        <Suspense fallback={<SidebarFallback />}>
          <Sidebar />
        </Suspense>

        {/* 📊 MAIN CONTENT AREA */}
        <div className="main-wrapper">
          {/* 📢 HEADER + SUB-HEADER */}
          <Suspense fallback={<HeaderFallback />}>
            <Header />
            <SubHeader />
          </Suspense>

          {/* 📄 PAGE CONTENT */}
          <Suspense fallback={<ContentFallback />}>
            <div className="content-wrapper">
              <Outlet context={dashboard} />
            </div>
          </Suspense>

          {/* 🔚 FOOTER */}
          <Suspense fallback={<FooterFallback />}>
            <Footer />
          </Suspense>
        </div>
      </div>
    </Fragment>
  );
});

Default.displayName = "Default";

export default Default;
