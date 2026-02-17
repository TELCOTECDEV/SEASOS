import React from "react";
import "../assets/scss/loader.scss";
import logo from "../assets/images/logo.png";

const AppLoader = ({ text = "Chargement de l’application..." }) => {
  return (
    <div className="app-loader">
      <img src={logo} alt="Logo" className="loader-logo" />
      <div className="loader-spinner"></div>
      <div className="loader-text">{text}</div>
    </div>
  );
};

export default AppLoader;
